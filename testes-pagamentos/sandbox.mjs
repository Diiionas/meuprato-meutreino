// Teste com o Mercado Pago DE VERDADE, no ambiente de testes (sandbox). Firestore e login continuam simulados.
// Uso:  MP_REAL=1 MP_ACCESS_TOKEN=<token de TESTE> node testes-pagamentos/sandbox.mjs
// Use só as credenciais de teste (Suas integrações › sua aplicação › Credenciais de teste). Nenhum dinheiro de verdade.
process.env.MP_REAL = '1';
process.env.MP_TESTE_NOME = 'APRO'; // no ambiente de testes, "APRO" faz o Pix ser aprovado sozinho
const { db, tokenLogin, fetchSimulado: F, pedido } = await import('./simulador.mjs');
const { gerarPix } = await import('../pronto-para-publicar/meuprato/netlify/functions/mp-pix.mjs');
const { consultar } = await import('../pronto-para-publicar/meuprato/netlify/functions/mp-consultar.mjs');
const { criar } = await import('../pronto-para-publicar/meuprato/netlify/functions/mp-assinar.mjs');
const { mp } = await import('../pronto-para-publicar/meuprato/netlify/lib/pagamentos.mjs');

if (!process.env.MP_ACCESS_TOKEN) { console.error('Falta MP_ACCESS_TOKEN (de teste).'); process.exit(1); }
const UID = 'sandbox' + Date.now().toString(36), EMAIL = process.env.MP_EMAIL_TESTE || 'test_payer@example.com';
db.set('config/vendas', { gateway: 'mercadopago', pix: true });
// CPF obrigatório para pagar (dez/2026): CPF de teste válido nas duas contas
for (const u of [UID, UID + 'c']) db.set('privado/' + u, { cpf: '52998224725', atualizado: new Date().toISOString() });
db.set('planos/teste', { nome: 'Plano de teste', preco: 1.5, periodo: 'mensal', apps: ['prato', 'treino'], ativo: true });
const tk = () => tokenLogin(UID, EMAIL);

console.log('1) Pix: gerando QR Code no Mercado Pago (sandbox)…');
const r = await gerarPix(pedido({ idToken: tk(), plano: 'teste', app: 'prato' }), F);
const j = await r.json();
if (r.status !== 200) { console.error('   falhou:', r.status, j); process.exit(1); }
console.log('   ok: order', db.get('assinaturas/' + j.id).mpOrder, '· copia e cola começa com', j.codigo.slice(0, 20) + '…', '· imagem:', j.img ? 'sim' : 'não');
let st = 'pendente';
for (let i = 0; i < 48 && st === 'pendente'; i++) {
  await new Promise(s => setTimeout(s, 5000));
  st = (await (await consultar(pedido({ idToken: tk(), id: j.id }), F)).json()).status;
  console.log('   consulta', i + 1, '→', st);
}
console.log(st === 'ativa' ? '   PIX OK: pagamento aprovado e acesso liberado até ' + db.get('assinaturas/' + j.id).vencimento : '   PIX: não aprovou em 4 minutos (status ' + st + ')');

console.log('2) Cartão: criando a assinatura no Mercado Pago (sandbox)…');
const c = await criar(pedido({ idToken: tokenLogin(UID + 'c', EMAIL), plano: 'teste', app: 'prato' }), F); // outra conta: o Pix aprovado acima bloquearia o cartão
const cj = await c.json();
if (c.status !== 200) { console.error('   falhou:', c.status, cj); process.exit(1); }
const pre = await mp('/preapproval/' + db.get('assinaturas/' + cj.id).mpId, 'GET', null, F);
console.log('   CARTÃO OK: assinatura', pre.id, 'status', pre.status, '· valor', pre.auto_recurring && pre.auto_recurring.transaction_amount);
console.log('   Para concluir o pagamento com cartão de teste, abra este link logado como comprador de teste:');
console.log('  ', cj.url);
