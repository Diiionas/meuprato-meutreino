/**
 * Servidor do aviso de fim do descanso (MeuTreino e página de teste): recebe "avise este aparelho em N segundos" e, na hora, manda uma notificação sem conteúdo pelo serviço
 * de push do navegador (no iPhone, o da Apple). Só guarda o endereço de push do aparelho e o horário; nada do treino.
 * A chave que assina as notificações nasce aqui, na primeira visita, e nunca sai da Cloudflare.
 */
const HOSTS = [/^([a-z0-9-]+\.)*push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/];
const MIN_S = 1, MAX_S = 1800;
/** páginas que podem usar o servidor, além da própria página de teste */
const APPS = ['https://meutreino-br.web.app', 'https://meutreino-br.firebaseapp.com', 'https://diiionas.github.io'];

const b64u = (dado) => btoa(String.fromCharCode(...new Uint8Array(dado))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const texto64 = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });

/** endereço de push válido (só serviços conhecidos, para o servidor não virar um disparador para qualquer site) */
export function enderecoValido(v) {
  if (typeof v !== 'string' || v.length > 1000) return false;
  try { const u = new URL(v); return u.protocol === 'https:' && !u.port && !u.username && HOSTS.some((h) => h.test(u.hostname)); } catch { return false; }
}

/** guarda o par de chaves e assina a autorização (VAPID) de cada serviço de push */
export class Chave {
  constructor(estado) { this.g = estado.storage; this.trava = estado.blockConcurrencyWhile.bind(estado); }
  async par() {
    let p = await this.g.get('par');
    if (p) return p;
    // a trava evita que duas primeiras visitas ao mesmo tempo criem chaves diferentes
    return this.trava(async () => {
      p = await this.g.get('par');
      if (p) return p;
      const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      p = { publica: b64u(await crypto.subtle.exportKey('raw', k.publicKey)), privada: await crypto.subtle.exportKey('jwk', k.privateKey) };
      await this.g.put('par', p);
      return p;
    });
  }
  async autorizacao(aud, sub) {
    const agora = Math.floor(Date.now() / 1000), guardada = await this.g.get('aut:' + aud);
    if (guardada && guardada.exp - agora > 3600) return guardada.valor;
    const { publica, privada } = await this.par(), exp = agora + 12 * 3600;
    const chave = await crypto.subtle.importKey('jwk', privada, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    const corpo = texto64({ typ: 'JWT', alg: 'ES256' }) + '.' + texto64({ aud, exp, sub });
    const ass = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, new TextEncoder().encode(corpo));
    const valor = `vapid t=${corpo}.${b64u(ass)}, k=${publica}`;
    await this.g.put('aut:' + aud, { exp, valor });
    return valor;
  }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === '/publica') return json({ chave: (await this.par()).publica });
    return json({ valor: await this.autorizacao(u.searchParams.get('aud'), u.searchParams.get('sub')) });
  }
}
const chaveUnica = (env) => env.CHAVE.get(env.CHAVE.idFromName('unica'));

/** um por aparelho: agenda o próximo aviso (um novo substitui o anterior) e o envia na hora */
export class Aviso {
  constructor(estado, env) { this.g = estado.storage; this.env = env; }
  async fetch(req) {
    if (new URL(req.url).pathname === '/situacao') return json((await this.g.get('ultimo')) ?? {});
    const { endereco, segundos, site, vez } = await req.json(), fim = Date.now() + segundos * 1000;
    // pedidos podem chegar fora de ordem (o de cancelar antes do de agendar): vale o mais novo
    if (vez) {
      if (vez < ((await this.g.get('vez')) ?? 0)) return json({ ok: true });
      await this.g.put('vez', vez);
    }
    if (!segundos) {
      await this.g.delete('pedido');
      await this.g.deleteAlarm();
      return json({ ok: true });
    }
    await this.g.put('pedido', { endereco, fim, site });
    await this.g.delete('ultimo');
    await this.g.setAlarm(fim);
    return json({ ok: true });
  }
  async alarm() {
    const p = await this.g.get('pedido');
    if (!p) return;
    // apaga antes de enviar: se algo falhar, não repete, porque um aviso atrasado é pior do que nenhum
    await this.g.delete('pedido');
    const disparo = Date.now() - p.fim;
    let ultimo;
    try {
      const q = new URLSearchParams({ aud: new URL(p.endereco).origin, sub: p.site });
      const { valor } = await (await chaveUnica(this.env).fetch('https://interno/autorizacao?' + q)).json();
      const r = await fetch(p.endereco, { method: 'POST', headers: { authorization: valor, ttl: '60', urgency: 'high' } });
      ultimo = { status: r.status, motivo: r.ok ? '' : (await r.text()).slice(0, 200), disparo, enviado: Date.now() - p.fim };
    } catch (e) { ultimo = { status: 0, motivo: String(e).slice(0, 200), disparo }; }
    await this.g.put('ultimo', ultimo);
  }
}

/** deixa as páginas do MeuTreino lerem a resposta (CORS) */
function liberar(resposta, origem) {
  const r = new Response(resposta.body, resposta);
  r.headers.set('vary', 'origin');
  if (APPS.includes(origem)) r.headers.set('access-control-allow-origin', origem);
  return r;
}
async function responder(req, env, u, origem) {
  if (u.pathname === '/api/chave' && req.method === 'GET') return chaveUnica(env).fetch('https://interno/publica');
  if (!['/api/agendar', '/api/cancelar', '/api/situacao'].includes(u.pathname)) return json({ erro: 'Não encontrado.' }, 404);
  if (req.method !== 'POST') return json({ erro: 'Use POST.' }, 405);
  if (origem !== u.origin && !APPS.includes(origem)) return json({ erro: 'Origem recusada.' }, 403);
  let c;
  try { const t = await req.text(); if (t.length > 2000) throw 0; c = JSON.parse(t); } catch { return json({ erro: 'Pedido inválido.' }, 400); }
  if (!enderecoValido(c?.endereco)) return json({ erro: 'Endereço de push recusado.' }, 400);
  const aviso = env.AVISO.get(env.AVISO.idFromName(c.endereco));
  if (u.pathname === '/api/situacao') return aviso.fetch('https://interno/situacao');
  const cancelar = u.pathname === '/api/cancelar', { segundos, vez } = c;
  if (!cancelar && (!Number.isFinite(segundos) || segundos < MIN_S || segundos > MAX_S)) return json({ erro: `Escolha de ${MIN_S} a ${MAX_S} segundos.` }, 400);
  if (vez !== undefined && !Number.isSafeInteger(vez)) return json({ erro: 'Pedido inválido.' }, 400);
  return aviso.fetch('https://interno/agendar', { method: 'POST', body: JSON.stringify({ endereco: c.endereco, segundos: cancelar ? 0 : segundos, site: u.origin, vez }) });
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), origem = req.headers.get('origin');
    return liberar(await responder(req, env, u, origem), origem);
  },
};
