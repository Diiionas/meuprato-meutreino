/** Visão integrada (MeuPrato + MeuTreino) e médias de prontidão dos últimos 7 dias. */
import { adesao } from '../metas/acompanhamento';
import { regs } from '../metas/calculo';
import { tLista, type Contexto } from '../contexto';
import { rdAdd, rdHist } from '../prontidao/prontidao';
import { dt, iso } from '../../shared/lib/format';

const hojeDe = (c: Pick<Contexto, 'agora'>) => iso(new Date(c.agora));
const mediaDe = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

export function rdMedias7(c: Pick<Contexto, 'integra' | 'pront' | 'agora'>) {
  const L = rdHist(c, 7);
  return {
    rd7: mediaDe(L.filter((x) => x.s != null).map((x) => x.s!)),
    sono7: mediaDe(L.filter((x) => x.r && x.r.sh).map((x) => +x.r!.sh!)),
    est7: mediaDe(L.filter((x) => x.r && x.r.es).map((x) => +x.r!.es!)),
  };
}

export interface PainelDados {
  peso: { atual: number; var30: number | null } | null;
  adesao: number | null;
  t7: number; t30: number; min7: number; vol: number;
  rd7: number | null; sono7: number | null; est7: number | null;
}

/** Só existe quando há treinos do MeuTreino (como no original). */
export function painelDados(c: Contexto): PainelDados | null {
  const T = tLista(c);
  if (!T.length) return null;
  const h = hojeDe(c);
  const R = regs(c.reg);
  const i7 = rdAdd(h, -6);
  const i30 = rdAdd(h, -29);
  let peso: PainelDados['peso'] = null;
  if (R.length) {
    const u = R.at(-1)!;
    const a = R.find((x) => x.data >= i30);
    peso = { atual: u.peso, var30: a && a !== u ? u.peso - a.peso : null };
  }
  const x = dt(h);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  const seg = iso(x);
  type Serie = { kg?: number | string; r?: number | string };
  type Sessao = { data: string; itens?: { ser?: Serie[] }[] };
  const vol = (Object.values(c.sessT || {}) as unknown as Sessao[])
    .filter((s) => s.data >= seg)
    .reduce((t, s) => t + (s.itens || []).reduce((a, it) => a + (it.ser || []).reduce((b, z) => b + (+(z.kg ?? 0) || 0) * (+(z.r ?? 0) || 0), 0), 0), 0);
  const dentro = (d: string, ini: string) => d >= ini && d <= h;
  return {
    peso,
    adesao: adesao(c.plano, c.dias, c.agora),
    t7: T.filter((t) => dentro(t.data, i7)).length,
    t30: T.filter((t) => dentro(t.data, i30)).length,
    min7: T.filter((t) => dentro(t.data, i7)).reduce((s, t) => s + (+(t.min ?? 0) || 0), 0),
    vol,
    ...rdMedias7(c),
  };
}
