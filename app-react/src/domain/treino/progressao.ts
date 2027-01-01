/**
 * Progressão de carga e detalhes de cada exercício no treino (ultimo, sugestao, dorRegsEx, dorPiorou, rdDominios,
 * rdSug, rdAj, ehBarra, ladosEx, fmtR, grupoEx e fmtDesc do original).
 */
import { nf } from '../../shared/lib/format';
import { paraTela, type UnidadePeso } from '../../shared/lib/unidades';
import type { AnaliseProntidao } from '../prontidao/prontidao';
import { COMPAT } from './compat';
import { EX, GRUPO_X, ISO, PAD_G } from './dados/biblioteca';
import { FICHA } from './dados/ficha';
import { INF, REG } from './dados/regras';
import { dores } from './dor';
import type { Espaco } from './nota';
import { cautela, ehAjuda, sessL, type CtxHist, type Serie } from './sessoes';
import type { Exercicio } from './tipos';

export const diasEntre = (a: string, b: string): number => Math.round((new Date(b + 'T12:00').getTime() - new Date(a + 'T12:00').getTime()) / 864e5);
const f1 = (n: number) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
/** carga para a tela (kg ou lb, meio em meio na lb) */
export const kgf = (n: number, u: UnidadePeso): string => f1(u === 'lb' ? Math.round(paraTela(n, u) * 2) / 2 : n);

/** grupo muscular do exercício (ficha, lista própria ou padrão de movimento) */
export const grupoEx = (x: Exercicio): string | undefined => (FICHA[x.id] && FICHA[x.id]!.g) || GRUPO_X[x.id] || PAD_G[x.pd];
/** posições de um lado só que a ficha não marca: sem o aviso, a pessoa faria só um lado */
const LADOS_X: ReadonlySet<string> = new Set(['prancha_lat', 'copenhagen', 'unipodal', 'alcance_estrela', 'tandem_parado', 'rot_ext_parede', 'ext_iso']);
export const ladosEx = (id: string): boolean => { const f = FICHA[id] || {}; return !!(f.uni || f.lados) || (!COMPAT.original && LADOS_X.has(id)); };
/** posições paradas que a lista ISO do app original não marca: a canoinha e a L-sit aparecem em segundos, não em repetições */
const PARADO_X: ReadonlySet<string> = new Set(['hollow', 'lsit']);
export const ehTempo = (id: string): boolean => ISO.has(id) || (!COMPAT.original && PARADO_X.has(id));
const LEVA = /fazendeiro|carregamento|garcom/;
export const fmtR = (ex: Exercicio, sl: Espaco): string => (!COMPAT.original && (!sl.seg || (/ m$/.test(sl.seg) && !LEVA.test(ex.id))) ? (ehTempo(ex.id) ? '20–40 s' : `${sl.lo}–${sl.hi}`) : sl.seg ? sl.seg : ISO.has(ex.id) ? '20–40 s' : `${sl.lo}–${sl.hi}`);
export const ehBarra = (ex: Exercicio | null | undefined): boolean => !!ex && String(ex.eq || '').split('|').some((a) => a.split('+').includes('b')) && !/smith|máquina|invertida|barra fixa|paralela/i.test(ex.n);
export const fmtDesc = (v: number): string => (v >= 120 ? nf(v / 60, 1).replace(',0', '') + ' min' : v + ' s');

/** última vez que o exercício foi feito (antes de uma data, se dada) */
export function ultimo(c: CtxHist, exId: string, antesDe?: string | null): { data: string; ser: Serie[]; dor?: number } | null {
  for (const s of sessL(c)) {
    if (antesDe && s.data >= antesDe) continue;
    const it = (s.itens || []).find((x) => x.ex === exId && x.ser && x.ser.some((z) => !z.x));
    if (it) return { data: s.data, ser: it.ser.filter((z) => !z.x), dor: it.dor };
  }
  return null;
}

export function dorRegsEx(c: CtxHist, ex: Exercicio) {
  return dores(c).filter((d) => {
    if (d.reg === 'lombar' && d.cond === 'hernia' && (['Quadríceps', 'Posterior de coxa', 'Glúteos'].includes(PAD_G[ex.pd] ?? '') || ex.lim.includes('L'))) return true;
    const l = REG[d.reg]!.letra;
    return !!l && ex.lim.includes(l);
  });
}
export function dorPiorou(c: CtxHist): boolean {
  const r = c.cfg.dorResp as { r?: string; em?: string } | undefined;
  return !!(r && r.r === 'pior' && diasEntre(String(r.em), c.hoje) <= 7 && !sessL(c).some((x) => x.data > String(r.em)));
}

