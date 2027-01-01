/**
 * Meta de água: equação de turnover hídrico de Yamada et al. (Science, 2022), com o piso da EFSA (2010).
 * ~85% do turnover vem de bebidas e alimentos; ~20% vem da comida (EFSA) → bebidas ≈ 0,68 × WT.
 * O treino entra à parte (+0,5 L/h, ACSM), só nos dias em que acontece.
 */
import { FORA } from '../cadastro/questoes';
import { pesoAtual } from '../metas/calculo';
import { num } from '../../shared/lib/format';
import type { Contexto } from '../contexto';

export const CLIMAS = [['ameno', 'Ameno', 'média de 20 °C', 20], ['quente', 'Quente', 'média de 25 °C', 25], ['muito', 'Muito quente', 'média de 28 °C', 28]] as const;

export function minTreino(duracao: string | undefined): number {
  const s = String(duracao || '');
  // "1h30", "1h30min", "1:30", "1 hora e 30 minutos": soma horas e minutos (antes valia só um dos dois)
  const hm = /(\d+)\s*(?:h(?:oras?|rs?)?|:)\s*(?:e\s*)?(\d{1,2})(?!\d)/i.exec(s);
  if (hm) return Math.min(180, Math.max(20, +hm[1]! * 60 + +hm[2]!));
  const mm = /(\d+)\s*min/i.exec(s);
  const hh = /(\d+(?:[.,]\d+)?)\s*h/i.exec(s);
  let v: number | null = mm ? +mm[1]! : hh ? num(hh[1])! * 60 : null;
  if (v == null) {
    const n = num(s);
    v = n && n <= 240 ? n : 60;
  }
  return Math.min(180, Math.max(20, v));
}

export interface AguaBase { base: number; wt: number | null; piso: number; clima: string; naf?: number }

export function aguaBase(c: Pick<Contexto, 'cad' | 'reg'>): AguaBase {
  const cad = c.cad;
  const peso = pesoAtual(c.reg, cad);
  const idade = num(cad.idade);
  const f = cad.sexo === 'Feminino';
  const piso = f ? 1600 : 2000;
  if (!peso || !idade || !cad.sexo) return { base: piso, wt: null, piso, clima: cad.clima || 'quente' };
  const i = (FORA as readonly string[]).indexOf(cad.fora ?? '');
  const naf = i >= 0 ? [1.2, 1.3, 1.4, 1.5][i]! : 1.3;
  const cl = CLIMAS.find((x) => x[0] === cad.clima) || CLIMAS[1];
  const t = cl[3];
  const umid = 70;
  const wt = 1.076 * naf + 0.01434 * peso + 0.3749 * (f ? 0 : 1) + 0.005823 * umid + 0.1046 * 0 - (0.3529 * idade * idade) / 1000 + 0.02478 * idade + 0.001865 * t * t - 0.01966 * t - 0.7131;
  const beb = Math.round(Math.min(4000, Math.max(piso, wt * 0.68 * 1000)) / 50) * 50;
  return { base: beb, wt, piso, clima: cl[0], naf };
}

export interface AguaMeta extends AguaBase { ex: number; extra: number; total: number }

export function aguaMeta(c: Pick<Contexto, 'cad' | 'reg' | 'dias'>, d: string): AguaMeta {
  const B = aguaBase(c);
  const dd = c.dias[d] || {};
  const ex = Math.round(((minTreino(c.cad.duracao) / 60) * 500) / 50) * 50;
  return { ...B, ex, extra: dd.treino ? ex : 0, total: B.base + (dd.treino ? ex : 0) };
}
