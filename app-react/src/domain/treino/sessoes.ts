/**
 * Histórico do MeuTreino: sessões, aeróbios, semana, constância, cargas paradas, semana leve, calendário integrado
 * e pesagem (sessL, aeroL, proximoDia, volSess, seriesSess, semanaSess, seqSemanas, estagnados, pedeLeve, diaInfo,
 * diasSemPeso, assimMedida... do original).
 */
import { addD, dt, iso, num } from '../../shared/lib/format';
import { EX, ISO } from './dados/biblioteca';
import { ciclo, nivelN } from './prescricao';
import { COMPAT } from './compat';
import { exsDoDia, type DiaPlano } from './nota';
import type { CtxTreino } from './tipos';

export interface Serie { kg?: number | string; r?: number | string; ok?: boolean; x?: unknown; rir?: unknown; [k: string]: unknown }
export interface ItemSessao { ex: string; pd?: string; ser: Serie[]; dor?: number; [k: string]: unknown }
export interface Sessao { id?: string; data: string; dia?: string; nome?: string; min?: number; ini?: number; rpe?: string; itens?: ItemSessao[]; [k: string]: unknown }
export interface Aerobio { id?: string; data: string; mod?: string; min?: number | string; pse?: number; km?: number; [k: string]: unknown }

/** Contexto com o histórico (o que o original lia de S.sess, S.aero, S.dias, S.regT, S.avalT, S.dieta, S.integra). */
export interface CtxHist extends CtxTreino {
  plano: (CtxTreino['plano'] & { dias?: DiaPlano[]; nome?: string }) | null;
  sess: Record<string, Sessao>;
  aero: Record<string, Aerobio>;
  dias: Record<string, Record<string, unknown>>;
  regT: Record<string, Record<string, unknown>>;
  avalT: Record<string, unknown>[];
  integra: Record<string, boolean>;
  dieta: Record<string, unknown> | null;
}

export const integ = (c: Pick<CtxHist, 'integra'>, k: string): boolean => !(c.integra && c.integra[k] === false);
export const pronto = (c: CtxTreino): boolean => !!(c.plano && c.cfg.criado);
export const parqSim = (c: CtxTreino): boolean => ((c.cfg.parq as unknown[]) || []).some(Boolean);
export const cautela = (c: CtxTreino): boolean => parqSim(c) && !c.cfg.parqLib;

export const sessL = (c: Pick<CtxHist, 'sess'>): Sessao[] => Object.values(c.sess).filter((x) => x && x.data).sort((a, b) => (a.data < b.data ? 1 : -1));
export const aeroL = (c: Pick<CtxHist, 'aero'>): Aerobio[] => Object.values(c.aero || {}).sort((a, b) => (a.data < b.data ? 1 : -1));

export function proximoDia(c: CtxHist): DiaPlano | null {
  const P = c.plano;
  if (!P || !P.dias) return null;
  const L = sessL(c), u = L.find((x) => P.dias!.some((d) => d.k === x.dia));
  if (!u) return P.dias[0]!;
  const i = P.dias.findIndex((d) => d.k === u.dia);
  return P.dias[(i + 1) % P.dias.length]!;
}