export interface Sugestao { ult: string; txt: string; kg?: number | null }
/** máquina assistida: progredir é DIMINUIR a ajuda; aliviar (dor, falha) é aumentar */
function sugestaoAjuda(c: CtxHist, ex: Exercicio, sl: Espaco, u: UnidadePeso, ul: { ser: Serie[]; dor?: number }, ult: string): Sugestao {
  const kgs = ul.ser.map((x) => Number(x.kg) || 0).filter((k) => k > 0), rs = ul.ser.map((x) => Number(x.r) || 0), hi = sl.hi ?? 0, lo = sl.lo ?? 0;
  if (!kgs.length) return { ult, txt: 'Anote quantos kg de ajuda você usou na máquina.' };
  const kg = Math.min(...kgs), meio = (v: number) => Math.round(v * 2) / 2, mais = meio(kg * 1.2), passo = Math.max(2, kg * 0.05), T = (v: number) => `${kgf(v, u)} ${u}`;
  if ((ul.dor ?? 0) > 5 || (dorPiorou(c) && dorRegsEx(c, ex).length)) return { ult, txt: `Por causa da dor, aumente a ajuda da máquina para ${T(mais)} ou troque o exercício.`, kg: mais };
  if (rs.every((r) => r >= hi)) { const nk = meio(Math.max(0, kg - passo)); return { ult, txt: nk ? `Você bateu o topo da faixa: diminua a ajuda da máquina para ${T(nk)}.` : 'Você bateu o topo da faixa: tente sem a ajuda da máquina.', kg: nk || null }; }
  if (rs.some((r) => r < lo)) { const nk = meio(kg + passo); return { ult, txt: `Faltaram repetições: aumente a ajuda da máquina para ${T(nk)}.`, kg: nk }; }
  return { ult, txt: `Mantenha a ajuda em ${T(kg)} e tente 1 repetição a mais por série.`, kg };
}
/** sugestão de carga para hoje, a partir da última vez (dupla progressão com repetições na reserva) */
export function sugestao(c: CtxHist, ex: Exercicio, sl: Espaco, u: UnidadePeso, ativoData?: string | null): Sugestao | null {
  const ul = ultimo(c, ex.id, ativoData ?? null);
  if (!ul) return null;
  const kgs = ul.ser.map((x) => Number(x.kg) || 0), rs = ul.ser.map((x) => Number(x.r) || 0), kg = Math.max(...kgs), seg = ehTempo(ex.id);
  const ult = `${ul.ser.length}×${seg ? rs[0] + ' s' : Math.round(rs.reduce((a, b) => a + b, 0) / rs.length)}${kg ? ' com ' + kgf(kg, u) + ' ' + u + '' : ''}`;
  // dor vem antes de qualquer progressão, também nos exercícios por tempo (1º/1/2027)
  if (seg && !COMPAT.original) {
    if ((ul.dor ?? 0) > 5) return { ult, txt: `Na última vez a dor foi ${ul.dor}/10: segure menos tempo ou troque o exercício.` };
    if (dorPiorou(c) && dorRegsEx(c, ex).length) return { ult, txt: 'A dor piorou depois do último treino: segure menos tempo hoje.' };
  }
  if (seg) return { ult, txt: rs.every((r) => r >= 40) ? 'Tente segurar 5 a 10 segundos a mais.' : 'Mantenha e tente segurar um pouco mais.' };
  if (ehAjuda(ex.id)) return sugestaoAjuda(c, ex, sl, u, ul, ult);
  if ((ul.dor ?? 0) > 5) return { ult, txt: `Na última vez a dor foi ${ul.dor}/10: reduza a carga em cerca de 20% ou troque o exercício.`, kg: kg ? Math.round(kg * 0.8 * 2) / 2 : null };
  if (dorPiorou(c) && dorRegsEx(c, ex).length) return { ult, txt: 'A dor piorou depois do último treino: reduza a carga em cerca de 20% hoje.', kg: kg ? Math.round(kg * 0.8 * 2) / 2 : null };
  const rirs = ul.ser.map((x) => x.rir).filter((v) => v != null && v !== '' && isFinite(Number(v))).map(Number),
    tgt = cautela(c) ? Math.max(3, sl.rir || 2) : (sl.rir ?? 2),
    mr = rirs.length >= Math.ceil(ul.ser.length / 2) ? rirs.reduce((a, b) => a + b, 0) / rirs.length : null;
  const hi = sl.hi ?? 0, lo = sl.lo ?? 0;
  if (mr != null && kg && !rs.every((r) => r >= hi)) {
    if (mr >= tgt + 2) { const nk = Math.round((kg + (INF.has(sl.pd) ? Math.max(2, kg * 0.05) : Math.max(1, kg * 0.025))) * 2) / 2; return { ult, txt: `Sobrou folga (média de ${nf(mr, 0)} repetições, a meta é ${tgt}): suba para ${kgf(nk, u)} ${u}.`, kg: nk }; }
    if (mr < 0.5 && rs.some((r) => r < lo)) { const nk = Math.round(kg * 0.95 * 2) / 2; return { ult, txt: `Você chegou à falha sem fechar a faixa: use ${kgf(nk, u)} ${u} e busque ${lo} repetições com ${tgt} de folga.`, kg: nk }; }
  }
  if (rs.every((r) => r >= hi)) {
    if (kg) { const inc = INF.has(sl.pd) ? Math.max(2, kg * 0.05) : Math.max(1, kg * 0.025), nk = Math.round((kg + inc) * 2) / 2; return { ult, txt: `Você bateu o topo da faixa: suba para ${kgf(nk, u)} ${u}.`, kg: nk }; }
    return { ult, txt: 'Fácil demais? Some 2 repetições ou passe para uma variação mais difícil.' };
  }
  if (rs.some((r) => r < lo)) return { ult, txt: kg ? `Mantenha ${kgf(kg, u)} ${u} e busque chegar a ${lo} repetições em todas as séries.` : 'Mantenha e busque mais repetições.', kg: kg || null };
  return { ult, txt: kg ? `Mantenha ${kgf(kg, u)} ${u} e tente 1 repetição a mais por série.` : 'Tente 1 repetição a mais por série.', kg: kg || null };
}

