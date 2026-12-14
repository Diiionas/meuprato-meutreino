// Biblioteca comum das funções de pagamento (sem dependências externas).
// Variáveis de ambiente (cadastradas no painel do Netlify, nunca no código):
//   MP_ACCESS_TOKEN      chave de acesso do Mercado Pago (de teste ou de produção)
//   MP_WEBHOOK_SECRET    assinatura secreta das notificações (webhooks) do Mercado Pago
//   FIREBASE_PROJECT_ID  nutricao-johnny
//   FIREBASE_CLIENT_EMAIL e FIREBASE_PRIVATE_KEY  da conta de serviço do Firebase
//   SITE_URL             https://meuprato-app.netlify.app
import crypto from 'node:crypto';

// Aceita também a grafia MP_ACESS_TOKEN (sem o segundo C), usada no painel do Netlify
const ALIAS = { MP_ACCESS_TOKEN: 'MP_ACESS_TOKEN' };
export const env = k => (process.env[k] || (ALIAS[k] && process.env[ALIAS[k]]) || '').trim();
export const PROJ = () => env('FIREBASE_PROJECT_ID') || 'nutricao-johnny';
const ORIGENS = ['https://meuprato-app.netlify.app', 'https://meutreino-br.netlify.app'];

export function cors(req) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGENS.includes(o) ? o : ORIGENS[0],
    'Access-Control-Allow-Headers': 'content-type, authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin'
  };
}
export const json = (obj, status = 200, h = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...h } });

const b64u = b => Buffer.from(b).toString('base64url');
const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // horário de Brasília
export const hojeBR = hoje;
export const diasDepois = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

