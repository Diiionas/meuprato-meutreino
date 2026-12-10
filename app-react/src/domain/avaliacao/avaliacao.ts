/** Avaliação física: medidas, indicadores (IMC, cintura/altura, cintura/quadril, % de gordura da Marinha) e assimetrias. */
import type { Cadastro } from '../cadastro/questoes';
import { num } from '../../shared/lib/format';
import { GUIA } from './guias';

export const MED = [['peso', 'Peso', 'kg'], ['gordura', '% de gordura', '%'], ['cintura', 'Cintura', 'cm'], ['abdomen', 'Abdômen', 'cm'], ['quadril', 'Quadril', 'cm'], ['pescoco', 'Pescoço', 'cm'], ['braco', 'Braço', 'cm'], ['braco_o', 'Braço (outro lado)', 'cm'], ['coxa', 'Coxa', 'cm'], ['coxa_o', 'Coxa (outro lado)', 'cm']] as const;
export const POSES = [['frente', 'Frente'], ['lado', 'Lado'], ['costas', 'Costas']] as const;
export type Pose = (typeof POSES)[number][0];
export const AV_ETAPAS = ['Peso e altura', 'Medidas principais', 'Medidas extras', 'Fotos'] as const;

export interface AvaliacaoFisica {
  id: string;
  data: string;
  metodo?: string;
  obs?: string;
  altura?: number | string;
  ladoMed?: string;
  fotos?: Partial<Record<Pose, string>>;
  [k: string]: unknown;
}

export interface Indicadores { imc?: number; rce?: number; rcq?: number; gNavy?: number }

export function indic(x: Record<string, unknown>, cad: Cadastro): Indicadores {
  const alt = num(x.altura) || num(cad.altura);
  const f = cad.sexo === 'Feminino';
  const idade = num(cad.idade);
  const ado = idade != null && idade < 18;
  const o: Indicadores = {};
  const peso = num(x.peso), ci = num(x.cintura), q = num(x.quadril), pe = num(x.pescoco), ab = num(x.abdomen);
  if (peso && alt) o.imc = peso / (alt / 100) ** 2;
  if (ci && alt) o.rce = ci / alt;
  if (ci && q) o.rcq = ci / q;
  if (!ado && alt && pe) {
    const lg = Math.log10;
    let g: number | null = null;
    if (!f && (ab || ci) && (ab || ci)! > pe) g = 495 / (1.0324 - 0.19077 * lg((ab || ci)! - pe) + 0.15456 * lg(alt)) - 450;
    if (f && ci && q && ci + q > pe) g = 495 / (1.29579 - 0.35004 * lg(ci + q - pe) + 0.221 * lg(alt)) - 450;
    if (g != null && g > 2 && g < 60) o.gNavy = g;
  }
  return o;
}

export function classInd(k: string, v: number, cad: Cadastro): [string, string] {
  const f = cad.sexo === 'Feminino';
  const ado = num(cad.idade) != null && num(cad.idade)! < 18;
  if (k === 'imc') {
    if (ado) return ['use as curvas da OMS por idade', ''];
    return v < 18.5 ? ['baixo peso', 'warn'] : v < 25 ? ['eutrofia (peso adequado)', 'ok'] : v < 30 ? ['sobrepeso', 'warn'] : ['obesidade', 'bad'];
  }
  if (k === 'rce') return v < 0.5 ? ['adequada', 'ok'] : v < 0.6 ? ['risco aumentado', 'warn'] : ['risco alto', 'bad'];
  if (k === 'rcq') return v < (f ? 0.85 : 0.9) ? ['adequada', 'ok'] : ['risco aumentado', 'warn'];
  return ['estimativa', ''];
}

/** Perimetria dos dois lados: diferença em cm e em %. */
export function assimAv(x: Record<string, unknown>) {
  const L: { k: string; n: string; dif: number; pct: number; menor: string }[] = [];
  for (const [k, n] of [['braco', 'Braço'], ['coxa', 'Coxa']] as const) {
    const a = num(x[k]), b = num(x[k + '_o']);
    if (a == null || b == null) continue;
    const dif = Math.abs(a - b);
    const pct = (dif / Math.max(a, b)) * 100;
    const lm = x.ladoMed === 'esq' ? 'esq' : 'dir';
    const menor = a < b ? lm : lm === 'dir' ? 'esq' : 'dir';
    L.push({ k, n, dif, pct, menor: dif < 0.05 ? '' : menor });
  }
  return L;
}

export const CAMPOS_ETAPA: readonly (readonly string[])[] = [['peso', 'altura'], ['cintura', 'abdomen', 'quadril', 'pescoco'], ['braco', 'braco_o', 'coxa', 'coxa_o', 'abdomen', 'gordura'], []];

/** Valida uma etapa do formulário. `v` traz o texto de cada campo presente (ausente = campo fora da tela). */
export function avValida(n: number, v: Record<string, string | undefined>, data: string, emLb: boolean): string {
  const lim: Record<string, [number, number]> = { peso: emLb ? [44, 661] : [20, 300], altura: [100, 230], cintura: [40, 200], abdomen: [40, 200], quadril: [50, 200], pescoco: [20, 70], braco: [15, 70], coxa: [25, 100], braco_o: [15, 70], coxa_o: [25, 100], gordura: [2, 70] };
  if (n === 0 && !data) return 'Escolha a data.';
  for (const k of CAMPOS_ETAPA[n]!) {
    const t = v[k];
    if (t == null || t === '') continue;
    const x = num(t);
    const [a, b] = lim[k]!;
    if (x == null || x < a || x > b) return `Confira ${(GUIA[k] ? GUIA[k]!.t : (MED.find((m) => m[0] === k) || [, '% de gordura'])[1]!).toLowerCase()}: o valor deve ficar entre ${a} e ${b}.`;
  }
  if (n === 1) {
    const ci = num(v.cintura), q = num(v.quadril);
    if (ci && q && ci > q * 1.4) return 'A cintura ficou bem maior que o quadril. Confira se as medidas não foram trocadas.';
  }
  return '';
}
