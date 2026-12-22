// Testes dos cupons de colaboradores (dez/2026), com Firestore, login e Mercado Pago simulados.
// Rodar: node --test testes-pagamentos/
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db, mpFalso, tokenLogin, fetchSimulado as F, pedido, avisoWebhook, pagarPix, devolverPix, autorizarCartao, cobrarCartao } from './simulador.mjs';
import { gerarPix } from '../pronto-para-publicar/meuprato/netlify/functions/mp-pix.mjs';
import { criar } from '../pronto-para-publicar/meuprato/netlify/functions/mp-assinar.mjs';
import { receber } from '../pronto-para-publicar/meuprato/netlify/functions/mp-webhook.mjs';
import { validarCupom } from '../pronto-para-publicar/meuprato/netlify/functions/cupom-validar.mjs';
import { painelColaborador } from '../pronto-para-publicar/meuprato/netlify/functions/colaborador-painel.mjs';

const CLI = 'clienteTeste123', COL = 'colaboradorAna1';
const tk = (uid = CLI) => tokenLogin(uid, uid + '@exemplo.com');
const corpo = async r => ({ s: r.status, j: await r.json() });
const pix = (extra = {}, uid = CLI) => gerarPix(pedido({ idToken: tk(uid), plano: 'combo_mensal', app: 'prato', ...extra }), F).then(corpo);
const cartao = (extra = {}) => criar(pedido({ idToken: tk(), plano: 'combo_mensal', app: 'prato', ...extra }), F).then(corpo);
const comissao = () => db.get('comissoes/' + CLI);

beforeEach(() => {
  db.clear(); mpFalso.orders.clear(); mpFalso.pre.clear(); mpFalso.cobr.clear(); mpFalso.chaves.clear(); mpFalso.pedidos.length = 0;
  db.set('config/vendas', { gateway: 'mercadopago', pix: true, diasTeste: 0, bloquear: false, promo: { plano: 'combo_mensal', preco: 19.9, meses: 1, vagas: 10 } });
  db.set('planos/combo_mensal', { nome: 'MeuPrato + MeuTreino', preco: 59.9, periodo: 'mensal', meses: 1, apps: ['prato', 'treino'], ativo: true });
  db.set('planos/prato_anual', { nome: 'MeuPrato', preco: 379, periodo: 'anual', meses: 12, apps: ['prato'], ativo: true });
  for (const u of [CLI, COL]) db.set('privado/' + u, { cpf: '52998224725' });
  db.set('cupons/ANA10', { colaborador: 'Ana', colaboradorUid: COL, ativo: true, desconto: 10, comissao: 20, criado: '2026-12-17' });
});

test('cupom: Pix sai com 10% de desconto e a comissão só nasce quando o Mercado Pago confirma', async () => {
  const r = await pix({ cupom: 'ana10' });
  assert.equal(r.s, 200); assert.equal(r.j.valor, 53.91);
  const a = db.get('assinaturas/' + r.j.id);
  assert.equal(a.cupom, 'ANA10'); assert.equal(a.cupomColaborador, COL);
  assert.equal(comissao(), undefined, 'sem pagamento confirmado, sem comissão');
  pagarPix(a.mpOrder);
  await receber(avisoWebhook('order', a.mpOrder), F);
  await receber(avisoWebhook('order', a.mpOrder), F); // aviso repetido
  const c = comissao();
  assert.equal(c.status, 'a_pagar'); assert.equal(c.valorPago, 53.91); assert.equal(c.valor, 10.78); assert.equal(c.colaboradorUid, COL);
  assert.equal([...db.keys()].filter(k => k.startsWith('comissoes/')).length, 1);
});

test('cupom: Pix devolvido cancela a comissão', async () => {
  const r = await pix({ cupom: 'ANA10' }), a = db.get('assinaturas/' + r.j.id);
  pagarPix(a.mpOrder); await receber(avisoWebhook('order', a.mpOrder), F);
  devolverPix(a.mpOrder); await receber(avisoWebhook('order', a.mpOrder), F);
  assert.equal(comissao().status, 'estornada');
});

