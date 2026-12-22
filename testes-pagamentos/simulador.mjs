// Simulador para testar as funções de pagamento sem tocar em nada real:
//  - Firestore em memória (as mesmas chamadas REST que as funções fazem)
//  - login do Firebase com uma chave criada na hora
//  - Mercado Pago falso (assinaturas de cartão, cobranças e Pix por Orders)
// Com MP_REAL=1 e MP_ACCESS_TOKEN de TESTE, as chamadas ao Mercado Pago vão para a API de verdade (sandbox).
import crypto from 'node:crypto';
import { paraFs, deFs } from '../pronto-para-publicar/meuprato/netlify/lib/pagamentos.mjs';

const PROJ = 'nutricao-johnny';
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const PUB = publicKey.export({ type: 'spki', format: 'pem' });
process.env.FIREBASE_PROJECT_ID = PROJ;
process.env.FIREBASE_CLIENT_EMAIL = 'teste@' + PROJ + '.iam.gserviceaccount.com';
process.env.FIREBASE_PRIVATE_KEY = privateKey.export({ type: 'pkcs8', format: 'pem' });
process.env.MP_WEBHOOK_SECRET ||= 'segredo-de-teste';
if (!process.env.MP_REAL) process.env.MP_ACCESS_TOKEN = 'TEST-falso';

const b64u = x => Buffer.from(x).toString('base64url');
export function tokenLogin(uid, email, agora = Math.floor(Date.now() / 1000)) {
  const h = b64u(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' }));
  const p = b64u(JSON.stringify({ aud: PROJ, iss: 'https://securetoken.google.com/' + PROJ, sub: uid, email, iat: agora - 10, exp: agora + 3600 }));
  return h + '.' + p + '.' + b64u(crypto.sign('RSA-SHA256', Buffer.from(h + '.' + p), privateKey));
}

/* ---------- Firestore em memória ---------- */
export const db = new Map(); // caminho -> objeto
const resp = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });
const doc = (caminho, obj) => ({ name: `projects/${PROJ}/databases/(default)/documents/${caminho}`, fields: paraFs(obj).mapValue.fields });
function firestore(url, init) {
  const u = new URL(url), base = `/v1/projects/${PROJ}/databases/(default)/documents`;
  if (u.pathname === base + ':runQuery') {
    const q = JSON.parse(init.body).structuredQuery, col = q.from[0].collectionId, ff = q.where.fieldFilter;
    const v = deFs(ff.value), L = [];
    for (const [k, o] of db) if (k.split('/').length === 2 && k.startsWith(col + '/') && o[ff.field.fieldPath] === v) L.push({ document: doc(k, o) });
    return resp(L.length ? L.slice(0, q.limit || 50) : [{ readTime: new Date().toISOString() }]);
  }
  const caminho = decodeURIComponent(u.pathname.slice(base.length + 1));
  const m = (init && init.method) || 'GET';
  if (m === 'GET') return db.has(caminho) ? resp(doc(caminho, db.get(caminho))) : resp({ error: { code: 404 } }, 404);
  if (m === 'PATCH') {
    const novo = deFs({ mapValue: { fields: JSON.parse(init.body).fields || {} } });
    if (u.searchParams.get('currentDocument.exists') === 'false' && db.has(caminho)) return resp({ error: { code: 409, status: 'ALREADY_EXISTS' } }, 409);
    const mask = u.searchParams.getAll('updateMask.fieldPaths').map(x => x.replace(/^`|`$/g, ''));
    if (mask.length) { const o = { ...(db.get(caminho) || {}) }; for (const k of mask) { if (k in novo) o[k] = novo[k]; else delete o[k]; } db.set(caminho, o); }
    else db.set(caminho, novo);
    return resp(doc(caminho, db.get(caminho)));
  }
  return resp({}, 400);
}

