// Testes do Pix e do cartão de ponta a ponta, com Firestore, login e Mercado Pago simulados.
// Rodar: node --test testes-pagamentos/
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db, mpFalso, tokenLogin, fetchSimulado as F, pedido, avisoWebhook, pagarPix, expirarPix, devolverPix, autorizarCartao, cobrarCartao } from './simulador.mjs';
import { hojeBR, diasDepois } from '../pronto-para-publicar/meuprato/netlify/lib/pagamentos.mjs';
import { gerarPix } from '../pronto-para-publicar/meuprato/netlify/functions/mp-pix.mjs';
import { consultar } from '../pronto-para-publicar/meuprato/netlify/functions/mp-consultar.mjs';
import { cancelar } from '../pronto-para-publicar/meuprato/netlify/functions/mp-cancelar.mjs';
import { receber } from '../pronto-para-publicar/meuprato/netlify/functions/mp-webhook.mjs';
import { criar } from '../pronto-para-publicar/meuprato/netlify/functions/mp-assinar.mjs';

const HJ = hojeBR(), UID = 'usuarioTeste123', EMAIL = 'pessoa@exemplo.com';
const tk = () => tokenLogin(UID, EMAIL);
const corpo = async r => ({ s: r.status, j: await r.json() });
const pix = (plano = 'mensal', extra = {}) => gerarPix(pedido({ idToken: tk(), plano, app: 'prato', ...extra }), F).then(corpo);
const consulta = id => consultar(pedido({ idToken: tk(), id }), F).then(corpo);
const assinaturas = () => [...db].filter(([k]) => k.startsWith('assinaturas/')).map(([k, v]) => ({ id: k.split('/')[1], ...v }));
const acesso = () => db.get('acesso/' + UID) || {};

beforeEach(() => {
  db.clear(); mpFalso.orders.clear(); mpFalso.pre.clear(); mpFalso.cobr.clear(); mpFalso.chaves.clear(); mpFalso.pedidos.length = 0;
  db.set('config/vendas', { gateway: 'mercadopago', pix: true, diasTeste: 7, bloquear: true, promo: { plano: 'mensal', preco: 19.9, meses: 3, validade: 7 } });
  db.set('planos/mensal', { nome: 'Combo mensal', preco: 44.9, periodo: 'mensal', apps: ['prato', 'treino'], ativo: true });
  db.set('planos/anual', { nome: 'Combo anual', preco: 399, periodo: 'anual', apps: ['prato', 'treino'], ativo: true });
  db.set('privado/' + UID, { cpf: '52998224725', atualizado: new Date().toISOString() }); // CPF obrigatório para pagar (dez/2026)
  db.set('planos/prato', { nome: 'MeuPrato mensal', preco: 29.9, periodo: 'mensal', apps: ['prato'], ativo: true });
});

/* ======================= PIX ======================= */
test('Pix: gera QR Code com o preço do servidor e deixa a assinatura pendente', async () => {
  const { s, j } = await pix();
  assert.equal(s, 200);
  assert.match(j.codigo, /^000201/); assert.ok(j.img); assert.equal(j.valor, 44.9);
  assert.ok(Date.parse(j.expira) - Date.now() > 29 * 60e3);
  const a = db.get('assinaturas/' + j.id);
  assert.equal(a.status, 'pendente'); assert.equal(a.tipo, 'pix'); assert.equal(a.gateway, 'mercadopago'); assert.ok(a.mpOrder);
  const env = mpFalso.pedidos.find(p => p.caminho === '/v1/orders');
  assert.equal(env.corpo.total_amount, '44.90'); assert.equal(env.corpo.external_reference, j.id); assert.equal(env.corpo.transactions.payments[0].expiration_time, 'PT30M');
  assert.equal(env.corpo.payer.email, EMAIL); assert.equal(env.corpo.payer.first_name, undefined, 'APRO só nos testes com variável própria');
  assert.match(env.corpo.notification_url, /^https:\/\/[^/]+\/\.netlify\/functions\/mp-webhook$/, 'o Mercado Pago avisa quando o Pix for pago');
  assert.equal(acesso().ate, undefined, 'gerar o Pix não libera nada');
});

