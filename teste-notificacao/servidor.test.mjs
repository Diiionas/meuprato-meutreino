import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import servidor, { Aviso, Chave, enderecoValido } from './servidor.mjs';

const SITE = 'https://teste-notificacao.exemplo.workers.dev', IPHONE = 'https://web.push.apple.com/abc123';
const fetchReal = globalThis.fetch;
afterEach(() => { globalThis.fetch = fetchReal; });

function ambiente() {
  const env = {}, objetos = new Map();
  const tipo = (C) => ({ idFromName: (n) => C.name + n, get: (id) => {
    if (!objetos.has(id)) {
      const m = new Map(), storage = { alarme: null, get: async (k) => m.get(k), put: async (k, v) => void m.set(k, structuredClone(v)), delete: async (k) => m.delete(k), setAlarm: async (t) => { storage.alarme = t; }, deleteAlarm: async () => { storage.alarme = null; } };
      objetos.set(id, { storage, o: new C({ storage, blockConcurrencyWhile: (f) => f() }, env) });
    }
    return { fetch: (u, i) => objetos.get(id).o.fetch(new Request(u, i)) };
  } });
  env.CHAVE = tipo(Chave); env.AVISO = tipo(Aviso);
  return { env, aviso: () => objetos.get('Aviso' + IPHONE) };
}
const pedir = (env, rota, corpo, origem = SITE) => servidor.fetch(new Request(SITE + '/api/' + rota, corpo ? { method: 'POST', headers: { origin: origem }, body: JSON.stringify(corpo) } : {}), env);

test('só aceita serviços de push conhecidos', () => {
  for (const u of [IPHONE, 'https://api.push.apple.com/x', 'https://fcm.googleapis.com/fcm/send/x']) assert.equal(enderecoValido(u), true, u);
  for (const u of ['http://web.push.apple.com/x', 'https://exemplo.com/x', 'https://web.push.apple.com.exemplo.com/x', 'https://eviIpush.apple.com.br/x', 'https://a:b@web.push.apple.com/x', 'https://web.push.apple.com:8443/x', '', null]) assert.equal(enderecoValido(u), false, String(u));
});
test('recusa outra origem, tempo fora do limite e corpo inválido', async () => {
  const { env } = ambiente();
  assert.equal((await pedir(env, 'agendar', { endereco: IPHONE, segundos: 60 }, 'https://outro.com')).status, 403);
  for (const segundos of [0, 0.5, 1801, '60', null]) assert.equal((await pedir(env, 'agendar', { endereco: IPHONE, segundos })).status, 400);
  assert.equal((await pedir(env, 'agendar', { endereco: 'https://exemplo.com', segundos: 60 })).status, 400);
  assert.equal((await pedir(env, 'nada')).status, 404);
});
test('envia na hora marcada, com assinatura que confere com a chave pública', async () => {
  const { env, aviso } = ambiente(), enviados = [];
  const { chave } = await (await pedir(env, 'chave')).json();
  assert.equal((await (await pedir(env, 'chave')).json()).chave, chave, 'a chave é sempre a mesma');
  const antes = Date.now();
  assert.equal((await pedir(env, 'agendar', { endereco: IPHONE, segundos: 60 })).status, 200);
  assert.ok(Math.abs(aviso().storage.alarme - antes - 60_000) < 1000);
  globalThis.fetch = async (u, i) => { enviados.push([u, i]); return new Response('', { status: 201 }); };
  await aviso().o.alarm();
  await aviso().o.alarm(); // repetição do alarme não manda duas vezes
  assert.equal(enviados.length, 1);
  const [url, { headers, method, body }] = enviados[0];
  assert.deepEqual([url, method, body, headers.urgency], [IPHONE, 'POST', undefined, 'high']);
  assert.ok(Number(headers.ttl) > 0);
  const [, t, k] = headers.authorization.match(/^vapid t=(.+), k=(.+)$/), [h, c, a] = t.split('.');
  assert.equal(k, chave);
  const dados = JSON.parse(Buffer.from(c, 'base64url'));
  assert.deepEqual([dados.aud, dados.sub], ['https://web.push.apple.com', SITE]);
  assert.ok(dados.exp * 1000 > Date.now() && dados.exp * 1000 < Date.now() + 24 * 3600_000);
  const pub = await crypto.subtle.importKey('raw', Buffer.from(k, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.equal(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, Buffer.from(a, 'base64url'), Buffer.from(h + '.' + c)), true);
  assert.equal((await (await pedir(env, 'situacao', { endereco: IPHONE })).json()).status, 201);
});
test('falha no envio fica registrada e não repete', async () => {
  const { env, aviso } = ambiente();
  await pedir(env, 'agendar', { endereco: IPHONE, segundos: 5 });
  globalThis.fetch = async () => new Response('{"reason":"BadJwtToken"}', { status: 403 });
  await aviso().o.alarm();
  const s = await (await pedir(env, 'situacao', { endereco: IPHONE })).json();
  assert.equal(s.status, 403);
  assert.match(s.motivo, /BadJwtToken/);
});
test('o MeuTreino agenda, muda e cancela; pedido atrasado não vale', async () => {
  const { env, aviso } = ambiente(), app = 'https://meutreino-br.web.app';
  const r = await pedir(env, 'agendar', { endereco: IPHONE, segundos: 60.4, vez: 10 }, app);
  assert.deepEqual([r.status, r.headers.get('access-control-allow-origin')], [200, app]);
  assert.equal((await pedir(env, 'agendar', { endereco: IPHONE, segundos: 60 }, 'https://outro.com')).headers.get('access-control-allow-origin'), null);
  assert.equal((await pedir(env, 'cancelar', { endereco: IPHONE, vez: 12 }, app)).status, 200);
  assert.equal(aviso().storage.alarme, null);
  await pedir(env, 'agendar', { endereco: IPHONE, segundos: 30, vez: 11 }, app); // chegou depois do cancelamento
  assert.equal(aviso().storage.alarme, null);
  let enviados = 0;
  globalThis.fetch = async () => { enviados++; return new Response('', { status: 201 }); };
  await aviso().o.alarm();
  assert.equal(enviados, 0);
  await pedir(env, 'agendar', { endereco: IPHONE, segundos: 30, vez: 13 }, app);
  await aviso().o.alarm();
  assert.equal(enviados, 1);
});