/* ---------- Mercado Pago falso ---------- */
export const mpFalso = { orders: new Map(), pre: new Map(), cobr: new Map(), chaves: new Map(), pedidos: [], n: 0 };
function mercadoPago(url, init) {
  const u = new URL(url), m = (init && init.method) || 'GET', corpo = init && init.body ? JSON.parse(init.body) : null;
  const auth = new Headers(init && init.headers).get('authorization');
  if (auth !== 'Bearer ' + process.env.MP_ACCESS_TOKEN) return resp({ message: 'unauthorized' }, 401);
  const chave = new Headers(init && init.headers).get('x-idempotency-key');
  mpFalso.pedidos.push({ m, caminho: u.pathname, corpo, chave });
  if (m === 'POST' && chave && mpFalso.chaves.has(chave)) return resp(mpFalso.chaves.get(chave));
  const guarda = o => { if (m === 'POST' && chave) mpFalso.chaves.set(chave, o); return resp(o, 201); };
  let r;
  if (u.pathname === '/v1/orders' && m === 'POST') {
    const pg = corpo.transactions.payments[0];
    if (!/^PT\d+M$|^P\d+D$/.test(pg.expiration_time || 'PT30M') || pg.payment_method.id !== 'pix' || typeof corpo.total_amount !== 'string' || !corpo.payer.email || !chave)
      return resp({ message: 'pedido inválido' }, 400);
    const id = 'ORD' + (++mpFalso.n).toString().padStart(6, '0') + 'TESTE', o = {
      id, type: 'online', status: 'action_required', status_detail: 'waiting_transfer', external_reference: corpo.external_reference, total_amount: corpo.total_amount,
      transactions: { payments: [{ id: 'PAY' + mpFalso.n, amount: pg.amount, status: 'action_required', status_detail: 'waiting_transfer',
        payment_method: { id: 'pix', type: 'bank_transfer', qr_code: '00020126580014br.gov.bcb.pix0136teste' + mpFalso.n, qr_code_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', ticket_url: 'https://www.mercadopago.com.br/sandbox/payments/' + mpFalso.n + '/ticket' } }] } };
    mpFalso.orders.set(id, o); return guarda(o);
  }
  if ((r = /^\/v1\/orders\/([^/]+)$/.exec(u.pathname)) && m === 'GET') { const o = mpFalso.orders.get(r[1]); return o ? resp(o) : resp({ message: 'not found' }, 404); }
  if ((r = /^\/v1\/orders\/([^/]+)\/cancel$/.exec(u.pathname)) && m === 'POST') {
    const o = mpFalso.orders.get(r[1]); if (!o) return resp({ message: 'not found' }, 404);
    if (o.status !== 'action_required') return resp({ message: 'cannot cancel' }, 409);
    o.status = 'canceled'; o.status_detail = 'canceled'; return guarda(o);
  }
  if (u.pathname === '/preapproval' && m === 'POST') {
    if (!corpo.payer_email || !corpo.auto_recurring || !corpo.external_reference) return resp({ message: 'pedido inválido' }, 400);
    const id = 'PRE' + (++mpFalso.n), p = { id, status: 'pending', external_reference: corpo.external_reference, payer_email: corpo.payer_email, reason: corpo.reason, auto_recurring: corpo.auto_recurring,
      init_point: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_id=' + id };
    mpFalso.pre.set(id, p); return guarda(p);
  }
  if ((r = /^\/preapproval\/([^/]+)$/.exec(u.pathname))) {
    const p = mpFalso.pre.get(r[1]); if (!p) return resp({ message: 'not found' }, 404);
    if (m === 'PUT') { if (corpo.status) p.status = corpo.status; if (corpo.auto_recurring) Object.assign(p.auto_recurring, corpo.auto_recurring); }
    return resp(p);
  }
  if (u.pathname === '/authorized_payments/search') return resp({ results: [...mpFalso.cobr.values()].filter(c => c.preapproval_id === u.searchParams.get('preapproval_id')) });
  if ((r = /^\/authorized_payments\/([^/]+)$/.exec(u.pathname))) { const c = mpFalso.cobr.get(r[1]); return c ? resp(c) : resp({ message: 'not found' }, 404); }
  if ((r = /^\/v1\/payments\/([^/]+)$/.exec(u.pathname))) { const c = [...mpFalso.cobr.values()].find(x => String(x.payment.id) === r[1]); return c ? resp(c.payment) : resp({ message: 'not found' }, 404); }
  return resp({ message: 'rota desconhecida ' + m + ' ' + u.pathname }, 404);
}
// Ações que, no mundo real, a pessoa ou o banco fazem
export const pagarPix = id => { const o = mpFalso.orders.get(id); o.status = 'processed'; o.status_detail = 'accredited'; o.transactions.payments[0].status = 'processed'; };
export const expirarPix = id => { const o = mpFalso.orders.get(id); o.status = 'canceled'; o.status_detail = 'expired'; };
export const devolverPix = id => { const o = mpFalso.orders.get(id); o.status = 'refunded'; o.status_detail = 'refunded'; };
export const autorizarCartao = id => { mpFalso.pre.get(id).status = 'authorized'; mpFalso.pre.get(id).next_payment_date = new Date(Date.now() + 30 * 864e5).toISOString(); };
export function cobrarCartao(preId, status = 'approved') {
  const p = mpFalso.pre.get(preId), id = String(++mpFalso.n);
  const c = { id, preapproval_id: preId, external_reference: p.external_reference, transaction_amount: p.auto_recurring.transaction_amount, status: status === 'approved' ? 'processed' : 'recycling',
    debit_date: new Date().toISOString(), payment: { id: 9000 + mpFalso.n, status, status_detail: status === 'approved' ? 'accredited' : 'cc_rejected_insufficient_amount' } };
  mpFalso.cobr.set(id, c); return id;
}

/* ---------- roteador do fetch ---------- */
const fetchReal = globalThis.fetch;
export async function fetchSimulado(url, init) {
  const s = String(url);
  if (s.startsWith('https://www.googleapis.com/robot/v1/metadata/x509/securetoken')) return new Response(JSON.stringify({ k1: PUB }), { headers: { 'cache-control': 'max-age=3600' } });
  if (s === 'https://oauth2.googleapis.com/token') return resp({ access_token: 'token-servico-teste' });
  if (s.startsWith('https://firestore.googleapis.com/')) return firestore(s, init);
  if (s.startsWith('https://api.mercadopago.com/')) {
    if (process.env.MP_REAL) { const r = await fetchReal(s, init); mpFalso.pedidos.push({ m: (init && init.method) || 'GET', caminho: new URL(s).pathname, real: r.status }); return r; }
    return mercadoPago(s, init);
  }
  throw new Error('fetch inesperado: ' + s);
}

// Assina um aviso do webhook como o Mercado Pago faz (x-signature)
export function avisoWebhook(tipo, id, segredo = process.env.MP_WEBHOOK_SECRET) {
  const ts = String(Date.now()), rid = crypto.randomUUID(), idm = /^[a-z0-9]+$/i.test(id) ? id.toLowerCase() : id;
  const v1 = crypto.createHmac('sha256', segredo).update(`id:${idm};request-id:${rid};ts:${ts};`).digest('hex');
  return new Request(`https://meuprato-app.netlify.app/.netlify/functions/mp-webhook?data.id=${encodeURIComponent(id)}&type=${tipo}`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': rid },
    body: JSON.stringify({ type: tipo, action: tipo + '.updated', data: { id } }) });
}
export const pedido = (corpo, fn = 'x') => new Request('https://meuprato-app.netlify.app/.netlify/functions/' + fn, {
  method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://meuprato-app.netlify.app' }, body: JSON.stringify(corpo) });
