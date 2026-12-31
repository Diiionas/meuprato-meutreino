/**
 * Cardio do MeuTreino: prescrição por modalidade e nível (prescrever e as partes), sugestão do dia (cdContexto,
 * cdNota, cdIntensidade, cdEscolha, cdPresc), plano de corrida (crSemana, fcZonas) e a marcação da tela Cardio e dos
 * diálogos (renderAerobio, cardCardioDia, cardOutrasIdeias, cardCorrida, cardEvolCorrida, dlgCardio, dlgAeroReg,
 * dlgAeroPref, dlgCorrida). Geram a mesma marcação (texto) do original. O estado da tela que o original guardava em S
 * (S.aq, S.aeNv, S.crEst, S.aeroOff, S.crOff, S.local) vem em `EstadoCardio`.
 */
import { addD, br, dt, esc, iso, n0, nf, num } from '../../shared/lib/format';
import { COMPAT, enx } from './compat';
import { minEq } from './conquistas';
import { ACAD, AERO, CD_DICA, CD_FAM, CD_ICO, CR_META, CR_NIV, CR_WR, INT_T, INTS, METODOS, MODS, AQ_MODS, ZDESC } from './dados/aerobio';
import { EX } from './dados/biblioteca';
import { exclDor } from './dor';
import { eqDe } from './escolha';
import { ico } from './icones';
import type { DiaPlano } from './nota';
import { temEsp } from './perfil';
import { vhead } from './blocos';
import { aeroL, proximoDia, segDe, sessL, type Aerobio, type CtxHist } from './sessoes';

type Ativ = { id: string; n: string; [k: string]: unknown };
interface AtivAero extends Ativ { o?: string; imp?: number; dur?: [number, number]; ex?: string; ben?: string; eq?: string; niv?: string[]; q?: string }
const AE = AERO as readonly AtivAero[], AC = ACAD as readonly AtivAero[];

export interface FormRapido { mod: string; int: string; min?: string; km?: string }
export interface EstadoCardio { aq: FormRapido; aeNv: Record<string, number>; crEst: boolean; aeroOff: number; crOff: number; local: string | null }
export const ESTADO_CARDIO0: EstadoCardio = { aq: { mod: 'caminhada', int: 'moderado' }, aeNv: {}, crEst: false, aeroOff: 0, crOff: 0, local: null };

export const semanaIni = segDe;
export const intLabel = (pse: unknown): string => (Number(pse) >= 7 ? 'intenso' : Number(pse) >= 4 ? 'moderado' : 'leve');
export const nomeMod = (k: unknown): string => (AE.find((a) => a.id === k) || AC.find((a) => a.id === k) || { n: (MODS.find((m) => m[0] === k) || [, k])[1] as string }).n;
export const nivelAero = (c: CtxHist): number => Math.max(0, ['Iniciante', 'Intermediário', 'Avançado'].indexOf(c.cfg.nivel as string));
/**
 * nível na corrida (31/12/2026): vem das corridas das últimas 6 semanas, não do nível da musculação, que é só o teto.
 * Intermediário: 6 corridas de 20 min ou mais, ou plano de corrida de quem já corre. Avançado: 12 de 30 min ou mais.
 */
export function nivelCorrida(c: CtxHist): number {
  const teto = nivelAero(c), plano = c.cfg.corrida as PlanoCorrida | undefined;
  if (COMPAT.original) return teto;
  const R = aeroL(c).filter((x) => x.data >= addD(c.hoje, -42) && x.data <= c.hoje && (x.mod === 'corrida' || (x.mod === 'esteira' && !!x.met && x.met !== 'caminhada')));
  const n = (min: number) => R.filter((x) => (Number(x.min) || 0) >= min).length;
  return Math.min(teto, n(30) >= 12 ? 2 : n(20) >= 6 || (plano && +plano.nivel > 0) ? 1 : 0);
}
/** a dor registrada tira corrida e saltos */
const dorImpacto = (c: CtxHist): boolean => { const e = exclDor(c); return e.tag.includes('X') || e.id.has('corrida'); };
interface PrefAero { locais?: string[]; gosta?: string[]; evita?: string[] }
/** gestante ou pressão alta: nenhum cardio com trechos fortes, em nenhum nível (dez/2026) */
export const cuidadoCardio = (c: CtxHist): boolean => !COMPAT.original && (temEsp(c, 'g') || temEsp(c, 'h'));
const AVISO_CUIDADO = 'Pelos cuidados de saúde do seu perfil, o treino é o mesmo para todos os níveis, em ritmo leve a moderado.';
const pfDe = (c: CtxHist): PrefAero => (c.cfg.aero as PrefAero | undefined) || {};
export function aeroOk(c: CtxHist, a: AtivAero): boolean {
  const ex = exclDor(c), imp = temEsp(c, 'g') || ex.tag.includes('X') || ex.id.has('corrida');
  if (a.imp && imp) return false;
  if (temEsp(c, 'g') && ['capoeira', 'boxe', 'esportes', 'trilha', 'escadas'].includes(a.id)) return false;
  // pressão alta: corda e escadas são fortes até no nível iniciante
  if (cuidadoCardio(c) && ['corda', 'escadas'].includes(a.id)) return false;
  const pf = pfDe(c);
  if ((pf.evita || []).includes(a.id)) return false;
  if (a.o === 'piscina' && !(pf.locais || []).includes('piscina')) return false;
  if (a.o === 'aula' && !(pf.locais || []).includes('aula')) return false;
  return true;
}

/* ----- registro rápido ----- */
export function aqForm(st: FormRapido, d: string): string {
  const m = AQ_MODS.find((x) => x[0] === st.mod) || AQ_MODS[0]!;
  return `<div class="aq-mods" role="radiogroup" aria-label="Modalidade">${AQ_MODS.map(([k, n, e]) => `<button type="button" role="radio" aria-checked="${k === st.mod}" class="aq-m" data-act="aq-mod" data-v="${k}"><span aria-hidden="true">${e}</span>${esc(n)}</button>`).join('')}</div>
   <div class="aq-row"><label class="f">Duração (min)<input type="text" id="aq_min" inputmode="numeric" placeholder="30" value="${esc(st.min || '')}"></label>${m[3] ? `<label class="f">Distância (km)<input type="text" id="aq_km" inputmode="decimal" placeholder="opcional" value="${esc(st.km || '')}"></label>` : ''}</div>
   <span class="lab">Como foi o esforço?</span><div class="aq-int" role="radiogroup" aria-label="Intensidade">${INTS.map(([k, n, dd]) => `<button type="button" role="radio" aria-checked="${k === st.int}" class="aq-i ${k}" data-act="aq-int" data-v="${k}"><b>${n}</b><small>${dd}</small></button>`).join('')}</div>
   <span class="err" id="aqErr"></span><input type="hidden" id="aq_data" value="${d}">`;
}
export function cardioSemana(c: CtxHist): string {
  const ini = segDe(c.hoje), L = aeroL(c).filter((x) => x.data >= ini), min = L.reduce((t, x) => t + (+(x.min ?? 0) || 0), 0), cd = (c.plano as { cardio?: { vezes: number; min: number } } | null)?.cardio;
  if (!cd) return `<p class="cdsem"><b>${min} min</b> de aeróbio nesta semana · você preferiu não incluir cardio no plano.</p>`;
  const alvo = cd.vezes * cd.min, pct = Math.min(100, Math.round(min / alvo * 100));
  return `<div class="cdsem"><div><b>Cardio da semana:</b> ${L.length} de ${cd.vezes} · ${min} de ${alvo} min</div><div class="track" aria-hidden="true"><i style="width:${pct}%"></i></div><small>Meta do plano: ${cd.vezes}× de ${cd.min} min em ritmo moderado (dá para conversar, mas não cantar).</small></div>`;
}
export const cardAeroRapido = (c: CtxHist, st: FormRapido): string => `<div class="card aqcard"><div class="chead"><h3>Registrar cardio</h3></div>${cardioSemana(c)}<p class="lab" style="margin:12px 0 6px">Registrar agora</p><div id="aqBox">${aqForm(st, c.hoje)}</div><button type="button" class="btn" data-act="aq-salvar" style="margin-top:10px">${ico('ok')}Salvar aeróbio</button><p class="note" style="margin-bottom:0">Vai direto para o histórico e para o calendário (aqui e no MeuPrato).</p></div>`;
/** valida o registro rápido; devolve a mensagem de erro ou o registro pronto (sem o id) */
export function lerRapido(st: FormRapido, data: string): string | Omit<Aerobio, 'id'> {
  const mn = num(st.min), km = num(st.km);
  if (!mn || mn < 1 || mn > 600) return 'Informe a duração, de 1 a 600 minutos.';
  if (km != null && (km < 0 || km > 300)) return 'Confira a distância.';
  const x: Omit<Aerobio, 'id'> = { data, mod: st.mod, met: 'continuo', min: Math.round(mn), pse: (INTS.find((i) => i[0] === st.int) || INTS[1]!)[3], int: st.int };
  if (km) x.km = Math.round(km * 10) / 10;
  return x;
}