test('Pix: clique duplo reaproveita o mesmo QR Code', async () => {
  const a = await pix(), b = await pix();
  assert.equal(b.j.id, a.j.id); assert.equal(b.j.reaproveitado, true);
  assert.equal(mpFalso.orders.size, 1);
});

test('Pix: enquanto não paga, a consulta responde pendente e não libera acesso', async () => {
  const { j } = await pix();
  const r = await consulta(j.id);
  assert.deepEqual(r, { s: 200, j: { status: 'pendente', vencimento: null } });
  assert.equal(acesso().ate, undefined);
});

test('Pix: pago → a tela (consulta) libera 30 dias e grava o pagamento', async () => {
  const { j } = await pix();
  pagarPix(db.get('assinaturas/' + j.id).mpOrder);
  const r = await consulta(j.id);
  assert.equal(r.j.status, 'ativa'); assert.equal(r.j.vencimento, diasDepois(HJ, 30));
  assert.equal(acesso().ate, diasDepois(HJ, 30)); assert.deepEqual(acesso().apps, { prato: diasDepois(HJ, 30), treino: diasDepois(HJ, 30) });
  const a = db.get('assinaturas/' + j.id);
  assert.equal(a.pixCodigo, ''); assert.equal(a.pixImg, '', 'apaga o QR Code depois de pago');
  const pg = db.get('pagamentos/px' + a.mpOrder);
  assert.equal(pg.status, 'aprovado'); assert.equal(pg.valor, 44.9); assert.equal(pg.tipo, 'pix');
});

test('Pix: aviso do Mercado Pago (webhook) libera o acesso, e avisos repetidos não somam dois períodos', async () => {
  const { j } = await pix();
  const ord = db.get('assinaturas/' + j.id).mpOrder;
  pagarPix(ord);
  const r1 = await receber(avisoWebhook('order', ord), F).then(corpo);
  assert.deepEqual(r1, { s: 200, j: { ok: true, r: 'aprovado' } });
  const r2 = await receber(avisoWebhook('order', ord), F).then(corpo);
  assert.equal(r2.j.r, 'repetido');
  await consulta(j.id);
  assert.equal(db.get('assinaturas/' + j.id).vencimento, diasDepois(HJ, 30));
  assert.equal(acesso().ate, diasDepois(HJ, 30));
});

test('Pix: aviso com assinatura secreta errada é recusado e não muda nada', async () => {
  const { j } = await pix();
  const ord = db.get('assinaturas/' + j.id).mpOrder;
  pagarPix(ord);
  const r = await receber(avisoWebhook('order', ord, 'segredo-errado'), F).then(corpo);
  assert.equal(r.s, 401);
  assert.equal(db.get('assinaturas/' + j.id).status, 'pendente');
});

test('Pix: aviso de uma order que não é deste app é ignorado', async () => {
  const { j } = await pix();
  const ord = db.get('assinaturas/' + j.id).mpOrder;
  mpFalso.orders.get(ord).external_reference = 'outraCoisa123';
  pagarPix(ord);
  const r = await receber(avisoWebhook('order', ord), F).then(corpo);
  assert.equal(r.j.r, 'order desconhecida');
  assert.equal(db.get('assinaturas/' + j.id).status, 'pendente');
});

test('Pix: renovar antes de vencer soma o novo período ao final do atual', async () => {
  const a = await pix(); pagarPix(db.get('assinaturas/' + a.j.id).mpOrder); await consulta(a.j.id);
  const b = await pix();
  assert.equal(b.s, 200, 'renovar o mesmo plano com Pix é permitido');
  assert.notEqual(b.j.id, a.j.id);
  pagarPix(db.get('assinaturas/' + b.j.id).mpOrder);
  const r = await consulta(b.j.id);
  assert.equal(r.j.vencimento, diasDepois(HJ, 60));
  assert.equal(acesso().ate, diasDepois(HJ, 60));
});

