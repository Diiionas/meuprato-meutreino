/**
 * Equipamentos, limitações e candidatos de cada espaço do treino (eqDe, temEq, limLetras, limExcl, limOk, baseLista,
 * candidatos e novoOk do original).
 */
import { EX, EXL_IDS, ISOH, LOCAIS, NOVOS_IDS, REFL } from './dados/biblioteca';
import { REG } from './dados/regras';
import { COMPAT } from './compat';
import { dorBloqueia, dores } from './dor';
import { temEsp } from './perfil';
import type { CtxTreino, Exercicio } from './tipos';

/** Exercícios novos da biblioteca só entram em planos montados depois deles (bib ≥ 2) ou enquanto um plano é gerado. */
export const novoOk = (c: CtxTreino, x: Exercicio): boolean => !NOVOS_IDS.has(x.id) || !!c.gerando || !c.plano || (c.plano.bib || 0) >= 2;

/** Regras de escolha de 30/12/2026 (calistenia só com o corpo, circuito final variado...): valem para planos montados
 *  depois delas (bib ≥ 3) ou enquanto um plano é gerado. Treinos já salvos continuam com os mesmos exercícios. */
export const regrasNovas = (c: CtxTreino): boolean => !COMPAT.original && (!!c.gerando || !c.plano || (c.plano.bib || 0) >= 3);

/** letras de equipamento disponíveis no local */
export function eqDe(c: CtxTreino, local: string): string {
  if (local === 'casa') return c.cfg.casaEq || '';
  return (LOCAIS[local] || LOCAIS.viagem!)[1];
}

export const temEq = (ex: Exercicio, eqs: string): boolean => !ex.eq || ex.eq.split('|').some((alt) => alt.split('+').every((ch) => eqs.includes(ch)));

/** letras a evitar: limitações da pessoa + situações especiais */
export function limLetras(c: CtxTreino): string {
  if (!Array.isArray(c.cfg.dores)) return c.cfg.lims || '';
  return [...new Set(dores(c).filter((d) => d.antigo).map((d) => REG[d.reg]!.letra).filter(Boolean))].join('');
}
export function limExcl(c: CtxTreino, semUser?: boolean): string {
  let x = semUser ? '' : limLetras(c);
  if (temEsp(c, 'g')) x += 'SX';
  if (temEsp(c, 'o') || temEsp(c, 'fv')) x += 'F';
  if (temEsp(c, 'fv')) x += 'X';
  return x;
}
export const limOk = (c: CtxTreino, ex: Exercicio, semUser?: boolean): boolean =>
  ![...limExcl(c, semUser)].some((ch) => ex.lim.includes(ch)) && (!!semUser || !dorBloqueia(c, ex));

/** Lista de partida: reforço da região (rf), isométricos medidos em segundos (iso) ou o padrão de movimento.
 *  Como no original, ids que não existirem na biblioteca viram undefined e são descartados em candidatos. */
export function baseLista(pd: string, lim?: string): (Exercicio | undefined)[] {
  if (pd === 'rf') return (REFL[lim ?? ''] || []).map((id) => EX[id]);
  if (pd === 'iso') return ISOH.map((id) => EX[id]);
  return EXL_IDS.map((id) => EX[id]!).filter((x) => x.pd === pd);
}

export function candidatos(c: CtxTreino, pd: string, local: string, ignoraLim?: boolean, lim?: string, todos?: boolean): Exercicio[] {
  const eqs = eqDe(c, local), esp = pd === 'rf' || pd === 'iso';
  return baseLista(pd, lim).filter((x): x is Exercicio =>
    !!x && (!!todos || novoOk(c, x)) && temEq(x, eqs) && (ignoraLim ? limOk(c, x, true) : limOk(c, x, esp && pd === 'rf')));
}