/** exercícios em que o número anotado é a AJUDA da máquina (mais kg = mais fácil), não a carga levantada */
const AJUDA: ReadonlySet<string> = new Set(['barra_maq']);
export const ehAjuda = (id: string): boolean => !COMPAT.original && AJUDA.has(id);
export const volSess = (s: Sessao): number => (s.itens || []).reduce((t, it) => t + (ehAjuda(it.ex) ? 0 : 1) * it.ser.reduce((a, x) => a + (Number(x.kg) || 0) * (Number(x.r) || 0), 0), 0);
export const seriesSess = (s: Sessao): number => (s.itens || []).reduce((t, it) => t + it.ser.filter((z) => !z.x).length, 0);
export function semanaSess(c: Pick<CtxHist, 'sess'>, seg: string): Sessao[] {
  const fim = addD(seg, 6);
  return sessL(c).filter((s) => s.data >= seg && s.data <= fim);
}
/** segunda-feira da semana da data */
export const segDe = (s: string): string => { const x = dt(s); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return iso(x); };
export function seqSemanas(c: CtxHist): number {
  const alvo = Math.max(1, (c.cfg.diasSem || []).length);
  let n = 0, seg = segDe(c.hoje);
  if (semanaSess(c, seg).length >= alvo) n++;
  for (let i = 1; i < 60; i++) {
    seg = addD(seg, -7);
    if (semanaSess(c, seg).length >= Math.min(alvo, Math.max(1, alvo - 1))) n++;
    else break;
  }
  return n;
}
export const rm1 = (kg: number, r: number): number => kg * (1 + r / 30);

/* estagnação: o melhor 1RM estimado do exercício não melhora há 2 semanas ou mais, com 2 ou mais treinos depois dele */
const PD_FORCA = new Set(['eh', 'cr', 'ph', 'pv', 'ev', 'el', 'po', 'bi', 'tr', 'ag', 'ex', 'un', 'qd', 'fl', 'gl', 'pa']);
export interface Estagnado { ex: string; desde: string; sem: number; n: number }
/** exercícios do treino atual, em todos os locais escolhidos */
export function exsDoPlano(c: CtxHist): Set<string> {
  const locais = (c.cfg.locais as string[] | undefined) || [], o = new Set<string>();
  for (const d of c.plano?.dias || []) for (const l of locais.length ? locais : ['academia']) for (const x of exsDoDia(c, d, l)) if (x) o.add(x.id);
  return o;
}
export function estagnados(c: CtxHist): Estagnado[] {
  const ini = addD(c.hoje, -35), por: Record<string, { data: string; e: number }[]> = {};
  for (const s of sessL(c)) {
    if (s.data < ini) continue;
    for (const it of s.itens || []) {
      if (ISO.has(it.ex) || !PD_FORCA.has(it.pd || EX[it.ex]?.pd || '') || !EX[it.ex]) continue;
      let e = 0;
      for (const x of it.ser || []) { const kg = Number(x.kg) || 0, r = Number(x.r) || 0; e = Math.max(e, kg ? rm1(kg, r) : r); }
      if (e > 0) (por[it.ex] = por[it.ex] || []).push({ data: s.data, e });
    }
  }
  const out: Estagnado[] = [];
  // só o que ainda está no treino (30/12/2026): antes, exercícios já trocados continuavam na lista por até 2 semanas
  const atuais = COMPAT.original || !Object.keys(por).length ? null : exsDoPlano(c);
  for (const [ex, L0] of Object.entries(por)) {
    if (atuais && (!atuais.has(ex) || ehAjuda(ex))) continue;
    const L = L0.sort((a, b) => (a.data < b.data ? -1 : 1));
    if (L.length < 3 || L.at(-1)!.data < addD(c.hoje, -14)) continue;
    let iB = 0;
    for (let i = 1; i < L.length; i++) if (L[i]!.e > L[iB]!.e * 1.01) iB = i;
    const dep = L.length - 1 - iB, dias = Math.round((dt(L.at(-1)!.data).getTime() - dt(L[iB]!.data).getTime()) / 864e5);
    if (dep >= 2 && dias >= 14) out.push({ ex, desde: L[iB]!.data, sem: Math.floor(dias / 7), n: dep });
  }
  return out.sort((a, b) => b.sem - a.sem);
}

