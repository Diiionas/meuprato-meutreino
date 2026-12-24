// Painel do colaborador (dez/2026): mostra o próprio cupom e o resumo das comissões, sem nenhum dado dos clientes
// (nada de nome, e-mail, plano ou data de cada compra: só contagens e somas).
import { cors, json, verificarToken, fsQuery } from '../lib/pagamentos.mjs';

const soma = L => Math.round(L.reduce((s, c) => s + (+c.valor || 0), 0) * 100) / 100;
export async function painelColaborador(req, f = fetch) {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'POST') return json({ erro: 'Método não permitido' }, 405, h);
  let u;
  try { const corpo = await req.json(); u = await verificarToken(corpo.idToken, f) } catch (_) { return json({ erro: 'Entre de novo na sua conta e tente outra vez.' }, 401, h) }
  try {
    const cupons = await fsQuery('cupons', 'colaboradorUid', u.uid, f);
    if (!cupons.length) return json({ colaborador: false }, 200, h);
    const L = (await fsQuery('comissoes', 'colaboradorUid', u.uid, f, 1000));
    const de = st => L.filter(c => c.status === st);
    return json({
      colaborador: true,
      cupons: cupons.map(c => ({ codigo: c.id, ativo: c.ativo !== false, desconto: +c.desconto || 10, comissao: +c.comissao || 20 })),
      vendas: L.filter(c => c.status === 'a_pagar' || c.status === 'paga').length,
      aReceber: soma(de('a_pagar')), recebido: soma(de('paga')), estornadas: L.length - de('a_pagar').length - de('paga').length
    }, 200, h);
  } catch (e) {
    return json({ erro: 'Não foi possível carregar o painel agora.' }, 503, h);
  }
}
export default req => painelColaborador(req);