/* ---------- 1. Confere o login do usuário (token do Firebase Auth) ---------- */
let certs = null, certsAte = 0;
async function chavesGoogle(f = fetch) {
  if (certs && Date.now() < certsAte) return certs;
  const r = await f('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
  const m = /max-age=(\d+)/.exec(r.headers.get('cache-control') || '');
  certs = await r.json(); certsAte = Date.now() + (m ? +m[1] * 1000 : 3600e3);
  return certs;
}
export async function verificarToken(token, f = fetch, agora = Date.now() / 1000) {
  const [h, p, s] = String(token || '').split('.');
  if (!h || !p || !s) throw new Error('token inválido');
  const head = JSON.parse(Buffer.from(h, 'base64url')), pay = JSON.parse(Buffer.from(p, 'base64url'));
  if (head.alg !== 'RS256') throw new Error('algoritmo inválido');
  const cert = (await chavesGoogle(f))[head.kid];
  if (!cert) throw new Error('chave desconhecida');
  const ok = crypto.createVerify('RSA-SHA256').update(h + '.' + p).verify(cert, Buffer.from(s, 'base64url'));
  if (!ok) throw new Error('assinatura inválida');
  if (pay.aud !== PROJ() || pay.iss !== 'https://securetoken.google.com/' + PROJ()) throw new Error('projeto errado');
  if (!(pay.exp > agora) || !(pay.iat <= agora + 300) || !pay.sub) throw new Error('token expirado');
  return { uid: pay.sub, email: pay.email || '' };
}

/* ---------- 2. Acesso ao Firestore como servidor (conta de serviço) ---------- */
let gTok = null, gAte = 0;
async function tokenServico(f = fetch) {
  if (gTok && Date.now() < gAte) return gTok;
  const agora = Math.floor(Date.now() / 1000), email = env('FIREBASE_CLIENT_EMAIL');
  const chave = env('FIREBASE_PRIVATE_KEY').replace(/\\n/g, '\n');
  const corpo = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64u(JSON.stringify({
    iss: email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: agora, exp: agora + 3600 }));
  const jwt = corpo + '.' + b64u(crypto.sign('RSA-SHA256', Buffer.from(corpo), chave));
  const r = await f('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt });
  const j = await r.json(); if (!j.access_token) throw new Error('conta de serviço recusada');
  gTok = j.access_token; gAte = Date.now() + 50 * 60e3; return gTok;
}
export function paraFs(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(paraFs) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, paraFs(x)])) } };
}
export function deFs(x) {
  if (!x) return null;
  if ('nullValue' in x) return null;
  if ('booleanValue' in x) return x.booleanValue;
  if ('integerValue' in x) return +x.integerValue;
  if ('doubleValue' in x) return x.doubleValue;
  if ('stringValue' in x) return x.stringValue;
  if ('timestampValue' in x) return x.timestampValue;
  if ('arrayValue' in x) return (x.arrayValue.values || []).map(deFs);
  if ('mapValue' in x) return Object.fromEntries(Object.entries(x.mapValue.fields || {}).map(([k, v]) => [k, deFs(v)]));
  return null;
}
const BASE = () => `https://firestore.googleapis.com/v1/projects/${PROJ()}/databases/(default)/documents/`;
export async function fsGet(caminho, f = fetch) {
  const r = await f(BASE() + caminho, { headers: { authorization: 'Bearer ' + await tokenServico(f) } });
  if (r.status === 404) return null; if (!r.ok) throw new Error('Firestore ' + r.status);
  const d = await r.json(); return deFs({ mapValue: { fields: d.fields || {} } });
}
export async function fsSet(caminho, obj, merge = true, f = fetch) {
  const q = merge ? '?' + Object.keys(obj).map(k => 'updateMask.fieldPaths=' + encodeURIComponent('`' + k + '`')).join('&') : '';
  const r = await f(BASE() + caminho + q, { method: 'PATCH', headers: { authorization: 'Bearer ' + await tokenServico(f), 'content-type': 'application/json' },
    body: JSON.stringify({ fields: paraFs(obj).mapValue.fields }) });
  if (!r.ok) throw new Error('Firestore ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
export async function fsQuery(colecao, campo, valor, f = fetch) {
  const r = await f(BASE().replace(/documents\/$/, 'documents:runQuery'), { method: 'POST', headers: { authorization: 'Bearer ' + await tokenServico(f), 'content-type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: colecao }], where: { fieldFilter: { field: { fieldPath: campo }, op: 'EQUAL', value: paraFs(valor) } }, limit: 50 } }) });
  if (!r.ok) throw new Error('Firestore ' + r.status);
  return (await r.json()).filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), ...deFs({ mapValue: { fields: x.document.fields || {} } }) }));
}

/* ---------- 3. Mercado Pago ---------- */
// Repete até 2 vezes quando o Mercado Pago está fora (erro de rede, 429 ou 5xx), com espera crescente.
// Em POST, a mesma chave de idempotência vai em todas as tentativas, então uma repetição nunca cria duas assinaturas.
export async function mp(caminho, metodo = 'GET', corpo, f = fetch, chave, espera = ms => new Promise(r => setTimeout(r, ms))) {
  const key = metodo === 'POST' ? (chave || crypto.randomUUID()) : null;
  for (let t = 0; ; t++) {
    let r;
    try {
      r = await f('https://api.mercadopago.com' + caminho, { method: metodo, headers: { authorization: 'Bearer ' + env('MP_ACCESS_TOKEN'), 'content-type': 'application/json',
        ...(key ? { 'x-idempotency-key': key } : {}) }, body: corpo ? JSON.stringify(corpo) : undefined });
    } catch (e) { if (t < 2) { await espera(400 * 2 ** t); continue } throw new Error('Mercado Pago indisponível') }
    if ((r.status === 429 || r.status >= 500) && t < 2) { await espera(400 * 2 ** t); continue }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error('Mercado Pago ' + r.status + ' ' + (j.message || '')); e.status = r.status; throw e }
    return j;
  }
}
// Estados do Mercado Pago -> estados da assinatura no app
export const ST_MP = { authorized: 'ativa', pending: 'pendente', paused: 'pausada', cancelled: 'cancelada' };
// Grava um documento só se ele ainda não existir (trava de idempotência). Devolve false se já existia.
export async function fsCriarSeNovo(caminho, obj, f = fetch) {
  const r = await f(BASE() + caminho + '?currentDocument.exists=false', { method: 'PATCH', headers: { authorization: 'Bearer ' + await tokenServico(f), 'content-type': 'application/json' },
    body: JSON.stringify({ fields: paraFs(obj).mapValue.fields }) });
  if (r.ok) return true;
  if (r.status === 400 || r.status === 409 || r.status === 412) { const t = await r.text(); if (/FAILED_PRECONDITION|ALREADY_EXISTS|exists/i.test(t) || r.status !== 400) return false; throw new Error('Firestore 400 ' + t.slice(0, 200)) }
  throw new Error('Firestore ' + r.status);
}
// Sincroniza a assinatura do app com o estado oficial do Mercado Pago (usado pelo webhook e pela consulta do usuário).
// "authorized" só autoriza o cartão: o acesso é liberado quando chega uma cobrança aprovada (aplicarCobranca).
export async function sincronizarAssinatura(a, pre, f = fetch) {
  const hj = hojeBR(), pago = !!(a.vencimento && a.vencimento >= hj);
  let st = ST_MP[pre.status] || a.status;
  if (st === 'ativa' && !pago) st = a.status === 'recusado' ? 'recusado' : 'pendente';
  const mud = { mpStatus: String(pre.status || ''), sincronizado: new Date().toISOString() };
  if (st !== a.status) mud.status = st;
  if (st === 'cancelada' && a.status !== 'cancelada') { mud.canceladaEm = hj; if (!a.motivoCancel) mud.motivoCancel = 'Cancelada no Mercado Pago' }
  if (pre.next_payment_date) mud.proximaCobranca = String(pre.next_payment_date).slice(0, 10);
  await fsSet('assinaturas/' + a.id, mud, true, f);
  if (mud.status) await logAdmin('Assinatura ' + mud.status, `${a.email} · Mercado Pago ${pre.id}`, f);
  return { ...a, ...mud };
}
// Registra uma cobrança recorrente (authorized_payment) com os dados oficiais. Idempotente:
// o pagamento tem id fixo (mp<id>) e a liberação de acesso passa por uma trava que só existe uma vez por cobrança aprovada.
export async function aplicarCobranca(a, c, f = fetch) {
  const pg = c.payment || {}, aprovado = pg.status === 'approved', recusado = ['rejected', 'cancelled'].includes(pg.status) || c.status === 'cancelled';
  const status = aprovado ? 'aprovado' : recusado ? 'recusado' : 'pendente';
  const data = String(c.debit_date || c.date_created || new Date().toISOString()).slice(0, 10), gid = 'mp' + c.id;
  const ja = await fsGet('pagamentos/' + gid, f);
  if (!(ja && ja.status === 'aprovado'))
    await fsSet('pagamentos/' + gid, { uid: a.uid, assinatura: a.id, plano: a.plano, valor: +c.transaction_amount || 0, status, data, simulado: false, gateway: 'mercadopago', mpPagamento: String(pg.id || ''), motivo: String(pg.status_detail || ''), criado: ja ? ja.criado : new Date().toISOString() }, false, f);
  const hj = hojeBR();
  if (aprovado) {
    if (!await fsCriarSeNovo('mp_concessoes/' + gid, { assinatura: a.id, uid: a.uid, em: new Date().toISOString() }, f)) return 'repetido';
    const p = await fsGet('planos/' + a.plano, f) || {}, base = a.vencimento && a.vencimento > hj ? a.vencimento : hj;
    const novo = diasDepois(base, p.periodo === 'anual' ? 365 : 30);
    await fsSet('assinaturas/' + a.id, { ...(a.status === 'cancelada' ? {} : { status: 'ativa' }), vencimento: novo, ultimoPagamento: data }, true, f);
    await logAdmin('Pagamento aprovado', `${a.email} · ${a.plano} · acesso até ${novo}`, f);
    // fim da oferta: depois dos meses promocionais, o Mercado Pago passa a cobrar o preço normal
    if (a.promo && a.promoMeses) {
      const pagos = (await fsQuery('pagamentos', 'assinatura', a.id, f)).filter(x => x.status === 'aprovado').length;
      if (pagos >= a.promoMeses && a.valor !== a.precoNormal && a.precoNormal > 0) {
        await mp('/preapproval/' + a.mpId, 'PUT', { auto_recurring: { transaction_amount: a.precoNormal } }, f);
        await fsSet('assinaturas/' + a.id, { valor: a.precoNormal }, true, f);
        await logAdmin('Fim da oferta', `${a.email}: próximas cobranças pelo preço normal`, f);
      }
    }
    return 'aprovado';
  }
  if (recusado && !(ja && ja.status === 'aprovado') && a.status !== 'cancelada' && !(a.vencimento && a.vencimento >= hj)) {
    await fsSet('assinaturas/' + a.id, { status: 'recusado' }, true, f);
    if (a.status !== 'recusado') await logAdmin('Pagamento recusado', `${a.email} · ${pg.status_detail || pg.status || ''}`, f);
  }
  return status;
}
// Recalcula acesso/{uid} a partir das assinaturas, com a mesma lógica da tela (assAtiva).
// As regras do Firestore usam acesso/{uid}.ate para permitir gravações quando o bloqueio por pagamento está ligado.
//  - ativa: até o vencimento (sem vencimento = sem prazo, como as cortesias antigas)
//  - cancelada e pausada: até o vencimento
//  - simulada criada pela própria pessoa: só vale com as vendas de teste ligadas; cortesia do admin (por:'admin') sempre vale
export const testeProprio = a => !!(a && a.simulada && a.gateway === 'simulado' && a.por !== 'admin' && ('valor' in a));
export function fimAcesso(a, hj, vendasTeste) {
  if (!a || (testeProprio(a) && !vendasTeste)) return '';
  let ate = '';
  if (a.status === 'ativa') ate = a.vencimento || '9999-12-31';
  else if ((a.status === 'cancelada' || a.status === 'pausada') && a.vencimento) ate = a.vencimento;
  return ate && ate >= hj ? ate : '';
}
export async function atualizarAcesso(uid, f = fetch) {
  if (!uid || !/^[A-Za-z0-9_-]{1,128}$/.test(String(uid))) throw new Error('uid inválido');
  const hj = hojeBR(), vendas = await fsGet('config/vendas', f) || {};
  const subs = await fsQuery('assinaturas', 'uid', uid, f), apps = { prato: '', treino: '' }, planos = {};
  for (const a of subs) {
    const ate = fimAcesso(a, hj, vendas.teste === true);
    if (!ate) continue;
    if (!(a.plano in planos)) planos[a.plano] = a.plano ? (await fsGet('planos/' + a.plano, f) || {}) : {};
    const p = planos[a.plano], L = p.apps && p.apps.length ? p.apps : ['prato', 'treino'];
    for (const k of L) if (k in apps && ate > apps[k]) apps[k] = ate;
  }
  const ate = [apps.prato, apps.treino].sort().pop() || '';
  await fsSet('acesso/' + uid, { uid, ate, apps, atualizado: new Date().toISOString() }, false, f);
  return { ate, apps };
}
// Confere se a notificação veio mesmo do Mercado Pago (cabeçalho x-signature, HMAC-SHA256)
export function assinaturaValida(xSig, xReq, dataId, segredo) {
  if (!xSig || !segredo) return false;
  const p = Object.fromEntries(String(xSig).split(',').map(s => s.trim().split('=').map(x => x.trim())));
  if (!p.ts || !p.v1) return false;
  const id = /^[a-z0-9]+$/i.test(String(dataId)) ? String(dataId).toLowerCase() : String(dataId);
  let man = ''; if (dataId) man += `id:${id};`; if (xReq) man += `request-id:${xReq};`; man += `ts:${p.ts};`;
  const esp = crypto.createHmac('sha256', segredo).update(man).digest('hex');
  return esp.length === p.v1.length && crypto.timingSafeEqual(Buffer.from(esp), Buffer.from(p.v1));
}
export async function logAdmin(acao, det, f = fetch) {
  try { await fsSet('adminlog/l' + Date.now() + Math.random().toString(36).slice(2, 6), { acao, det: String(det).slice(0, 300), por: 'Mercado Pago (automático)', uid: 'sistema', em: new Date().toISOString() }, false, f); } catch (_) {}
}
