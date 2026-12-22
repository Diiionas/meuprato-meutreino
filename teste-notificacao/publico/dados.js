/* Pequeno armazenamento comum à página e ao service worker (que não tem localStorage). */
const CAIXA = 'teste-dados';
async function ler(k) { const r = await (await caches.open(CAIXA)).match('/_dado/' + k); return r ? r.json() : null; }
async function gravar(k, v) { await (await caches.open(CAIXA)).put('/_dado/' + k, new Response(JSON.stringify(v))); }
