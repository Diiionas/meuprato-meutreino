// Cancela a assinatura no Mercado Pago (para as próximas cobranças) e registra o motivo informado pelo usuário.
// O acesso continua até o fim do período já pago (campo vencimento). Repetir o pedido não muda nada.
import { cors, json, verificarToken, fsGet, fsSet, mp, hojeBR, logAdmin, aplicarPix, atualizarAcesso } from '../lib/pagamentos.mjs';

export async function cancelar(req, f = fetch) {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'POST') return json({ erro: 'Método não permitido' }, 405, h);
  let corpo, u;
  try { corpo = await req.json(); u = await verificarToken(corpo.idToken, f) } catch (_) { return json({ erro: 'Entre de novo na sua conta e tente outra vez.' }, 401, h) }
  try {
    const id = String(corpo.id || '');
    if (!/^[A-Za-z0-9_-]{4,64}$/.test(id)) return json({ erro: 'Assinatura não encontrada.' }, 404, h);
    const a = await fsGet('assinaturas/' + id, f);
    if (!a || a.uid !== u.uid) return json({ erro: 'Assinatura não encontrada.' }, 404, h);
    // já cancelada aqui, mas talvez não no Mercado Pago: nesse caso segue e cancela lá também
    if (a.status === 'cancelada' && !(a.mpId && a.mpStatus !== 'cancelled')) return json({ ok: true, vencimento: a.vencimento || null, ja: true }, 200, h);
    if (a.tipo === 'pix' && a.mpOrder && a.status === 'pendente') {
      // Pix ainda não pago: cancela a order para o QR Code parar de aceitar pagamento.
      // Se já foi pago (o pagamento chegou antes do cancelamento), libera o período em vez de cancelar.
      let ord = await mp('/v1/orders/' + encodeURIComponent(a.mpOrder), 'GET', null, f);
      if (ord.status === 'action_required' || ord.status === 'created') {
        try { ord = await mp('/v1/orders/' + encodeURIComponent(a.mpOrder) + '/cancel', 'POST', null, f, 'cancel' + id) }
        catch (e) { ord = await mp('/v1/orders/' + encodeURIComponent(a.mpOrder), 'GET', null, f) }
      }
      if (ord.status === 'processed') {
        await aplicarPix({ id, ...a }, ord, f); await atualizarAcesso(u.uid, f);
        return json({ erro: 'Este Pix já foi pago, então o acesso foi liberado. Nada foi cancelado.' }, 409, h);
      }
      if (!['canceled', 'expired', 'failed'].includes(ord.status)) throw new Error('order não cancelada: ' + ord.status);
    }
    if (a.mpId) {
      try { await mp('/preapproval/' + encodeURIComponent(a.mpId), 'PUT', { status: 'cancelled' }, f) }
      catch (e) { const pre = await mp('/preapproval/' + encodeURIComponent(a.mpId), 'GET', null, f).catch(() => null); if (!pre || pre.status !== 'cancelled') throw e }
    }
    const m = String(corpo.motivo || 'Não informado').slice(0, 200);
    await fsSet('assinaturas/' + id, { status: 'cancelada', canceladaEm: a.canceladaEm || hojeBR(), motivoCancel: m, ...(a.mpId ? { mpStatus: 'cancelled' } : {}) }, true, f);
    await logAdmin('Assinatura cancelada pelo usuário', `${a.email} · ${m}`, f);
    return json({ ok: true, vencimento: a.vencimento && a.vencimento >= hojeBR() ? a.vencimento : null }, 200, h);
  } catch (e) {
    return json({ erro: 'Não foi possível cancelar agora. Nada foi alterado; tente de novo em instantes.' }, 503, h);
  }
}
export default req => cancelar(req);
