// Recebe os avisos do Mercado Pago. Nunca confia no conteúdo do aviso: confere a assinatura secreta (x-signature)
// e busca o estado oficial na API do Mercado Pago antes de mudar qualquer coisa.
// Responde 200 rápido para avisos já tratados ou que não interessam; 500 em falha temporária (o Mercado Pago tenta de novo).
import { json, env, assinaturaValida, mp, fsGet, fsQuery, sincronizarAssinatura, aplicarCobranca, aplicarPix, atualizarAcesso, ESTORNO, estornarCobranca, ajustarPreco, encerrarOutrosCheckouts } from '../lib/pagamentos.mjs';

async function acharAssinatura(mpId, ref, f) {
  const L = await fsQuery('assinaturas', 'mpId', mpId, f);
  if (L[0]) return L[0];
  if (ref && /^[A-Za-z0-9_-]{4,64}$/.test(ref)) { const d = await fsGet('assinaturas/' + ref, f); if (d && d.gateway === 'mercadopago') return { id: ref, ...d } }
  return null;
}
export async function tratarAssinatura(id, f) {
  const pre = await mp('/preapproval/' + encodeURIComponent(id), 'GET', null, f);
  const a = await acharAssinatura(pre.id, pre.external_reference, f);
  if (!a) return 'assinatura desconhecida';
  await sincronizarAssinatura(a, pre, f);
  await atualizarAcesso(a.uid, f); // se falhar, o webhook responde 500 e o Mercado Pago repete
  await ajustarPreco(a.id, f);
  return 'ok';
}
export async function tratarCobranca(id, f) {
  const c = await mp('/authorized_payments/' + encodeURIComponent(id), 'GET', null, f);
  const a = await acharAssinatura(c.preapproval_id, c.external_reference, f);
  if (!a) return 'assinatura desconhecida';
  const r = await aplicarCobranca(a, c, f);
  await atualizarAcesso(a.uid, f); // roda também em avisos repetidos, então uma falha anterior se corrige
  if (r === 'aprovado') await encerrarOutrosCheckouts(a.id, a.uid, f);
  await ajustarPreco(a.id, f);
  return r;
}
// Pix (tópico Order): a order oficial diz se foi paga; external_reference é o id da assinatura no app
export async function tratarOrder(id, f) {
  const ord = await mp('/v1/orders/' + encodeURIComponent(id), 'GET', null, f);
  const ref = String(ord.external_reference || '');
  const a = /^[A-Za-z0-9_-]{4,64}$/.test(ref) ? await fsGet('assinaturas/' + ref, f) : null;
  if (!a || a.tipo !== 'pix' || a.mpOrder !== String(ord.id)) return 'order desconhecida';
  const r = await aplicarPix({ id: ref, ...a }, ord, f);
  await atualizarAcesso(a.uid, f);
  if (r === 'aprovado') await encerrarOutrosCheckouts(ref, a.uid, f);
  return r;
}
// Estorno ou contestação de uma cobrança do cartão (tópico payment). Outros avisos de pagamento são ignorados aqui.
export async function tratarPagamento(id, f) {
  const pg = await mp('/v1/payments/' + encodeURIComponent(id), 'GET', null, f);
  if (!ESTORNO.includes(pg.status)) return 'ignorado';
  const pag = (await fsQuery('pagamentos', 'mpPagamento', String(pg.id), f)).find(x => x.tipo !== 'pix' && ['aprovado', 'estornado'].includes(x.status));
  const a = pag && await fsGet('assinaturas/' + pag.assinatura, f);
  if (!a) return 'pagamento desconhecido';
  const r = await estornarCobranca(pag, { id: pag.assinatura, ...a }, pg.status, f);
  await atualizarAcesso(a.uid, f);
  return r;
}
export async function receber(req, f = fetch) {
  if (req.method !== 'POST') return json({ ok: true });
  const url = new URL(req.url); let corpo = {};
  try { corpo = await req.json(); } catch (_) {}
  const tipo = url.searchParams.get('type') || url.searchParams.get('topic') || corpo.type || '';
  const id = url.searchParams.get('data.id') || url.searchParams.get('id') || (corpo.data && corpo.data.id) || '';
  if (!id || !/^[A-Za-z0-9_-]{1,64}$/.test(String(id))) return json({ erro: 'aviso inválido' }, 400);
  if (!assinaturaValida(req.headers.get('x-signature'), req.headers.get('x-request-id'), url.searchParams.get('data.id') || id, env('MP_WEBHOOK_SECRET')))
    return json({ erro: 'assinatura inválida' }, 401);
  try {
    let r = 'ignorado';
    if (tipo === 'subscription_preapproval' || tipo === 'preapproval') r = await tratarAssinatura(id, f);
    else if (tipo === 'subscription_authorized_payment' || tipo === 'authorized_payment') r = await tratarCobranca(id, f);
    else if (tipo === 'order') r = await tratarOrder(id, f);
    else if (tipo === 'payment') r = await tratarPagamento(id, f);
    return json({ ok: true, r });
  } catch (e) {
    if (e.status === 404) return json({ ok: true, r: 'não encontrado no Mercado Pago' }); // aviso de outro ambiente ou removido: não repetir
    return json({ erro: 'falha temporária' }, 500);
  }
}
export default req => receber(req);
