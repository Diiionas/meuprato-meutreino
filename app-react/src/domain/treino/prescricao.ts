/**
 * Regras de prescrição (séries, repetições, descanso e repetições na reserva) e ciclo de treino.
 * Tradução fiel de nivelN, presc e ciclo do MeuTreino original; os comentários científicos vêm de lá.
 */
import { dt } from '../../shared/lib/format';
import { NIVEIS } from './dados/regras';
import { jovem, temEsp } from './perfil';
import type { CtxTreino } from './tipos';

export interface Prescricao {
  s: number;
  lo: number;
  hi: number;
  d: number;
  rir: number;
}

/** Nível 1 (iniciante), 2 (intermediário) ou 3 (avançado); sem nível informado vale 1. */
export const nivelN = (c: CtxTreino): number => Math.max(1, NIVEIS.findIndex((x) => x[0] === c.cfg.nivel) + 1);

type Base = [number, number, number, number, number];
const P_BASE: Record<string, Base> = {
  'Hipertrofia': [3, 6, 12, 120, 2],
  'Recomposição corporal': [3, 6, 12, 120, 2],
  'Emagrecimento': [3, 8, 12, 90, 2],
  'Manutenção': [3, 8, 12, 90, 2],
  'Desempenho esportivo': [3, 3, 6, 180, 2],
};
const A_BASE: Record<string, Base> = {
  'Hipertrofia': [3, 10, 15, 90, 1],
  'Recomposição corporal': [3, 10, 15, 75, 1],
  'Emagrecimento': [3, 10, 15, 75, 2],
  'Manutenção': [2, 10, 15, 75, 2],
  'Desempenho esportivo': [3, 8, 12, 90, 2],
};

/**
 * Prescrição de um exercício. t: 'P' principal, 'A' acessório, 'R' reforço; pd: padrão de movimento.
 * Base científica (ver "Como o treino é montado"): para massa muscular, qualquer faixa de ~6 a 30 repetições funciona se a
 * série termina perto da falha (Schoenfeld 2017; Lopez 2021); o que mais pesa é o volume semanal, ~10 séries por músculo
 * (ACSM 2026; Pelland 2024), e terminar a 0–2 repetições da falha (Robinson 2024). Para força máxima, cargas altas
 * (≥80% de 1RM, ~3–6 repetições) em 2–3 séries (ACSM 2026). Descanso acima de 60 s ajuda um pouco a hipertrofia, sem ganho
 * extra além de ~90–120 s (Singer 2024). Para emagrecer, a musculação serve para manter o músculo enquanto a dieta tira gordura
 * (Wewege 2022): o estímulo é o mesmo da hipertrofia; não existe faixa de repetições "que queima gordura".
 */
export function presc(c: CtxTreino, t: string, pd: string): Prescricao {
  const o = c.cad.objetivo || 'Manutenção', n = nivelN(c);
  const P = P_BASE[o] || [3, 8, 12, 90, 2];
  const A = A_BASE[o] || [2, 10, 15, 75, 2];
  let [s, lo, hi, d, rir] = t === 'P' ? P : A;
  if (pd === 'co') { s = Math.min(s, 3); lo = 10; hi = 15; d = 60; }
  if (t === 'R') { s = 2; lo = 10; hi = 15; d = 45; rir = 3; }
  if (pd === 'iso') { s = 4; d = 60; rir = 3; }
  if (pd === 'pa') { lo = 10; hi = 15; d = 60; }
  if (n === 1) { s = Math.max(2, s - 1); if (t === 'P') { lo = Math.max(lo, 10); hi = Math.max(hi, 12); d = Math.min(d, 90); } rir = 3; }
  if (n === 3 && t === 'P' && s < 4) s++;
  /* faixas estreitas por nível, dentro das faixas da revisão: iniciante mais repetições (carga menor, técnica),
     avançado menos repetições (carga maior). Mesmo estímulo se a série termina perto da falha (Schoenfeld 2021). */
  if (pd !== 'iso') {
    const k = Math.min(2, Math.max(0, n - 1)), des = o === 'Desempenho esportivo', hip = o === 'Hipertrofia' || o === 'Recomposição corporal';
    let F: [number, number][];
    if (t === 'R') F = [[12, 15], [12, 15], [12, 15]];
    else if (pd === 'co' || pd === 'pa') F = [[12, 15], [10, 12], [10, 12]];
    else if (t === 'P') F = des ? [[10, 12], [5, 6], [3, 5]] : hip ? [[10, 12], [8, 10], [6, 8]] : [[10, 12], [8, 10], [8, 10]];
    else F = des ? [[10, 12], [8, 10], [8, 10]] : [[12, 15], [10, 12], [10, 12]];
    [lo, hi] = F[k]!;
  }
  if (temEsp(c, 'g')) rir = Math.max(rir, 3);
  if (temEsp(c, 'h')) rir = Math.max(rir, 2);
  /* menores de 18: técnica antes de carga, 8 a 15 repetições, sem ir até a falha (posição da NSCA: Faigenbaum et al., 2009; Lloyd et al., 2014) */
  if (jovem(c) && pd !== 'iso') { lo = Math.max(lo, 8); hi = Math.max(hi, lo + 4); rir = Math.max(rir, 2); s = Math.min(s, 3); }
  return { s, lo, hi, d, rir };
}

export interface Ciclo {
  sem: number;
  meso: number;
  sm: number;
  leve: boolean;
  fase: string;
  dias: number;
}

/** Semana do plano, bloco de 4 semanas (mesociclo), semana dentro do bloco e fase. */
export function ciclo(c: CtxTreino): Ciclo {
  const ini = c.plano?.criado || c.hoje, dias = Math.max(0, Math.round((dt(c.hoje).getTime() - dt(ini).getTime()) / 864e5)),
    sem = Math.floor(dias / 7) + 1, meso = Math.ceil(sem / 4), sm = ((sem - 1) % 4) + 1;
  const leve = !!(c.cfg.leveAte && c.cfg.leveAte >= c.hoje);
  const fase = meso === 1 ? (nivelN(c) === 1 ? 'Adaptação' : 'Base') : meso === 2 ? 'Progressão' : 'Consolidação';
  return { sem, meso, sm, leve, fase, dias };
}