/* semana leve guiada pelo esforço (consenso de Bell et al., 2023): sugerida quando o cansaço se acumula */
export function pedeLeve(c: CtxHist): string | null {
  if (ciclo(c).leve || !pronto(c)) return null;
  const L = sessL(c).slice(0, 4), dur = L.filter((s) => /Difícil/.test(s.rpe || '')).length;
  const ult = String(c.cfg.leveIni || c.plano!.criado), sem = Math.floor((dt(c.hoje).getTime() - dt(ult).getTime()) / 864e5 / 7);
  if (L.length >= 3 && dur >= 2) return 'Seus últimos treinos foram marcados como difíceis. Uma semana mais leve ajuda o corpo a se recuperar e voltar a progredir.';
  if (nivelN(c) >= 2 && sem >= 8) return `Faz ${sem} semanas sem uma semana mais leve. Se estiver se sentindo cansado, vale a pena fazer uma.`;
  return null;
}

/* ----- calendário integrado com o MeuPrato ----- */
export const nRefPlano = (c: CtxHist): number => {
  const r = c.dieta && (c.dieta.refeicoes as unknown[] | undefined);
  return integ(c, 'nutricao') && c.dieta && Array.isArray(r) ? r.length : 0;
};
export interface InfoDia {
  fe: Sessao[]; ae: Aerobio[]; plan: boolean; peso: Record<string, unknown> | null | undefined; aval: Record<string, unknown> | null | undefined; ref: [number, number] | null; agua: number;
}
export function diaInfo(c: CtxHist, d: string): InfoDia {
  const fe = sessL(c).filter((s) => s.data === d), ae = aeroL(c).filter((a) => a.data === d), plan = (c.cfg.diasSem || []).includes(dt(d).getDay()),
    n = nRefPlano(c), nu = integ(c, 'nutricao'), r = nu ? c.dias[d] : null;
  const peso = nu ? Object.values(c.regT || {}).find((x) => x && x.data === d && x.peso) : null, aval = nu ? (c.avalT || []).find((x) => x && x.data === d) : null;
  const ref = r && Array.isArray(r.ref) ? (r.ref as unknown[]) : null;
  return { fe, ae, plan, peso, aval, ref: n && ref ? [ref.slice(0, n).filter(Boolean).length, n] : null, agua: r && r.agua ? Number(r.agua) : 0 };
}

/* ----- pesagem semanal (registros do MeuPrato) ----- */
export function diasSemPeso(c: CtxHist): { n: number; kg: unknown; data: string } | null {
  const R = Object.values(c.regT || {}).filter((r) => r && r.data && r.peso).map((r) => String(r.data)).sort();
  if (!R.length) return null;
  const u = R[R.length - 1]!;
  return { n: Math.round((Date.parse(c.hoje + 'T12:00:00') - Date.parse(u + 'T12:00:00')) / 864e5), kg: c.regT[u]?.peso ?? Object.values(c.regT).find((r) => r && r.data === u)?.peso, data: u };
}

/* ----- diferença entre os lados (perimetria do MeuPrato) ----- */
export interface Assimetria { k: string; reg: string; n: string; dif: number; pct: number; lado: string; data: string }
export function assimMedida(c: CtxHist): Assimetria | null {
  const A = (c.avalT || []).filter((x) => x && x.data).sort((a, b) => (String(a.data) < String(b.data) ? 1 : -1));
  for (const x of A) {
    let best: Assimetria | null = null;
    for (const [k, reg, n] of [['coxa', 'pernas', 'Coxa'], ['braco', 'bracos', 'Braço']] as const) {
      const a = num(x[k]), b = num(x[k + '_o']);
      if (a == null || b == null) continue;
      const dif = Math.abs(a - b), pct = dif / Math.max(a, b) * 100;
      if (dif < 0.05) continue;
      const lm = x.ladoMed === 'esq' ? 'esq' : 'dir', lado = a < b ? lm : (lm === 'dir' ? 'esq' : 'dir');
      if (!best || pct > best.pct) best = { k, reg, n, dif, pct, lado, data: String(x.data) };
    }
    if (best) return best;
    if (['coxa', 'braco'].some((k) => num(x[k]) != null && num(x[k + '_o']) != null)) return null;
  }
  return null;
}