/* ----- prescrição ----- */
export const NIV = ['Iniciante', 'Intermediário', 'Avançado'];
const PSE_T: Record<string, string> = { leve: '3–4', mod: '5–6', forte: '7–8', max: '9' };
const pseTxt = (k: string) => (PSE_T[k] ? (COMPAT.original ? `<span> · PSE ${PSE_T[k]}</span>` : `<span> · esforço ${PSE_T[k]} de 10</span>`) : '');
export function vHist(c: CtxHist): number | null {
  const L = aeroL(c).filter((x) => ['corrida', 'esteira'].includes(x.mod as string) && (x.km ?? 0) > 0 && +(x.min ?? 0) >= 10 && (!x.met || x.met === 'continuo')).slice(0, 6).map((x) => x.km! / (+x.min! / 60)).filter((v) => v > 5 && v < 22).sort((a, b) => a - b);
  return L.length >= 2 ? L[Math.floor(L.length / 2)]! : null;
}
function ajusteSens(c: CtxHist): number { const L = aeroL(c).filter((x) => x.sens).slice(0, 3); return L.filter((x) => x.sens === 'puxado').length >= 2 ? 0.95 : L.filter((x) => x.sens === 'facil').length >= 2 ? 1.04 : 1; }
function vRef(c: CtxHist, nv: number): number { const h = vHist(c); if (h) return h * [0.9, 1, 1.08][nv]! * ajusteSens(c); const id = +(c.cad.idade ?? 0) || 30; return [7.5, 9.5, 11.5][nv]! * (id >= 60 ? 0.85 : id >= 45 ? 0.93 : 1) * ajusteSens(c); }
export const r1 = (v: number): number => Math.round(v * 10) / 10;
export const kmh = (v: number): string => `${nf(r1(v))} km/h`;
export const pace = (x: Aerobio): number | null => ((x.km ?? 0) > 0 ? +x.min! / x.km! : null);
export const fmtPace = (p: number | null | undefined): string => (p ? `${Math.floor(p)}:${String(Math.round((p % 1) * 60)).padStart(2, '0')} /km` : '–');
export interface Etapa { fase: string; min: number; int: string; conf: string; v: number; rep: number }
const E = (fase: string, min: number, int: string, conf: string, v?: number, rep?: number): Etapa => ({ fase, min, int, conf, v: v || 0, rep: rep || 1 });
const blocosTot = (L: Etapa[]) => L.reduce((s, x) => s + x.min * x.rep, 0);
const distTot = (L: Etapa[]) => L.reduce((s, x) => s + (x.v ? x.v * x.min / 60 * x.rep : 0), 0);
function prescCorrida(c: CtxHist, nv: number, met: string, est: boolean): Etapa[] {
  const v = vRef(c, nv), L = v * 0.85, M = v, F = v * 1.12, T = v * 1.22, inc = est ? ' · inclinação 1%' : '', cam = (n: number) => [5.5, 6, 6.3][n]!, tr = (x: number) => (est ? kmh(x) + inc : 'ritmo ' + fmtPace(60 / x));
  const P: Record<string, Etapa[][]> = {
    continuo: [[E('Aquecimento', 5, 'leve', (est ? kmh(cam(0)) + inc : 'caminhada rápida'), cam(0)), E('Corre e caminha', 3, 'mod', `1 min correndo a ${tr(L)} + 2 min caminhando`, (L + cam(0) * 2) / 3, 8), E('Volta à calma', 5, 'leve', est ? kmh(5) + inc : 'caminhada leve', 5)],
      [E('Aquecimento', 5, 'leve', tr(L * 0.9), L * 0.9), E('Corrida contínua', 25, 'mod', tr(M), M), E('Volta à calma', 5, 'leve', est ? kmh(5.5) + inc : 'caminhada', 5.5)],
      [E('Aquecimento', 10, 'leve', tr(L), L), E('Corrida contínua', 35, 'mod', tr(M), M), E('Volta à calma', 5, 'leve', tr(L * 0.8), L * 0.8)]],
    intervalado: [[E('Aquecimento', 5, 'leve', est ? kmh(cam(0)) + inc : 'caminhada rápida', cam(0)), E('Tiro', 1, 'forte', tr(M), M, 6), E('Recuperação', 2, 'leve', est ? kmh(5.5) + inc : 'caminhada', 5.5, 6), E('Volta à calma', 5, 'leve', est ? kmh(5) + inc : 'caminhada leve', 5)],
      [E('Aquecimento', 8, 'leve', tr(L), L), E('Tiro', 2, 'forte', tr(F), F, 8), E('Recuperação', 2, 'leve', tr(L * 0.85), L * 0.85, 8), E('Volta à calma', 5, 'leve', tr(L * 0.8), L * 0.8)],
      [E('Aquecimento', 10, 'leve', tr(L), L), E('Tiro (4x4)', 4, 'max', tr(T * 0.97), T * 0.97, 4), E('Recuperação', 3, 'leve', tr(L * 0.85), L * 0.85, 4), E('Volta à calma', 5, 'leve', tr(L * 0.8), L * 0.8)]],
    fartlek: [[E('Aquecimento', 5, 'leve', est ? kmh(cam(0)) + inc : 'caminhada rápida', cam(0)), E('Trote leve', 3, 'leve', tr(L * 0.9), L * 0.9, 6), E('Aceleração', 0.5, 'mod', tr(M), M, 6), E('Volta à calma', 5, 'leve', 'caminhada', 5)],
      [E('Aquecimento', 8, 'leve', tr(L), L), E('Ritmo leve', 2.5, 'leve', tr(L), L, 8), E('Aceleração', 1, 'forte', tr(F), F, 8), E('Volta à calma', 5, 'leve', tr(L * 0.8), L * 0.8)],
      [E('Aquecimento', 10, 'leve', tr(L), L), E('Bloco 3 min', 3, 'forte', tr(F), F, 3), E('Bloco 2 min', 2, 'forte', tr(F * 1.04), F * 1.04, 3), E('Bloco 1 min', 1, 'max', tr(T), T, 3), E('Trote entre blocos', 2, 'leve', tr(L * 0.85), L * 0.85, 6), E('Volta à calma', 5, 'leve', tr(L * 0.8), L * 0.8)]],
    progressivo: [[E('Aquecimento', 5, 'leve', est ? kmh(cam(0)) + inc : 'caminhada rápida', cam(0)), E('Parte 1', 5, 'leve', tr(L * 0.9), L * 0.9), E('Parte 2', 5, 'leve', tr(L), L), E('Parte 3', 5, 'mod', tr(M * 0.95), M * 0.95), E('Volta à calma', 5, 'leve', 'caminhada', 5)],
      [E('Aquecimento', 5, 'leve', tr(L * 0.9), L * 0.9), E('Parte 1', 10, 'leve', tr(L), L), E('Parte 2', 10, 'mod', tr(M), M), E('Parte 3', 10, 'forte', tr(F * 0.96), F * 0.96), E('Volta à calma', 5, 'leve', tr(L * 0.8), L * 0.8)],
      [E('Aquecimento', 8, 'leve', tr(L), L), E('Parte 1', 10, 'leve', tr(L), L), E('Parte 2', 10, 'mod', tr(M), M), E('Parte 3', 10, 'mod', tr(M * 1.05), M * 1.05), E('Parte 4', 10, 'forte', tr(F), F), E('Volta à calma', 5, 'leve', tr(L * 0.8), L * 0.8)]],
    longo: [[E('Aquecimento', 5, 'leve', 'caminhada rápida', cam(0)), E('Trote + caminhada', 4, 'leve', `3 min trotando a ${tr(L * 0.9)} + 1 min caminhando`, (L * 0.9 * 3 + cam(0)) / 4, 7), E('Volta à calma', 5, 'leve', 'caminhada', 5)],
      [E('Aquecimento', 5, 'leve', tr(L * 0.9), L * 0.9), E('Rodagem leve', 45, 'leve', tr(L), L), E('Volta à calma', 5, 'leve', 'caminhada', 5.5)],
      [E('Aquecimento', 5, 'leve', tr(L * 0.9), L * 0.9), E('Rodagem leve', 65, 'leve', tr(L), L), E('Volta à calma', 5, 'leve', tr(L * 0.8), L * 0.8)]],
    subidas: [[E('Aquecimento', 5, 'leve', kmh(5) + ' · inclinação 1%', 5), E('Subida caminhando', 2, 'mod', kmh(5.5) + ' · inclinação 6%', 5.5, 8), E('Plano', 2, 'leve', kmh(5.5) + ' · inclinação 1%', 5.5, 8), E('Volta à calma', 5, 'leve', kmh(5) + ' · inclinação 0%', 5)],
      [E('Aquecimento', 8, 'leve', kmh(L) + ' · inclinação 1%', L), E('Subida', 1, 'forte', kmh(M * 0.95) + ' · inclinação 4%', M * 0.95, 6), E('Plano', 2, 'leve', kmh(L * 0.85) + ' · inclinação 1%', L * 0.85, 6), E('Volta à calma', 5, 'leve', kmh(L * 0.8) + ' · inclinação 0%', L * 0.8)],
      [E('Aquecimento', 10, 'leve', kmh(L) + ' · inclinação 1%', L), E('Subida', 1, 'forte', kmh(F * 0.95) + ' · inclinação 6%', F * 0.95, 8), E('Plano', 1.5, 'leve', kmh(L * 0.85) + ' · inclinação 1%', L * 0.85, 8), E('Volta à calma', 5, 'leve', kmh(L * 0.8) + ' · inclinação 0%', L * 0.8)]],
  };
  return (P[met] || P.continuo!)[nv]!;
}
function prescCaminhada(nv: number, est: boolean): Etapa[] {
  const inc = (x: number) => (est ? ` · inclinação ${x}%` : ''), S2 = [5, 5.5, 6.2][nv]!, R = [5.8, 6.3, 6.8][nv]!;
  return [[E('Aquecimento', 5, 'leve', (est ? kmh(4.5) : 'ritmo de passeio') + inc(0), 4.5), E('Caminhada firme', 20, 'mod', (est ? kmh(S2) : 'passo firme, braços balançando') + inc(1), S2), E('Volta à calma', 5, 'leve', (est ? kmh(4.5) : 'devagar') + inc(0), 4.5)],
    [E('Aquecimento', 5, 'leve', (est ? kmh(5) : 'ritmo de passeio') + inc(1), 5), E('Caminhada rápida', 10, 'mod', (est ? kmh(R) : 'o mais rápido que dá sem correr') + inc(2), R), E('Trechos fortes', 2, 'forte', (est ? kmh(R) + ' · inclinação 8%' : 'subida ou passo bem acelerado'), R, 5), E('Recuperação', 2, 'leve', (est ? kmh(5.2) : 'passo normal') + inc(1), 5.2, 5), E('Volta à calma', 5, 'leve', (est ? kmh(4.5) : 'devagar') + inc(0), 4.5)],
    [E('Aquecimento', 5, 'leve', (est ? kmh(5.2) : 'ritmo de passeio') + inc(1), 5.2), E('Caminhada rápida', 15, 'mod', (est ? kmh(R) : 'passo bem acelerado') + inc(3), R), E('Subida forte', 3, 'forte', (est ? kmh(R * 0.95) + ' · inclinação 10%' : 'ladeira ou escadaria'), R * 0.95, 5), E('Recuperação', 2, 'leve', (est ? kmh(5.5) : 'plano') + inc(1), 5.5, 5), E('Volta à calma', 5, 'leve', (est ? kmh(4.5) : 'devagar') + inc(0), 4.5)]][nv]!;
}
const pesoKg = (c: CtxHist): number => { const p = num(c.cad.peso); return p != null && p > 30 && p < 250 ? p : 70; };
const faixaU = (a: number, b: number, u: string) => `${a}–${b}${u}`, r5 = (x: number) => Math.round(x / 5) * 5, fmtSplit = (sg: number) => `${Math.floor(sg / 60)}:${String(Math.round(sg % 60)).padStart(2, '0')}`;
function maqConf(c: CtxHist, mod: string, nv: number, k: string): string {
  const f = ({ leve: 0.65, mod: 1, forte: 1.3, max: 1.45 } as Record<string, number>)[k]!, ix = ({ leve: 0, mod: 1, forte: 2, max: 3 } as Record<string, number>)[k]!, fem = c.cad.sexo === 'Feminino';
  if (mod === 'bike' || mod === 'bike_h') {
    const wkg = [0.9, 1.3, 1.8][nv]! * (mod === 'bike_h' ? 0.9 : 1) * (fem ? 0.85 : 1), w = r5(wkg * pesoKg(c) * f), lv = Math.max(1, Math.min(20, Math.round(w / 15))), rpm = [[70, 80], [80, 90], [90, 100], [95, 110]][ix]!;
    return `${w} W (≈ nível ${lv} de 20) · ${faixaU(rpm[0]! - (mod === 'bike_h' ? 5 : 0), rpm[1]! - (mod === 'bike_h' ? 5 : 0), ' rpm')}`;
  }
  if (mod === 'eliptico') {
    const R = [[3, 5], [5, 8], [8, 12]][nv]!, RA = [[0, 4], [4, 8], [8, 14]][nv]!, d = [-2, 0, 2, 3][ix]!, pm = [[110, 120], [125, 135], [135, 150], [145, 160]][ix]!;
    return `resistência ${faixaU(Math.max(1, R[0]! + d), R[1]! + d, '')} · rampa ${faixaU(RA[0]!, RA[1]!, '%')} · ${faixaU(pm[0]!, pm[1]!, ' passadas/min')}`;
  }
  if (mod === 'escada_erg') { const b = [50, 65, 80][nv]! * [0.8, 1, 1.2, 1.3][ix]!, lv = Math.max(1, Math.min(20, Math.round(b / 8))); return `${faixaU(r5(b - 5), r5(b + 5), ' degraus/min')} (velocidade ${faixaU(lv, lv + 1, '')} de 20)`; }
  if (mod === 'remo') { const base = [165, 145, 128][nv]! + (fem ? 15 : 0) + [18, 0, -10, -16][ix]!, spm = [[18, 20], [20, 24], [26, 28], [28, 32]][ix]!; return `${fmtSplit(base)}–${fmtSplit(base + 8)} por 500 m · ${faixaU(spm[0]!, spm[1]!, ' remadas/min')}`; }
  if (mod === 'ciclismo') { const v = [[14, 17], [18, 22], [22, 26], [26, 30]][ix]!.map((x) => Math.round(x * [0.9, 1, 1.15][nv]!)); return `${faixaU(v[0]!, v[1]!, ' km/h')} no plano · ${faixaU([70, 80, 85, 90][ix]!, [80, 90, 95, 100][ix]!, ' rpm')}`; }
  return '';
}
function prescMaquina(c: CtxHist, mod: string, nv: number): { L: Etapa[]; obs: string } {
  const k = (x: string) => maqConf(c, mod, nv, x);
  const obs = ({ bike: 'Ajuste o banco na altura do quadril. Cada marca mede a carga de um jeito: se a bike não mostra watts, use o nível e confira pelo esforço (PSE).',
    bike_h: 'Encoste bem as costas no banco. Se a bike não mostra watts, use o nível e confira pelo esforço (PSE).',
    eliptico: 'Rampa mais alta trabalha mais glúteos; peso nos calcanhares e sem se apoiar nas alças.',
    escada_erg: 'Mão só para equilíbrio, sem apoiar o peso. Comece em blocos curtos.',
    remo: 'Damper (alavanca) entre 3 e 5. O ritmo por 500 m aparece no visor: quanto menor, mais rápido. A força vem das pernas.',
    ciclismo: 'Na subida, troque para uma marcha leve e mantenha a cadência.' } as Record<string, string>)[mod] || '';
  const P = [
    [E('Aquecimento', 5, 'leve', k('leve')), E('Contínuo', 15, 'mod', k('mod')), E('Volta à calma', 5, 'leve', k('leve'))],
    [E('Aquecimento', 5, 'leve', k('leve')), E('Contínuo', 10, 'mod', k('mod')), E('Forte', 1, 'forte', k('forte'), 0, 6), E('Leve', 1.5, 'leve', k('leve'), 0, 6), E('Volta à calma', 5, 'leve', k('leve'))],
    [E('Aquecimento', 8, 'leve', k('leve')), E('Forte', 3, 'forte', k('forte'), 0, 5), E('Leve', 2, 'leve', k('leve'), 0, 5), E('Contínuo', 10, 'mod', k('mod')), E('Tiro final', 0.5, 'max', k('max'), 0, 4), E('Leve', 1, 'leve', k('leve'), 0, 4), E('Volta à calma', 5, 'leve', k('leve'))]];
  if (mod === 'escada_erg') P[0] = [E('Aquecimento', 3, 'leve', k('leve')), E('Subida', 2, 'mod', k('mod'), 0, 5), E('Pausa', 1, 'leve', 'andando no plano', 0, 5), E('Volta à calma', 3, 'leve', k('leve'))];
  return { L: P[nv]!, obs };
}
/** máquina em dia de ritmo moderado: mesma intensidade para todos (sem trechos fortes), com carga e duração do nível */
function prescMaquinaContinua(c: CtxHist, mod: string, nv: number): Etapa[] {
  const k = (x: string) => maqConf(c, mod, nv, x), aq = E('Aquecimento', [5, 5, 8][nv]!, 'leve', k('leve')), vc = E('Volta à calma', 5, 'leve', k('leve'));
  if (mod === 'escada_erg') return [aq, E('Subida', [2, 3, 4][nv]!, 'mod', k('mod'), 0, 6), E('Pausa', 1, 'leve', 'andando no plano', 0, 6), vc];
  return [aq, E('Contínuo', [15, 25, 30][nv]!, 'mod', k('mod')), vc];
}
function prescBlocos(a: AtivAero, nv: number): Etapa[] {
  const aq = E('Aquecimento', [5, 5, 8][nv]!, 'leve', 'movimentos leves e mobilidade'), vc = E('Volta à calma', 5, 'leve', 'ritmo bem leve e alongamento');
  const tot = a.dur ? Math.round(a.dur[0] + (a.dur[1] - a.dur[0]) * [0, 0.5, 1][nv]!) : [20, 30, 40][nv]!;
  const esp: Record<string, Etapa[][]> = {
    corda: [[E('Pular', 0.5, 'forte', 'saltos baixos', 0, 10), E('Pausa', 0.5, 'leve', 'parado', 0, 10)], [E('Pular', 1, 'forte', 'saltos baixos', 0, 10), E('Pausa', 0.5, 'leve', 'parado', 0, 10)], [E('Pular', 1.5, 'forte', 'alterne pés juntos e corrida', 0, 10), E('Pausa', 0.5, 'leve', 'parado', 0, 10)]],
    circuito: [[E('Volta do circuito', 4, 'mod', '40 s de cada: passo lateral, corrida parada, agachamento, escalador + 20 s de pausa', 0, 3)], [E('Volta do circuito', 4, 'forte', '40 s de cada: polichinelo, corrida parada, agachamento, escalador + 20 s de pausa', 0, 4)], [E('Volta do circuito', 5, 'forte', '40 s de cada: polichinelo, burpee, agachamento com salto, escalador, corrida parada + 20 s de pausa', 0, 5)]],
    boxe: [[E('Round', 2, 'mod', 'jab e direto com movimentação de pernas', 0, 4), E('Pausa', 1, 'leve', 'andando', 0, 4)], [E('Round', 3, 'forte', 'combinações jab-direto-gancho', 0, 6), E('Pausa', 1, 'leve', 'andando', 0, 6)], [E('Round', 3, 'forte', 'combinações + 20 s de socos rápidos no fim', 0, 8), E('Pausa', 1, 'leve', 'andando', 0, 8)]],
    escadas: [[E('Subida', 1.5, 'forte', '2 a 3 andares, degrau por degrau', 0, 5), E('Descida', 2, 'leve', 'devagar ou de elevador', 0, 5)], [E('Subida', 1.5, 'forte', '3 a 4 andares', 0, 10), E('Descida', 1.5, 'leve', 'devagar', 0, 10)], [E('Subida', 1.5, 'max', 'de 2 em 2 degraus', 0, 15), E('Descida', 1, 'leve', 'devagar', 0, 15)]],
    natacao: [[E('Nado', 1, 'mod', '25 m no estilo que domina', 0, 12), E('Pausa', 0.5, 'leve', 'na borda', 0, 12)], [E('Nado contínuo', 25, 'mod', 'alternando estilos a cada 100 m')], [E('Séries', 2, 'forte', '100 m mais rápido', 0, 8), E('Pausa', 0.5, 'leve', 'na borda', 0, 8), E('Nado contínuo', 15, 'mod', 'ritmo confortável')]],
  };
  const P = esp[a.id] ? esp[a.id]![nv]! : [E('Parte principal', Math.max(10, tot - aq.min - vc.min), nv ? 'mod' : 'leve', a.niv ? a.niv[nv]! : '')];
  return [aq, ...P, vc];
}
export interface Prescricao { L: Etapa[]; tot: number; km: number; obs: string }
export function prescrever(c: CtxHist, id: string, nv: number, met?: string, est?: boolean): Prescricao {
  const a = AE.find((x) => x.id === id) || AC.find((x) => x.id === id) || { id, n: nomeMod(id) };
  let L: Etapa[], obs = '';
  const cuidado = cuidadoCardio(c);
  if (cuidado) { nv = 0; if (met && met !== 'caminhada') met = 'continuo'; }
  if (id === 'corrida' || (id === 'esteira' && met && met !== 'caminhada')) L = prescCorrida(c, nv, met || 'continuo', id === 'esteira' || !!est);
  else if (id === 'esteira') L = prescCaminhada(nv, true);
  else if (id === 'caminhada' || id === 'trilha') L = prescCaminhada(nv, false);
  else if (['bike', 'bike_h', 'eliptico', 'escada_erg', 'remo', 'ciclismo'].includes(id)) { const r = prescMaquina(c, id, nv); L = r.L; obs = r.obs; }
  else L = prescBlocos(a, nv);
  // última trava: se alguma atividade ainda tiver trecho forte, ele vira moderado
  if (cuidado) L = L.map((x) => (x.int === 'forte' || x.int === 'max' ? { ...x, int: 'mod', conf: 'devagar, num ritmo em que dá para conversar' } : x));
  return { L, tot: Math.round(blocosTot(L)), km: distTot(L), obs };
}
export function prescHtml(p: Prescricao): string {
  const lab = (k: string) => `<span class="int ${k}">${INT_T[k]![0]}</span>`;
  return `<ol class="presc">${p.L.map((x) => `<li><div class="pr-h"><b>${esc(x.fase)}</b><span>${x.rep > 1 ? `${x.rep}× ` : ''}${x.min < 1 ? Math.round(x.min * 60) + ' s' : nf(x.min).replace(',0', '') + ' min'}</span></div><div class="pr-c">${lab(x.int)}${x.conf ? `<span>${esc(x.conf)}</span>` : ''}<small>${esc(INT_T[x.int]![1])}${pseTxt(x.int)}</small></div></li>`).join('')}</ol>
   <p class="note pr-t"><b>Total: ${p.tot} min</b>${p.km > 0.3 ? ` · distância prevista ≈ ${nf(r1(p.km))} km` : ''}${p.obs ? ` · ${esc(p.obs.replace('{i}', 'como indicado em cada etapa'))}` : ''}</p>`;
}
export const nvTabs = (id: string, nv: number): string => `<div class="segf nvtab" role="group" aria-label="Nível">${NIV.map((n, i) => `<button type="button" aria-pressed="${i === nv}" data-act="ae-nv" data-id="${id}" data-v="${i}">${n}</button>`).join('')}</div>`;
export const nvDe = (c: CtxHist, st: EstadoCardio, id: string): number => (st.aeNv && st.aeNv[id] != null ? st.aeNv[id]! : id === 'cr' || id === 'corrida' ? nivelCorrida(c) : nivelAero(c));