test('cupom: estorno depois de a comissão já ter sido paga fica marcado para o admin resolver', async () => {
  const r = await pix({ cupom: 'ANA10' }), a = db.get('assinaturas/' + r.j.id);
  pagarPix(a.mpOrder); await receber(avisoWebhook('order', a.mpOrder), F);
  db.set('comissoes/' + CLI, { ...comissao(), status: 'paga' });
  devolverPix(a.mpOrder); await receber(avisoWebhook('order', a.mpOrder), F);
  assert.equal(comissao().status, 'estornada_apos_pagar');
});

test('cupom: cartão tem desconto só no 1º período; comissão sobre o valor pago; estorno cancela', async () => {
  const r = await cartao({ cupom: 'ANA10' });
  assert.equal(r.s, 200);
  const a = db.get('assinaturas/' + r.j.id);
  assert.equal(a.valor, 53.91);
  autorizarCartao(a.mpId);
  const cob = cobrarCartao(a.mpId);
  await receber(avisoWebhook('subscription_authorized_payment', cob), F);
  assert.equal(comissao().valor, 10.78);
  assert.equal(db.get('assinaturas/' + r.j.id).valor, 59.9, 'próximas cobranças pelo preço normal');
  // renovação: não gera outra comissão
  const renov = cobrarCartao(a.mpId);
  await receber(avisoWebhook('subscription_authorized_payment', renov), F);
  assert.equal([...db.keys()].filter(k => k.startsWith('comissoes/')).length, 1);
  // estorno só da renovação: a comissão da 1ª compra continua
  mpFalso.cobr.get(renov).payment.status = 'refunded';
  await receber(avisoWebhook('subscription_authorized_payment', renov), F);
  assert.equal(comissao().status, 'a_pagar');
  // estorno da 1ª cobrança
  mpFalso.cobr.get(cob).payment.status = 'refunded';
  await receber(avisoWebhook('subscription_authorized_payment', cob), F);
  assert.equal(comissao().status, 'estornada');
});

test('cupom: não acumula com a oferta de lançamento (vale o mais barato) e não gera comissão nesse caso', async () => {
  const r = await pix({ cupom: 'ANA10', promo: true });
  assert.equal(r.j.valor, 19.9);
  assert.equal(db.get('assinaturas/' + r.j.id).cupom, '');
  assert.equal(db.get('assinaturas/' + r.j.id).promo, true);
});

test('cupom: desativado, inexistente, próprio código e 2ª compra são recusados', async () => {
  db.set('cupons/OFF', { colaboradorUid: COL, ativo: false });
  assert.equal((await pix({ cupom: 'OFF' })).s, 400);
  assert.equal((await pix({ cupom: 'NAOEXISTE' })).s, 400);
  assert.equal((await pix({ cupom: 'ANA10' }, COL)).j.erro, 'Você não pode usar o seu próprio cupom.');
  db.set('assinaturas/antiga', { uid: CLI, gateway: 'mercadopago', status: 'cancelada', ultimoPagamento: '2026-01-10', simulada: false });
  assert.equal((await pix({ cupom: 'ANA10' })).j.erro, 'O cupom vale só para a primeira compra.');
});

test('cupom-validar mostra os preços com desconto', async () => {
  const r = await validarCupom(pedido({ idToken: tk(), cupom: ' ana10 ', planos: ['combo_mensal', 'prato_anual', 'nao_existe'] }), F).then(corpo);
  assert.deepEqual(r.j, { ok: true, codigo: 'ANA10', desconto: 10, precos: { combo_mensal: 53.91, prato_anual: 341.1 } });
  const x = await validarCupom(pedido({ idToken: tk(), cupom: 'XYZ' }), F).then(corpo);
  assert.equal(x.j.ok, false);
});

test('painel do colaborador: só somas e contagens, nenhum dado de cliente', async () => {
  const r = await pix({ cupom: 'ANA10' }), a = db.get('assinaturas/' + r.j.id);
  pagarPix(a.mpOrder); await receber(avisoWebhook('order', a.mpOrder), F);
  const p = await painelColaborador(pedido({ idToken: tk(COL) }), F).then(corpo);
  assert.deepEqual(p.j, { colaborador: true, cupons: [{ codigo: 'ANA10', ativo: true, desconto: 10, comissao: 20 }], vendas: 1, aReceber: 10.78, recebido: 0, estornadas: 0 });
  assert.ok(!JSON.stringify(p.j).includes(CLI));
  const n = await painelColaborador(pedido({ idToken: tk() }), F).then(corpo);
  assert.deepEqual(n.j, { colaborador: false });
});
