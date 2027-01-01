/**
 * Troca de exercício (1º/1/2027): quais opções parecem mais com o exercício atual e quando a faixa de repetições
 * precisa mudar. A troca fica guardada no espaço do dia em `tr` (por local); a faixa é calculada na hora de mostrar, e o
 * espaço do plano não muda. Assim, voltar ao exercício de antes devolve a faixa original, e treinos já salvos ficam iguais.
 */
import { COMPAT } from './compat';
import { GRUPO_X, PAD_G, PI } from './dados/biblioteca';
import { FICHA } from './dados/ficha';
import { ESPECIAIS, SIMPLES } from './dados/regras';
import { MUSC } from './dados/textos';
import { ehCorpo, estiloT, exsDoDia, soCorpo, zonaEx, type DiaPlano, type Espaco } from './nota';
import { nivelN, presc } from './prescricao';
import { ehTempo } from './progressao';
import type { CtxTreino, Exercicio } from './tipos';

const grupo = (x: Exercicio): string | undefined => FICHA[x.id]?.g || GRUPO_X[x.id] || PAD_G[x.pd];
const musculos = (x: Exercicio): readonly (readonly string[])[] => FICHA[x.id]?.m || MUSC[x.id] || [[], []];
/** parte em comum entre duas listas, de 0 a 1 */
function comum(a: readonly string[] = [], b: readonly string[] = []): number {
  const t = new Set([...a, ...b]).size;
  return t ? a.filter((x) => b.includes(x)).length / t : 0;
}
/** nome sem o equipamento: "Rosca martelo com halteres" vira rosca, martelo. A primeira palavra é a família do movimento */
const EQUIP = /^(com|para|halter|halteres|barra|polia|máquina|elástico|kettlebell|smith|banco|chão|anilha|corda)$/;
const palavras = (x: Exercicio): string[] => (x.n.toLowerCase().match(/[a-zà-ú]{4,}/g) || []).filter((w, i) => !i || !EQUIP.test(w));
const explosivo = (x: Exercicio): boolean => !!FICHA[x.id]?.pot || grupo(x) === 'Pliometria e potência' || (grupo(x) === 'Levantamento olímpico' && !/thruster/.test(x.id));

/** quanto b serve no lugar de a: músculo e movimento pesam mais; equipamento, nível e costume desempatam */
export function semelhanca(c: CtxTreino, a: Exercicio, b: Exercicio): number {
  const fa = FICHA[a.id] || {}, fb = FICHA[b.id] || {}, [p1, s1] = musculos(a), [p2, s2] = musculos(b), n = nivelN(c), ind = (fa.s || []).indexOf(b.id), w1 = palavras(a), w2 = palavras(b);
  let v = 0;
  if (a.pd === b.pd) v += 3;
  if (grupo(a) === grupo(b)) v += 2;
  /* subgrupos dentro da mesma lista (adutor e abdutor são músculos opostos; encolhimento não é ombro) */
  v += PI[a.id] === PI[b.id] ? 1 : -3;
  v += 2 * comum(p1, p2) + 0.5 * comum(s1, s2);
  v += (w1[0] === w2[0] ? 1.5 : 0) + 3 * comum(w1.slice(1), w2.slice(1));
  if (fa.vf && fa.vf === fb.vf) v += 1;
  if (ind >= 0) v += 2 - Math.min(ind, 4) * 0.25;
  if (!!fa.uni === !!fb.uni) v += 0.5;
  if (zonaEx(a) === zonaEx(b)) v += 1;
  if (ehCorpo(a) !== ehCorpo(b)) v -= 0.7;
  /* salto no lugar de agachamento, ou prancha no lugar de abdominal, é outro tipo de esforço */
  if (explosivo(a) !== explosivo(b)) v -= 3;
  if (ehTempo(a.id) !== ehTempo(b.id)) v -= 1.5;
  v -= 0.6 * (a.lv > n && b.lv < a.lv ? 0 : Math.abs(a.lv - b.lv)) + 1.5 * Math.max(0, b.lv - Math.max(n, a.lv));
  if (SIMPLES.has(b.id)) v += 1;
  if (ESPECIAIS.has(b.id)) v -= 0.6;
  if (estiloT(c) === 'calis' && soCorpo(b)) v += 2;
  return v;
}

