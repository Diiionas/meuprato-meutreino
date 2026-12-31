/**
 * Para quem cada estilo é mais indicado, e a sugestão pelo objetivo (30/12/2026). Os textos seguem só o
 * que a pesquisa no PubMed sustentou. É recomendação: nada é bloqueado, trocado sozinho ou usado para montar o treino.
 * A ligação entre objetivo e estilo é uma escolha do app baseada nos estudos; nenhum estudo testou essa regra.
 */
import { num } from '../../shared/lib/format';
import { cautela } from './sessoes';
import { idoso, jovem } from './perfil';
import type { CtxTreino } from './tipos';

export const INDICADO: Readonly<Record<string, string>> = {
  trad: 'Para ganhar massa e força.',
  func: 'Para agilidade, equilíbrio e movimentos do dia a dia.',
  cross: 'Para condicionamento geral. Aprenda a técnica antes de acelerar.',
  circ: 'Para ganhar força e fôlego em pouco tempo.',
  calis: 'Para ganhar força com pouco equipamento.',
  hib: 'Para unir força, massa e saúde do coração.',
};
const POR_OBJ: Readonly<Record<string, string>> = { 'Hipertrofia': 'trad', 'Emagrecimento': 'circ', 'Recomposição corporal': 'trad', 'Manutenção': 'hib', 'Desempenho esportivo': 'func' };

/** algum cuidado de saúde informado aqui ou no MeuPrato (escolha alimentar não conta) */
export function temCuidado(c: CtxTreino): boolean {
  const g = c.cfg as Record<string, unknown>, lista = (x: unknown): boolean => Array.isArray(x) && x.length > 0;
  return lista(g.esp) || lista(g.dores) || !!g.lims || !!g.assim || cautela(c) || idoso(c) || jovem(c)
    || /Gestante|Pressão alta|Diabetes|Mounjaro|bariátrica/.test(String((c.cad as Record<string, unknown>).perfis || ''));
}
/** a etapa de saúde do questionário já foi respondida? */
export const saudeInformada = (c: CtxTreino): boolean => Array.isArray((c.cfg as Record<string, unknown>).parq);

/** estilo sugerido, ou null quando falta o objetivo ou a idade. Nunca devolve o Cross Training. */
export function sugestaoEstilo(c: CtxTreino): string | null {
  const o = POR_OBJ[String((c.cad as Record<string, unknown>).objetivo || '')];
  if (!o || num(c.cad.idade) == null) return null;
  if (temCuidado(c) || (o === 'hib' && (!c.cfg.nivel || c.cfg.nivel === 'Iniciante'))) return 'trad';
  // sem a etapa de saúde respondida, só o Tradicional pode ser sugerido
  return o === 'trad' || saudeInformada(c) ? o : null;
}
/** questionário: para quem é o estilo e, quando é o sugerido, o selo */
export const indicadoHtml = (c: CtxTreino, k: string): string => `<span>${INDICADO[k] || ''}</span>${sugestaoEstilo(c) === k ? ' <b class="mn-selo">sugerido</b>' : ''}`;