test('Pix: plano anual dá 365 dias', async () => {
  const { j } = await pix('anual');
  assert.equal(j.valor, 399);
  pagarPix(db.get('assinaturas/' + j.id).mpOrder);
  assert.equal((await consulta(j.id)).j.vencimento, diasDepois(HJ, 365));
});

test('Pix: oferta vale só no primeiro pagamento', async () => {
  const a = await pix('mensal', { promo: true });
  assert.equal(a.j.valor, 19.9);
  pagarPix(db.get('assinaturas/' + a.j.id).mpOrder); await consulta(a.j.id);
  const b = await pix('mensal', { promo: true });
  assert.equal(b.j.valor, 44.9);
});

test('Pix: QR Code vencido vira cancelado e a tela avisa', async () => {
  const { j } = await pix();
  expirarPix(db.get('assinaturas/' + j.id).mpOrder);
  const r = await consulta(j.id);
  assert.equal(r.j.status, 'cancelada');
  assert.equal(db.get('assinaturas/' + j.id).motivoCancel, 'Pix expirado');
  assert.equal(acesso().ate, undefined);
  const novo = await pix();
  assert.notEqual(novo.j.id, j.id, 'gera um Pix novo depois do vencido');
});

test('Pix: cancelar um Pix não pago cancela a order no Mercado Pago', async () => {
  const { j } = await pix();
  const r = await cancelar(pedido({ idToken: tk(), id: j.id, motivo: 'Desisti' }), F).then(corpo);
  assert.equal(r.s, 200);
  assert.equal(mpFalso.orders.get(db.get('assinaturas/' + j.id).mpOrder).status, 'canceled');
  assert.equal(db.get('assinaturas/' + j.id).status, 'cancelada');
});

test('Pix: cancelar um Pix que acabou de ser pago libera o acesso em vez de cancelar', async () => {
  const { j } = await pix();
  pagarPix(db.get('assinaturas/' + j.id).mpOrder);
  const r = await cancelar(pedido({ idToken: tk(), id: j.id, motivo: 'x' }), F).then(corpo);
  assert.equal(r.s, 409); assert.match(r.j.erro, /já foi pago/);
  assert.equal(db.get('assinaturas/' + j.id).status, 'ativa');
  assert.equal(acesso().ate, diasDepois(HJ, 30));
});

test('Pix: valor pago menor que o cobrado não libera', async () => {
  const { j } = await pix();
  const ord = db.get('assinaturas/' + j.id).mpOrder;
  mpFalso.orders.get(ord).total_amount = '1.00'; pagarPix(ord);
  const r = await consulta(j.id);
  assert.equal(r.j.status, 'pendente'); assert.equal(acesso().ate, undefined);
});

test('Pix: dinheiro devolvido retira o acesso daquele Pix', async () => {
  const { j } = await pix(); const ord = db.get('assinaturas/' + j.id).mpOrder;
  pagarPix(ord); await consulta(j.id);
  devolverPix(ord);
  await receber(avisoWebhook('order', ord), F);
  assert.equal(db.get('assinaturas/' + j.id).status, 'cancelada');
  assert.equal(acesso().ate, '');
});

test('Pix: desligado no Firebase (pix = false) ou sem Mercado Pago, não gera', async () => {
  db.set('config/vendas', { gateway: 'mercadopago', pix: false });
  assert.equal((await pix()).s, 400);
  db.set('config/vendas', { teste: true });
  assert.equal((await pix()).s, 400);
});

test('Pix: outra pessoa não consegue consultar nem cancelar o Pix de alguém', async () => {
  const { j } = await pix();
  const intruso = tokenLogin('outraPessoa', 'x@y.com');
  assert.equal((await consultar(pedido({ idToken: intruso, id: j.id }), F)).status, 404);
  assert.equal((await cancelar(pedido({ idToken: intruso, id: j.id }), F)).status, 404);
  assert.equal((await gerarPix(pedido({ idToken: 'falso.token.x', plano: 'mensal' }), F)).status, 401);
});