/* ----- ajuste do treino pela prontidão ----- */
export const RD_AJ = {
  folga: { t: 'Mais folga hoje', m: ['Termine cada série com 1 repetição a mais de folga.', 'Descanse 30 segundos a mais entre as séries.'] },
  reduzido: { t: 'Treino reduzido hoje', m: ['Uma série a menos em cada exercício.', '1 repetição a mais de folga no fim das séries.', '30 segundos a mais de descanso.', 'Se algum exercício incomodar, use o botão Trocar.'] },
  recup: { t: 'Priorizar a recuperação', m: ['Troque o treino por 20 a 30 minutos de caminhada leve ou alongamento e mobilidade.', 'Se preferir treinar, o treino fica reduzido (uma série a menos, mais folga e mais descanso).'] },
} as const;
export type AjusteRd = keyof typeof RD_AJ;

/* domínios baixos: o sono (qualidade ou horas) conta como um só. Mudar o treino exige 2 ou mais domínios baixos
   (ou dor intensa, ou carga alta); "recuperação" exige 3 ou mais. Assim uma noite ruim sozinha não muda o treino. */
export function rdDominios(an: Pick<AnaliseProntidao, 'n'>): Set<string> {
  const n = an.n, D = new Set<string>();
  if ((n.sq != null && n.sq <= 0.4) || (n.sh != null && n.sh <= 0.4)) D.add('sono');
  for (const k of ['ac', 'es', 'rm', 'dor', 'di'] as const) if (n[k] != null && n[k]! <= 0.4) D.add(k);
  return D;
}
/* regra: a nota sozinha não decide. "folga" só com um motivo concreto (músculos doloridos, dor moderada, carga alta ou menos de 5 h de sono). */
export function rdSug(an: AnaliseProntidao | null): AjusteRd | null {
  if (!an || an.score == null) return null;
  const n = an.n, r = an.r, D = rdDominios(an);
  let t: AjusteRd | null = an.score >= 75 ? null : an.score >= 60 ? 'folga' : an.score >= 40 ? 'reduzido' : 'recup';
  if (t === 'folga' && !((n.rm != null && n.rm <= 0.25) || r.dor === 'moderada' || an.cargaAlta || n.sh === 0)) t = null;
  if (t && D.size < 2 && !an.dorFort && !an.cargaAlta) t = null;
  if (t === 'recup' && D.size < 3 && !an.dorFort) t = 'reduzido';
  if (an.cargaAlta && t === 'folga') t = 'reduzido';
  if (an.dorFort && (!t || t === 'folga')) t = 'reduzido';
  return t;
}
/** ajuste aceito para hoje (S.cfg.rdAj) */
export const rdAj = (c: CtxHist): AjusteRd | null => {
  const a = c.cfg.rdAj as { data?: string; ok?: boolean; tipo?: AjusteRd } | undefined;
  return a && a.data === c.hoje && a.ok ? (a.tipo ?? null) : null;
};
export const nomeEx = (id: string): string => EX[id]?.n ?? id;
