/**
 * Adolescentes (12 a 17 anos).
 * Energia: necessidade estimada de energia para 3 a 18 anos (NASEM, DRI de energia, 2023), com o custo do crescimento.
 * IMC por idade: referência OMS 2007 (5 a 19 anos), valores L, M e S no meio de cada idade.
 */
import { FORA, type Cadastro } from '../cadastro/questoes';
import { num } from '../../shared/lib/format';

export const IDADE_MIN = 12;

type LMS = readonly [number, number, number];
const LMS_OMS: { M: Record<number, LMS>; F: Record<number, LMS> } = {
  M: { 12: [-1.7511, 17.8704, 0.1172], 13: [-1.6732, 18.6148, 0.12055], 14: [-1.5615, 19.3937, 0.1231], 15: [-1.4263, 20.1427, 0.12501], 16: [-1.2762, 20.8287, 0.1265], 17: [-1.1129, 21.4354, 0.12777] },
  F: { 12: [-1.3621, 18.3986, 0.13295], 13: [-1.2739, 19.1931, 0.1358], 14: [-1.1788, 19.907, 0.13808], 15: [-1.0838, 20.4769, 0.13991], 16: [-0.9898, 20.8863, 0.14142], 17: [-0.8944, 21.1586, 0.14271] },
};

/** Escore-z do IMC para a idade. */
export function zImc(feminino: boolean, idade: number, imc: number): number | null {
  const t = (feminino ? LMS_OMS.F : LMS_OMS.M)[Math.floor(idade)];
  if (!t) return null;
  const [L, M, S] = t;
  return (Math.pow(imc / M, L) - 1) / (L * S);
}

export function clsAdo(z: number | null): string {
  return z == null ? '—' : z > 2 ? 'obesidade' : z > 1 ? 'sobrepeso' : z < -3 ? 'magreza acentuada' : z < -2 ? 'magreza' : 'eutrofia (peso adequado para a idade)';
}

/** Categoria de atividade (0 a 3) pelo dia a dia e pelos treinos por semana. */
export function catAtiv(c: Cadastro): number {
  const i = Math.max(0, (FORA as readonly string[]).indexOf(c.fora ?? ''));
  const t = num(c.treinos) || 0;
  return Math.min(3, i + (t >= 6 ? 2 : t >= 3 ? 1 : 0));
}

type Coef = readonly [number, number, number];
const EER_ADO: { M: readonly Coef[]; F: readonly Coef[] } = {
  M: [[-447.51, 13.01, 13.15], [19.12, 8.62, 20.28], [-388.19, 12.66, 20.46], [-671.75, 15.38, 23.25]],
  F: [[55.59, 8.43, 17.07], [-297.54, 12.77, 14.73], [-189.55, 11.74, 18.34], [-709.59, 18.22, 14.25]],
};

export function eerAdo(feminino: boolean, idade: number, alt: number, peso: number, cat: number): number {
  const [a, h, w] = (feminino ? EER_ADO.F : EER_ADO.M)[cat]!;
  const dep = idade < 14 ? (feminino ? 30 : 25) : 20;
  return a + (feminino ? -22.25 : 3.68) * idade + h * alt + w * peso + dep;
}
