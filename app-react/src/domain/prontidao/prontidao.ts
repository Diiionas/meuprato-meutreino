/**
 * Prontidão diária (mesmo bloco nos dois apps): 7 perguntas, nota de 0 a 100 com pesos,
 * comparação com o próprio histórico e com a carga de treino.
 * Respostas em users/{uid}/prontidao/{AAAA-MM-DD} (ou {data}_{app} sem compartilhamento).
 */
import { iso, nf } from '../../shared/lib/format';
import { APP_ID, integ, tLista, type Contexto, type RespostaProntidao } from '../contexto';

export const RD_ESC = {
  sq: ['Qualidade do sono', ['Muito ruim', 'Ruim', 'Regular', 'Boa', 'Muito boa']],
  ac: ['Como você acordou', ['Muito cansado', 'Cansado', 'Normal', 'Disposto', 'Muito disposto']],
  es: ['Estresse', ['Muito baixo', 'Baixo', 'Moderado', 'Alto', 'Muito alto']],
  rm: ['Recuperação dos músculos', ['Muito doloridos', 'Doloridos', 'Razoável', 'Boa', 'Totalmente recuperados']],
  di: ['Vontade de se exercitar', ['Nenhuma', 'Pouca', 'Média', 'Boa', 'Muita']],
} as const;
export const RD_DOR = [['nao', 'Não'], ['leve', 'Leve'], ['moderada', 'Moderada'], ['intensa', 'Intensa']] as const;
export const RD_PESO = { sq: 15, sh: 15, ac: 10, es: 15, rm: 15, dor: 15, di: 15 } as const;
export type ChaveRd = keyof typeof RD_PESO;
export const RD_NOME: Record<ChaveRd, string> = { sq: 'Qualidade do sono', sh: 'Horas de sono', ac: 'Sensação ao acordar', es: 'Estresse', rm: 'Recuperação muscular', dor: 'Dores ou fadiga', di: 'Disposição' };

export const rdAdd = (d: string, k: number): string => {
  const x = new Date(d + 'T12:00:00');
  x.setDate(x.getDate() + k);
  return iso(x);
};
/** Resposta do dia: compartilhada entre os apps ou, sem compartilhamento, uma por app ({data}_{app}). */
export const rdId = (c: Pick<Contexto, 'integra'>, d: string, app: string = APP_ID): string => (integ(c, 'prontidao') ? d : d + '_' + app);
export const rdDia = (c: Pick<Contexto, 'integra' | 'pront'>, d: string, app: string = APP_ID): RespostaProntidao | null => (c.pront || {})[rdId(c, d, app)] || null;

export function rdHoras(h: unknown): number | null {
  const v = +(h as number);
  if (!Number.isFinite(v) || v <= 0) return null;
  return v < 5 ? 0 : v < 6 ? 0.4 : v < 7 ? 0.75 : v <= 9 ? 1 : 0.85;
}

export type Normalizado = Record<ChaveRd, number | null>;

export function rdNorm(r: RespostaProntidao): Normalizado {
  const esc = (v: number) => (v >= 1 && v <= 5 ? (v - 1) / 4 : null);
  const es = +(r.es as number);
  return {
    sq: esc(+(r.sq as number)), ac: esc(+(r.ac as number)), rm: esc(+(r.rm as number)), di: esc(+(r.di as number)),
    es: es >= 1 && es <= 5 ? (5 - es) / 4 : null,
    sh: rdHoras(r.sh),
    dor: ({ nao: 1, leve: 0.66, moderada: 0.33, intensa: 0 } as Record<string, number>)[r.dor ?? ''] ?? null,
  };
}

export interface Nota { score: number | null; n: Normalizado; faltam: number }

export function rdScore(r: RespostaProntidao | null): Nota | null {
  if (!r) return null;
  const n = rdNorm(r);
  const ks = (Object.keys(RD_PESO) as ChaveRd[]).filter((k) => n[k] != null);
  if (ks.length < 5) return { score: null, n, faltam: 7 - ks.length };
  const pt = ks.reduce((a, k) => a + RD_PESO[k], 0);
  const s = (ks.reduce((a, k) => a + RD_PESO[k] * n[k]!, 0) / pt) * 100;
  return { score: Math.round(s), n, faltam: 7 - ks.length };
}