/* ----- sugestão do dia ----- */
const QUAL = ['intervalado', 'fartlek', 'subidas', 'progressivo'];
const dia864 = (agora: number) => Math.floor(agora / 864e5);
export function corridaDoDia(c: CtxHist, st: EstadoCardio, agora = Date.now()): { met: string; nQ: number; lim: number; ontemQ: boolean } {
  const nv = nivelCorrida(c), hj = c.hoje, si = semanaIni(hj), C = aeroL(c).filter((x) => ['corrida', 'esteira'].includes(x.mod as string)), sem = C.filter((x) => x.data >= si), ult = C[0], ontemQ = C.some((x) => x.data >= addD(hj, -1) && QUAL.includes(x.met as string));
  const lim = nv ? 2 : 1, nQ = sem.filter((x) => QUAL.includes(x.met as string)).length, ordem = [['continuo', 'intervalado', 'continuo', 'fartlek', 'longo', 'progressivo'], ['continuo', 'intervalado', 'longo', 'fartlek', 'progressivo', 'subidas'], ['intervalado', 'continuo', 'fartlek', 'longo', 'progressivo', 'subidas']][nv]!;
  let L = ordem.filter((m) => !(QUAL.includes(m) && (nQ >= lim || ontemQ))).filter((m) => !ult || m !== ult.met);
  if (temEsp(c, 'h')) L = L.filter((m) => m !== 'intervalado');
  if (!L.length) L = ['continuo'];
  const seed = dia864(agora) + (st.crOff || 0);
  return { met: L[seed % L.length]!, nQ, lim, ontemQ };
}
const CD_GRP: Record<string, string> = { corrida: 'pe', caminhada: 'pe', trilha: 'pe', escadas: 'pe' };
const cdGrp = (id: string) => CD_GRP[CD_FAM[id] || id] || CD_FAM[id] || id;
const CD_MAQ = new Set(['bike', 'bike_h', 'eliptico', 'escada_erg', 'remo']);
const CD_IMP: Record<string, number> = { corrida: 1, corda: 1, danca: 1, circuito: 1, capoeira: 1, esportes: 1, aula: 1, escadas: 1, trilha: 0 };
const CD_INFERIOR = new Set(['ag', 'qd', 'un', 'gl', 'fl', 'ex']);
const cdPernas = (dia: DiaPlano | null | undefined) => !!dia && dia.slots.some((x) => CD_INFERIOR.has(x.pd) && x.t !== 'R');
const localDe = (c: CtxHist, st: EstadoCardio): string => st.local || ((c.cfg.locais as string[] | undefined) || [])[0] || 'academia';
export const cdTemMaquina = (c: CtxHist, st: EstadoCardio): boolean => eqDe(c, localDe(c, st)).includes('c');
interface CtxCardio { L: Aerobio[]; minS: number; intensos: Aerobio[]; nQ: number; lim: number; nv: number; pernasRecente: boolean; pernasAmanha: boolean; dor: string; ult?: Aerobio; cont: Record<string, number>; hab: Record<string, number>; nRec: number; obj: string; mods: string[]; pf: PrefAero; maq: boolean; dias: number }
function cdContexto(c: CtxHist, st: EstadoCardio): CtxCardio {
  const L = aeroL(c), hj = c.hoje, si = semanaIni(hj), sem = L.filter((x) => x.data >= si), minS = sem.reduce((t, x) => t + minEq(x), 0);
  const intensos = L.filter((x) => x.data >= addD(hj, -2) && (+(x.pse ?? 0) >= 7 || QUAL.includes(x.met as string))), nQ = sem.filter((x) => +(x.pse ?? 0) >= 7 || QUAL.includes(x.met as string)).length, nv = nivelAero(c), lim = nv ? 2 : 1;
  const sT = sessL(c), fezHoje = sT.find((x) => x.data === hj), fezOntem = sT.find((x) => x.data === addD(hj, -1));
  const pernasRecente = [fezHoje, fezOntem].some((x) => x && (x.itens || []).some((it) => CD_INFERIOR.has((it.pd || EX[it.ex]?.pd) as string) && (it.ser || []).length)), prox = c.plano ? proximoDia(c) : null, amanhaTreino = ((c.cfg.diasSem as number[] | undefined) || []).includes(dt(addD(hj, 1)).getDay());
  const pernasAmanha = !!(prox && amanhaTreino && !fezHoje && cdPernas(prox)) || !!(prox && fezHoje && amanhaTreino && cdPernas(prox));
  const dor = exclDor(c).tag, ult = L[0], cont: Record<string, number> = {};
  sem.forEach((x) => { const f = CD_FAM[x.mod as string] || (x.mod as string); cont[f] = (cont[f] || 0) + 1; });
  const rec = L.filter((x) => x.data >= addD(hj, -42)), hab: Record<string, number> = {};
  rec.forEach((x) => { const f = CD_FAM[x.mod as string] || (x.mod as string); hab[f] = (hab[f] || 0) + 1; });
  return { L, minS, intensos, nQ, lim, nv, pernasRecente, pernasAmanha, dor, ult, cont, hab, nRec: rec.length, obj: (c.cad.objetivo as string) || 'Manutenção', mods: (c.cfg.mods as string[] | undefined) || [], pf: pfDe(c), maq: cdTemMaquina(c, st), dias: 7 - ((dt(hj).getDay() + 6) % 7) };
}
function cdCandidatos(c: CtxHist, k: CtxCardio): string[] {
  const ids = ['caminhada', 'corrida', 'ciclismo', 'natacao', 'corda', 'danca', 'boxe', 'circuito', 'escadas', 'trilha', 'esportes', 'aula', 'hidro', 'capoeira', ...(k.maq ? ['bike', 'eliptico', 'remo', 'escada_erg', 'bike_h'] : [])];
  const tem = (x: string) => (k.pf.locais || []).includes(x) || (k.pf.gosta || []).includes(x === 'bicicleta' ? 'ciclismo' : x);
  return ids.filter((id) => {
    if (id === 'ciclismo' && !tem('bicicleta') && !k.mods.includes('ciclismo')) return false;
    if (id === 'corda' && !tem('corda')) return false;
    const a = AE.find((x) => x.id === id);
    if (a) return aeroOk(c, a);
    const g = temEsp(c, 'g') || k.dor.includes('X');
    return !(g && AC.find((x) => x.id === id)?.imp) && !(k.pf.evita || []).includes(id);
  });
}
interface Nota { id: string; n: number; mot: string[] }
function cdNota(id: string, c: CtxCardio): Nota {
  const f = CD_FAM[id] || id, imp = CD_IMP[id] ?? (AC.find((x) => x.id === id)?.imp || 0), mot: string[] = [];
  let n = 1;
  const hN = c.hab[f] || 0, hP = c.nRec ? hN / c.nRec : 0;
  if (c.nRec >= 3 && hP >= 0.2) { n += 1 + 7 * hP; mot.push(`É o cardio que você mais faz: ${hN} das suas últimas ${c.nRec} sessões.`); }
  else if (c.nRec >= 3 && hN === 0) n -= 0.6;
  const gosta = (c.pf.gosta || []).includes(id) || (id === 'bike' && (c.pf.gosta || []).includes('ciclismo'));
  if (gosta) { n += (c.cont[f] || 0) >= 3 ? 0.6 : 1.6; mot.push('Está entre as atividades de que você gosta.'); }
  const espec: Record<string, string[]> = { corrida: ['corrida'], ciclismo: ['ciclismo'], bike: ['ciclismo'], natacao: ['natacao'], boxe: ['lutas'], capoeira: ['lutas'], esportes: ['coletivos'] };
  if ((espec[id] || []).some((m) => c.mods.includes(m))) { const k = ['corrida', 'ciclismo', 'natacao'].includes(id) ? 2.5 : id === 'bike' ? 1.8 : 1.2; n += k; mot.push('Combina com a modalidade que você pratica (princípio da especificidade).'); }
  const o = c.obj;
  if (o === 'Emagrecimento') { if (['caminhada', 'bike', 'eliptico', 'ciclismo', 'natacao', 'trilha'].includes(id)) { n += 1; mot.push('Para emagrecer, o que mais pesa é o total de minutos na semana; esta atividade permite sessões longas com pouco desgaste.'); } }
  else if (o === 'Hipertrofia' || o === 'Recomposição corporal') { if (['bike', 'ciclismo', 'eliptico', 'remo', 'caminhada', 'natacao', 'bike_h'].includes(id)) { n += 1; mot.push('Com foco em massa muscular, aeróbio de baixo impacto (bike, elíptico, caminhada) interfere menos na recuperação das pernas.'); } if (id === 'corrida' && !c.mods.includes('corrida')) n -= 0.5; }
  else if (o === 'Desempenho esportivo') { if (['corrida', 'ciclismo', 'remo', 'corda', 'escada_erg'].includes(id)) { n += 0.8; mot.push('Boa para melhorar o condicionamento máximo (VO₂máx).'); } }
  if (c.nv === 0) { if (['caminhada', 'bike', 'bike_h', 'eliptico', 'hidro', 'ciclismo'].includes(id)) n += 0.8; if (['corda', 'escadas', 'escada_erg', 'capoeira'].includes(id)) n -= 1; if (id === 'corrida' && !c.mods.includes('corrida')) n -= 0.6; }
  if (c.nv === 2 && ['caminhada', 'hidro', 'bike_h'].includes(id) && !gosta) n -= 0.6;
  const habito = c.nRec >= 3 && hP >= 0.2;
  if (!habito && c.ult && (CD_FAM[c.ult.mod as string] || c.ult.mod) === f && !(espec[id] || []).some((m) => c.mods.includes(m))) n -= 1.5;
  if (!habito && (c.cont[f] || 0) >= 2 && !gosta) n -= 0.8;
  if (!c.L.some((x) => (CD_FAM[x.mod as string] || x.mod) === f) && c.L.length >= 3) n += 0.3;
  if (imp && (c.pernasRecente || c.pernasAmanha)) { const pratica = (espec[id] || []).some((m) => c.mods.includes(m)); n -= pratica ? 0.7 : 1.6; if (pratica) mot.push(c.pernasAmanha ? 'Como amanhã tem pernas, a corrida de hoje fica leve e contínua, sem tiros.' : 'Como você treinou pernas há pouco, a corrida de hoje fica leve e contínua, sem tiros.'); }
  if (!imp && (c.pernasRecente || c.pernasAmanha) && ['bike', 'eliptico', 'natacao', 'remo', 'ciclismo', 'caminhada', 'bike_h'].includes(id)) { n += 0.9; mot.push(c.pernasRecente ? 'Você treinou pernas há pouco: sem impacto, ajuda a recuperar em vez de atrapalhar.' : 'Amanhã tem treino de pernas: sem impacto, não tira rendimento dele.'); }
  if (c.dor.includes('J') && ['escadas', 'escada_erg', 'corda', 'corrida'].includes(id)) n -= 2;
  if (c.dor.includes('L') && ['remo', 'corda'].includes(id)) n -= 1.5;
  if (['esportes', 'aula', 'hidro', 'capoeira', 'trilha'].includes(id) && !gosta) n -= 0.7;
  if (['escadas', 'circuito', 'boxe'].includes(id) && !gosta) n -= 0.4;
  if (c.minS >= 300 && ['corda', 'escadas', 'escada_erg', 'circuito', 'boxe'].includes(id)) n -= 1;
  return { id, n, mot };
}
interface Intensidade { k: string; mot: string }
function cdIntensidade(cc: CtxHist, c: CtxCardio): Intensidade {
  const pode = c.intensos.length === 0 && c.nQ < c.lim && !c.pernasAmanha && !c.pernasRecente && !temEsp(cc, 'h') && !temEsp(cc, 'g');
  if (c.minS >= 300) return { k: 'leve', mot: `Você já soma ${n0(c.minS)} min nesta semana (acima dos 300 recomendados): hoje é para soltar o corpo, bem leve.` };
  if (c.intensos.length) return { k: 'continuo', mot: 'Você fez um treino intenso nos últimos 2 dias: hoje fica em ritmo moderado para recuperar.' };
  if (c.nQ >= c.lim) return { k: 'continuo', mot: `Você já fez ${c.nQ} treino${c.nQ > 1 ? 's' : ''} intenso${c.nQ > 1 ? 's' : ''} nesta semana, o limite para o seu nível.` };
  if (c.pernasAmanha || c.pernasRecente) return { k: 'continuo', mot: '' };
  const falta = Math.max(0, 150 - c.minS);
  if (pode && (c.obj === 'Desempenho esportivo' || c.nv >= 1) && falta <= c.dias * 30) return { k: 'intervalado', mot: 'Você está em dia com os minutos e sem treino forte recente: dá para um treino mais intenso, que melhora o condicionamento máximo.' };
  if (falta > c.dias * 30) return { k: 'longo', mot: `Faltam ${n0(falta)} min para os 150 da semana: hoje a sessão é um pouco mais longa, em ritmo moderado.` };
  return { k: 'continuo', mot: '' };
}
function cdRanking(c: CtxHist, st: EstadoCardio, agora: number, serve?: (id: string) => boolean): { c: CtxCardio; L: Nota[] } {
  const k = cdContexto(c, st), L = cdCandidatos(c, k).filter((id) => !serve || serve(id)).map((id) => cdNota(id, k)), seed = dia864(agora);
  L.forEach((x, i) => { x.n += ((seed * 7 + i * 13) % 10) / 50; });
  L.sort((a, b) => b.n - a.n);
  return { c: k, L };
}
export interface Escolha { c: CtxCardio; top: Nota; alt: Nota[]; int: Intensidade }
/** `serve`: limita as atividades (o cardio junto ao treino só usa as de ritmo constante, ver cardioTreino.ts) */
export function cdEscolha(c: CtxHist, st: EstadoCardio, agora = Date.now(), serve?: (id: string) => boolean): Escolha | null {
  const { c: k, L } = cdRanking(c, st, agora, serve);
  if (!L.length) return null;
  const fams: string[] = [], uniq = L.filter((x) => { const f = CD_FAM[x.id] || x.id; if (fams.includes(f)) return false; fams.push(f); return true; });
  const off = (st.aeroOff || 0) % uniq.length, top = uniq[off]!, gs = [cdGrp(top.id)], alt = uniq.filter((x) => { if (x === top) return false; const g = cdGrp(x.id); if (gs.includes(g)) return false; gs.push(g); return true; }).slice(0, 4);
  let int = cdIntensidade(c, k);
  const INTERV = ['corrida', 'bike', 'bike_h', 'eliptico', 'remo', 'escada_erg', 'ciclismo', 'natacao', 'corda', 'escadas'];
  if (int.k === 'intervalado' && !INTERV.includes(top.id)) int = { k: 'continuo', mot: 'Hoje dá para um ritmo mais forte: mantenha um esforço em que falar fica difícil, mas sem parar.' };
  if (int.k === 'longo' && top.id !== 'corrida') int = { ...int, mot: int.mot.replace('hoje a sessão é um pouco mais longa, em ritmo moderado.', 'se puder, estenda a sessão em 10 a 15 minutos, no mesmo ritmo.') };
  return { c: k, top, alt, int };
}
export function cdPresc(c: CtxHist, st: EstadoCardio, id: string, int: Intensidade, nvBase: number, agora: number): { p: Prescricao; met: string; idReg: string; nv: number; igual: string } {
  const est = st.crEst === true;
  const cuidado = cuidadoCardio(c);
  let nv = cuidado ? 0 : nvBase, met = '', p: Prescricao, idReg = id, igual = cuidado ? AVISO_CUIDADO : '';
  if (int.k === 'leve') { nv = 0; igual = 'Hoje é dia de recuperação: o treino leve é o mesmo para todos os níveis.'; }
  if (id === 'corrida') {
    met = int.k === 'intervalado' ? (corridaDoDia(c, st, agora).met === 'continuo' ? 'intervalado' : corridaDoDia(c, st, agora).met) : int.k === 'longo' ? 'longo' : 'continuo';
    if (!QUAL.includes(met) && !['continuo', 'longo'].includes(met)) met = 'continuo';
    p = prescrever(c, est ? 'esteira' : 'corrida', nv, met, est); idReg = est ? 'esteira' : 'corrida';
  } else if (id === 'caminhada') { p = prescrever(c, est ? 'esteira' : 'caminhada', nv, est ? 'caminhada' : '', est); idReg = est ? 'esteira' : 'caminhada'; met = est ? 'caminhada' : ''; }
  else {
    const moderado = (CD_MAQ.has(id) || id === 'ciclismo') && int.k !== 'intervalado' && int.k !== 'leve';
    if (moderado && COMPAT.original) nv = Math.min(nv, int.k === 'longo' ? 1 : 0);
    p = prescrever(c, id, nv, '', false);
    if (moderado && !COMPAT.original && nv > 0) { const L = prescMaquinaContinua(c, id, nv); p = { ...p, L, tot: Math.round(blocosTot(L)), km: distTot(L) }; }
  }
  return { p, met: met || (int.k === 'intervalado' ? 'intervalado' : 'continuo'), idReg, nv, igual };
}
export function cardCardioDia(c: CtxHist, st: EstadoCardio, agora = Date.now()): string {
  const E0 = cdEscolha(c, st, agora);
  if (!E0) return '<div class="card"><p>Nenhuma atividade combina com suas preferências e limitações. <button class="btn sec sm" data-act="ae-pref">Ajustar preferências</button></p></div>';
  const { top, int, c: k } = E0, id = top.id, nvKey = id === 'corrida' ? 'cr' : 'cd_' + id, nv = nvDe(c, st, nvKey), { p, met, idReg, igual } = cdPresc(c, st, id, int, nv, agora), nome = nomeMod(id);
  const intTxt = ({ leve: 'leve, de recuperação', continuo: 'moderado e contínuo', longo: id === 'corrida' ? 'moderado, mais longo' : 'moderado (estenda se puder)', intervalado: 'intervalado (intenso)' } as Record<string, string>)[int.k]!;
  const mot = [...top.mot.slice(0, 3), int.mot].filter(Boolean);
  if (!mot.length) mot.push('Variar a atividade ao longo da semana distribui o esforço entre músculos e articulações diferentes.');
  if (k.dor.includes('X')) mot.push('Atividades com impacto ficaram de fora por causa da dor que você registrou.');
  const rua = ['corrida', 'caminhada'].includes(id), est = st.crEst === true, onde = rua && k.maq ? `<div class="cdgrp"><span class="lab">Onde</span><div class="segf" role="group" aria-label="Onde"><button type="button" aria-pressed="${!est}" data-act="cr-est" data-v="0">Rua</button><button type="button" aria-pressed="${est}" data-act="cr-est" data-v="1">Esteira</button></div></div>` : '';
  const a = AE.find((x) => x.id === id);
  const vh = vHist(c);
  return `<div class="card crdia sugc"><div class="chead"><h3>Sugestão de cardio do dia</h3><span class="pill">${esc(nome)}</span></div>
   <p class="sug1"><b>${esc(nome)}</b> · ${p.tot} min · ${esc(intTxt)}</p>
   ${cuidadoCardio(c) ? '' : `<div class="cdgrp"><span class="lab">Seu nível nesta atividade</span>${nvTabs(nvKey, nv)}</div>`}${id === 'corrida' && !cuidadoCardio(c) && !igual && st.aeNv?.[nvKey] == null && nv < nivelAero(c) ? '<p class="note">O nível da corrida vem das corridas que você registrou. Se você já corre há mais tempo, mude acima.</p>' : ''}${igual && !COMPAT.original ? `<p class="note">${esc(igual)}</p>` : ''}${onde}
   ${prescHtml(p)}${id === 'corrida' ? (vh ? `<p class="note">Velocidades calculadas a partir das suas últimas corridas contínuas (≈ ${kmh(vh)}).</p>` : '<p class="note">Registre a distância das suas corridas para as velocidades ficarem sob medida.</p>') : CD_DICA[id] ? `<p class="note">${esc(CD_DICA[id])}</p>` : a ? `<p class="note">${esc(a.ex)}</p>` : ''}
   <div class="acts2"><button type="button" class="btn sm" data-act="ae-reg" data-mod="${idReg}" data-met="${met}" data-min="${p.tot}" data-km="${p.km > 0.3 ? r1(p.km) : ''}">Registrar este cardio</button><button type="button" class="btn sec sm" data-act="ae-outra">Trocar sugestão</button><button type="button" class="btn ghost sm" data-act="ae-pref">Preferências</button></div></div>`;
}
export function cardOutrasIdeias(c: CtxHist, st: EstadoCardio, agora = Date.now()): string {
  const E0 = cdEscolha(c, st, agora);
  if (!E0 || !E0.alt.length) return '';
  return `<div class="card outras"><div class="chead"><h3>Outras ideias para variar</h3></div><p class="note" style="margin-top:0">Toque para ver o treino completo.</p><div class="cdmini">${E0.alt.map((x) => { const pp = prescrever(c, x.id, nvDe(c, st, x.id)); return `<button type="button" class="cdm" data-act="cd-abrir" data-id="${x.id}"><span class="cdi" aria-hidden="true">${CD_ICO[x.id] || '❤️'}</span><b>${esc(nomeMod(x.id))}</b><small>${pp.tot} min</small></button>`; }).join('')}</div></div>`;
}
export function dlgCardioHtml(c: CtxHist, st: EstadoCardio, id: string): string {
  const cuidado = cuidadoCardio(c), nv = cuidado ? 0 : nvDe(c, st, id), pp = prescrever(c, id, nv), a: Partial<AtivAero> = AE.find((x) => x.id === id) || AC.find((x) => x.id === id) || {};
  return `<div data-cd="${id}"><h3 id="dlgTit">${CD_ICO[id] || ''} ${esc(nomeMod(id))}</h3><p class="note" style="margin-top:0">${pp.tot} min · ${esc(NIV[nv]!.toLowerCase())}</p>${a.ben ? `<p>${esc(a.ben)}</p>` : ''}
   ${cuidado ? `<p class="note">${esc(AVISO_CUIDADO)}</p>` : `<div class="cdgrp"><span class="lab">Seu nível nesta atividade</span>${nvTabs(id, nv)}</div>`}${prescHtml(pp)}
   <p class="note">${esc(a.ex || CD_DICA[id] || '')}${a.eq ? ` Precisa de: ${esc(a.eq)}` : ''}</p>
   <div class="dlgbtns">${a.q ? `<a class="btn sec" href="https://www.youtube.com/results?search_query=${encodeURIComponent(a.q)}" target="_blank" rel="noopener">Ver vídeos ${ico('ext')}</a>` : ''}<button class="btn" data-act="ae-reg" data-mod="${id}" data-min="${pp.tot}" data-km="${pp.km > 0.3 ? r1(pp.km) : ''}">Registrar este cardio</button></div>
   <div class="dlgbtns"><button class="btn sec" data-act="dlg-no">Fechar</button></div></div>`;
}

