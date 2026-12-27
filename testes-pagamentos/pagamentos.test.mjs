// Testes do Pix e do cartão de ponta a ponta, com Firestore, login e Mercado Pago simulados.
// Rodar: node --test testes-pagamentos/
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db, mpFalso, tokenLogin, fetchSimulado as F, pedido, avisoWebhook, pagarPix, expirarPix, devolverPix, autorizarCartao, cobrarCartao } from './simulador.mjs';
import { hojeBR, diasDepois, mp, TOLERANCIA_CARTAO as TOL } from '../pronto-para-publicar/meuprato/netlify/lib/pagamentos.mjs';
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
  assert.equal('notification_url' in env.corpo, false, 'a API de Orders recusa notification_url');
  assert.equal(acesso().ate, undefined, 'gerar o Pix não libera nada');
});

test('Mercado Pago: o motivo da recusa da API de Orders aparece no erro', async () => {
  const f = async () => new Response(JSON.stringify({ errors: [{ code: 'unsupported_properties', message: 'x', details: ['campo_x'] }] }), { status: 400 });
  await assert.rejects(mp('/v1/orders', 'POST', {}, f), /Mercado Pago 400 unsupported_properties campo_x/);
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
  assert.equal(db.get('assinaturas/' + c.id).vencimento, diasDepois(HJ, 30 + TOL));
  assert.equal(acesso().ate, diasDepois(HJ, 30 + TOL));
  const r2 = await receber(avisoWebhook('subscription_authorized_payment', cob), F).then(corpo);
  assert.equal(r2.j.r, 'repetido');
  assert.equal(db.get('assinaturas/' + c.id).vencimento, diasDepois(HJ, 30 + TOL));
});

