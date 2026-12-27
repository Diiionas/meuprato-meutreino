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
// Endereços dos apps que podem chamar as funções. dez/2026: páginas também no Firebase Hosting (web.app).
export const ORIGENS = ['https://meuprato-app.netlify.app', 'https://meutreino-br.netlify.app', 'https://meuprato-app.web.app', 'https://meutreino-br.web.app'];

/** Endereço para onde o checkout volta: o mesmo site de onde a pessoa veio (se for um dos nossos). */
export function siteDeVolta(req, app) {
  const o = req.headers.get('origin') || '';
  if (ORIGENS.includes(o)) return o;
  return app === 'treino' ? 'https://meutreino-br.netlify.app' : (env('SITE_URL') || 'https://meuprato-app.netlify.app');
}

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
export async function fsQuery(colecao, campo, valor, f = fetch, limite = 50) {
  const r = await f(BASE().replace(/documents\/$/, 'documents:runQuery'), { method: 'POST', headers: { authorization: 'Bearer ' + await tokenServico(f), 'content-type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: colecao }], where: { fieldFilter: { field: { fieldPath: campo }, op: 'EQUAL', value: paraFs(valor) } }, limit: limite } }) });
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
    if (!r.ok) {
      // A API de Orders manda o motivo em errors[]; sem isso o registro mostrava só "Mercado Pago 400"
      const motivo = j.message || (Array.isArray(j.errors) ? j.errors.map(x => [x.code, ...(x.details || [])].filter(Boolean).join(' ')).join('; ') : '');
      const e = new Error('Mercado Pago ' + r.status + ' ' + motivo); e.status = r.status; throw e
    }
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
// Dinheiro devolvido ou contestado no cartão: o período daquela cobrança deixa de valer (as outras cobranças pagas continuam).
// A trava guarda o novo vencimento, então avisos repetidos nunca descontam duas vezes.
export const ESTORNO = ['refunded', 'charged_back'];
export async function estornarCobranca(pag, a, motivo, f = fetch) {
  if (pag.status === 'estornado') return 'estornado';
  const hj = hojeBR(), trava = 'mp_concessoes/est' + pag.id, p = await fsGet('planos/' + a.plano, f) || {};
  let novo = a.vencimento ? diasDepois(a.vencimento, -diasPlano(p)) : null;
  // sem contar a tolerância: se não sobrou nenhum período pago, o acesso termina já
  if (!novo || diasDepois(novo, -TOLERANCIA_CARTAO) <= hj) novo = diasDepois(hj, -1);
  if (!await fsCriarSeNovo(trava, { assinatura: a.id, uid: a.uid, vencimento: novo, em: new Date().toISOString() }, f)) novo = (await fsGet(trava, f)).vencimento;
  await fsSet('assinaturas/' + a.id, { vencimento: novo }, true, f);
  await fsSet('pagamentos/' + pag.id, { status: 'estornado', motivo }, true, f);
  await logAdmin(motivo === 'charged_back' ? 'Cartão contestado' : 'Cartão estornado', `${a.email} · acesso até ${novo}`, f);
  await estornarComissao(a, f, pag.id); // cupom de colaborador: a comissão desta compra deixa de valer
  return 'estornado';
}
// Registra uma cobrança recorrente (authorized_payment) com os dados oficiais. Idempotente:
// o pagamento tem id fixo (mp<id>) e a liberação de acesso passa por uma trava que só existe uma vez por cobrança aprovada.
export async function aplicarCobranca(a, c, f = fetch) {
  const pg = c.payment || {}, aprovado = pg.status === 'approved', recusado = ['rejected', 'cancelled'].includes(pg.status) || c.status === 'cancelled';
  const status = aprovado ? 'aprovado' : recusado ? 'recusado' : 'pendente';
  const data = String(c.debit_date || c.date_created || new Date().toISOString()).slice(0, 10), gid = 'mp' + c.id;
  const ja = await fsGet('pagamentos/' + gid, f);
  if (ja && ja.status === 'estornado') return 'estornado';
  if (ja && ja.status === 'aprovado' && ESTORNO.includes(pg.status)) return estornarCobranca({ id: gid, ...ja }, a, pg.status, f);
  if (!(ja && ja.status === 'aprovado'))
    await fsSet('pagamentos/' + gid, { uid: a.uid, assinatura: a.id, plano: a.plano, valor: +c.transaction_amount || 0, status, data, simulado: false, gateway: 'mercadopago', mpPagamento: String(pg.id || ''), motivo: String(pg.status_detail || ''), criado: ja ? ja.criado : new Date().toISOString() }, false, f);
  const hj = hojeBR();
  if (aprovado) {
    // A trava guarda o vencimento e só vira "aplicado" no fim: se algo falhar no meio, o próximo aviso termina a liberação
    // em vez de responder "repetido" (travas antigas, sem o campo, já foram aplicadas).
    const trava = 'mp_concessoes/' + gid;
    let t = await fsGet(trava, f);
    if (!t) {
      const p = await fsGet('planos/' + a.plano, f) || {}, pagoAte = a.vencimento ? diasDepois(a.vencimento, -TOLERANCIA_CARTAO) : '';
      const base = pagoAte > hj ? pagoAte : hj; // a tolerância anterior sai da conta, para não somar a cada renovação
      const nova = { assinatura: a.id, uid: a.uid, vencimento: diasDepois(base, diasPlano(p) + TOLERANCIA_CARTAO), aplicado: false, em: new Date().toISOString() };
      t = await fsCriarSeNovo(trava, nova, f) ? nova : await fsGet(trava, f);
    }
    if (t.aplicado !== false) return 'repetido';
    const novo = a.vencimento && a.vencimento > t.vencimento ? a.vencimento : t.vencimento;
    await fsSet('assinaturas/' + a.id, { ...(a.status === 'cancelada' ? {} : { status: 'ativa' }), vencimento: novo, ultimoPagamento: data }, true, f);
    // cupom de colaborador: comissão só depois da confirmação do Mercado Pago, e só uma por cliente
    await registrarComissao(a, +c.transaction_amount || 0, gid, f);
    await fsSet(trava, { aplicado: true }, true, f);
    await logAdmin('Pagamento aprovado', `${a.email} · ${a.plano} · acesso até ${novo}`, f);
    return 'aprovado';
  }
  if (recusado && !(ja && ja.status === 'aprovado') && a.status !== 'cancelada' && !(a.vencimento && a.vencimento >= hj)) {
    await fsSet('assinaturas/' + a.id, { status: 'recusado' }, true, f);
    if (a.status !== 'recusado') await logAdmin('Pagamento recusado', `${a.email} · ${pg.status_detail || pg.status || ''}`, f);
  }
  return status;
}
// Fim da oferta ou do desconto do cupom: as próximas cobranças voltam ao preço normal. Roda depois de liberar o acesso;
// se o Mercado Pago falhar, o erro sobe, o webhook responde 500 e o próximo aviso tenta de novo.
export async function ajustarPreco(id, f = fetch) {
  const a = await fsGet('assinaturas/' + id, f);
  if (!a || a.simulada || !a.mpId || a.status !== 'ativa' || !a.ultimoPagamento || !(a.precoNormal > 0) || a.valor === a.precoNormal) return false;
  if (a.promo) {
    if (!a.promoMeses) return false;
    const pagos = (await fsQuery('pagamentos', 'assinatura', id, f)).filter(x => x.status === 'aprovado').length;
    if (pagos < a.promoMeses) return false;
  } else if (!a.cupom) return false;
  await mp('/preapproval/' + encodeURIComponent(a.mpId), 'PUT', { auto_recurring: { transaction_amount: a.precoNormal } }, f);
  await fsSet('assinaturas/' + id, { valor: a.precoNormal }, true, f);
  await logAdmin(a.promo ? 'Fim da oferta' : 'Fim do desconto do cupom', `${a.email}: próximas cobranças pelo preço normal`, f);
  return true;
}
// Pagou por um caminho (Pix ou cartão): cancela os checkouts de cartão ainda abertos do mesmo app, para não cobrar duas vezes.
export async function encerrarOutrosCheckouts(id, uid, f = fetch) {
  const minhas = await fsQuery('assinaturas', 'uid', uid, f), paga = minhas.find(x => x.id === id);
  if (!paga) return 0;
  const apps = appsDoPlano(await fsGet('planos/' + paga.plano, f));
  let n = 0;
  for (const x of minhas) {
    if (x.id === id || x.gateway !== 'mercadopago' || x.status !== 'pendente' || !x.mpId) continue;
    if (!appsDoPlano(await fsGet('planos/' + x.plano, f)).some(k => apps.includes(k))) continue;
    try {
      await mp('/preapproval/' + encodeURIComponent(x.mpId), 'PUT', { status: 'cancelled' }, f);
      await fsSet('assinaturas/' + x.id, { status: 'cancelada', canceladaEm: hojeBR(), motivoCancel: 'Pago de outra forma', mpStatus: 'cancelled' }, true, f);
      n++;
    } catch (_) { await logAdmin('Checkout aberto não cancelado', `${x.email} · conferir no Mercado Pago`, f); }
  }
  return n;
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

/* ---------- Abertura das vendas (dez/2026) ---------- */
// config/vendas.abreEm (AAAA-MM-DD): antes desse dia, no horário de Brasília, ninguém começa um plano novo. Vazio = vendas abertas.
// Só trava compras novas: webhook, consulta, cancelamento e renovação de um Pix em dia continuam funcionando.
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const vendasPausadas = (vendas, hj) => { const d = String((vendas || {}).abreEm || ''); return /^\d{4}-\d{2}-\d{2}$/.test(d) && hj < d; };
export const erroPausadas = vendas => `As assinaturas abrem em ${+vendas.abreEm.slice(8, 10)} de ${MESES[+vendas.abreEm.slice(5, 7) - 1]}.`;

/* ---------- Plano ativo e nova compra ---------- */
const appsDoPlano = p => (p && p.apps && p.apps.length ? p.apps : ['prato', 'treino']);
// Pode comprar outro plano? Só se ele for de um app que a pessoa ainda não tem (nunca paga duas vezes pelo mesmo app).
// Devolve a mensagem de erro, ou null quando pode. `ativas`: planos em dia que não são renovação do mesmo Pix.
export async function conflitoPlano(ativas, plano, f = fetch) {
  const novos = appsDoPlano(plano);
  for (const a of ativas) {
    const tem = appsDoPlano(await fsGet('planos/' + encodeURIComponent(a.plano), f));
    if (!novos.some(x => tem.includes(x))) continue;
    return novos.length > tem.length ? 'Você já tem um plano ativo de um dos apps. Para mudar para o plano com os dois, espere o plano atual terminar.' : 'Você já tem um plano ativo.';
  }
  return null;
}

/* ---------- Períodos e oferta de lançamento (dez/2026) ---------- */
// Planos de 1, 3, 6 ou 12 meses. Planos antigos só têm periodo 'mensal' ou 'anual'.
export const mesesPlano = p => ([1, 3, 6, 12].includes(+(p && p.meses)) ? +p.meses : p && p.periodo === 'anual' ? 12 : 1);
export const diasPlano = p => ({ 1: 30, 3: 91, 6: 182, 12: 365 })[mesesPlano(p)];
// Cartão (dez/2026): dias a mais de acesso depois do período pago. O Mercado Pago cobra na mesma data do mês seguinte (até 31 dias
// depois) e pode levar algumas horas para confirmar; sem a folga, quem está em dia ficava bloqueado. O Pix não usa: não renova sozinho.
export const TOLERANCIA_CARTAO = 3;
export const nomePeriodo = p => ({ 1: '1 mês', 3: '3 meses', 6: '6 meses', 12: '1 ano' })[mesesPlano(p)];
// Oferta com vagas: vale para as primeiras N pessoas que PAGAREM o plano da oferta.
// Conta as assinaturas com oferta que já tiveram um pagamento aprovado (não conta Pix abandonado nem checkout sem pagar).
export const promoPaga = a => !!(a && a.promo && !a.simulada && (a.ultimoPagamento || (a.status === 'ativa' && a.vencimento)));
// Quem está pagando agora também segura a vaga: o Pix até o QR Code vencer, o cartão por 30 minutos.
const promoReservada = (a, agora) => !!(a && a.promo && !a.simulada && a.status === 'pendente'
  && (a.tipo === 'pix' ? Date.parse(a.pixExpira || 0) > agora : agora - Date.parse(a.criado || 0) < 30 * 60e3));
export async function vagasPromo(pr, f = fetch, uid = null, agora = Date.now()) {
  if (!pr || !(+pr.vagas > 0)) return null;
  // conta pessoas, não tentativas; a reserva da própria pessoa não a impede de pagar
  const usadas = new Set((await fsQuery('assinaturas', 'promo', true, f, 1000)).filter(a => promoPaga(a) || (a.uid !== uid && promoReservada(a, agora))).map(a => a.uid)).size;
  return Math.max(0, +pr.vagas - usadas);
}
// A pessoa tem direito ao preço da oferta? (o navegador só pede; quem decide é o servidor)
export async function temDireitoPromo({ pr, planoId, minhas, vendas, conta, teste, hj, uid }, f = fetch) {
  if (!pr || pr.plano !== planoId || !(+pr.preco > 0)) return false;
  if (+pr.vagas > 0) {
    if (minhas.some(promoPaga)) return false; // já usou a oferta
    return (await vagasPromo(pr, f, uid)) > 0;
  }
  // oferta sem vagas (regra antiga): quem nunca usou, dentro do prazo depois do teste
  if (minhas.some(a => a.promo)) return false;
  const iniT = teste.ini || conta.testeIni, fimT = iniT ? diasDepois(iniT, +(vendas.diasTeste ?? 0)) : null;
  return !fimT || hj <= diasDepois(fimT, +pr.validade || 7);
}

/* ---------- 4. Pix (API de Orders do Mercado Pago) ---------- */
// Cada Pix paga um período (1 mês ou 1 ano), sem renovação automática. A order do Mercado Pago tem
// external_reference = id da assinatura no app; o estado oficial é sempre lido da API antes de liberar acesso.
export const PIX_MIN = 30; // validade do QR Code em minutos (mínimo aceito pelo Mercado Pago)
const PIX_FALHA = { canceled: 'Pix cancelado', failed: 'Pix não concluído', expired: 'Pix expirado' };
// Libera (ou não) o período de uma assinatura Pix a partir da order oficial. Pode ser chamada várias vezes:
// a trava mp_concessoes/px<order> guarda o vencimento calculado na primeira vez, então repetir nunca soma dois períodos.
export async function aplicarPix(a, ord, f = fetch) {
  if (!ord || ord.external_reference !== a.id) throw new Error('order não corresponde à assinatura');
  const st = String(ord.status || ''), det = String(ord.status_detail || ''), hj = hojeBR(), gid = 'px' + ord.id;
  const pg = ((ord.transactions || {}).payments || [])[0] || {};
  if (st === 'processed' && det === 'accredited') {
    if (+ord.total_amount + 0.009 < +a.valor) { await logAdmin('Pix com valor diferente', `${a.email} · pago ${ord.total_amount}, esperado ${a.valor}`, f); return 'valor divergente'; }
    let trava = await fsGet('mp_concessoes/' + gid, f), novo, base;
    if (!trava) {
      const p = await fsGet('planos/' + a.plano, f) || {};
      // o novo período começa quando terminar o Pix já pago do mesmo plano
      const outras = (await fsQuery('assinaturas', 'uid', a.uid, f)).filter(x => x.id !== a.id && x.tipo === 'pix' && x.plano === a.plano && x.status === 'ativa' && x.vencimento && x.vencimento >= hj);
      base = outras.map(x => x.vencimento).sort().pop() || hj;
      novo = diasDepois(base, diasPlano(p));
      if (!await fsCriarSeNovo('mp_concessoes/' + gid, { assinatura: a.id, uid: a.uid, inicio: base, vencimento: novo, em: new Date().toISOString() }, f))
        trava = await fsGet('mp_concessoes/' + gid, f);
    }
    if (trava) { base = trava.inicio; novo = trava.vencimento; }
    const ja = a.status === 'ativa' && a.vencimento === novo;
    if (!ja) await fsSet('pagamentos/' + gid, { uid: a.uid, assinatura: a.id, plano: a.plano, valor: +ord.total_amount || 0, status: 'aprovado', data: hj, simulado: false, gateway: 'mercadopago', tipo: 'pix', mpPagamento: String(pg.id || ''), mpOrder: String(ord.id), motivo: det, criado: new Date().toISOString() }, false, f);
    if (!ja) {
      await fsSet('assinaturas/' + a.id, { status: 'ativa', inicio: base, vencimento: novo, ultimoPagamento: hj, pixCodigo: '', pixImg: '', mpStatus: st }, true, f);
      await logAdmin('Pix aprovado', `${a.email} · ${a.plano} · acesso até ${novo}`, f);
    }
    await registrarComissao(a, +ord.total_amount || 0, gid, f); // idempotente: nunca cria duas
    return ja ? 'repetido' : 'aprovado';
  }
  if (['refunded', 'charged_back'].includes(st)) await estornarComissao(a, f, gid);
  if (['refunded', 'charged_back'].includes(st) && a.status === 'ativa') {
    // dinheiro devolvido: o período pago deixa de valer
    await fsSet('assinaturas/' + a.id, { status: 'cancelada', canceladaEm: hj, motivoCancel: st === 'refunded' ? 'Pix devolvido' : 'Pix contestado', vencimento: diasDepois(hj, -1), mpStatus: st }, true, f);
    await fsSet('pagamentos/' + gid, { status: 'estornado' }, true, f);
    await logAdmin('Pix devolvido', `${a.email} · acesso desse Pix retirado`, f);
    return 'estornado';
  }
  if (['canceled', 'failed', 'expired'].includes(st) && a.status === 'pendente') {
    await fsSet('assinaturas/' + a.id, { status: 'cancelada', canceladaEm: hj, motivoCancel: PIX_FALHA[det] || PIX_FALHA[st] || 'Pix não pago', pixCodigo: '', pixImg: '', mpStatus: st }, true, f);
    return 'cancelada';
  }
  return a.status === 'pendente' ? 'pendente' : a.status;
}

// CPF obrigatório para pagar (dez/2026): lido de privado/{uid} (só o dono e o servidor leem), nunca vem do navegador
export function cpfValido(v) {
  const d = String(v || '').replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = n => { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === +d[9] && dv(10) === +d[10];
}
export const ERRO_CPF = 'Para pagar, informe seu CPF.';
export async function cpfDaConta(uid, f = fetch) {
  const priv = await fsGet('privado/' + uid, f).catch(() => null);
  return priv && cpfValido(priv.cpf) ? String(priv.cpf) : null;
}

/* ---------- 5. Cupons de colaboradores (dez/2026) ---------- */
// cupons/{CODIGO}: { colaborador, colaboradorUid, ativo, desconto (%), comissao (%), criado } (só o admin grava; o servidor lê)
// comissoes/{uid do cliente}: no máximo UMA por cliente (1ª compra), criada só quando o Mercado Pago confirma o pagamento.
// Status da comissão: a_pagar -> paga (o admin marca depois do Pix manual) | estornada (dinheiro devolvido ao cliente).
export const CUPOM_DESCONTO = 10, CUPOM_COMISSAO = 20;
export const normCupom = c => String(c || '').trim().toUpperCase();
export const cupomFormatoOk = c => /^[A-Z0-9_-]{3,20}$/.test(c);
const centavos = v => Math.round(v * 100) / 100;
// Confere o cupom para esta pessoa. Devolve { ok, cupom } ou { ok: false, erro }. Nunca confia no navegador.
// Regras: código ativo; só na 1ª compra (quem já pagou algum plano não usa); colaborador não usa o próprio código.
export async function conferirCupom(codigo, uid, minhas, f = fetch) {
  const c = normCupom(codigo);
  if (!cupomFormatoOk(c)) return { ok: false, erro: 'Cupom inválido.' };
  const d = await fsGet('cupons/' + c, f);
  if (!d || d.ativo === false) return { ok: false, erro: 'Cupom inválido ou desativado.' };
  if (d.colaboradorUid && d.colaboradorUid === uid) return { ok: false, erro: 'Você não pode usar o seu próprio cupom.' };
  if ((minhas || []).some(a => !a.simulada && a.gateway === 'mercadopago' && a.ultimoPagamento)) return { ok: false, erro: 'O cupom vale só para a primeira compra.' };
  const desconto = +d.desconto > 0 && +d.desconto < 100 ? +d.desconto : CUPOM_DESCONTO;
  const comissao = +d.comissao > 0 && +d.comissao < 100 ? +d.comissao : CUPOM_COMISSAO;
  return { ok: true, cupom: { codigo: c, desconto, comissao, colaboradorUid: String(d.colaboradorUid || '') } };
}
export const comDesconto = (preco, desconto) => centavos(+preco * (1 - desconto / 100));
// Chamada quando um pagamento é APROVADO pelo Mercado Pago (cartão ou Pix). Idempotente: a comissão tem o id do cliente,
// então avisos repetidos, renovações e novas compras nunca criam uma segunda comissão.
export async function registrarComissao(a, valorPago, pagamentoId, f = fetch) {
  if (!a || !a.cupom || a.simulada) return false;
  const pct = +a.cupomComissao > 0 ? +a.cupomComissao : CUPOM_COMISSAO;
  const criou = await fsCriarSeNovo('comissoes/' + a.uid, {
    cupom: a.cupom, colaboradorUid: a.cupomColaborador || '', assinatura: a.id, pagamento: pagamentoId, plano: a.plano,
    valorPago: centavos(+valorPago || 0), percentual: pct, valor: centavos((+valorPago || 0) * pct / 100), status: 'a_pagar', data: hojeBR(), criado: new Date().toISOString()
  }, f);
  if (criou) await logAdmin('Venda com cupom', `${a.cupom} · comissão de ${pct}% sobre ${valorPago}`, f);
  return criou;
}
// Dinheiro devolvido ao cliente (estorno ou contestação): a comissão daquela compra deixa de valer.
// Se o admin já tinha pago, marca para ele resolver com o colaborador (não some do histórico).
export async function estornarComissao(a, f = fetch, pagamentoId) {
  if (!a || !a.cupom) return false;
  const c = await fsGet('comissoes/' + a.uid, f);
  // só a compra que gerou a comissão a cancela (estorno de uma renovação não mexe nela)
  if (!c || c.assinatura !== a.id || (pagamentoId && c.pagamento !== pagamentoId) || c.status === 'estornada' || c.status === 'estornada_apos_pagar') return false;
  await fsSet('comissoes/' + a.uid, { status: c.status === 'paga' ? 'estornada_apos_pagar' : 'estornada', estornadaEm: hojeBR() }, true, f);
  await logAdmin('Comissão cancelada por estorno', `${a.cupom}${c.status === 'paga' ? ' · já tinha sido paga: combinar com o colaborador' : ''}`, f);
  return true;
}