/* ======================= CARTÃO ======================= */
async function assinarCartao(plano = 'mensal') {
  const r = await criar(pedido({ idToken: tk(), plano, app: 'prato' }), F).then(corpo);
  assert.equal(r.s, 200, JSON.stringify(r.j));
  return { ...r.j, mpId: db.get('assinaturas/' + r.j.id).mpId };
}

test('Cartão: cria a assinatura no Mercado Pago e manda para o checkout', async () => {
  const c = await assinarCartao();
  assert.match(c.url, /mercadopago\.com\.br\/subscriptions\/checkout/);
  const env = mpFalso.pedidos.find(p => p.caminho === '/preapproval');
  assert.equal(env.corpo.auto_recurring.transaction_amount, 44.9); assert.equal(env.corpo.auto_recurring.frequency, 1);
  assert.equal(db.get('assinaturas/' + c.id).status, 'pendente');
});

test('Cartão: cartão autorizado sozinho ainda não libera; a cobrança aprovada libera 30 dias', async () => {
  const c = await assinarCartao();
  autorizarCartao(c.mpId);
  await receber(avisoWebhook('subscription_preapproval', c.mpId), F);
  assert.equal(db.get('assinaturas/' + c.id).status, 'pendente');
  const cob = cobrarCartao(c.mpId);
  const r = await receber(avisoWebhook('subscription_authorized_payment', cob), F).then(corpo);
  assert.equal(r.j.r, 'aprovado');
  assert.equal(db.get('assinaturas/' + c.id).status, 'ativa');
  assert.equal(db.get('assinaturas/' + c.id).vencimento, diasDepois(HJ, 30));
  assert.equal(acesso().ate, diasDepois(HJ, 30));
  const r2 = await receber(avisoWebhook('subscription_authorized_payment', cob), F).then(corpo);
  assert.equal(r2.j.r, 'repetido');
  assert.equal(db.get('assinaturas/' + c.id).vencimento, diasDepois(HJ, 30));
});

test('Cartão: a consulta do usuário libera mesmo sem o aviso (webhook atrasado)', async () => {
  const c = await assinarCartao();
  autorizarCartao(c.mpId); cobrarCartao(c.mpId);
  const r = await consulta(c.id);
  assert.equal(r.j.status, 'ativa'); assert.equal(r.j.vencimento, diasDepois(HJ, 30));
  assert.ok(r.j.proximaCobranca);
});

test('Cartão: cobrança recusada deixa a assinatura como recusada, sem acesso', async () => {
  const c = await assinarCartao();
  autorizarCartao(c.mpId);
  const cob = cobrarCartao(c.mpId, 'rejected');
  await receber(avisoWebhook('subscription_authorized_payment', cob), F);
  assert.equal(db.get('assinaturas/' + c.id).status, 'recusado');
  assert.equal(acesso().ate, '');
});

test('Cartão: cancelar para as próximas cobranças e mantém o acesso já pago', async () => {
  const c = await assinarCartao();
  autorizarCartao(c.mpId); cobrarCartao(c.mpId); await consulta(c.id);
  const r = await cancelar(pedido({ idToken: tk(), id: c.id, motivo: 'Preço' }), F).then(corpo);
  assert.equal(r.s, 200); assert.equal(r.j.vencimento, diasDepois(HJ, 30));
  assert.equal(mpFalso.pre.get(c.mpId).status, 'cancelled');
  assert.equal(db.get('assinaturas/' + c.id).status, 'cancelada');
  assert.equal(acesso().ate, diasDepois(HJ, 30));
});

test('Cartão e Pix não se misturam: com cartão ativo não gera Pix, com Pix ativo não assina cartão', async () => {
  const c = await assinarCartao(); autorizarCartao(c.mpId); cobrarCartao(c.mpId); await consulta(c.id);
  assert.equal((await pix()).s, 409);
  db.delete('assinaturas/' + c.id);
  const p = await pix(); pagarPix(db.get('assinaturas/' + p.j.id).mpOrder); await consulta(p.j.id);
  assert.equal((await criar(pedido({ idToken: tk(), plano: 'mensal' }), F)).status, 409);
  assert.equal((await pix('prato')).s, 409, 'Pix de outro plano também espera o atual terminar');
});