const RD_CL = [[90, 'Muito boa', 'kmb'], [75, 'Boa', 'kb'], [60, 'Moderada', 'km'], [40, 'Baixa', 'kbx'], [0, 'Muito baixa', 'kmbx']] as const;
export const rdClasse = (s: number | null): [string, string] => (s == null ? ['Dados insuficientes', 'kna'] : ((RD_CL.find((c) => s >= c[0]) || RD_CL[RD_CL.length - 1]!).slice(1) as [string, string]));

export function rdHist(c: Pick<Contexto, 'integra' | 'pront' | 'agora'>, dias: number, ate?: string) {
  const o: { d: string; r: RespostaProntidao | null; s: number | null }[] = [];
  for (let i = dias - 1; i >= 0; i--) {
    const d = rdAdd(ate || iso(new Date(c.agora)), -i);
    const r = rdDia(c, d);
    const s = rdScore(r);
    o.push({ d, r, s: s && s.score });
  }
  return o;
}

export function rdBase(c: Pick<Contexto, 'integra' | 'pront' | 'agora'>) {
  const L = rdHist(c, 28, rdAdd(iso(new Date(c.agora)), -1)).filter((x) => x.s != null);
  if (L.length < 7) return null;
  const m = L.reduce((a, x) => a + x.s!, 0) / L.length;
  const sd = Math.sqrt(L.reduce((a, x) => a + (x.s! - m) ** 2, 0) / L.length);
  const hs = L.map((x) => +(x.r!.sh as number)).filter((v) => v > 0);
  return { m, sd: Math.max(sd, 5), n: L.length, horas: hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : null };
}

/** Carga de treino (sessões em 7 e 28 dias): do MeuTreino, senão dos dias marcados como "treinei". */
export function cargaApp(c: Contexto): { d7: number; d28: number } {
  const h = iso(new Date(c.agora));
  const i7 = rdAdd(h, -6);
  const i28 = rdAdd(h, -27);
  const T = tLista(c);
  if (T.length) {
    const n = (i: string) => T.filter((x) => x.data >= i && x.data <= h).length;
    return { d7: n(i7), d28: n(i28) };
  }
  let a = 0;
  let b = 0;
  for (const [d, r] of Object.entries(c.dias || {}))
    if (r && r.treino && d <= h) {
      if (d >= i7) a++;
      if (d >= i28) b++;
    }
  return { d7: a, d28: b };
}

export const treinouApp = (c: Contexto, d: string): boolean => !!(c.dias[d] && c.dias[d]!.treino) || tLista(c).some((x) => x.data === d);

export interface AnaliseProntidao {
  d: string; r: RespostaProntidao; score: number | null; faltam: number; n: Normalizado; cl: string; ck: string;
  pos: string[]; aten: string[]; ctx: string[]; cargaAlta: boolean; dorFort: boolean; dorRep: boolean; base: ReturnType<typeof rdBase>;
}

export function rdAnalise(c: Contexto, dia?: string): AnaliseProntidao | null {
  const d = dia || iso(new Date(c.agora));
  const r = rdDia(c, d);
  if (!r) return null;
  const sc = rdScore(r)!;
  const [cl, ck] = rdClasse(sc.score);
  const pos: string[] = [];
  const aten: string[] = [];
  const ctx: string[] = [];
  for (const k of Object.keys(RD_PESO) as ChaveRd[]) {
    const v = sc.n[k];
    if (v == null) continue;
    if (v >= 0.75) pos.push(RD_NOME[k]);
    else if (v <= 0.4) aten.push(RD_NOME[k]);
  }
  const base = rdBase(c);
  if (base && sc.score != null) {
    const z = (sc.score - base.m) / base.sd;
    if (z <= -1) ctx.push(`Abaixo do seu habitual (sua média é ${Math.round(base.m)}).`);
    else if (z >= 1) ctx.push(`Acima do seu habitual (sua média é ${Math.round(base.m)}).`);
  }
  const k = cargaApp(c);
  let cargaAlta = false;
  if (k && k.d28 >= 4) {
    const med = k.d28 / 4;
    if (k.d7 >= med * 1.5 && k.d7 - med >= 2) {
      cargaAlta = true;
      ctx.push(`Você treinou mais nesta semana (${k.d7} sessões) do que a média das últimas 4 (${nf(med, 1)} por semana).`);
    }
  }
  const ult = rdHist(c, 5, d).filter((x) => x.r && ['moderada', 'intensa'].includes(String(x.r.dor))).length;
  return { d, r, score: sc.score, faltam: sc.faltam, n: sc.n, cl, ck, pos, aten, ctx, cargaAlta, dorFort: r.dor === 'intensa', dorRep: ult >= 3, base };
}
