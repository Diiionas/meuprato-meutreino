// Calorias por foto, com login, Firestore e IA simulados. Rodar: node --test testes-pagamentos/foto-prato.test.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db, tokenLogin, fetchSimulado, pedido } from './simulador.mjs';
import { fotoPrato, limparItens } from '../pronto-para-publicar/meuprato/netlify/functions/foto-prato.mjs';

const U = 'assinante1', FOTO = '/9j/4AAQSkZJRg==';
let ia, resposta;
const F = async (url, init) => {
  if (String(url) !== 'https://api.anthropic.com/v1/messages') return fetchSimulado(url, init);
  ia.push({ corpo: JSON.parse(init.body), chave: init.headers['x-api-key'] });
  return resposta();
};
const msg = (obj, stop_reason = 'end_turn') => () => Response.json({ stop_reason, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(obj) }] });
const pedir = async (extra = {}) => { const r = await fotoPrato(pedido({ idToken: tokenLogin(U, 'a@exemplo.com'), imagem: FOTO, ...extra }), F); return { s: r.status, j: await r.json() }; };

beforeEach(() => {
  db.clear(); ia = [];
  process.env.ANTHROPIC_API_KEY = 'chave-falsa';
  db.set('config/vendas', { bloquear: true, fotoPrato: true });
  db.set('planos/p', { apps: ['prato'], meses: 1 });
  db.set('assinaturas/a', { uid: U, plano: 'p', status: 'ativa', gateway: 'mercadopago', vencimento: '2099-01-01', ultimoPagamento: '2026-12-01' });
  db.set('users/' + U, { cad: { idade: '30' }, fotoAceite: '2026-12-31' });
  resposta = msg({ itens: [{ chave: 'arroz', nome: 'Arroz', gramas: 120 }, { chave: 'inventada', nome: 'Farofa', gramas: 99999 }] });
});

test('desligada: sem a chave ou sem o campo no Firestore, nada chega à IA', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  assert.equal((await pedir()).s, 404);
  process.env.ANTHROPIC_API_KEY = 'chave-falsa';
  for (const v of [{ bloquear: true }, { fotoPrato: false }, { fotoPrato: 'true' }]) { db.set('config/vendas', v); assert.equal((await pedir()).s, 404); }
  assert.equal(ia.length, 0);
});

test('ligada: devolve itens conferidos, sem calorias, e não guarda a foto', async () => {
  const r = await pedir();
  assert.deepEqual(r, { s: 200, j: { itens: [{ chave: 'arroz', nome: 'Arroz', gramas: 120 }, { chave: '', nome: 'Farofa', gramas: 2000 }], restam: 4 } });
  assert.equal(ia[0].chave, 'chave-falsa');
  assert.equal(ia[0].corpo.messages[0].content[0].source.data, FOTO);
  assert.ok(!JSON.stringify([...db]).includes(FOTO));
  assert.ok(!JSON.stringify(ia[0].corpo).includes(U), 'a IA não recebe a conta');
});

test('recusa quem não pode: menor, sem idade, sem autorização, sem plano, sem login e foto inválida', async () => {
  for (const p of [{ cad: { idade: '17' }, fotoAceite: 'x' }, { cad: {}, fotoAceite: 'x' }, { cad: { idade: '30' } }]) { db.set('users/' + U, p); assert.equal((await pedir()).s, 403); }
  db.set('users/' + U, { cad: { idade: '18' }, fotoAceite: 'x' });
  assert.equal((await pedir({ imagem: 'iVBORw0KGgo=' })).s, 400);
  assert.equal((await pedir({ imagem: '/9j/' + 'A'.repeat(2_000_001) })).s, 400);
  assert.equal((await pedir({ idToken: 'x.y.z' })).s, 401);
  db.delete('assinaturas/a');
  assert.equal((await pedir()).s, 403);
  assert.equal(ia.length, 0);
});

test('limite de 5 por dia, mesmo com pedidos ao mesmo tempo', async () => {
  const s = (await Promise.all(Array.from({ length: 8 }, () => pedir()))).map(r => r.s).sort();
  assert.deepEqual(s, [200, 200, 200, 200, 200, 429, 429, 429]);
  assert.equal(ia.length, 5);
});

test('falha, recusa ou resposta cortada da IA vira aviso, sem detalhe técnico', async () => {
  for (const x of [() => new Response('', { status: 529 }), msg({ itens: [] }, 'refusal'), msg({ itens: [] }, 'max_tokens'), msg({ outro: 1 })]) {
    resposta = x;
    const r = await pedir();
    assert.equal(r.s, 503); assert.match(r.j.erro, /Tente de novo/);
  }
});

test('foto sem comida devolve lista vazia', () => assert.deepEqual(limparItens({ itens: [] }), []));
