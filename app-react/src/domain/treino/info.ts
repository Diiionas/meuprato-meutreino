/**
 * Informações de cada exercício: músculos, passos, amplitude, orientações, erros, cuidados, variações, substituições e
 * modalidades (infoEx, modsEx, modsEx0, subsEx, passos7 e passos7Html do original).
 */
import { esc } from '../../shared/lib/format';
import { EX, EXL_IDS, MOD_T, PI } from './dados/biblioteca';
import { dicaEx, musculosEx, passosEx } from './dados/correcoes';
import { FICHA } from './dados/ficha';
import { ANIMS, FIG, IMG } from './dados/midia';
import { CROSS_X, FUNC_X } from './dados/regras';
import { FASES, FASES_X, MODS_X, PADI, PADI_X } from './dados/textos';

export interface InfoEx {
  prim: string; sec: string; passos: readonly string[]; amp: string; ori: string[]; erros: readonly string[]; cuid: string; varia: string[]; subs: string[]; mods: string[]; img: boolean;
}

export function modsEx0(id: string): string[] {
  const x = EX[id]!, f = FICHA[id];
  if (f && f.md) return f.md.map((k) => MOD_T[k]!);
  const eq = x.eq || '', L: string[] = [];
  if (!['ca', 'rf', 'eq', 'iso'].includes(x.pd)) L.push('musc');
  if (FUNC_X.has(id)) L.push('func');
  if (!eq || /^[fps|]+$/.test(eq)) L.push('calis');
  if (CROSS_X.has(id)) L.push('cross');
  if (!/[mbc]/.test(eq.split('|').sort((a, b) => a.length - b.length)[0] || '') && x.lv <= 2 && !['rf', 'eq'].includes(x.pd)) L.push('circ');
  if (!eq || eq.split('|').some((a) => a.split('+').every((c) => 'hekn'.includes(c)))) L.push('casa');
  if (x.pd === 'ca') L.push('card');
  if (x.pd === 'rf') L.push('prev');
  if (x.pd === 'eq') L.push('eqb');
  return [...new Set(L)].map((k) => MOD_T[k]!);
}
/** modalidades em que o exercício pode ser usado (da ficha ou deduzidas do equipamento e das listas de estilo) */
export function modsEx(id: string): string[] {
  const L = [...modsEx0(id)];
  for (const k of MODS_X[id] || []) { const t = MOD_T[k]; if (t && !L.includes(t)) L.push(t); }
  return L;
}
/** substituições: primeiro as indicadas na ficha, depois o mesmo padrão com nível parecido e outro equipamento */
export function subsEx(id: string): string[] {
  const x = EX[id]!, f = FICHA[id] || {}, out = (f.s || []).filter((k) => EX[k] && k !== id);
  const L = EXL_IDS.map((e) => EX[e]!).filter((e) => e.pd === x.pd && e.id !== id && !out.includes(e.id))
    .sort((a, b) => Math.abs(a.lv - x.lv) - Math.abs(b.lv - x.lv) || Number(a.eq === x.eq) - Number(b.eq === x.eq));
  return [...out, ...L.map((e) => e.id)].slice(0, 6);
}

export function infoEx(id: string): InfoEx {
  const x = EX[id]!, t = PADI_X[PI[id] ?? ''] || PADI[x.pd] || PADI.co!, m = musculosEx(id), f = FICHA[id] || {};
  const prim = m && m[0].length ? m[0].join(', ') : t[0], sec = m ? m[1] : t[1];
  const varia = EXL_IDS.map((e) => EX[e]!).filter((e) => e.pd === x.pd && e.id !== id).slice(0, 6).map((e) => e.n);
  return {
    prim, sec: sec.length ? sec.join(', ') : '—', passos: passosEx(id) || [dicaEx(x)], amp: t[2],
    ori: [...new Map([...(f.t || []), ...t[3]].map((z) => [z.toLowerCase().replace(/[.]$/, ''), z])).values()].slice(0, 5),
    erros: t[4], cuid: (f.c && f.c !== '—' ? f.c + ' ' : '') + t[5], varia, subs: subsEx(id), mods: modsEx(id), img: IMG.has(id) || !!FIG[id] || !!ANIMS[id],
  };
}

/** passo a passo em 7 tópicos */
export function passos7(id: string): [string, string][] {
  const x = EX[id];
  if (!x) return [];
  const i = infoEx(id), f = FASES_X[PI[id] ?? ''] || FASES[x.pd] || FASES.co!, p = (i.passos || []).filter(Boolean), exT = (p.slice(1).join(' ') || i.amp || '').toLowerCase(),
    semRep = (z: string | undefined) => (z && exT.includes(z.toLowerCase().replace(/[.]$/, '')) ? '' : z), fim = (s: string) => (s && !/[.!?]$/.test(s) ? s + '.' : s);
  return ([['Posição inicial', p[0] || dicaEx(x) || ''], ['Posicionamento do corpo', (i.ori || []).map(fim).join(' ')], ['Execução', p.slice(1).join(' ') || i.amp],
    ['Fase concêntrica (esforço)', semRep(f[0])], ['Fase excêntrica (volta)', semRep(f[1])], ['Respiração', f[2]],
    ['Cuidados e erros a evitar', [(i.erros || []).length ? 'Evite: ' + (i.erros || []).map((e) => e.charAt(0).toLowerCase() + e.slice(1)).join('; ') + '.' : '', i.cuid || ''].filter(Boolean).join(' ')]] as [string, string | undefined][])
    .filter(([, t]) => t && t !== '—') as [string, string][];
}
export const passos7Html = (id: string): string => `<ol class="p7">${passos7(id).map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ol>`;
