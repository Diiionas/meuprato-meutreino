// Cria a assinatura no Mercado Pago e devolve o link do checkout.
// O preço e a oferta são calculados AQUI, no servidor, a partir do Firestore: o navegador só diz qual plano quer.
import { cors, json, verificarToken, fsGet, fsSet, fsQuery, mp, env, hojeBR, diasDepois, cpfDaConta, ERRO_CPF, temDireitoPromo, mesesPlano, siteDeVolta, conflitoPlano, conferirCupom, comDesconto, vendasPausadas, erroPausadas } from '../lib/pagamentos.mjs';

export async function criar(req, f = fetch) {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'POST') return json({ erro: 'Método não permitido' }, 405, h);
  try {
    const { idToken, plano: planoId, promo, app, cupom: cupomPedido } = await req.clone().json().catch(() => ({}));
    let u; try { u = await verificarToken(idToken, f) } catch (_) { return json({ erro: 'Entre de novo na sua conta e tente outra vez.' }, 401, h) }
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(planoId || ''))) return json({ erro: 'Plano indisponível.' }, 400, h);
    if (app != null && !['prato', 'treino'].includes(app)) return json({ erro: 'Pedido inválido.' }, 400, h);
    if (!u.email) return json({ erro: 'Sua conta precisa de um e-mail para assinar.' }, 400, h);
    const [vendas0, plano, cpf, minhas] = await Promise.all([fsGet('config/vendas', f), fsGet('planos/' + encodeURIComponent(planoId), f), cpfDaConta(u.uid, f), fsQuery('assinaturas', 'uid', u.uid, f)]);
    const vendas = vendas0 || {}, hj = hojeBR();
    if (vendas.gateway !== 'mercadopago') return json({ erro: 'Pagamentos reais ainda não estão ligados.' }, 400, h);
    if (vendasPausadas(vendas, hj)) return json({ erro: erroPausadas(vendas), pausadas: true }, 403, h);
    if (!plano || plano.ativo === false) return json({ erro: 'Plano indisponível.' }, 400, h);
    // CPF obrigatório para pagar (cartão e Pix)
    if (!cpf) return json({ erro: ERRO_CPF, cpf: true }, 400, h);
    const conflito = await conflitoPlano(minhas.filter(a => !a.simulada && ['ativa', 'pausada'].includes(a.status) && (!a.vencimento || a.vencimento >= hj)), plano, f);
    if (conflito) return json({ erro: conflito }, 409, h);
    // clique duplo ou volta do navegador: reaproveita o checkout pendente criado há menos de 30 minutos
    const querOferta = !!(promo && vendas.promo && vendas.promo.plano === planoId);
    const recente = minhas.find(a => (a.cupom || !!a.promo === querOferta) && a.gateway === 'mercadopago' && a.status === 'pendente' && a.plano === planoId && (a.cupom || '') === (cupomPedido ? String(cupomPedido).trim().toUpperCase() : '') && a.url && Date.now() - Date.parse(a.criado || 0) < 30 * 60e3);
    if (recente) return json({ url: recente.url, id: recente.id, reaproveitado: true }, 200, h);
    // oferta: só para quem nunca assinou, dentro do prazo depois do teste
    let valor = +plano.preco, ehPromo = false;
    const pr = vendas.promo;
    if (promo && pr && pr.plano === planoId) {
      const conta = await fsGet('contas/' + u.uid, f) || {}, teste = await fsGet('testes/' + u.uid, f) || {};
      if (await temDireitoPromo({ pr, planoId, minhas, vendas, conta, teste, hj, uid: u.uid }, f)) { valor = +pr.preco; ehPromo = true; }
    }
    // cupom de colaborador: não acumula com a oferta de lançamento (vale o que for mais barato para o cliente)
    let cp = null;
    if (cupomPedido) {
      const r = await conferirCupom(cupomPedido, u.uid, minhas, f);
      if (!r.ok) return json({ erro: r.erro, cupom: true }, 400, h);
      const v = comDesconto(plano.preco, r.cupom.desconto);
      if (!ehPromo || v < valor) { cp = r.cupom; valor = v; ehPromo = false; }
    }
    const volta = siteDeVolta(req, app) + '/#perfil';
    const sid = 'mp' + u.uid.slice(0, 6) + Date.now().toString(36);
    const pre = await mp('/preapproval', 'POST', {
      reason: `${plano.nome}${ehPromo ? ' (oferta)' : cp ? ' (cupom ' + cp.codigo + ')' : ''}`.slice(0, 60),
      external_reference: sid,
      payer_email: u.email,
      back_url: volta,
      auto_recurring: { frequency: mesesPlano(plano), frequency_type: 'months', transaction_amount: Math.round(valor * 100) / 100, currency_id: 'BRL' },
      status: 'pending'
    }, f, sid);
    await fsSet('assinaturas/' + sid, {
      uid: u.uid, email: u.email, plano: planoId, status: 'pendente', inicio: hj, vencimento: null, canceladaEm: null, motivoCancel: '',
      simulada: false, gateway: 'mercadopago', mpId: pre.id, url: pre.init_point, app: app || 'prato', criado: new Date().toISOString(), valor, promo: ehPromo,
      promoMeses: ehPromo ? +pr.meses || 1 : 0, precoNormal: +plano.preco, promoAte: ehPromo ? diasDepois(hj, 30 * (+pr.meses || 1)) : null,
      cupom: cp ? cp.codigo : '', cupomColaborador: cp ? cp.colaboradorUid : '', cupomComissao: cp ? cp.comissao : 0
    }, false, f);
    return json({ url: pre.init_point, id: sid }, 200, h);
  } catch (e) {
    const m = String(e.message || e);
    console.error('mp-assinar', m);
    return json({ detalhe: m.replace(/Bearer\s+\S+/g, '').slice(0, 200), erro: /token|assinatura inválida|projeto|expirado|chave/.test(m) ? 'Entre de novo na sua conta e tente outra vez.' : 'Não foi possível iniciar o pagamento. Tente de novo em instantes.' }, /indisponível|Mercado Pago 5/.test(m) ? 503 : 400, h);
  }
}
export default req => criar(req);
