/** Gasto real estimado pelos registros, revisões sugeridas e triagem de energia baixa para treinar (REDs). */
import { dt, iso, nf, num } from '../../shared/lib/format';
import { paraTela } from '../../shared/lib/unidades';
import { soma } from '../alimentos/itens';
import { tLista, type Contexto } from '../contexto';
import { rdAdd } from '../prontidao/prontidao';
import { tendencia } from './acompanhamento';
import { regs } from './calculo';
import type { Metas } from './tipos';

export type GastoReal =
  | { falta: true; dias: number; pesos: number; span?: number }
  | { falta?: false; gasto: number; ing: number; kgSem: number; dias: number; pesos: number; span: number };

/** Gasto real: média do que foi comido (dias com o plano todo marcado) menos a variação do peso (regressão linear, 7700 kcal/kg). */
export function gastoReal(c: Contexto): GastoReal | null {
  if (!c.plano) return null;
  const n = c.plano.refeicoes.length;
  const kc = c.plano.refeicoes.map((r) => soma(r.itens).kcal);
  const ini = iso(new Date(c.agora - 28 * 864e5));
  const dias: number[] = [];
  for (let i = 1; i <= 28; i++) {
    const d = iso(new Date(c.agora - i * 864e5));
    const r = c.dias[d];
    if (r && Array.isArray(r.ref) && r.ref.slice(0, n).filter(Boolean).length === n) dias.push(kc.reduce((a, b) => a + b, 0) + (+(r.extraKcal ?? 0) || 0));
  }
  const P = regs(c.reg).filter((r) => r.data >= ini);
  if (dias.length < 10 || P.length < 6) return { falta: true, dias: dias.length, pesos: P.length };
  const t0 = dt(P[0]!.data).getTime();
  const xs = P.map((r) => (dt(r.data).getTime() - t0) / 864e5);
  const ys = P.map((r) => r.peso);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const span = xs[xs.length - 1]!;
  if (span < 14) return { falta: true, dias: dias.length, pesos: P.length, span };
  const inc = xs.reduce((a, x, i) => a + (x - mx) * (ys[i]! - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const ing = dias.reduce((a, b) => a + b, 0) / dias.length;
  return { gasto: Math.round(ing - inc * 7700), ing: Math.round(ing), kgSem: inc * 7, dias: dias.length, pesos: P.length, span: Math.round(span) };
}

export type AcaoRevisao = { tipo: 'atualizarTreinos'; n: number } | { tipo: 'verMetas' } | { tipo: 'registrarPeso' };
export interface Revisao { t: string; p: string; acao: AcaoRevisao }

/** Revisões sugeridas: explicadas, nada muda sem o ok da pessoa. */
export function revisoes(c: Contexto): Revisao[] {
  const L: Revisao[] = [];
  const T = tLista(c);
  const h = iso(new Date(c.agora));
  if (T.length) {
    const i28 = rdAdd(h, -27);
    const dias = new Set(T.filter((x) => x.data >= i28 && x.data <= h).map((x) => x.data)).size;
    const porSem = Math.round(dias / 4);
    const cad = num(c.cad.treinos);
    if (dias >= 4 && cad != null && Math.abs(porSem - cad) >= 2)
      L.push({ t: `Pelo MeuTreino, você tem treinado cerca de ${porSem} dias por semana, mas seu perfil diz ${cad}.`, p: 'Os treinos por semana entram no cálculo do seu gasto. Atualizar deixa a meta mais perto da sua rotina real.', acao: { tipo: 'atualizarTreinos', n: porSem } });
    const mn = (a: number, b: number) => T.filter((x) => x.data >= rdAdd(h, a) && x.data <= rdAdd(h, b)).reduce((t, x) => t + (+(x.min ?? 0) || 0), 0);
    const m14 = mn(-13, 0);
    const p14 = mn(-27, -14);
    if (p14 >= 90 && m14 >= p14 * 1.3)
      L.push({ t: `Seu tempo de treino subiu ${Math.round((m14 / p14 - 1) * 100)}% nas últimas 2 semanas (${m14} min contra ${p14} min).`, p: 'Com mais treino, você gasta mais energia. Acompanhe o peso: se cair mais rápido que o planejado, revise a meta.', acao: { tipo: 'verMetas' } });
  }
  const R = regs(c.reg);
  if (R.length && (dt(h).getTime() - dt(R[R.length - 1]!.data).getTime()) / 864e5 > 14)
    L.push({ t: 'Seu último peso registrado tem mais de 2 semanas.', p: 'Sem pesagens recentes, os ajustes da meta ficam menos confiáveis.', acao: { tipo: 'registrarPeso' } });
  return L;
}

/**
 * Triagem de baixa disponibilidade energética (REDs): educativa, não é diagnóstico.
 * Base: consenso do COI 2023 (Mountjoy et al.). `adiadoAte`: data até quando a pessoa pediu para não lembrar.
 */
export function riscoREDs(c: Contexto, m: Metas | null, adiadoAte: string | null): { mot: string[]; f: boolean } | null {
  if (!m || m.ado) return null;
  const h = iso(new Date(c.agora));
  if (adiadoAte && adiadoAte >= h) return null;
  const ini = iso(new Date(c.agora - 27 * 864e5));
  let td = 0;
  let min = 0;
  for (const [d, r] of Object.entries(c.dias || {}))
    if (d >= ini && d <= h && r && r.treino) {
      td++;
      min += +(r.treinoMin ?? 0) || 60;
    }
  const alto = td >= 18 || min >= 1200;
  const t = tendencia(c.reg);
  const perda = !!(t && t.span >= 14 && t.ritmo != null && t.ritmo < -0.01 * m.peso);
  const g = gastoReal(c);
  const come = !!(g && !g.falta && g.ing < 0.75 * g.gasto);
  const defA = m.def >= 0.2;
  const baixo = m.imc < 18.5;
  const mot: string[] = [];
  if (alto) mot.push(`${td} dias de treino nas últimas 4 semanas`);
  if (defA) mot.push(`meta com ${Math.round(m.def * 100)}% abaixo do seu gasto`);
  if (come) mot.push('pelos registros, você come bem menos do que gasta');
  if (perda) mot.push(`perda de ${nf(paraTela(Math.abs(t!.ritmo!), c.unid))} ${c.unid} por semana (mais de 1% do peso)`);
  if (baixo) mot.push(`IMC de ${nf(m.imc)}, abaixo de 18,5`);
  const risco = (alto && (defA || come || perda)) || (baixo && (m.def > 0 || perda || come));
  return risco ? { mot, f: c.cad.sexo === 'Feminino' } : null;
}