/* ----- plano de corrida ----- */
export interface PlanoCorrida { meta: string; nivel: number; dias: number; ini: string; fcRep?: number }
export function fcZonas(c: CtxHist): { z: number; f: [number, number]; max: number; karv: boolean }[] {
  const id = num(c.cad.idade) || 30, max = Math.round(208 - 0.7 * id), rep = num(((c.cfg.corrida as PlanoCorrida | undefined) || ({} as Partial<PlanoCorrida>)).fcRep), Z = [[50, 60], [60, 70], [70, 80], [80, 90], [90, 100]] as const;
  return Z.map(([a, b]) => (rep ? [Math.round(rep + (max - rep) * a / 100), Math.round(rep + (max - rep) * b / 100)] : [Math.round(max * a / 100), Math.round(max * b / 100)]) as [number, number]).map((f, i) => ({ z: i + 1, f, max, karv: !!rep }));
}
interface SessCorr { t: string; met: string; txt: string }
export function crSemana(cr: PlanoCorrida, w: number, cuidado = false): { tot: number | null; S: SessCorr[]; deload: boolean } {
  const [, N, cap] = CR_META[cr.meta]!, nv = +cr.nivel, dias = +cr.dias, deload = w % 4 === 0 && w < N - 1, taper = (cr.meta === '21k' || cr.meta === '42k') && w >= N - 1 ? (w === N ? 0.55 : 0.75) : 1, L: SessCorr[] = [];
  if (nv === 0) {
    const x = CR_WR[w - 1], txt = x ? (x[2] ? `${x[0]} × (${x[1]} min de corrida leve + ${x[2]} min de caminhada)` : `${x[1]} a ${x[1] + 5} min de corrida leve contínua`) : `${Math.min(cap, 25 + 5 * (w - 8))} min de corrida leve contínua`;
    for (let i = 0; i < dias; i++) L.push({ t: i === dias - 1 && w > 8 ? 'Longão' : 'Caminhada e corrida', met: x && x[2] ? 'intervalado' : 'continuo', txt });
    return { tot: null, S: L, deload };
  }
  const tot = Math.round(Math.min([90, 150][nv - 1]! * Math.pow(1.08, w - 1), cap * 3.2) * (deload ? 0.7 : 1) * taper / 5) * 5, longo = Math.round(Math.min(tot * 0.33, cap) / 5) * 5;
  const inter = { t: 'Intervalado', met: 'intervalado', txt: `${Math.min(8, 3 + Math.floor(w / 2))} × 3 min fortes (PSE 7–8) com 2 min de trote leve entre eles` }, tempo = { t: 'Ritmo moderado', met: 'continuo', txt: `${Math.min(40, 15 + w * 2)} min em ritmo moderado (PSE 5–6) no meio do treino` };
  const nQ = deload ? 0 : nv === 2 && dias >= 5 && !cuidado ? 2 : 1, leve = Math.max(20, Math.round((tot - longo - nQ * 45) / Math.max(1, dias - 1 - nQ) / 5) * 5);
  for (let i = 0; i < dias - 1; i++) L.push({ t: 'Leve', met: 'continuo', txt: `${leve} min em ritmo leve, conversando (PSE 3–4)` });
  if (nQ === 1) L[1] = w % 2 && !cuidado ? inter : tempo;
  if (nQ === 2) { L[1] = inter; L[3] = tempo; }
  L.push({ t: 'Longão', met: 'continuo', txt: `${longo} min em ritmo leve, conversando (PSE 3–4)` });
  return { tot, S: L, deload };
}
export function cardCorrida(c: CtxHist): string {
  const cr = c.cfg.corrida as PlanoCorrida | undefined;
  if (temEsp(c, 'g')) return `<div class="card"><div class="chead"><h3>Plano de corrida</h3></div><p class="note">Na gestação, a corrida deve ser combinada com seu médico. Prefira caminhada e os treinos contínuos leves desta página.</p></div>`;
  if (!cr) return `<div class="card"><div class="chead"><h3>Plano de corrida</h3></div><p class="note" style="margin-top:0">${enx('Monte um plano para começar a correr ou para 5 km, 10 km, meia maratona ou maratona, com a intensidade pelo esforço que você sente e cerca de 80% do tempo em ritmo leve.', 'Do começo aos 5 km, 10 km, meia maratona ou maratona.')}</p><button class="btn sm" data-act="cr-cfg">Montar plano de corrida</button></div>`;
  const [nome, N] = CR_META[cr.meta]!, w = Math.min(N, Math.max(1, Math.floor((dt(c.hoje).getTime() - dt(cr.ini).getTime()) / 864e5 / 7) + 1)), sm = crSemana(cr, w, cuidadoCardio(c)), feitas = aeroL(c).filter((x) => x.mod === 'corrida' && x.data >= addD(cr.ini, (w - 1) * 7) && x.data <= addD(cr.ini, w * 7 - 1)).length, Z = fcZonas(c), fim = dt(c.hoje) > dt(addD(cr.ini, N * 7));
  return `<div class="card"><div class="chead"><h3>Plano de corrida: ${esc(nome)}</h3><button class="btn ghost sm" data-act="cr-cfg">${ico('edit')}<span class="hide-s">Ajustar</span></button></div>${!COMPAT.original && dorImpacto(c) ? '<p class="note"><b>Você registrou uma dor que pede evitar impacto.</b> Converse com um profissional antes de seguir este plano. Enquanto isso, prefira a sugestão de cardio do dia.</p>' : ''}
   ${fim ? '<p><b>Plano concluído!</b> Monte um novo para continuar evoluindo.</p>' : `<p class="note" style="margin-top:0">Semana ${w} de ${N}${sm.deload ? ' · semana mais leve para recuperar' : ''}${sm.tot ? ` · cerca de ${sm.tot} min no total` : ''} · ${feitas} de ${sm.S.length} treinos registrados</p>
   <ol class="sessao">${sm.S.map((x) => `<li><b>${x.t}:</b> ${esc(x.txt)} <button class="btn ghost sm" data-act="ae-reg" data-mod="corrida" data-met="${x.met}">Registrar</button></li>`).join('')}</ol>`}
   <details class="aedet"><summary><b>Zonas de frequência cardíaca (opcional, com relógio)</b><small>${Z[0]!.karv ? 'pela FC de repouso (Karvonen)' : 'pela idade'}</small></summary><table><tbody>${Z.map((x, i) => `<tr><td>Zona ${x.z}</td><td class="n">${x.f[0]}–${x.f[1]} bpm</td><td>${ZDESC[i]}</td></tr>`).join('')}</tbody></table>
   <p class="note">FC máxima estimada: ${Z[0]!.max} bpm (fórmula de Tanaka, erro típico de ±10 bpm).${enx(' Sem relógio, use a conversa: na zona 2 você fala frases inteiras. A zona 2 fica abaixo do primeiro limiar ventilatório e a zona 4 perto do segundo; um teste de esforço com análise de gases mede esses limiares e o VO₂ máximo com precisão.', ' Na zona 2 você fala frases inteiras.')}</p></details>
   <p class="note" style="margin-bottom:0">Aumente o volume aos poucos (cerca de 10% por semana), com uma semana mais leve a cada 4. ${cuidadoCardio(c) ? 'Por causa da pressão alta, este plano não tem treinos fortes: converse com seu médico antes de aumentar a intensidade.' : 'Treinos fortes em dias separados.'} Força de pernas 2 vezes por semana ajuda a economia de corrida.</p></div>`;
}
export function dlgCorridaHtml(c: CtxHist): string {
  const cr = (c.cfg.corrida as PlanoCorrida | undefined) || { meta: '5k', nivel: 0, dias: 3, ini: c.hoje };
  return `<h3 id="dlgTit">Plano de corrida</h3><form id="fCor" novalidate>
  <label class="f">Objetivo<select id="crMeta">${Object.entries(CR_META).map(([k, [n]]) => `<option value="${k}" ${cr.meta === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="f">Como você está hoje<select id="crNiv">${CR_NIV.map((n, i) => `<option value="${i}" ${+cr.nivel === i ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="f">Dias de corrida por semana<select id="crDias">${[3, 4, 5].map((n) => `<option ${+cr.dias === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label class="f">Frequência cardíaca de repouso (opcional)<input type="text" inputmode="numeric" id="crFc" value="${cr.fcRep || ''}" placeholder="Ex.: 60"><small class="help">Meça deitado, logo ao acordar. Deixa as zonas mais precisas.</small></label>
  <label class="f">Começar em<input type="date" id="crIni" value="${cr.ini || c.hoje}"></label><span class="err" id="crErr" role="alert"></span>
  <div class="dlgbtns">${c.cfg.corrida ? '<button type="button" class="btn danger sec" data-act="cr-off">Remover plano</button>' : ''}<button type="button" class="btn sec" data-act="dlg-no">Cancelar</button><button class="btn" type="submit">Salvar</button></div></form>`;
}
/** valida o formulário do plano de corrida: erro em texto ou o plano */
export function lerCorrida(v: { meta: string; nivel: string; dias: string; fc: string; ini: string }, hj: string): string | PlanoCorrida {
  const meta = v.meta, nivel = +v.nivel, fc = num(v.fc), ini = v.ini || hj;
  if (fc != null && (fc < 30 || fc > 110)) return 'A FC de repouso costuma ficar entre 30 e 110 bpm.';
  if (nivel === 0 && (meta === '21k' || meta === '42k')) return 'Para meia maratona ou maratona, comece pelo plano "Começar a correr" ou de 5 km.';
  return { meta, nivel, dias: +v.dias, ini, ...(fc ? { fcRep: fc } : {}) };
}
export function cardEvolCorrida(c: CtxHist): string {
  const L = aeroL(c).filter((x) => x.mod === 'corrida' && (x.km ?? 0) > 0);
  if (!L.length) return '';
  const hj = c.hoje, med = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
  const r4 = L.filter((x) => x.data >= addD(hj, -27)), p4 = L.filter((x) => x.data < addD(hj, -27) && x.data >= addD(hj, -55)), pa = med(r4.map((x) => pace(x)!)), pb = med(p4.map((x) => pace(x)!)), melhor = L.reduce<Aerobio | null>((a, x) => (!a || pace(x)! < pace(a)! ? x : a), null)!;
  const ef = (x: Aerobio) => (x.fc ? (x.km! / +x.min! * 60) / +x.fc * 100 : null), ea = med(r4.map(ef).filter(Boolean) as number[]), eb = med(p4.map(ef).filter(Boolean) as number[]);
  const sem = [...Array(8)].map((_, i) => { const ini = addD(segDe(hj), -(7 - i) * 7); return [ini, L.filter((x) => x.data >= ini && x.data <= addD(ini, 6)).reduce((s, x) => s + x.km!, 0)] as [string, number]; }), mx = Math.max(5, ...sem.map((x) => x[1]));
  return `<div class="card"><div class="chead"><h3>Evolução na corrida</h3></div><div class="rdkpi"><div><b>${fmtPace(pa)}</b><span>ritmo médio, 4 semanas${pa && pb ? ` (${pa < pb ? 'mais rápido' : 'mais lento'} que antes)` : ''}</span></div><div><b>${fmtPace(melhor && pace(melhor))}</b><span>melhor ritmo (${nf(melhor.km!)} km)</span></div><div><b>${nf(sem.at(-1)![1])} km</b><span>nesta semana</span></div><div><b>${ea ? nf(ea, 1) : '–'}</b><span>eficiência${ea && eb ? ` (${ea > eb ? 'subiu' : 'caiu'})` : ''}</span></div></div>
   <div class="bars8" role="img" aria-label="Quilômetros por semana nas últimas 8 semanas">${sem.map(([d, k]) => `<div><i style="height:${Math.round(k / mx * 100)}%"></i><span>${br(d).slice(0, 5)}</span></div>`).join('')}</div>
   <p class="note" style="margin-bottom:0">${enx('Eficiência = velocidade dividida pela frequência cardíaca média. Se ela sobe correndo no mesmo esforço, sua economia de corrida está melhorando. Compare treinos parecidos (mesma distância e terreno).', 'Se sobe no mesmo esforço, sua corrida está melhorando. Compare treinos parecidos.')}</p></div>`;
}

/* ----- tela Cardio ----- */
export function aerobioHtml(c: CtxHist, st: EstadoCardio, agora = Date.now()): string {
  const L = aeroL(c), hj = c.hoje, si = semanaIni(hj);
  const sem = L.filter((x) => x.data >= si), minS = sem.reduce((s, x) => s + minEq(x), 0), pct = Math.min(100, minS / 150 * 100);
  const w8 = [...Array(8)].map((_, i) => { const ini = iso(new Date(dt(si).getTime() - (7 - i) * 7 * 864e5)), fim = iso(new Date(dt(ini).getTime() + 6 * 864e5)); return [ini, L.filter((x) => x.data >= ini && x.data <= fim).reduce((s, x) => s + minEq(x), 0)] as [string, number]; });
  const mx = Math.max(150, ...w8.map((x) => x[1]));
  return vhead('aerobio', 'Cardio', 'Sessões completas, prontas para fazer, no seu nível', '') + `<div class="grid gmain"><div class="grid" style="align-content:start">
   ${cardAeroRapido(c, st.aq)}${cardCardioDia(c, st, agora)}
   ${cardOutrasIdeias(c, st, agora)}
   ${cardCorrida(c)}
  </div><div class="grid" style="align-content:start">${cardEvolCorrida(c)}
   <div class="card"><div class="chead"><h3>Esta semana</h3></div><div class="big2">${n0(minS)} <small>de 150 min</small></div><div class="track" aria-hidden="true"><i style="width:${pct}%"></i></div>
    <p class="note">Minutos de atividade moderada; minutos intensos contam em dobro. A OMS recomenda de 150 a 300 min moderados por semana para adultos.</p>
    <div class="bars8" role="img" aria-label="Minutos por semana nas últimas 8 semanas">${w8.map(([d, m]) => `<div><i style="height:${Math.round(m / mx * 100)}%"></i><span>${br(d).slice(0, 5)}</span></div>`).join('')}</div></div>
   <div class="card"><div class="chead"><h3>Histórico</h3></div>${L.length ? `<ul class="dorlist">${L.slice(0, 12).map((x) => `<li><div><b>${esc(nomeMod(x.mod))}</b><small>${br(x.data)} · ${x.min} min${x.km ? ` · ${nf(x.km)} km · ${fmtPace(pace(x))}` : ''}${x.fc ? ` · ${x.fc} bpm` : ''} · ${intLabel(x.pse)}${x.met && METODOS[x.met as string] ? ` · ${esc(METODOS[x.met as string]![0].toLowerCase())}` : ''}${x.sens ? ` · ${x.sens === 'facil' ? 'achou fácil' : x.sens === 'puxado' ? 'achou puxado' : 'na medida'}` : ''}</small></div><button class="btn ghost sm" data-act="ae-del" data-id="${esc(x.id)}" aria-label="Apagar">✕</button></li>`).join('')}</ul><p class="note">Total: ${L.length} treinos · ${n0(L.reduce((s, x) => s + (+(x.min ?? 0) || 0), 0))} min${L.some((x) => x.km) ? ` · ${nf(L.reduce((s, x) => s + (+(x.km ?? 0) || 0), 0))} km` : ''}</p>` : '<p class="note">Registre seus treinos aeróbios para acompanhar o tempo, a distância e a evolução.</p>'}</div>
   <div class="card"><p class="note" style="margin:0">Pare se sentir dor no peito, falta de ar fora do normal, tontura ou palpitação.${enx(' Fontes: OMS (2020); Tanaka et al. (2001) para a FC máxima; Helgerud et al. (2007) para o intervalado 4x4; Wewege et al. (2017) e Lundberg et al. (2022) para a escolha da sugestão do dia.</p>', '</p><details class="fontes"><summary>Fontes</summary><p class="note">OMS (2020); Tanaka et al. (2001) para a FC máxima; Helgerud et al. (2007) para o intervalado 4x4; Wewege et al. (2017) e Lundberg et al. (2022) para a escolha da sugestão do dia.</p></details>')}</div>
  </div></div>`;
}

/* ----- diálogos de registro e preferências ----- */
export function dlgAeroRegHtml(mod: string, met: string, min: string, km: string, aeInt: string, hj: string): string {
  const ops: [string, string][] = [...AE.map((a) => [a.id, a.n] as [string, string]), ...AC.map((a) => [a.id, a.n + ' (academia)'] as [string, string]), ['outro', 'Outra']];
  return `<h3 id="dlgTit">Registrar aeróbio</h3><form id="fAero" novalidate><div class="grid2f">
   <label class="f">Atividade<select id="ae_mod">${ops.map(([k, n]) => `<option value="${k}" ${k === mod ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
   <label class="f">Data<input type="date" id="ae_data" value="${hj}" max="${hj}"></label>
   <label class="f">Tempo total (min)<input type="text" id="ae_min" inputmode="numeric" value="${esc(min || '')}" required></label>
   <label class="f">Distância (km, opcional)<input type="text" id="ae_km" inputmode="decimal" value="${esc(km || '')}"></label></div>
   <span class="lab">Como foi o esforço?</span><div class="aq-int" role="radiogroup" aria-label="Intensidade">${INTS.map(([k, n, dd]) => `<button type="button" role="radio" aria-checked="${k === aeInt}" class="aq-i ${k}" data-act="ae-int" data-v="${k}"><b>${n}</b><small>${dd}</small></button>`).join('')}</div>
   <span class="lab" style="margin-top:10px">E no fim, achou…</span><div class="segf" role="group" aria-label="Como se sentiu"><button type="button" data-act="ae-sens" data-v="facil" aria-pressed="false">Fácil</button><button type="button" data-act="ae-sens" data-v="medida" aria-pressed="false">Na medida</button><button type="button" data-act="ae-sens" data-v="puxado" aria-pressed="false">Puxado</button></div>
   <p class="help">Usamos isso para ajustar as próximas sugestões. É opcional.</p>
   <details><summary class="note">Mais detalhes (opcional)</summary><div class="grid2f"><label class="f">Método<select id="ae_met">${Object.entries(METODOS).map(([k, [n]]) => `<option value="${k}" ${k === (met || 'continuo') ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">FC média (bpm)<input type="text" id="ae_fc" inputmode="numeric"></label></div></details>
   <span class="err" id="aeErr"></span><div class="dlgbtns"><button type="button" class="btn sec" data-act="dlg-no">Cancelar</button><button class="btn" type="submit">Salvar</button></div></form>`;
}
export const intDoMetodo = (met: string): string => (met === 'intervalado' || met === 'subidas' ? 'intenso' : 'moderado');
/** valida o diálogo "Registrar aeróbio": erro em texto ou o registro (sem o id) */
export function lerAeroReg(v: { min: string; km: string; data: string; fc: string; mod: string; met: string }, aeInt: string, sens: string | null): string | Omit<Aerobio, 'id'> {
  const mn = num(v.min), km = num(v.km), data = v.data, fc = num(v.fc);
  if (!data) return 'Escolha a data.';
  if (!mn || mn < 1 || mn > 600) return 'Informe o tempo, de 1 a 600 minutos.';
  if (km != null && (km < 0 || km > 300)) return 'Confira a distância.';
  if (fc != null && (fc < 40 || fc > 220)) return 'A frequência cardíaca média costuma ficar entre 40 e 220 bpm.';
  const it = INTS.find((i) => i[0] === aeInt) || INTS[1]!, x: Omit<Aerobio, 'id'> = { data, mod: v.mod, met: v.met || 'continuo', min: Math.round(mn), pse: it[3], int: it[0] };
  if (km) x.km = Math.round(km * 10) / 10;
  if (fc) x.fc = Math.round(fc);
  if (sens) x.sens = sens;
  return x;
}
export function dlgAeroPrefHtml(c: CtxHist): string {
  const pf = pfDe(c);
  return `<h3 id="dlgTit">Preferências do aeróbio</h3><form id="fAeroPref" novalidate><fieldset class="chkset"><legend>Você tem acesso a</legend><div class="chks">${[['piscina', 'Piscina'], ['bicicleta', 'Bicicleta própria'], ['corda', 'Corda de pular'], ['aula', 'Aulas coletivas ou de luta']].map(([k, l]) => `<label class="chk"><input type="checkbox" name="ap_loc" value="${k}" ${(pf.locais || []).includes(k!) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
   <fieldset class="chkset"><legend>Atividades que você gosta (aparecem mais)</legend><div class="chks">${AE.map((a) => `<label class="chk"><input type="checkbox" name="ap_g" value="${a.id}" ${(pf.gosta || []).includes(a.id) ? 'checked' : ''}><span>${esc(a.n)}</span></label>`).join('')}</div></fieldset>
   <fieldset class="chkset"><legend>Não quero que sugira</legend><div class="chks">${AE.map((a) => `<label class="chk"><input type="checkbox" name="ap_e" value="${a.id}" ${(pf.evita || []).includes(a.id) ? 'checked' : ''}><span>${esc(a.n)}</span></label>`).join('')}</div></fieldset>
   <p class="note">Atividades com impacto saem sozinhas se você registrou dor que piora com impacto ou se está gestante.</p>
   <div class="dlgbtns"><button type="button" class="btn sec" data-act="dlg-no">Cancelar</button><button class="btn" type="submit">Salvar</button></div></form>`;
}
