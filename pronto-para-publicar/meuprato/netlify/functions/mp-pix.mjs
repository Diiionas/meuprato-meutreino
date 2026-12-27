// Gera um Pix (QR Code + copia e cola) para pagar UM período do plano (1, 3, 6 ou 12 meses), sem renovação automática.
// Usa a API de Orders do Mercado Pago. O preço e a oferta são calculados AQUI, no servidor, a partir do Firestore:
// o navegador só diz qual plano quer. O acesso só é liberado quando o Mercado Pago confirma o pagamento
// (webhook do tópico Order, ou mp-consultar, que a tela do Pix chama a cada poucos segundos).
import { cors, json, verificarToken, fsGet, fsSet, fsQuery, mp, env, hojeBR, diasDepois, PIX_MIN, cpfDaConta, ERRO_CPF, temDireitoPromo, nomePeriodo, conflitoPlano, conferirCupom, comDesconto, vendasPausadas, erroPausadas } from '../lib/pagamentos.mjs';

export async function gerarPix(req, f = fetch, agora = Date.now()) {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'POST') return json({ erro: 'Método não permitido' }, 405, h);
  try {
    const { idToken, plano: planoId, promo, app, cupom: cupomPedido } = await req.clone().json().catch(() => ({}));
    let u; try { u = await verificarToken(idToken, f) } catch (_) { return json({ erro: 'Entre de novo na sua conta e tente outra vez.' }, 401, h) }
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(planoId || ''))) return json({ erro: 'Plano indisponível.' }, 400, h);
    if (app != null && !['prato', 'treino'].includes(app)) return json({ erro: 'Pedido inválido.' }, 400, h);
    if (!u.email) return json({ erro: 'Sua conta precisa de um e-mail para pagar.' }, 400, h);
    const [vendas0, plano, cpf, minhas] = await Promise.all([fsGet('config/vendas', f), fsGet('planos/' + encodeURIComponent(planoId), f), cpfDaConta(u.uid, f), fsQuery('assinaturas', 'uid', u.uid, f)]);
    const vendas = vendas0 || {}, hj = hojeBR();
    if (vendas.gateway !== 'mercadopago') return json({ erro: 'Pagamentos reais ainda não estão ligados.' }, 400, h);
    if (vendas.pix === false) return json({ erro: 'O pagamento com Pix está desligado no momento.' }, 400, h);
    // antes da abertura, só quem já tem um Pix em dia pode renovar o mesmo plano
    const renova = minhas.some(a => !a.simulada && a.tipo === 'pix' && a.plano === planoId && a.status === 'ativa' && a.vencimento && a.vencimento >= hj);
    if (vendasPausadas(vendas, hj) && !renova) return json({ erro: erroPausadas(vendas), pausadas: true }, 403, h);
    if (!plano || plano.ativo === false || !(+plano.preco > 0)) return json({ erro: 'Plano indisponível.' }, 400, h);
    // CPF obrigatório para pagar (cartão e Pix): identifica o pagador no Mercado Pago. Nunca vem do navegador nem vai para o log.
    if (!cpf) return json({ erro: ERRO_CPF, cpf: true }, 400, h);
    // Pix renova o mesmo plano pago com Pix; outro plano ativo do mesmo app bloqueia
    const ativas = minhas.filter(a => !a.simulada && ['ativa', 'pausada'].includes(a.status) && (!a.vencimento || a.vencimento >= hj));
    const conflito = await conflitoPlano(ativas.filter(a => a.tipo !== 'pix' || a.plano !== planoId), plano, f);
    if (conflito) return json({ erro: conflito }, 409, h);
    // clique duplo ou reabrir a tela: reaproveita o Pix pendente do mesmo plano que ainda vale por mais de 5 minutos
    const querOferta = !!(promo && vendas.promo && vendas.promo.plano === planoId);
    const aberto = minhas.find(a => (a.cupom || !!a.promo === querOferta) && a.tipo === 'pix' && a.status === 'pendente' && a.plano === planoId && (a.cupom || '') === (cupomPedido ? String(cupomPedido).trim().toUpperCase() : '') && a.pixCodigo && Date.parse(a.pixExpira || 0) - agora > 5 * 60e3);
    if (aberto) return json({ id: aberto.id, codigo: aberto.pixCodigo, img: aberto.pixImg || '', expira: aberto.pixExpira, valor: aberto.valor, reaproveitado: true }, 200, h);
    // oferta: só para quem nunca usou a oferta, dentro do prazo depois do teste (mesma regra do cartão)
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
    valor = Math.round(valor * 100) / 100;
    const sid = 'px' + u.uid.slice(0, 6) + agora.toString(36);
    const pagador = { email: u.email };
    pagador.identification = { type: 'CPF', number: cpf };
    if (env('MP_TESTE_NOME')) pagador.first_name = env('MP_TESTE_NOME'); // só nos testes (APRO aprova o Pix de teste); nunca no Netlify
    const ord = await mp('/v1/orders', 'POST', {
      type: 'online', processing_mode: 'automatic', external_reference: sid, total_amount: valor.toFixed(2),
      description: `${plano.nome} · ${nomePeriodo(plano)}${ehPromo ? ' (oferta)' : cp ? ' (cupom ' + cp.codigo + ')' : ''}`.slice(0, 150),
      payer: pagador,
      // Sem notification_url: a API de Orders não aceita esse campo e recusa o Pix (erro 400 em 23/12/2026).
      // O aviso de Pix pago depende do evento "Order (Mercado Pago)" ligado nos webhooks da aplicação.
      transactions: { payments: [{ amount: valor.toFixed(2), payment_method: { id: 'pix', type: 'bank_transfer' }, expiration_time: `PT${PIX_MIN}M` }] }
    }, f, sid);
    const pg = ((ord.transactions || {}).payments || [])[0] || {}, pm = pg.payment_method || {};
    if (!ord.id || !pm.qr_code) throw new Error('Mercado Pago sem QR Code');
    const expira = new Date(agora + PIX_MIN * 60e3).toISOString();
    await fsSet('assinaturas/' + sid, {
      uid: u.uid, email: u.email, plano: planoId, status: 'pendente', tipo: 'pix', inicio: hj, vencimento: null, canceladaEm: null, motivoCancel: '',
      simulada: false, gateway: 'mercadopago', mpOrder: String(ord.id), mpPagamento: String(pg.id || ''), app: app || 'prato', criado: new Date(agora).toISOString(),
      valor, promo: ehPromo, precoNormal: +plano.preco, pixCodigo: pm.qr_code, pixImg: pm.qr_code_base64 || '', pixExpira: expira, pixLink: pm.ticket_url || '',
      cupom: cp ? cp.codigo : '', cupomColaborador: cp ? cp.colaboradorUid : '', cupomComissao: cp ? cp.comissao : 0
    }, false, f);
    return json({ id: sid, codigo: pm.qr_code, img: pm.qr_code_base64 || '', expira, valor }, 200, h);
  } catch (e) {
    const m = String(e.message || e);
    const seguro = m.replace(/Bearer\s+\S+/g, '').replace(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g, '[cpf]');
    console.error('mp-pix', seguro);
    return json({ detalhe: seguro.slice(0, 200), erro: /token|assinatura inválida|projeto|expirado|chave/.test(m) ? 'Entre de novo na sua conta e tente outra vez.' : 'Não foi possível gerar o Pix. Tente de novo em instantes.' }, /indisponível|Mercado Pago 5/.test(m) ? 503 : 400, h);
  }
}
export default req => gerarPix(req);
