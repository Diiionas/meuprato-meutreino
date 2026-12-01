// Cancela a assinatura no Mercado Pago (para as próximas cobranças) e registra o motivo informado pelo usuário.
// O acesso continua até o fim do período já pago (campo vencimento). Repetir o pedido não muda nada.
import { cors, json, verificarToken, fsGet, fsSet, mp, hojeBR, logAdmin } from '../lib/pagamentos.mjs';

export async function cancelar(req, f = fetch) {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response('', { status: 204, headers: h });
  if (req.method !== 'POST') return json({ erro: 'Método não permitido' }, 405, h);
  let corpo, u;
  try { corpo = await req.json(); u = await verificarToken(corpo.idToken, f) } catch (_) { return json({ erro: 'Entre de novo na sua conta e tente outra vez.' }, 401, h) }
  try {
    const id = String(corpo.id || '');
    if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) return json({ erro: 'Assinatura não encontrada.' }, 404, h);
    const a = await fsGet('assinaturas/' + id, f);
    if (!a || a.uid !== u.uid) return json({ erro: 'Assinatura não encontrada.' }, 404, h);
    if (a.status === 'cancelada') return json({ ok: true, vencimento: a.vencimento || null, ja: true }, 200, h);
    if (a.mpId) {
      try { await mp('/preapproval/' + encodeURIComponent(a.mpId), 'PUT', { status: 'cancelled' }, f) }
      catch (e) { const pre = await mp('/preapproval/' + encodeURIComponent(a.mpId), 'GET', null, f).catch(() => null); if (!pre || pre.status !== 'cancelled') throw e }
    }
    const m = String(corpo.motivo || 'Não informado').slice(0, 200);
    await fsSet('assinaturas/' + id, { status: 'cancelada', canceladaEm: hojeBR(), motivoCancel: m }, true, f);
    await logAdmin('Assinatura cancelada pelo usuário', `${a.email} · ${m}`, f);
    return json({ ok: true, vencimento: a.vencimento && a.vencimento >= hojeBR() ? a.vencimento : null }, 200, h);
  } catch (e) {
    return json({ erro: 'Não foi possível cancelar agora. Nada foi alterado; tente de novo em instantes.' }, 503, h);
  }
}
export default req => cancelar(req);
