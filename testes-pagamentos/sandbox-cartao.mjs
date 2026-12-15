// Cartão no Mercado Pago DE VERDADE (sandbox): cria a assinatura pela função mp-assinar e faz o papel do checkout,
// ligando o cartão de teste oficial (titular APRO) à assinatura. Depois confere a cobrança pela função mp-consultar.
// Uso: MP_REAL=1 MP_ACCESS_TOKEN=<token de TESTE> MP_CARD_TOKEN=<token do cartão de teste> node testes-pagamentos/sandbox-cartao.mjs
process.env.MP_REAL = '1';
const { db, tokenLogin, fetchSimulado: F, pedido } = await import('./simulador.mjs');
const { criar } = await import('../pronto-para-publicar/meuprato/netlify/functions/mp-assinar.mjs');
const { consultar } = await import('../pronto-para-publicar/meuprato/netlify/functions/mp-consultar.mjs');
const { cancelar } = await import('../pronto-para-publicar/meuprato/netlify/functions/mp-cancelar.mjs');
const { mp } = await import('../pronto-para-publicar/meuprato/netlify/lib/pagamentos.mjs');

const UID = 'cartao' + Date.now().toString(36), EMAIL = process.env.MP_EMAIL_TESTE || 'test_user_br@testuser.com';
db.set('config/vendas', { gateway: 'mercadopago' });
// CPF obrigatório para pagar (dez/2026): CPF de teste válido
db.set('privado/' + UID, { cpf: '52998224725', atualizado: new Date().toISOString() });
db.set('planos/teste', { nome: 'Plano de teste', preco: 5, periodo: 'mensal', apps: ['prato', 'treino'], ativo: true });
const tk = () => tokenLogin(UID, EMAIL);

const r = await criar(pedido({ idToken: tk(), plano: 'teste', app: 'prato' }), F), j = await r.json();
if (r.status !== 200) { console.error('mp-assinar falhou', r.status, j); process.exit(1); }
console.log('1) mp-assinar criou a assinatura no Mercado Pago:', db.get('assinaturas/' + j.id).mpId, '· link do checkout ok:', /^https:\/\/www\.mercadopago\.com\.br\//.test(j.url));
// Só o comprador autoriza pelo checkout. Para testar a cobrança sem login, cria uma assinatura equivalente
// já com o cartão de teste (o Mercado Pago aceita isso pela API) e liga ao mesmo registro do app.
const ant = db.get('assinaturas/' + j.id);
await mp('/preapproval/' + ant.mpId, 'PUT', { status: 'cancelled' }, F);
const pre = await mp('/preapproval', 'POST', { reason: 'Plano de teste', external_reference: j.id, payer_email: EMAIL, card_token_id: process.env.MP_CARD_TOKEN, status: 'authorized',
  auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: 5, currency_id: 'BRL' }, back_url: 'https://meuprato-app.netlify.app/#perfil' }, F);
db.set('assinaturas/' + j.id, { ...ant, mpId: pre.id, url: '' });
const mpId = pre.id;
console.log('2) assinatura com cartão de teste:', mpId, '· status no Mercado Pago:', pre.status);
let st = '';
for (let i = 0; i < 36 && st !== 'ativa'; i++) {
  await new Promise(s => setTimeout(s, 5000));
  const c = await (await consultar(pedido({ idToken: tk(), id: j.id }), F)).json();
  st = c.status; if (i % 4 === 0 || st === 'ativa') console.log('   consulta', i + 1, '→', JSON.stringify(c));
}
console.log(st === 'ativa' ? '3) CARTÃO OK: cobrança aprovada, acesso até ' + db.get('assinaturas/' + j.id).vencimento + ' · acesso/{uid}: ' + JSON.stringify(db.get('acesso/' + UID)) : '3) cobrança não chegou em 3 minutos (status ' + st + ')');
const cc = await (await cancelar(pedido({ idToken: tk(), id: j.id, motivo: 'teste' }), F)).json();
console.log('4) cancelamento:', JSON.stringify(cc), '· no Mercado Pago:', (await mp('/preapproval/' + mpId, 'GET', null, F)).status);
