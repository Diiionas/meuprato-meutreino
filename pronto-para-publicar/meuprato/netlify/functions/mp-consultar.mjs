// Consulta a assinatura do usuário direto no Mercado Pago e atualiza o app (útil se um aviso atrasar).
// Também confere as cobranças da assinatura, então um pagamento aprovado libera o acesso mesmo sem o webhook.
// Para Pix, consulta a order: é o que a tela do QR Code chama a cada poucos segundos.
import { cors, json, verificarToken, fsGet, mp, sincronizarAssinatura, aplicarCobranca, aplicarPix, atualizarAcesso } from '../lib/pagamentos.mjs';

export async function consultar(req, f = fetch) {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'POST') return json({ erro: 'Método não permitido' }, 405, h);
  let u;
  try { const { idToken } = await req.clone().json(); u = await verificarToken(idToken, f) } catch (_) { return json({ erro: 'Entre de novo na sua conta e tente outra vez.' }, 401, h) }
  try {
    const { id } = await req.json();
    if (!/^[A-Za-z0-9_-]{4,64}$/.test(String(id || ''))) return json({ erro: 'Assinatura não encontrada.' }, 404, h);
    let a = await fsGet('assinaturas/' + id, f);
    if (!a || a.uid !== u.uid) return json({ erro: 'Assinatura não encontrada.' }, 404, h);
    a = { id, ...a };
    if (a.tipo === 'pix' && a.mpOrder) { // Pix: lê a order oficial e libera o período se estiver paga
      const ord = await mp('/v1/orders/' + encodeURIComponent(a.mpOrder), 'GET', null, f);
      await aplicarPix(a, ord, f);
      a = { id, ...(await fsGet('assinaturas/' + id, f)) };
      if (a.status === 'ativa') await atualizarAcesso(u.uid, f);
      return json({ status: a.status, vencimento: a.vencimento || null }, 200, h);
    }
    if (!a.mpId) return json({ status: a.status, vencimento: a.vencimento || null }, 200, h);
    const pre = await mp('/preapproval/' + encodeURIComponent(a.mpId), 'GET', null, f);
    const busca = await mp('/authorized_payments/search?preapproval_id=' + encodeURIComponent(a.mpId), 'GET', null, f).catch(() => ({ results: [] }));
    for (const c of (busca.results || []).slice(0, 24)) { await aplicarCobranca(a, c, f); a = { id, ...(await fsGet('assinaturas/' + id, f)) } }
    a = await sincronizarAssinatura(a, pre, f);
    await atualizarAcesso(u.uid, f);
    return json({ status: a.status, vencimento: a.vencimento || null, proximaCobranca: a.proximaCobranca || null }, 200, h);
  } catch (e) {
    return json({ erro: 'O Mercado Pago não respondeu agora. Tente de novo em instantes.' }, 503, h);
  }
}
export default req => consultar(req);