test('Pix: com CPF cadastrado (privado/{uid}), envia a identificação ao Mercado Pago e nunca devolve o CPF', async () => {
  db.set('privado/' + UID, { cpf: '52998224725', atualizado: new Date().toISOString() });
  const { s, j } = await pix();
  assert.equal(s, 200);
  const env = mpFalso.pedidos.find(p => p.caminho === '/v1/orders');
  assert.deepEqual(env.corpo.payer.identification, { type: 'CPF', number: '52998224725' });
  assert.ok(!JSON.stringify(j).includes('52998224725'), 'o CPF não volta para o navegador');
  assert.ok(!JSON.stringify(db.get('assinaturas/' + j.id)).includes('52998224725'), 'o CPF não é copiado para a assinatura');
});

test('sem CPF (ou com CPF inválido): Pix e cartão são recusados antes de falar com o Mercado Pago', async () => {
  for (const cpf of [null, '11111111111', '52998224700']) {
    if (cpf) db.set('privado/' + UID, { cpf }); else db.delete('privado/' + UID);
    mpFalso.pedidos.length = 0;
    const p = await pix();
    assert.equal(p.s, 400); assert.equal(p.j.cpf, true); assert.match(p.j.erro, /CPF/);
    const c = await criar(pedido({ idToken: tk(), plano: 'mensal', app: 'prato' }), F).then(corpo);
    assert.equal(c.s, 400); assert.equal(c.j.cpf, true);
    assert.equal(mpFalso.pedidos.length, 0, 'nada vai para o Mercado Pago');
    assert.equal(assinaturas().length, 0, 'nenhuma assinatura criada');
  }
});

// dez/2026: o pré-voo (OPTIONS) do navegador não pode quebrar (204 precisa de corpo vazio = null),
// senão o MeuTreino, que chama estas funções de outro endereço, não consegue pagar.
import { test as testeOpt } from 'node:test';
import assertOpt from 'node:assert/strict';
testeOpt('pré-voo OPTIONS responde 204 com CORS em todas as funções chamadas pelo navegador', async () => {
  for (const f of ['mp-assinar', 'mp-pix', 'mp-consultar', 'mp-cancelar', 'acesso-sincronizar']) {
    const m = await import(new URL('../pronto-para-publicar/meuprato/netlify/functions/' + f + '.mjs', import.meta.url));
    const r = await m.default(new Request('https://x/', { method: 'OPTIONS', headers: { origin: 'https://meutreino-br.netlify.app' } }), {});
    assertOpt.equal(r.status, 204, f);
    assertOpt.ok(r.headers.get('access-control-allow-origin'), f);
  }
});

// dez/2026: páginas também no Firebase Hosting (web.app): as funções aceitam esses endereços e o checkout volta pro mesmo site.
testeOpt('aceita os endereços web.app e volta para o site de origem', async () => {
  const lib = await import(new URL('../pronto-para-publicar/meuprato/netlify/lib/pagamentos.mjs', import.meta.url));
  for (const o of ['https://meuprato-app.web.app', 'https://meutreino-br.web.app']) {
    const req = new Request('https://x/', { method: 'OPTIONS', headers: { origin: o } });
    assertOpt.equal(lib.cors(req)['Access-Control-Allow-Origin'], o);
    assertOpt.equal(lib.siteDeVolta(req, 'treino'), o);
  }
  const estranho = new Request('https://x/', { headers: { origin: 'https://golpe.example' } });
  assertOpt.equal(lib.cors(estranho)['Access-Control-Allow-Origin'], 'https://meuprato-app.netlify.app');
  assertOpt.equal(lib.siteDeVolta(estranho, 'treino'), 'https://meutreino-br.netlify.app');
});
