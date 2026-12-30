/**
 * Para quem cada estilo e cada divisão é mais indicado, e a sugestão pelo objetivo (30/12/2026). Os textos seguem só o
 * que a pesquisa no PubMed sustentou. É recomendação: nada é bloqueado, trocado sozinho ou usado para montar o treino.
 * A ligação entre objetivo e estilo é uma escolha do app baseada nos estudos; nenhum estudo testou essa regra.
 */
import { esc, num } from '../../shared/lib/format';
import { cautela } from './sessoes';
import { idoso, jovem } from './perfil';
import { ESTILOS_T } from './dados/regras';
import type { CtxTreino } from './tipos';

export const INDICADO: Readonly<Record<string, string>> = {
  trad: 'Indicado para ganhar massa e força. É o estilo com mais estudos.',
  func: 'Indicado para agilidade, equilíbrio e movimentos do dia a dia. Para ganhar massa, o Tradicional tem mais estudos.',
  cross: 'Indicado para condicionamento geral: fôlego, força e potência. Se você está começando, aprenda a técnica primeiro, de preferência com um profissional.',
  circ: 'Indicado para quem tem pouco tempo e quer força e fôlego no mesmo treino. Pode ajudar a reduzir gordura, junto com a alimentação.',
  calis: 'Indicado para treinar com pouco equipamento e ganhar força nos braços, peito e ombros. Ainda há poucos estudos sobre ganho de massa nas pernas.',
  hib: 'Indicado para juntar força, massa e saúde do coração. Se seu foco é explosão, separe a musculação do cardio.',
};
const PPL = 'Prática para 3 ou 6 dias. Com 6 dias, cada músculo treina 2 vezes por semana.';
export const INDICADO_DIV: Readonly<Record<string, string>> = {
  full: 'Prática para quem treina 2 ou 3 dias. Se faltar um dia, nenhum músculo fica sem treino na semana.',
  ul: 'Prática para 4 dias: cada parte do corpo treina 2 vezes por semana.',
  ppl: PPL,
  abc: PPL,
  abcd: 'Prática para 4 dias, para quem prefere focar em poucos músculos por treino.',
  abcde: 'Prática para 5 dias, para quem gosta de um músculo por dia. Cada treino precisa ter mais séries.',
};
/** como cada divisão funciona, em uma linha */
export const COMO_DIV: Readonly<Record<string, string>> = {
  full: 'Todos os grandes músculos em cada treino.',
  ul: 'Alterna parte de cima e pernas.',
  ppl: 'Três treinos: peito, ombro e tríceps; costas e bíceps; pernas.',
  abc: 'A: peito e tríceps · B: costas e bíceps · C: pernas e ombros.',
  abcd: 'A: peito e tríceps · B: costas e bíceps · C: pernas · D: ombros e abdômen.',
  abcde: 'A: peito · B: costas · C: pernas · D: ombros · E: braços.',
};
export const DIV_IGUAL = 'Com o mesmo total de séries na semana, as divisões dão resultado parecido. Escolha a que você consegue manter.';
export const SO_SUGESTAO = 'É só uma sugestão: você pode escolher qualquer estilo.';
export const SAUDE_NAO_INFORMADA = 'Se você tem algum problema de saúde, prefira o Tradicional: é mais simples controlar a carga e o ritmo.';

/** a frase inteira fica num só texto para a tradução funcionar */
const TRAD_MANTEM = ['trad', 'Sugerido para você: Tradicional. Mantém força e massa.'] as const;
const POR_OBJ: Readonly<Record<string, readonly [string, string]>> = {
  'Hipertrofia': ['trad', 'Sugerido para você: Tradicional. É o estilo com mais estudos para ganhar massa.'],
  'Emagrecimento': ['circ', 'Sugerido para você: Circuito. Junta força e fôlego em pouco tempo. A alimentação também conta.'],
  'Recomposição corporal': ['trad', 'Sugerido para você: Tradicional. Ajuda a ganhar músculo e a reduzir um pouco a gordura.'],
  'Manutenção': ['hib', 'Sugerido para você: Híbrido. Junta força e saúde do coração.'],
  'Desempenho esportivo': ['func', 'Sugerido para você: Funcional. Em atletas, melhora velocidade, agilidade e potência.'],
};
const CUIDADO = ['trad', 'Sugerido para você: Tradicional. Pelos cuidados do seu perfil, é mais simples controlar a carga e o ritmo nele.'] as const;

/** algum cuidado de saúde informado aqui ou no MeuPrato (escolha alimentar não conta) */
export function temCuidado(c: CtxTreino): boolean {
  const g = c.cfg as Record<string, unknown>, lista = (x: unknown): boolean => Array.isArray(x) && x.length > 0;
  return lista(g.esp) || lista(g.dores) || !!g.lims || !!g.assim || cautela(c) || idoso(c) || jovem(c)
    || /Gestante|Pressão alta|Diabetes|Mounjaro|bariátrica/.test(String((c.cad as Record<string, unknown>).perfis || ''));
}
/** a etapa de saúde do questionário já foi respondida? */
export const saudeInformada = (c: CtxTreino): boolean => Array.isArray((c.cfg as Record<string, unknown>).parq);

/** [estilo, frase com o motivo], ou null quando falta o objetivo ou a idade. Nunca devolve o Cross Training. */
export function sugestaoEstilo(c: CtxTreino): readonly [string, string] | null {
  const o = POR_OBJ[String((c.cad as Record<string, unknown>).objetivo || '')];
  if (!o || num(c.cad.idade) == null) return null;
  if (temCuidado(c)) return CUIDADO;
  if (o[0] === 'hib' && (!c.cfg.nivel || c.cfg.nivel === 'Iniciante')) return TRAD_MANTEM;
  return o;
}

/** quadro do estilo escolhido: para quem é, como é o treino (abre ao tocar) e a sugestão do app */
export function fichaEstilo(c: CtxTreino, k: string, detalhe: boolean): string {
  const e = ESTILOS_T.find((x) => x[0] === k) || ESTILOS_T[0]!, sg = sugestaoEstilo(c), saude = !detalhe && !saudeInformada(c) && !temCuidado(c);
  return `<b class="mf-t">${esc(e[1])}</b><span class="mf-p">${esc(INDICADO[e[0]] || '')}</span>${detalhe ? `<details class="mf-d"><summary>Como é este treino</summary><span>${esc(e[2])}</span></details>` : ''}${sg ? `<span class="mf-s"><span>${esc(sg[1])}</span>${sg[0] === e[0] ? '' : ` <span>${esc(SO_SUGESTAO)}</span>`}</span>` : ''}${saude ? `<span class="mf-n">${esc(SAUDE_NAO_INFORMADA)}</span>` : ''}`;
}
