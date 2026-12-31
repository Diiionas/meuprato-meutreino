/** Tendência do peso, adesão ao plano e conselho da semana. */
import { enx } from '../treino/compat';
import { dt, iso, nf } from '../../shared/lib/format';
import { paraTela, type UnidadePeso } from '../../shared/lib/unidades';
import type { Plano } from '../alimentos/tipos';
import { faixaObj, regs } from './calculo';
import type { Metas, Registro } from './tipos';

/** Média dos pesos dos últimos `dias` dias até `fim`. */
export function media(L: readonly { data: string; peso: number }[], fim: string, dias: number): number | null {
  const ini = dt(fim).getTime() - (dias - 1) * 864e5;
  const v = L.filter((r) => dt(r.data).getTime() >= ini && dt(r.data) <= dt(fim)).map((r) => r.peso);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

export interface Tendencia {
  ult: Registro & { peso: number };
  ini: Registro & { peso: number };
  m7: number | null;
  ritmo: number | null;
  span: number;
  n: number;
}

export function tendencia(reg: Record<string, Registro>): Tendencia | null {
  const L = regs(reg);
  if (!L.length) return null;
  const u = L[L.length - 1]!.data;
  const m7 = media(L, u, 7);
  const m7a = media(L, iso(new Date(dt(u).getTime() - 7 * 864e5)), 7);
  return { ult: L[L.length - 1]!, ini: L[0]!, m7, ritmo: m7a != null && m7 != null ? m7 - m7a : null, span: (dt(u).getTime() - dt(L[0]!.data).getTime()) / 864e5, n: L.length };
}

export interface DiaRefeicoes {
  data?: string;
  ref?: boolean[];
}

/** Fração das refeições marcadas como feitas nos últimos 7 dias. */
export function adesao(plano: Plano | null, dias: Record<string, DiaRefeicoes>, agora = Date.now()): number | null {
  const n = plano ? plano.refeicoes.length : 0;
  if (!n) return null;
  let ok = 0;
  let tt = 0;
  for (let i = 0; i < 7; i++) {
    const r = dias[iso(new Date(agora - i * 864e5))];
    if (r && Array.isArray(r.ref)) {
      tt += n;
      ok += r.ref.slice(0, n).filter(Boolean).length;
    }
  }
  return tt ? ok / tt : null;
}

export interface Conselho {
  t: string;
  p: string;
}

export function conselho(m: Metas | null, t: Tendencia | null, a: number | null, u: UnidadePeso): Conselho {
  if (!m) return { t: 'Complete seu perfil', p: 'Com os dados básicos, o site calcula suas metas e monta seu plano.' };
  if (m.ado) return { t: 'Foco em crescer bem', p: 'Na adolescência, o peso deve acompanhar o crescimento. Siga as refeições, coma de tudo, durma bem e se movimente. Não corte refeições nem calorias por conta própria; dúvidas sobre o peso devem ser vistas com um nutricionista.' };
  if (!t || t.span < 13 || t.ritmo == null) return { t: 'Continue registrando seu peso', p: 'Ajustes só fazem sentido com pelo menos 2 semanas de pesagens. O peso varia de 0,5 a 1,5 kg de um dia para o outro (água, sal, intestino), então uma pesagem isolada não diz muita coisa.' };
  const uC = (n: number) => paraTela(n, u);
  const perda = -t.ritmo;
  const pct = (perda / t.m7!) * 100;
  const [lo, hi] = faixaObj(m);
  const gan = m.obj === 'Hipertrofia';
  const fx = `${nf(Math.abs(lo))}–${nf(Math.abs(hi))}% do peso por semana`;
  if (a != null && a < 0.7) return { t: 'Foque em seguir o plano antes de mudar calorias', p: `Você seguiu ${Math.round(a * 100)}% das refeições nos últimos 7 dias. Mexer nas calorias agora não resolve. Se o plano está difícil de seguir, ${enx('ajuste os alimentos na aba Dieta.', 'troque os alimentos no seu plano.')}` };
  if (pct < lo && !gan && m.imc < 18.5) return { t: 'Peso estável', p: 'Com o IMC abaixo de 18,5, perder peso não é indicado. Mantenha o plano e, se o peso cair, acrescente um lanche.' };
  if (pct < lo)
    return gan
      ? { t: `Ganho abaixo do esperado (${nf(uC(-perda))} ${u}/semana)`, p: `Se isso se repetir por 2 a 3 semanas, acrescente cerca de 150 a 200 kcal (por exemplo, 1 pão e 1 fruta). Faixa para o seu objetivo: ganho de ${fx}.` }
      : { t: `${perda < 0 ? 'Peso subindo' : 'Perda abaixo do esperado'} (${nf(uC(perda))} ${u}/semana)`, p: 'Se isso se repetir por 2 a 3 semanas, reduza cerca de 150 a 200 kcal (por exemplo, 75 g a menos de arroz no almoço e no jantar). Acompanhe também a cintura: na recomposição corporal, ela pode diminuir mesmo com o peso parado.' };
  if (pct > hi)
    return gan
      ? { t: `Ganho rápido demais (${nf(uC(-perda))} ${u}/semana)`, p: `Acima de ${nf(Math.abs(lo))}% por semana, boa parte do ganho tende a ser gordura. Reduza cerca de 150 a 200 kcal.` }
      : { t: `Perda rápida demais (${nf(uC(perda))} ${u}/semana)`, p: `Acima de ${nf(hi)}% do peso por semana, aumenta o risco de perder massa muscular. Acrescente cerca de 150 a 200 kcal.` };
  return { t: `No ritmo certo (${nf(uC(Math.abs(perda)))} ${u}/semana)`, p: `Mantenha o plano. Faixa para o seu objetivo: ${fx}.` };
}