const SO_DESCIDA = new Set(['barra_neg', 'mergulho_neg', 'hspu_neg', 'muscle_up_neg']);
const ISOLA_PD = new Set(['bi', 'tr', 'el', 'po', 'cr', 'ex', 'fl', 'pa']);
/** isolados que ficam em listas de exercícios compostos */
const ISOLA_ID = /^(pulldown|abd_(pe|deitado)|abducao|pullover|coice|kickback|gluteo_(4|multi)|hidrante|face_pull)/;
const isolado = (x: Exercicio): boolean => (ISOLA_PD.has(x.pd) && FICHA[x.id]?.vf !== 'composto' && !/^(flexao|mergulho|supino|jm_press|nordico|glute_ham)/.test(x.id)) || grupo(x) === 'Adutores e abdutores' || ISOLA_ID.test(x.id);
const LEVES = new Set(['sentar_levantar', 'agacha_livre', 'flexao_parede', 'flexao_joelho', 'superman', 'ponte']);
/** sem ajuste de carga, mas difíceis, ou que não se contam em repetições: a faixa do treino fica */
const COMO_ESTA = /^(nordico|sissy$|rollout|flexora_(s|toalha|desl)|parada_|carregamento|caminhada_|fazendeiro)/;
/** só o corpo, elástico ou suspensão: não dá para aumentar a carga aos poucos */
const semCarga = (x: Exercicio): boolean => !x.eq || x.eq.split('|').every((a) => /^[es]$/.test(a));

/** faixa de repetições para o exercício escolhido na troca; null quando a do treino já serve */
export function faixaTroca(c: CtxTreino, sl: Espaco, ex: Exercicio): [number, number] | null {
  const { lo, hi } = sl, n = nivelN(c);
  if (lo == null || hi == null || sl.t === 'R' || sl.pot || sl.skill || sl.seg || sl.cb != null) return null;
  if (ehTempo(ex.id) || COMO_ESTA.test(ex.id) || ['ca', 'rf', 'eq', 'iso', 'mo'].includes(ex.pd)) return null;
  const nova = ((): [number, number] | null => {
    /* só a descida cansa muito mais o músculo (mesma regra da montagem) */
    if (SO_DESCIDA.has(ex.id)) return hi > 6 ? [4, 6] : null;
    if (ex.id === 'turco_k') return hi > 5 ? [3, 5] : null;
    /* saltos e levantamentos explosivos: poucas repetições, todas rápidas. Arremessos de bola e kettlebell ficam como estão */
    if (explosivo(ex) && !/^[wk]$/.test(ex.eq) && ex.id !== 'pogo') return hi > 6 ? [4, 6] : null;
    /* difícil com o peso do corpo (barra fixa, mergulho, pistola): a carga não diminui, então o alvo precisa caber */
    if (ex.lv === 3 && soCorpo(ex)) return n < 3 ? (hi > 8 ? [4, 8] : null) : hi > 12 ? [6, 10] : null;
    /* isolado com carga de exercício pesado sobrecarrega uma articulação só */
    if (isolado(ex) && !semCarga(ex)) { if (lo >= 8) return null; const p = presc(c, 'A', ex.pd); return [p.lo, p.hi]; }
    /* fácil demais para poucas repetições: sem carga, o estímulo vem de chegar perto da falha */
    if (semCarga(ex) && ex.lv <= 2 && hi <= 10 && (LEVES.has(ex.id) || ex.lv < n || (lo < 8 && ex.lv <= n))) return n >= 3 ? [12, 20] : [10, 15];
    /* de volta de um exercício sem carga para um composto com carga */
    if (hi > 15 && /[bhm]/.test(ex.eq) && ex.pd !== 'co' && !isolado(ex) && !/anilha|garrafa/.test(ex.id)) { const p = presc(c, sl.t, ex.pd); return [p.lo, p.hi]; }
    return null;
  })();
  return nova && (nova[0] !== lo || nova[1] !== hi) ? nova : null;
}

/** espaço com a faixa do exercício trocado pela pessoa neste local */
export function espacoEx(c: CtxTreino, sl: Espaco, ex: Exercicio | null | undefined, local: string): Espaco {
  if (COMPAT.original || !ex || sl.tr?.[local] !== ex.id) return sl;
  const f = faixaTroca(c, sl, ex);
  return f ? { ...sl, lo: f[0], hi: f[1] } : sl;
}
/** dia como a pessoa vai treinar neste local. Sem troca que mude a faixa, devolve o mesmo objeto */
export function diaNoLocal(c: CtxTreino, dia: DiaPlano, local: string, exs: (Exercicio | null)[] = exsDoDia(c, dia, local)): DiaPlano {
  const slots = dia.slots.map((sl, i) => espacoEx(c, sl, exs[i], local));
  return slots.some((sl, i) => sl !== dia.slots[i]) ? { ...dia, slots } : dia;
}
/** guarda a troca no espaço (altera o objeto recebido) e diz se a faixa de repetições mudou */
export function trocarNoEspaco(c: CtxTreino, sl: Espaco, ex: Exercicio, local: string, antes?: Exercicio | null): { de: string; para: string } | null {
  const f = (e: Espaco) => `${e.lo}–${e.hi}`, de = f(espacoEx(c, sl, antes, local));
  sl.esc = { ...(sl.esc || {}), [local]: ex.id };
  sl.tr = { ...(sl.tr || {}), [local]: ex.id };
  const para = f(espacoEx(c, sl, ex, local));
  return de !== para && !ehTempo(ex.id) && !(antes && ehTempo(antes.id)) && !sl.seg ? { de, para } : null;
}