test('Cartão: a consulta do usuário libera mesmo sem o aviso (webhook atrasado)', async () => {
  const c = await assinarCartao();
  autorizarCartao(c.mpId); cobrarCartao(c.mpId);
  const r = await consulta(c.id);
  assert.equal(r.j.status, 'ativa'); assert.equal(r.j.vencimento, diasDepois(HJ, 30 + TOL));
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
  assert.equal(r.s, 200); assert.equal(r.j.vencimento, diasDepois(HJ, 30 + TOL));
  assert.equal(mpFalso.pre.get(c.mpId).status, 'cancelled');
  assert.equal(db.get('assinaturas/' + c.id).status, 'cancelada');
  assert.equal(acesso().ate, diasDepois(HJ, 30 + TOL));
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

/* ============ Planos de 3 e 6 meses e oferta de lançamento com vagas (dez/2026) ============ */
import { consultarPromo } from '../pronto-para-publicar/meuprato/netlify/functions/mp-promo.mjs';
import { mesesPlano, diasPlano } from '../pronto-para-publicar/meuprato/netlify/lib/pagamentos.mjs';

const comVagas = (vagas = 10) => db.set('config/vendas', { gateway: 'mercadopago', pix: true, diasTeste: 0, bloquear: false, promo: { plano: 'mensal', preco: 19.9, meses: 1, vagas } });
// simula outra pessoa que já pagou a oferta
const promoPagaDeOutro = n => { for (let i = 0; i < n; i++) db.set('assinaturas/outra' + i, { uid: 'outra' + i, plano: 'mensal', promo: true, status: 'ativa', vencimento: diasDepois(HJ, 20), ultimoPagamento: HJ, simulada: false }); };
const vagas = () => consultarPromo(new Request('https://x/', { method: 'GET' }), F).then(corpo);

test('períodos: 1, 3, 6 e 12 meses dão 30, 91, 182 e 365 dias; planos antigos seguem o campo periodo', () => {
  assert.deepEqual([1, 3, 6, 12].map(m => diasPlano({ meses: m })), [30, 91, 182, 365]);
  assert.equal(mesesPlano({ periodo: 'anual' }), 12); assert.equal(mesesPlano({ periodo: 'mensal' }), 1); assert.equal(mesesPlano({}), 1);
});

test('Pix: plano trimestral libera 91 dias e o Mercado Pago recebe a descrição de 3 meses', async () => {
  db.set('planos/combo_trimestral', { nome: 'Combo', preco: 79.9, meses: 3, periodo: 'trimestral', apps: ['prato', 'treino'], ativo: true });
  const { j } = await pix('combo_trimestral');
  assert.equal(j.valor, 79.9);
  assert.match(mpFalso.pedidos.find(p => p.caminho === '/v1/orders').corpo.description, /3 meses/);
  pagarPix(db.get('assinaturas/' + j.id).mpOrder);
  assert.equal((await consulta(j.id)).j.vencimento, diasDepois(HJ, 91));
});

test('Cartão: plano semestral cobra a cada 6 meses', async () => {
  db.set('planos/combo_semestral', { nome: 'Combo', preco: 143.9, meses: 6, periodo: 'semestral', apps: ['prato', 'treino'], ativo: true });
  const r = await criar(pedido({ idToken: tk(), plano: 'combo_semestral', app: 'prato' }), F).then(corpo);
  assert.equal(r.s, 200);
  const env = mpFalso.pedidos.find(p => p.caminho === '/preapproval');
  assert.equal(env.corpo.auto_recurring.frequency, 6); assert.equal(env.corpo.auto_recurring.transaction_amount, 143.9);
});

test('oferta com vagas: vale para quem paga enquanto houver vaga, mesmo com a conta antiga', async () => {
  comVagas(10); db.set('contas/' + UID, { testeIni: '2026-01-01' }); // conta criada há meses: a regra antiga recusaria
  promoPagaDeOutro(9);
  assert.equal((await vagas()).j.restantes, 1);
  const a = await pix('mensal', { promo: true });
  assert.equal(a.j.valor, 19.9, 'a 10ª pessoa ainda tem a oferta');
  pagarPix(db.get('assinaturas/' + a.j.id).mpOrder); await consulta(a.j.id);
  assert.deepEqual((await vagas()).j, { ativa: false, plano: 'mensal', preco: 19.9, meses: 1, vagas: 10, restantes: 0 });
});

test('oferta com vagas: esgotada, cobra o preço cheio', async () => {
  comVagas(10); promoPagaDeOutro(10);
  const a = await pix('mensal', { promo: true });
  assert.equal(a.j.valor, 44.9);
  db.clear(); comVagas(10); promoPagaDeOutro(10);
  db.set('planos/mensal', { nome: 'Combo mensal', preco: 44.9, periodo: 'mensal', apps: ['prato', 'treino'], ativo: true });
  db.set('privado/' + UID, { cpf: '52998224725' });
  const c = await criar(pedido({ idToken: tk(), plano: 'mensal', promo: true, app: 'prato' }), F).then(corpo);
  assert.equal(db.get('assinaturas/' + c.j.id).valor, 44.9, 'no cartão também');
});

test('oferta com vagas: Pix abandonado não gasta vaga nem tira o direito da pessoa', async () => {
  comVagas(10);
  const a = await pix('mensal', { promo: true });
  expirarPix(db.get('assinaturas/' + a.j.id).mpOrder); await consulta(a.j.id);
  assert.equal((await vagas()).j.restantes, 10);
  const b = await pix('mensal', { promo: true });
  assert.equal(b.j.valor, 19.9);
});

test('oferta com vagas: só no plano da oferta e só uma vez por pessoa', async () => {
  comVagas(10);
  const outro = await pix('prato', { promo: true });
  assert.equal(outro.j.valor, 29.9, 'pedir a oferta em outro plano cobra o preço normal');
  db.clear(); comVagas(10);
  db.set('planos/mensal', { nome: 'Combo mensal', preco: 44.9, periodo: 'mensal', apps: ['prato', 'treino'], ativo: true });
  db.set('privado/' + UID, { cpf: '52998224725' });
  const a = await pix('mensal', { promo: true });
  pagarPix(db.get('assinaturas/' + a.j.id).mpOrder); await consulta(a.j.id);
  const b = await pix('mensal', { promo: true });
  assert.equal(b.j.valor, 44.9, 'a renovação já sai pelo preço cheio');
});

test('cartão com oferta: depois do 1º mês o Mercado Pago passa a cobrar o preço cheio', async () => {
  comVagas(10);
  const c = await criar(pedido({ idToken: tk(), plano: 'mensal', promo: true, app: 'prato' }), F).then(corpo);
  assert.equal(db.get('assinaturas/' + c.j.id).valor, 19.9);
  const a = db.get('assinaturas/' + c.j.id);
  autorizarCartao(a.mpId);
  await receber(avisoWebhook('subscription_authorized_payment', cobrarCartao(a.mpId)), F);
  assert.equal(db.get('assinaturas/' + c.j.id).valor, 44.9);
  const put = mpFalso.pedidos.filter(p => p.caminho === '/preapproval/' + a.mpId && p.m === 'PUT').pop();
  assert.equal(put.corpo.auto_recurring.transaction_amount, 44.9);
});

/* ======================= Correções de 22/12/2026 ======================= */
const soTreino = () => db.set('planos/treino', { nome: 'MeuTreino mensal', preco: 29.9, periodo: 'mensal', apps: ['treino'], ativo: true });
const cartaoNovo = async (plano, app = 'prato') => {
  const c = await criar(pedido({ idToken: tk(), plano, app }), F).then(corpo);
  assert.equal(c.s, 200, JSON.stringify(c.j));
  const mpId = db.get('assinaturas/' + c.j.id).mpId; autorizarCartao(mpId);
  return { id: c.j.id, mpId };
};
const cobrar = async mpId => { const id = cobrarCartao(mpId); await receber(avisoWebhook('subscription_authorized_payment', id), F); return mpFalso.cobr.get(id); };

test('segundo app: com o MeuPrato ativo, compra o MeuTreino por Pix e por cartão, e os dois ficam liberados', async () => {
  soTreino();
  const a = await pix('prato'); pagarPix(db.get('assinaturas/' + a.j.id).mpOrder); await consulta(a.j.id);
  const c = await criar(pedido({ idToken: tk(), plano: 'treino', app: 'treino' }), F).then(corpo);
  assert.equal(c.s, 200, 'cartão');
  const b = await pix('treino', { app: 'treino' });
  assert.equal(b.s, 200, 'Pix');
  pagarPix(db.get('assinaturas/' + b.j.id).mpOrder); await consulta(b.j.id);
  assert.deepEqual(acesso().apps, { prato: diasDepois(HJ, 30), treino: diasDepois(HJ, 30) });
});

test('nunca paga duas vezes pelo mesmo app: Combo com um app ativo e app avulso com Combo ativo são recusados', async () => {
  soTreino();
  const a = await pix('prato'); pagarPix(db.get('assinaturas/' + a.j.id).mpOrder); await consulta(a.j.id);
  const b = await pix('mensal'); assert.equal(b.s, 409); assert.match(b.j.erro, /espere o plano atual terminar/);
  db.delete('assinaturas/' + a.j.id);
  const c = await pix('mensal'); pagarPix(db.get('assinaturas/' + c.j.id).mpOrder); await consulta(c.j.id);
  assert.equal((await pix('treino', { app: 'treino' })).s, 409);
  assert.equal((await criar(pedido({ idToken: tk(), plano: 'prato', app: 'prato' }), F)).status, 409);
});

for (const st of ['refunded', 'charged_back']) test('Cartão: cobrança devolvida (' + st + ') retira só aquele período, uma única vez', async () => {
  const { id, mpId } = await cartaoNovo('prato');
  await cobrar(mpId); const c2 = await cobrar(mpId);
  assert.equal(db.get('assinaturas/' + id).vencimento, diasDepois(HJ, 60 + TOL));
  c2.payment.status = st;
  for (let i = 0; i < 3; i++) { await receber(avisoWebhook('payment', String(c2.payment.id)), F); await receber(avisoWebhook('subscription_authorized_payment', c2.id), F); await consulta(id); }
  assert.equal(db.get('assinaturas/' + id).vencimento, diasDepois(HJ, 30 + TOL));
  assert.equal(db.get('pagamentos/mp' + c2.id).status, 'estornado');
  assert.equal(acesso().ate, diasDepois(HJ, 30 + TOL));
});

test('Cartão: devolver a única cobrança encerra o acesso; aviso de pagamento comum não muda nada', async () => {
  const { id, mpId } = await cartaoNovo('prato'), c = await cobrar(mpId);
  assert.equal((await receber(avisoWebhook('payment', String(c.payment.id)), F).then(corpo)).j.r, 'ignorado');
  assert.equal(acesso().ate, diasDepois(HJ, 30 + TOL));
  c.payment.status = 'refunded'; await consulta(id);
  assert.equal(acesso().ate, '');
});

test('oferta com vagas: quem está pagando segura a vaga; vencido o prazo, ela volta', async () => {
  comVagas(10); promoPagaDeOutro(9);
  db.set('assinaturas/reserva', { uid: 'outra99', plano: 'mensal', promo: true, tipo: 'pix', status: 'pendente', simulada: false, pixExpira: new Date(Date.now() + 10 * 60e3).toISOString() });
  assert.equal((await pix('mensal', { promo: true })).j.valor, 44.9);
  db.get('assinaturas/reserva').pixExpira = new Date(Date.now() - 1000).toISOString();
  for (const k of [...db.keys()]) if (k.startsWith('assinaturas/px')) db.delete(k);
  assert.equal((await pix('mensal', { promo: true })).j.valor, 19.9);
});

test('oferta com vagas: mais de 50 tentativas abandonadas não escondem quem já pagou', async () => {
  comVagas(10);
  for (let i = 0; i < 80; i++) db.set('assinaturas/ab' + i, { uid: 'ab' + i, plano: 'mensal', promo: true, tipo: 'pix', status: 'cancelada', simulada: false });
  promoPagaDeOutro(10);
  assert.equal((await vagas()).j.restantes, 0);
});

/* ======================= Auditoria de 24/12/2026 ======================= */
// f que falha uma vez quando a condição bate (queda no meio do caminho)
const falhaUmaVez = cond => { let ja = false; return async (url, init) => { if (!ja && cond(String(url), init || {})) { ja = true; return new Response('{}', { status: 400 }); } return F(url, init); }; };

test('Cartão: se a liberação falhar no meio, o aviso repetido termina o trabalho (nunca paga sem acesso)', async () => {
  const { id, mpId } = await cartaoNovo('prato'), cob = cobrarCartao(mpId);
  const f = falhaUmaVez((u, i) => i.method === 'PATCH' && u.includes('/assinaturas/' + id) && /ultimoPagamento/.test(u));
  assert.equal((await receber(avisoWebhook('subscription_authorized_payment', cob), f)).status, 500);
  assert.equal(db.get('assinaturas/' + id).vencimento, null);
  assert.equal((await receber(avisoWebhook('subscription_authorized_payment', cob), F).then(corpo)).j.r, 'aprovado');
  assert.equal(db.get('assinaturas/' + id).vencimento, diasDepois(HJ, 30 + TOL)); assert.equal(acesso().ate, diasDepois(HJ, 30 + TOL));
  assert.equal((await receber(avisoWebhook('subscription_authorized_payment', cob), F).then(corpo)).j.r, 'repetido');
  assert.equal(db.get('assinaturas/' + id).vencimento, diasDepois(HJ, 30 + TOL));
});

test('Cartão: trava antiga (sem o campo aplicado) continua valendo como já aplicada', async () => {
  const { id, mpId } = await cartaoNovo('prato'), cob = cobrarCartao(mpId);
  db.set('mp_concessoes/mp' + cob, { assinatura: id, uid: UID });
  assert.equal((await receber(avisoWebhook('subscription_authorized_payment', cob), F).then(corpo)).j.r, 'repetido');
});

test('oferta no cartão: se a volta ao preço normal falhar, o acesso já está liberado e o próximo aviso corrige o preço', async () => {
  comVagas(10);
  const c = await criar(pedido({ idToken: tk(), plano: 'mensal', promo: true, app: 'prato' }), F).then(corpo), mpId = db.get('assinaturas/' + c.j.id).mpId;
  autorizarCartao(mpId); const cob = cobrarCartao(mpId);
  const f = falhaUmaVez((u, i) => i.method === 'PUT' && u.includes('/preapproval/'));
  assert.equal((await receber(avisoWebhook('subscription_authorized_payment', cob), f)).status, 500);
  assert.equal(acesso().ate, diasDepois(HJ, 30 + TOL)); assert.equal(db.get('assinaturas/' + c.j.id).valor, 19.9);
  await receber(avisoWebhook('subscription_authorized_payment', cob), F);
  assert.equal(db.get('assinaturas/' + c.j.id).valor, 44.9); assert.equal(mpFalso.pre.get(mpId).auto_recurring.transaction_amount, 44.9);
});

test('pagou com Pix: o checkout de cartão aberto do mesmo app é cancelado; o de outro app continua', async () => {
  soTreino();
  const c = await criar(pedido({ idToken: tk(), plano: 'prato', app: 'prato' }), F).then(corpo), t = await criar(pedido({ idToken: tk(), plano: 'treino', app: 'treino' }), F).then(corpo);
  const p = await pix('prato'); pagarPix(db.get('assinaturas/' + p.j.id).mpOrder); await consulta(p.j.id);
  assert.equal(mpFalso.pre.get(db.get('assinaturas/' + c.j.id).mpId).status, 'cancelled'); assert.equal(db.get('assinaturas/' + c.j.id).status, 'cancelada');
  assert.equal(mpFalso.pre.get(db.get('assinaturas/' + t.j.id).mpId).status, 'pending');
  assert.equal(acesso().ate, diasDepois(HJ, 30));
});

test('checkout e Pix abertos no preço cheio não são reaproveitados quando a pessoa escolhe a oferta', async () => {
  comVagas(10);
  const a = await criar(pedido({ idToken: tk(), plano: 'mensal', app: 'prato' }), F).then(corpo), b = await criar(pedido({ idToken: tk(), plano: 'mensal', promo: true, app: 'prato' }), F).then(corpo);
  assert.notEqual(a.j.url, b.j.url); assert.equal(mpFalso.pre.get(db.get('assinaturas/' + b.j.id).mpId).auto_recurring.transaction_amount, 19.9);
  assert.equal((await pix('mensal')).j.valor, 44.9); assert.equal((await pix('mensal', { promo: true })).j.valor, 19.9);
});

test('Cartão: cancelada só no app ainda é cancelada no Mercado Pago', async () => {
  const { id, mpId } = await cartaoNovo('prato'); await cobrar(mpId);
  db.set('assinaturas/' + id, { ...db.get('assinaturas/' + id), status: 'cancelada', mpStatus: 'authorized' });
  assert.equal((await cancelar(pedido({ idToken: tk(), id }), F)).status, 200);
  assert.equal(mpFalso.pre.get(mpId).status, 'cancelled');
});

test('Cartão: o nome enviado ao Mercado Pago cabe no limite de 60 letras', async () => {
  db.set('planos/longo', { nome: 'N'.repeat(90), preco: 10, periodo: 'mensal', apps: ['prato'], ativo: true });
  await criar(pedido({ idToken: tk(), plano: 'longo', app: 'prato' }), F);
  assert.equal(mpFalso.pedidos.find(p => p.caminho === '/preapproval').corpo.reason.length, 60);
});

/* ======================= Tolerância do cartão (26/12/2026) ======================= */
test('Cartão: em mês de 31 dias, quem está em dia não fica bloqueado no dia da cobrança', async () => {
  const { id, mpId } = await cartaoNovo('prato'); await cobrar(mpId);
  // 31 dias depois da 1ª cobrança, antes de a 2ª ser confirmada
  const v = diasDepois(diasDepois(HJ, -31), 30 + TOL);
  db.set('assinaturas/' + id, { ...db.get('assinaturas/' + id), vencimento: v });
  await consulta(id);
  assert.equal(db.get('assinaturas/' + id).status, 'ativa'); assert.equal(acesso().ate, v); assert.ok(v >= HJ);
});

test('Cartão: a tolerância não se acumula nas renovações', async () => {
  const { id, mpId } = await cartaoNovo('prato'); await cobrar(mpId);
  for (const passados of [31, 30, 31]) {
    db.set('assinaturas/' + id, { ...db.get('assinaturas/' + id), vencimento: diasDepois(HJ, 30 + TOL - passados) });
    await cobrar(mpId);
    assert.equal(db.get('assinaturas/' + id).vencimento, diasDepois(HJ, 30 + TOL));
  }
});

test('Cartão: passada a tolerância sem pagamento, o acesso termina', async () => {
  const { id, mpId } = await cartaoNovo('prato'); await cobrar(mpId);
  db.set('assinaturas/' + id, { ...db.get('assinaturas/' + id), vencimento: diasDepois(HJ, -1) });
  await consulta(id);
  assert.equal(acesso().ate, '');
});

test('Cartão: estorno da cobrança nova, feita durante a tolerância, encerra o acesso na hora', async () => {
  const { id, mpId } = await cartaoNovo('prato'); await cobrar(mpId);
  db.set('assinaturas/' + id, { ...db.get('assinaturas/' + id), vencimento: diasDepois(HJ, TOL - 1) }); // 31 dias depois
  const c2 = await cobrar(mpId);
  c2.payment.status = 'refunded'; await consulta(id);
  assert.equal(acesso().ate, '');
});

test('Pix não ganha tolerância: não renova sozinho', async () => {
  const { j } = await pix(); pagarPix(db.get('assinaturas/' + j.id).mpOrder);
  assert.equal((await consulta(j.id)).j.vencimento, diasDepois(HJ, 30));
});

/* ======================= ABERTURA DAS VENDAS ======================= */
const abrirEm = d => db.set('config/vendas', { ...db.get('config/vendas'), abreEm: d });
test('Vendas pausadas: antes da abertura, cartão e Pix são recusados sem falar com o Mercado Pago', async () => {
  abrirEm(diasDepois(HJ, 1));
  const c = await criar(pedido({ idToken: tk(), plano: 'mensal', app: 'prato' }), F).then(corpo), p = await pix();
  for (const r of [c, p]) { assert.equal(r.s, 403); assert.equal(r.j.pausadas, true); assert.match(r.j.erro, /^As assinaturas abrem em \d+ de [a-zç]+\.$/); }
  assert.equal(mpFalso.pedidos.length, 0); assert.equal(assinaturas().length, 0);
});
test('Vendas pausadas: no dia da abertura, ou sem data, tudo volta a funcionar', async () => {
  for (const d of [HJ, '', diasDepois(HJ, -5)]) {
    abrirEm(d);
    assert.equal((await pix()).s, 200);
    assert.equal((await criar(pedido({ idToken: tk(), plano: 'mensal', app: 'prato' }), F)).status, 200);
  }
});
test('Vendas pausadas: Pix já gerado ainda libera o acesso, e quem está em dia pode renovar', async () => {
  const { j } = await pix();
  abrirEm(diasDepois(HJ, 3));
  pagarPix(db.get('assinaturas/' + j.id).mpOrder);
  assert.equal((await consulta(j.id)).j.status, 'ativa');
  assert.equal((await pix('mensal')).s, 200, 'renova o mesmo plano');
  assert.notEqual((await pix('anual')).s, 200, 'outro plano não');
});
