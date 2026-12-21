// Cupom de colaborador (dez/2026): confere o código e devolve o preço com desconto, para a tela de planos mostrar.
// Só informa: quem decide o preço de verdade é mp-assinar / mp-pix, que conferem o cupom de novo na hora de pagar.
import { cors, json, verificarToken, fsGet, fsQuery, conferirCupom, comDesconto } from '../lib/pagamentos.mjs';

export async function validarCupom(req, f = fetch) {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'POST') return json({ erro: 'Método não permitido' }, 405, h);
  let corpo, u;
  try { corpo = await req.json(); u = await verificarToken(corpo.idToken, f) } catch (_) { return json({ erro: 'Entre de novo na sua conta e tente outra vez.' }, 401, h) }
  try {
    const minhas = await fsQuery('assinaturas', 'uid', u.uid, f);
    const r = await conferirCupom(corpo.cupom, u.uid, minhas, f);
    if (!r.ok) return json({ ok: false, erro: r.erro }, 200, h);
    // preços com desconto de todos os planos ativos pedidos (a tela mostra o valor final em cada botão)
    const ids = (Array.isArray(corpo.planos) ? corpo.planos : []).filter(x => /^[A-Za-z0-9_-]{1,40}$/.test(String(x))).slice(0, 20);
    const precos = {};
    for (const id of ids) { const p = await fsGet('planos/' + id, f); if (p && p.ativo !== false && +p.preco > 0) precos[id] = comDesconto(p.preco, r.cupom.desconto); }
    return json({ ok: true, codigo: r.cupom.codigo, desconto: r.cupom.desconto, precos }, 200, h);
  } catch (e) {
    return json({ erro: 'Não foi possível conferir o cupom agora.' }, 503, h);
  }
}
export default req => validarCupom(req);
