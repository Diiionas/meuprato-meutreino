/**
 * Metas diárias: gasto de repouso (Mifflin-St Jeor ou Katch-McArdle), fator de atividade, déficit/superávit,
 * proteína, gordura, carboidrato e fibras. Mesmas regras e números do app original.
 */
import { FORA, GEST_KCAL, gestFase, type Cadastro } from '../cadastro/questoes';
import { perf } from '../alimentos/restricoes';
import { iso, num } from '../../shared/lib/format';
import { IDADE_MIN, catAtiv, eerAdo, zImc } from './adolescentes';
import type { AjustesMetas, Avaliacao, GorduraPrecisa, Metas, Registro } from './tipos';

export interface DadosMetas {
  cad: Cadastro;
  aj: AjustesMetas;
  reg: Record<string, Registro>;
  avals: readonly Avaliacao[];
}

/** Pesagens válidas, da mais antiga para a mais recente. */
export function regs(reg: Record<string, Registro>): (Registro & { peso: number })[] {
  return Object.values(reg)
    .filter((r): r is Registro & { peso: number } => !!r && !!r.data && typeof r.peso === 'number')
    .sort((a, b) => (a.data < b.data ? -1 : 1));
}

export function pesoAtual(reg: Record<string, Registro>, cad: Cadastro): number | null {
  const L = regs(reg);
  return L.length ? L[L.length - 1]!.peso : num(cad.peso);
}

export function fatorAuto(c: Cadastro): number {
  const i = (FORA as readonly string[]).indexOf(c.fora ?? '');
  const base = i >= 0 ? [1.2, 1.3, 1.4, 1.5][i]! : 1.3;
  return Math.round((base + Math.min(7, num(c.treinos) || 0) * 0.03) * 1000) / 1000;
}

/** % de gordura medido por método preciso (não pela fita), nos últimos 180 dias: usado na TMB de Katch-McArdle. */
export const MET_PRECISO = ['Bioimpedância', 'Dobras cutâneas', 'DEXA'];
export function gorduraPrecisa(avals: readonly Avaliacao[], cad: Cadastro, agora = Date.now()): GorduraPrecisa | null {
  const lim = iso(new Date(agora - 180 * 864e5));
  const a = (avals || []).find((x) => num(x.gordura) != null && MET_PRECISO.includes(x.metodo ?? '') && x.data >= lim);
  if (a) return { g: num(a.gordura)!, met: a.metodo!, data: a.data };
  const g = num(cad.gordura);
  if (g != null && MET_PRECISO.includes(cad.metodo ?? '')) return { g, met: cad.metodo!, data: null };
  return null;
}

