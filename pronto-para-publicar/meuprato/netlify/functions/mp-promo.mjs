// Oferta de lançamento (dez/2026): diz se a oferta está aberta e quantas vagas restam, para a tela de planos.
// Público e só de leitura: não revela quem usou a oferta, só a contagem.
import { cors, json, fsGet, vagasPromo } from '../lib/pagamentos.mjs';

export async function consultarPromo(req, f = fetch) {
  const h = cors(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (!['GET', 'POST'].includes(req.method)) return json({ erro: 'Método não permitido' }, 405, h);
  try {
    const vendas = await fsGet('config/vendas', f) || {}, pr = vendas.promo;
    if (!pr || !pr.plano || !(+pr.preco > 0)) return json({ ativa: false }, 200, h);
    const restantes = await vagasPromo(pr, f);
    return json({ ativa: restantes == null || restantes > 0, plano: pr.plano, preco: +pr.preco, meses: +pr.meses || 1, vagas: +pr.vagas || null, restantes }, 200, h);
  } catch (e) {
    return json({ erro: 'Não foi possível consultar a oferta agora.' }, 503, h);
  }
}
export default req => consultarPromo(req);
