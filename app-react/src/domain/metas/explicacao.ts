/** Explicações da tela Metas: classificação do IMC, gasto em partes, carga de treino e prévia do ajuste. */
import { tLista, type Contexto } from '../contexto';
import { rdAdd } from '../prontidao/prontidao';
import { minTreino } from '../rotina/agua';
import { iso, num } from '../../shared/lib/format';
import { faixaObj } from './calculo';
import type { Metas } from './tipos';

export const clsAdo = (z: number | null): string => (z == null ? '—' : z > 2 ? 'obesidade' : z > 1 ? 'sobrepeso' : z < -3 ? 'magreza acentuada' : z < -2 ? 'magreza' : 'eutrofia (peso adequado para a idade)');

/** Classificação do IMC (curvas da OMS para adolescentes). */
export const classeImc = (m: Pick<Metas, 'ado' | 'zimc' | 'imc'>): string =>
  m.ado ? clsAdo(m.zimc) + ', pelas curvas da OMS para a idade' : m.imc < 18.5 ? 'baixo peso' : m.imc < 25 ? 'eutrofia' : m.imc < 30 ? 'sobrepeso' : m.imc < 35 ? 'obesidade grau I' : m.imc < 40 ? 'obesidade grau II' : 'obesidade grau III';

/** Tira as citações "(Autor et al., 2020)" quando as referências estão ocultas (mesma expressão do original). */
export const semRefs = (s: string): string => s.replace(/\s?\((?:[A-ZÀ-Ý][^()]*?(?:19|20)\d{2};?\s?)+\)/g, '');

const hojeDe = (c: Pick<Contexto, 'agora'>) => iso(new Date(c.agora));
type Treino = { data: string; itens?: unknown; pse?: number | string; min?: number | string };

/** Gasto médio diário com exercício (pelos treinos do MeuTreino, ou pelo perfil). */
export function exercicioDia(c: Contexto, m: Pick<Metas, 'peso'>): { kc: number; fonte: string } {
  const T = tLista(c) as unknown as Treino[];
  const h = hojeDe(c);
  const i28 = rdAdd(h, -27);
  if (T.length) {
    const kc = T.filter((x) => x.data >= i28 && x.data <= h).reduce((t, x) => {
      const met = x.itens ? 5 : +(x.pse ?? 0) >= 7 ? 8 : 5;
      return t + ((+(x.min ?? 0) || 0) * (met - 1) * m.peso) / 60;
    }, 0);
    return { kc: kc / 28, fonte: 'seus treinos no MeuTreino nas últimas 4 semanas' };
  }
  const n = num(c.cad.treinos) || 0;
  const mi = minTreino(c.cad.duracao);
  return { kc: (n * mi * 4 * m.peso) / 60 / 7, fonte: 'treinos por semana e duração do seu perfil' };
}

/** Minutos de treino por semana (MeuTreino nas últimas 4 semanas, ou perfil). */
export function cargaSemanal(c: Contexto): { min: number; fonte: string } {
  const T = tLista(c) as unknown as Treino[];
  const h = hojeDe(c);
  const i28 = rdAdd(h, -27);
  if (T.length) return { min: T.filter((x) => x.data >= i28 && x.data <= h).reduce((t, x) => t + (+(x.min ?? 0) || 0), 0) / 4, fonte: 'MeuTreino' };
  const n = num(c.cad.treinos) || 0;
  return { min: n * minTreino(c.cad.duracao), fonte: 'perfil' };
}

/** Números da prévia do ajuste manual (ajPrevHtml no original). */
export function ajPrevia(m: Metas, fa0: unknown, de0: unknown, pr0: unknown) {
  const fa = num(fa0) || m.fatorA;
  let de = num(de0);
  if (de == null) de = m.defA * 100;
  const pr = num(pr0) || m.protA;
  const get = m.tmb * fa;
  const meta = get * (1 - de / 100);
  const gord = (meta * 0.25) / 9;
  const carb = Math.max(0, (meta - pr * 4 - gord * 9) / 4);
  const kg = (-(get - meta) * 7) / 7700;
  const perda = (-kg / m.peso) * 100;
  const [lo, hi] = faixaObj(m);
  const ok = perda >= lo - 0.05 && perda <= hi + 0.05;
  const pos = (v: number) => Math.min(100, Math.max(0, ((v + 1) / 2.5) * 100));
  return { meta, gord, carb, pr, kg, perda, lo, hi, ok, pos };
}