export function metas({ cad: c, aj, reg, avals }: DadosMetas, agora = Date.now()): Metas | null {
  const idade = num(c.idade);
  const alt = num(c.altura);
  const peso = pesoAtual(reg, c);
  if (!idade || !alt || !peso || !c.sexo) return null;
  const f = c.sexo === 'Feminino';
  const imc = peso / (alt / 100) ** 2;
  const obj = c.objetivo || 'Manutenção';
  const gp = idade >= 18 ? gorduraPrecisa(avals, c, agora) : null;
  const gOk = !!gp && gp.g >= 3 && gp.g <= 60;
  const tmbMif = 10 * peso + 6.25 * alt - 5 * idade + (f ? -161 : 5);
  const mm = gOk ? peso * (1 - gp!.g / 100) : null;
  const tmb = gOk ? 370 + 21.6 * mm! : tmbMif;
  const fatorA = fatorAuto(c);
  const fator = num(aj.fator) || fatorA;
  const ado = idade < 18 && idade >= IDADE_MIN;
  const zimc = ado ? zImc(f, idade, imc) : null;
  let defA =
    ({ Emagrecimento: imc < 25 ? 0.1 : 0.2, 'Recomposição corporal': imc >= 27 ? 0.2 : 0.1, Manutenção: 0, Hipertrofia: imc < 22 ? -0.1 : -0.05, 'Desempenho esportivo': 0 } as Record<string, number>)[obj] ?? 0;
  const pfl = perf(c);
  const gest = pfl.gest;
  const gi = gest ? gestFase(c) : -1;
  const gExtra = gi >= 0 ? GEST_KCAL[gi]! : 0;
  const gProt = gi >= 1 ? 25 : 0;
  if (imc < 18.5 || ado || gest) defA = Math.min(defA, 0);
  if (ado || gest) defA = 0;
  if (imc < 17 && !gest) defA = -0.1;
  let def = num(aj.def) != null ? num(aj.def)! / 100 : defA;
  if (imc < 18.5 || ado || gest) def = Math.min(def, 0);
  /* Revisão 2026-12: déficit automático limitado a 500 kcal/dia (Murphy & Koehler 2022; Garthe 2011) */
  const defP = defA;
  const getA = tmb * fator;
  if (defA > 0 && getA > 0) defA = Math.min(defA, 500 / getA);
  if (num(aj.def) == null) def = defA;
  /* déficit planejado de 20%: proteína 2,0 g/kg (Helms 2014) */
  const ref = imc >= 30 ? 25 * (alt / 100) ** 2 : peso;
  const gkg = imc >= 30 ? 2.2 : defP >= 0.2 ? 2.0 : ({ Manutenção: 1.6, 'Desempenho esportivo': 1.6 } as Record<string, number>)[obj] || 1.8;
  const ibw = 25 * (alt / 100) ** 2;
  let protA = ref * gkg;
  if (pfl.bari) protA = Math.max(60, 1.5 * ibw);
  else if (pfl.glp1) protA = Math.min(140, Math.max(80, ref * 1.6));
  if (gest) protA = Math.max(60, ref * 1.2) + gProt;
  if (ado) {
    const cat = catAtiv(c);
    const eer = eerAdo(f, idade, alt, peso, cat) * (zimc != null && zimc < -2 ? 1.1 : 1) + gExtra;
    const gk = (num(c.treinos) || 0) >= 3 ? 1.3 : idade < 14 ? 0.95 : 0.85;
    const pa = peso * gk + gProt;
    const g = (eer * 0.3) / 9;
    return { idade, alt, peso, imc, obj, tmb, fator: eer / tmb, fatorA: eer / tmb, def: 0, defA: 0, get: eer, meta: eer, prot: pa, protA: pa, gord: g, carb: Math.max(0, (eer - pa * 4 - g * 9) / 4), fib: (eer / 1000) * 14, ref: peso, gkg: gk, ado, zimc, cat, ajustado: false };
  }
  const get = tmb * fator;
  const meta = get * (1 - def) + gExtra;
  const prot = num(aj.prot) || protA;
  const gord = (meta * 0.25) / 9;
  const carb = Math.max(0, (meta - prot * 4 - gord * 9) / 4);
  return {
    idade, alt, peso, imc, obj, tmb, tmbMif,
    km: gOk ? { g: gp!.g, met: gp!.met, data: gp!.data, mm: mm! } : null,
    fator, fatorA, def, defA, get, meta, prot, protA, gord, carb, fib: (meta / 1000) * 14, ref, gkg,
    ado: false, zimc: null, gest, gExtra,
    ajustado: Object.values(aj || {}).some((v) => v != null && v !== ''),
  };
}

/** Faixa de ritmo semanal (% do peso) esperada para o objetivo. */
export function faixaObj(m: Pick<Metas, 'obj' | 'imc'>): readonly [number, number] {
  return (
    ({ Emagrecimento: [0.5, 1], 'Recomposição corporal': m.imc >= 27 ? [0.5, 1] : [0, 0.5], Manutenção: [-0.25, 0.25], Hipertrofia: [-0.5, -0.25], 'Desempenho esportivo': [-0.25, 0.25] } as Record<string, [number, number]>)[m.obj] || [-0.25, 0.25]
  );
}
