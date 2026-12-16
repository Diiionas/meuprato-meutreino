/** Calendário: ciclo de acompanhamento (macro, meso e microciclo), marcadores de cada dia e sequência de dias seguidos. */
import { dt, iso, nf, num } from '../../shared/lib/format';
import { paraTela } from '../../shared/lib/unidades';
import { norm } from '../alimentos/normalizar';
import { regs } from '../metas/calculo';
import type { Contexto } from '../contexto';

/** Dias de adaptação antes da primeira revisão da dieta. */
export const DIAS_ADAPT = 21;

const hojeDe = (c: Pick<Contexto, 'agora'>) => iso(new Date(c.agora));

export function inicioMacro(c: Pick<Contexto, 'cad' | 'hist' | 'reg' | 'plano' | 'agora'>): string {
  if (c.cad.inicio) return c.cad.inicio;
  const L = [...c.hist.map((h) => h.d), ...regs(c.reg).map((r) => r.data), c.plano && c.plano.criado].filter((x): x is string => !!x).sort();
  return L[0] || hojeDe(c);
}

export function semanasMacro(prazo: string | undefined): number {
  const t = norm(prazo || '');
  const n = num((t.match(/\d+(?:[.,]\d+)?/) || [''])[0]);
  let w = 12;
  if (n) {
    if (/ano/.test(t)) w = n * 52;
    else if (/sem/.test(t)) w = n;
    else w = n * 4.345;
  }
  return Math.max(8, Math.min(52, Math.round(w / 4) * 4));
}

export interface Ciclos {
  W: number; nM: number; seg: Date; ini: string; sem: number; meso: number; diaMeso: number; passou: boolean;
  fase(i: number): readonly [string, string];
}

export function ciclos(c: Pick<Contexto, 'cad' | 'hist' | 'reg' | 'plano' | 'agora'>): Ciclos {
  const W = semanasMacro(c.cad.prazo);
  const nM = W / 4;
  const seg = dt(inicioMacro(c));
  seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7));
  const h = hojeDe(c);
  const dia = Math.floor((dt(h).getTime() - seg.getTime()) / 864e5);
  const sem = Math.max(1, Math.floor(dia / 7) + 1);
  const meso = Math.min(nM, Math.floor((sem - 1) / 4) + 1);
  const fase = (i: number) =>
    i === 1
      ? (['Adaptação', 'Criar a rotina e aprender o plano. Sem mudanças grandes na dieta.'] as const)
      : i === nM
        ? (['Consolidação', 'Manter os resultados e preparar a próxima fase.'] as const)
        : (['Progressão', 'Ajustes pequenos guiados pela média do peso e pela avaliação.'] as const);
  return { W, nM, seg, ini: iso(seg), sem, meso, diaMeso: ((sem - 1) % 4) * 7 + ((dt(h).getDay() + 6) % 7) + 1, passou: sem > W, fase };
}

/** [classe, descrição, emoji] de cada marcador do dia. */
export type Marcador = [string, string, string];

export function marcadores(c: Contexto, d: string): Marcador[] {
  const C = ciclos(c);
  const D = dt(d);
  const dow = (D.getDay() + 6) % 7;
  const out: Marcador[] = [];
  const k = Math.round((D.getTime() - C.seg.getTime()) / 864e5);
  const rg = c.reg[d];
  if (rg && rg.peso) out.push(['pesou', 'Pesagem: ' + nf(paraTela(rg.peso, c.unid)) + ' ' + c.unid, '⚖️']);
  else if (k >= 0 && (c.cad.pesagem === 'diaria' || [0, 2, 4].includes(dow))) out.push(['pesar', 'Pesagem', '⚖️']);
  if ((c.avals || []).some((x) => x.data === d)) out.push(['avalok', 'Avaliação física registrada', '📏']);
  if (k > 0 && k % 28 === 27 && !(c.avals || []).some((x) => x.data === d)) out.push(['aval', 'Avaliação física e fotos', '📏']);
  if (c.plano && c.plano.criado) {
    const j = Math.round((D.getTime() - dt(c.plano.criado).getTime()) / 864e5);
    if (j === DIAS_ADAPT || (j > DIAS_ADAPT && (j - DIAS_ADAPT) % 28 === 0)) out.push(['rev', 'Revisar a dieta', '🔄']);
  }
  const lv = (c.livres || []).find((x) => x.d === d);
  if (lv) out.push(['livre', lv.tipo === 'dia' ? 'Dia livre' : 'Refeição livre', '🍕']);
  const ts = Object.values(c.sessT || {}).filter((x) => x && x.data === d);
  if (ts.length) out.push(['treino', ts.map((x) => 'Treino ' + (x.dia || '') + (x.nome ? ' · ' + x.nome : '')).join(' + ') + ' feito', '🏋️']);
  else if (c.dias[d] && c.dias[d]!.treino) out.push(['treino', c.dias[d]!.treinoNome ? c.dias[d]!.treinoNome + ' feito' : 'Treinou', '🏋️']);
  if ((c.dias[d] && c.dias[d]!.aerobio) || Object.values(c.aeroT || {}).some((a) => a && a.data === d))
    out.push(['aerobio', 'Aeróbio' + (c.dias[d] && c.dias[d]!.aerobioMin ? ` (${c.dias[d]!.aerobioMin} min)` : ''), '🏃']);
  return out;
}

/** Fração das refeições do plano marcadas num dia (null se nada marcado). */
export function fracDia(c: Pick<Contexto, 'plano' | 'dias'>, d: string): number | null {
  const n = c.plano ? c.plano.refeicoes.length : 0;
  const r = c.dias[d];
  if (!n || !r || !Array.isArray(r.ref)) return null;
  return r.ref.slice(0, n).filter(Boolean).length / n;
}

/** Dias seguidos com pelo menos 75% do plano seguido. */
export function seqDias(c: Pick<Contexto, 'plano' | 'dias' | 'agora'>): number {
  let n = 0;
  for (let i = 1; i < 120; i++) {
    const f = fracDia(c, iso(new Date(c.agora - i * 864e5)));
    if (f != null && f >= 0.75) n++;
    else break;
  }
  const fh = fracDia(c, iso(new Date(c.agora)));
  return n + (fh != null && fh >= 0.75 ? 1 : 0);
}

/** Estado visual do dia no calendário. */
export function estadoDia(c: Pick<Contexto, 'plano' | 'dias' | 'agora'>, d: string): 'fut' | 'hoje' | 'vazio' | 'ok' | 'meio' | 'baixo' {
  const f = fracDia(c, d);
  const h = iso(new Date(c.agora));
  return d > h ? 'fut' : f == null ? (d === h ? 'hoje' : 'vazio') : f >= 0.75 ? 'ok' : f >= 0.4 ? 'meio' : 'baixo';
}
