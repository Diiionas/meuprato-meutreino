/**
 * Nota de cada exercício e escolha automática para um espaço do treino (estiloT, bonusPref, bonusEq, bonusSimples,
 * nota, notaBase, notaCiencia, intercalarVf, autoEx, exsDoDia, zonaEx, mesmaZona e mesmoEquip do original).
 */
import { EX, ISO } from './dados/biblioteca';
import { FICHA } from './dados/ficha';
import { CROSS_X, ESPECIAIS, FBK, FNX, FUNC_X, QX, SIMPLES, SO_CROSS } from './dados/regras';
import { dorBloqueia } from './dor';
import { candidatos, eqDe, limExcl, limOk, regrasNovas, temEq } from './escolha';
import { idoso } from './perfil';
import { ciclo, nivelN } from './prescricao';
import type { CtxTreino, Exercicio } from './tipos';
import { COMPAT } from './compat';

/** Espaço de um dia do plano (um exercício). Os campos seguem o original. */
export interface Espaco {
  pd: string;
  t: string;
  s: number;
  lo?: number;
  hi?: number;
  d: number;
  rir?: number;
  rot?: number;
  st?: string;
  fn?: boolean | number;
  lim?: string;
  pot?: boolean | number;
  /** habilidade (calistenia) */
  skill?: number;
  /** bloco do circuito e tempo de trabalho da estação (s) */
  cb?: number;
  w?: number;
  seg?: string | null;
  mod?: string;
  ond?: number;
  assim?: number;
  /** escolhas do usuário por local */
  esc?: Record<string, string>;
  esc2?: Record<string, string>;
  /** trocas feitas pela pessoa, por local: o exercício pode pedir outra faixa de repetições (troca.ts) */
  tr?: Record<string, string>;
  /** 1 = conjugado com o próximo; 2 = bi-set */
  bs?: number;
  [extra: string]: unknown;
}
/** Formato em blocos do circuito e do dia de motor. */
export interface Circuito {
  voltas: number;
  trans: number;
  entreVoltas: number;
  entreBlocos: number;
  nb: number;
  work?: number;
  motor?: number;
}
export interface DiaPlano {
  k: string;
  nome: string;
  slots: Espaco[];
  st?: string;
  circ?: Circuito;
  fin?: { min: number; tipo: string };
  wod?: { fmt: string; min: number; rot: number };
  [extra: string]: unknown;
}

/** estilo de treino: trad, func, cross, circ, calis, hib, motor... */
export const estiloT = (c: CtxTreino): string => c.cfg.estiloT || (c.cfg.estilo === 'func' ? 'func' : 'trad');

export const ehCorpo = (ex: Exercicio): boolean => !ex.eq || ex.eq.split('|').some((a) => /^[fpse]+$/.test(a.replace(/\+/g, '')));
/* prioridade a exercícios sem elástico: na calistenia, só entra elástico se não houver outra opção; nos outros estilos, ele perde um pouco de nota */
export const semElastico = (ex: Exercicio): boolean => !ex.eq || ex.eq.split('|').some((a) => !a.includes('e'));

/** só o corpo (com barra fixa, paralelas ou suspensão). ehCorpo aceita "máquina ou elástico" e deixava polia e halter na calistenia */
export const soCorpo = (ex: Exercicio): boolean => !ex.eq || ex.eq.split('|').some((a) => /^[fps]+$/.test(a.replace(/\+/g, '')));
const elasticoOuCorpo = (ex: Exercicio): boolean => !ex.eq || ex.eq.split('|').every((a) => /^[fpse]+$/.test(a.replace(/\+/g, '')));
/** opções da calistenia, da preferida para a última: só o corpo, elástico e, se não houver nenhuma, a regra antiga */
function opcoesCalis(L: Exercicio[]): Exercicio[] {
  for (const f of [soCorpo, elasticoOuCorpo]) { const r = L.filter(f); if (r.length) return r; }
  return L;
}
/** cardio que só existe na rua ou na água: não serve de estação dentro da academia nem num circuito de 30 a 45 s */
const FORA = new Set(['corrida', 'trilha', 'tiros', 'natacao', 'hidroginastica', 'ciclismo_rua']);
const FACIL = new Set(['flexao_joelho', 'flexao_parede', 'flexao_incl', 'barra_neg', 'mergulho_neg', 'sentar_levantar']);
const CONTINUO = new Set(['corrida', 'boxe_sombra', 'step_aerobico', 'desloc_lateral']);
function cardioDoLocal(c: CtxTreino, L: Exercicio[], slot: Espaco, local: string): Exercicio[] {
  /* iniciante: estação sem salto sempre que houver outra opção */
  if (nivelN(c) <= 1) { const r = L.filter((x) => !x.lim.includes('X')); if (r.length) L = r; }
  const dentro = local === 'academia' || local === 'condominio';
  if (dentro || slot.st === 'circ') { const r = L.filter((x) => !FORA.has(x.id)); return r.length ? r : L; }
  /* motor em casa, na viagem ou ao ar livre: 2 a 3 min seguidos pedem um cardio contínuo, não polichinelo */
  if (slot.st === 'motor') { const ap = L.filter((x) => (x.eq || '').includes('c')), r = ap.length > 1 ? ap : L.filter((x) => CONTINUO.has(x.id)); return r.length ? r : L; }
  return L;
}

/** bônus de escolha de exercício: equipamentos preferidos e estilo */
export function bonusPref(c: CtxTreino, ex: Exercicio, stS?: string): number {
  let v = 0;
  const pf = String(c.cfg.eqPref || ''), e = ex.eq || '', st = stS || estiloT(c), L = e.replace(/[|+]/g, ''), corpo = ehCorpo(ex),
    so = (ch: string) => e.split('|').every((a) => a.includes(ch));
  if (pf && e && [...L].some((ch) => pf.includes(ch))) v += 1.2;
  if (pf && e && ![...L].some((ch) => pf.includes(ch) || ch === 'c')) v -= 0.6;
  /* identidade de cada estilo na escolha dos exercícios */
  if (st === 'calis') v += corpo ? 3 : -3;
  else if (st === 'func') { if (so('m')) v -= 2.5; if (/k|s|e/.test(e)) v += 0.9; if (/h/.test(e)) v += 0.4; if (ex.pd === 'un') v += 0.5; if (corpo) v += 0.4; if (FUNC_X.has(ex.id)) v += 1.2; }
  else if (st === 'cross') { if (so('m')) v -= 1.5; if (/b/.test(e)) v += 0.9; if (/k/.test(e)) v += 0.7; if (corpo && ['pv', 'eh', 'co', 'ev'].includes(ex.pd)) v += 0.6; if (CROSS_X.has(ex.id)) v += 1.2; }
  else if (st === 'circ') { if (so('m')) v -= 1.5; if (so('b')) v -= 1; if (/h|k|e/.test(e) || corpo) v += 0.8; }
  else if (st === 'trad') { if (/m|b/.test(e)) v += 0.3; }
  if (st !== 'cross' && SO_CROSS.has(ex.id)) v -= 1.5;
  return v;
}

export function bonusEq(ch: string, n: number): number {
  return ({ b: n >= 2 ? 1.6 : -0.4, m: n === 1 ? 1.6 : 0.6, h: 1.1, k: 0.7, s: 0.6, f: 0.5, p: 0.5, e: 0.3 } as Record<string, number>)[ch] || 0;
}

/* Exercícios simples primeiro: os clássicos que qualquer academia tem e que são fáceis de aprender (supino reto e inclinado,
   supino na máquina, leg press, puxada, remada...). Treino fácil de executar = mais adesão, e adesão é o que mais pesa no
   resultado (ACSM 2026). Variações incomuns (declinado, bola, bosu, déficit, pausa...) só entram quando não há opção básica. */
export function bonusSimples(c: CtxTreino, ex: Exercicio, st?: string): number {
  const s = st || estiloT(c), k = s === 'calis' ? 0.4 : 1;
  return SIMPLES.has(ex.id) ? 1.5 * k : ESPECIAIS.has(ex.id) ? -1.6 * k : 0;
}

export function nota(c: CtxTreino, ex: Exercicio, t: string, eqs: string, fn?: boolean | number, st?: string): number {
  return notaBase(c, ex, t, eqs, fn, st) + bonusPref(c, ex, st) + bonusSimples(c, ex, st);
}

export function notaBase(c: CtxTreino, ex: Exercicio, t: string, eqs: string, fn?: boolean | number, st?: string): number {
  const n = nivelN(c), cal = (st || estiloT(c)) === 'calis';
  let v = ex.lv > n ? -3 * (ex.lv - n) : cal ? (ex.lv === n ? 1 : 0.6 - (n - ex.lv - 1) * 0.3) : 1 - (n - ex.lv) * 0.15;
  if (ex.eq) {
    const alts = ex.eq.split('|').filter((a) => a.split('+').every((ch) => eqs.includes(ch)));
    v += Math.max(0, ...alts.map((a) => Math.max(...a.split('+').map((ch) => bonusEq(ch, n)))));
  }
  if (t === 'A' && ex.eq.includes('m') && eqs.includes('m')) v += 0.6;
  v += QX[ex.id] || 0;
  if (t === 'P' && ISO.has(ex.id)) v -= 1;
  if (fn) {
    const al = ex.eq ? ex.eq.split('|').filter((a) => a.split('+').every((ch) => eqs.includes(ch))) : [''];
    if (al.length && al.every((a) => a.includes('m'))) v -= 1.6; else v += 0.4;
    v += FNX[ex.id] || 0;
    if (ex.pd === 'un') v += 0.3;
  }
  return v;
}

/** ajustes de 30/12/2026 por estilo e nível (só para planos novos) */
function notaEstilo(c: CtxTreino, ex: Exercicio, slot: Espaco): number {
  let v = 0;
  /* calistenia avançada: pistola e shrimp são a progressão das pernas (sem isso, ficava sempre nos afundos) */
  if (slot.st === 'calis' && ex.pd === 'un' && ex.lv === 3 && nivelN(c) === 3) v += 2.5;
  /* avançado: versões facilitadas só quando não houver outra (a rotação trazia flexão de joelhos e barra negativa) */
  if (nivelN(c) === 3 && FACIL.has(ex.id)) v -= 3;
  /* calistenia iniciante com barra por perto: remada invertida e barra negativa são o começo da progressão de puxar.
     Fora: idosos, gestantes e quem tem fragilidade ou obesidade marcada */
  if (slot.st === 'calis' && nivelN(c) <= 1 && ['remada_inv', 'barra_neg'].includes(ex.id) && !limExcl(c, true) && !idoso(c)) v += 6;
  return v;
}

/* Conhecimento aplicado na escolha (complementa a nota base, sem mudar as regras anteriores):
   - músculo alongado: para ganhar massa, exercícios que carregam o músculo alongado tendem a dar mais resultado
     (Maeo et al., 2023; revisão sistemática de 2025 sobre treino em comprimento muscular longo);
   - unilateral: hipertrofia igual ao bilateral, mas a força segue a especificidade (Kassiano et al., 2025):
     prioridade para quem corre, joga ou luta;
   - potência e saltos só entram em espaços de potência ou no estilo cross/funcional;
   - variação sistemática: a 2ª vez que um padrão aparece na semana usa outra família de exercício,
     complementar, e não uma troca aleatória (Kassiano et al., 2022). */
export function notaCiencia(c: CtxTreino, ex: Exercicio, slot: Espaco): number {
  const f = FICHA[ex.id];
  let v = regrasNovas(c) ? notaEstilo(c, ex, slot) : 0;
  if (!f) return v;
  const o = c.cad.objetivo, M = c.cfg.mods || [];
  if (f.len && ['Hipertrofia', 'Recomposição corporal'].includes(o ?? '')) v += slot.t === 'A' || ['bi', 'tr', 'cr', 'el', 'fl', 'pa'].includes(ex.pd) ? 0.35 : 0.15;
  if (f.uni && (o === 'Desempenho esportivo' || M.some((m) => ['corrida', 'coletivos', 'lutas'].includes(m))) && ['un', 'qd', 'gl', 'ag'].includes(ex.pd)) v += 0.3;
  if (f.pot && !slot.pot) { const salto = (f.x || '').includes('X'); v -= salto ? 3 : (['cross', 'func'].includes(slot.st ?? '') ? 0 : 1.5); }
  return v;
}

type Nota = [Exercicio, number];
/** alterna as famílias de variação (vf) na lista de opções */
export function intercalarVf(L: Nota[]): Nota[] {
  if (L.length < 3) return L;
  const g = new Map<string, Nota[]>();
  for (const x of L) { const k = (FICHA[x[0].id] || {}).vf || x[0].id; if (!g.has(k)) g.set(k, []); g.get(k)!.push(x); }
  const out: Nota[] = [], G = [...g.values()];
  for (let i = 0; out.length < L.length; i++) for (const q of G) if (q[i]) out.push(q[i]!);
  return out;
}

/** escolha automática do exercício de um espaço */
export function autoEx(c: CtxTreino, slot: Espaco, local: string, usados: Set<string>): Exercicio | null {
  let L0 = candidatos(c, slot.pd, local, false, slot.lim);
  const novas = regrasNovas(c);
  if (slot.st === 'calis' && novas) L0 = opcoesCalis(L0);
  else if (slot.st === 'calis') { const cc = L0.filter(ehCorpo); if (cc.length) { const c2 = cc.filter(semElastico); L0 = c2.length ? c2 : cc; } }
  if (slot.pd === 'ca' && novas) L0 = cardioDoLocal(c, L0, slot, local);
  const fb = FBK[slot.pd];
  if (!L0.length && fb) L0 = candidatos(c, fb, local).filter((x) => !usados.has(x.id));
  if (!L0.length) L0 = candidatos(c, slot.pd, local, true, slot.lim).filter((x) => !dorBloqueia(c, x));
  if (!L0.length) return null;
  const eqs = eqDe(c, local);
  const L: Nota[] = L0.map((x): Nota => [x, nota(c, x, slot.t, eqs, slot.fn, slot.st) + notaCiencia(c, x, slot) - (semElastico(x) ? 0 : 0.6)]).sort((a, b) => b[1] - a[1]);
  const braco = slot.pd === 'bi' || slot.pd === 'tr' || slot.pd === 'co', top = L[0]![1];
  /* variedade com critério: entram só opções equivalentes (mesmo padrão de movimento, nota perto da melhor) */
  const gira = !COMPAT.original && !slot.pot && !slot.skill && !['rf', 'iso', 'eq', 'mo', 'ca'].includes(slot.pd);
  let bons = intercalarVf(L.filter((x) => x[1] >= top - (braco ? 2.6 : gira && slot.t === 'A' ? 1.4 : 1) && !usados.has(x[0].id)));
  /* braços e core: alterna entre os clássicos (no core: prancha, dead bug, pallof, abdominal na polia...) e troca a cada bloco de 4 semanas (variação sistemática, Kassiano et al., 2022) */
  if (braco) { const cl = bons.filter((x) => SIMPLES.has(x[0].id)); if (cl.length >= 2) bons = cl; }
  /* rotação por bloco de 4 semanas (mesociclo), nunca no meio de um bloco, para não atrapalhar a progressão:
     - braços e core: a cada bloco (como antes);
     - acessórios: a cada bloco a partir do intermediário; a cada 2 blocos para iniciantes (aprender o movimento);
     - principais: mantidos 3 blocos (12 semanas) para intermediários e avançados, e fixos para iniciantes,
       porque a progressão de carga depende de repetir o mesmo exercício (Kassiano et al., 2022). */
  const meso = c.plano ? ciclo(c).meso - 1 : 0, nv = nivelN(c);
  const giro = !c.plano ? 0 : braco ? meso : !gira ? 0 : slot.t === 'A' ? Math.floor(meso / (nv <= 1 ? 2 : 1)) : slot.t === 'P' && nv >= 2 ? Math.floor(meso / 3) : 0;
  const ev = new Set(c.plano?.evitar || []), bons2 = bons.filter((x) => !ev.has(x[0].id)),
    pool = bons2.length ? bons2 : bons.length ? bons : L.filter((x) => !usados.has(x[0].id));
  if (!pool.length) {
    const L2 = [...candidatos(c, slot.pd, local, true, slot.lim), ...(fb ? candidatos(c, fb, local, true) : [])];
    const alt = (!novas ? L2 : (slot.st === 'calis' ? opcoesCalis(L2) : L2)
      .map((x): Nota => [x, nota(c, x, slot.t, eqs, slot.fn, slot.st)]).sort((a, b) => Number(limOk(c, b[0])) - Number(limOk(c, a[0])) || b[1] - a[1]).map((x) => x[0])).find((x) => !usados.has(x.id) && !ev.has(x.id) && !dorBloqueia(c, x));
    return alt || L[0]![0];
  }
  return pool[((slot.rot || 0) + giro) % pool.length]![0];
}

/** exercícios do dia num local: escolhas do usuário quando servem, senão a escolha automática */
export function exsDoDia(c: CtxTreino, dia: DiaPlano, local: string): (Exercicio | null)[] {
  const usados = new Set<string>();
  let ant: Exercicio | null = null;
  return dia.slots.map((sl, i) => {
    let ex: Exercicio | null | undefined = sl.esc && sl.esc[local] ? EX[sl.esc[local]!] : undefined;
    if (ex && (!temEq(ex, eqDe(c, local)) || dorBloqueia(c, ex))) ex = null;
    if (!ex && sl.esc2 && sl.esc2[local]) { ex = EX[sl.esc2[local]!]; if (ex && (!temEq(ex, eqDe(c, local)) || dorBloqueia(c, ex))) ex = null; }
    /* salto colocado pelo app no espaço de potência: sai quando a pessoa tem um bloqueio (gestação, joelho, impacto...),
       também em treinos já salvos. Antes, por ser fixo, ele passava por cima dos bloqueios */
    if (ex && !COMPAT.original && sl.pot && ex.lim.includes('X') && !limOk(c, ex)) ex = null;
    /* reserva do app que já está no treino (ex.: prancha lateral duas vezes) */
    if (ex && sl.pd === 'co' && sl.esc2?.[local] === ex.id && sl.esc?.[local] !== ex.id && usados.has(ex.id) && regrasNovas(c)) ex = null;
    const escolhido = !!ex;
    if (!ex) ex = autoEx(c, sl, local, usados);
    if (ex && !escolhido && i > 0 && dia.slots[i - 1]!.bs && ant) ex = mesmoEquip(c, ex, ant, sl, local, usados) || ex;
    else if (ex && !escolhido && ant && (local === 'academia' || local === 'condominio')) ex = mesmaZona(c, ex, ant, sl, local, usados, (sl.st === 'circ' || dia.circ) ? 1.6 : 0.5) || ex;
    if (ex) usados.add(ex.id);
    ant = ex ?? null;
    return ex ?? null;
  });
}

/* Organização pela academia: zonas onde os aparelhos costumam ficar juntos. Entre exercícios seguidos, prefere a
   mesma zona quando a opção é tão boa quanto (no circuito, com mais força, para não precisar circular pela academia
   nem segurar vários aparelhos ao mesmo tempo). Não troca o que o usuário escolheu. */
export function zonaEx(x: Exercicio): string {
  const e = x.eq || '';
  if (!e || e.split('|').some((a) => /^[fpse+]+$/.test(a))) return 'corpo';
  if (e.split('|').every((a) => a.includes('m'))) return 'maq';
  if (/b/.test(e) && !/h|k/.test(e)) return 'barra';
  if (/c/.test(e)) return 'cardio';
  return 'livres';
}
export function mesmaZona(c: CtxTreino, ex: Exercicio, ant: Exercicio, sl: Espaco, local: string, usados: Set<string>, tol: number): Exercicio | null {
  const z = zonaEx(ant);
  if (zonaEx(ex) === z) return null;
  const eqs = eqDe(c, local), base = nota(c, ex, sl.t, eqs, sl.fn, sl.st);
  const novas = regrasNovas(c), L = candidatos(c, sl.pd, local, false, sl.lim);
  const m = (novas && sl.pd === 'ca' ? cardioDoLocal(c, L, sl, local) : L)
    .filter((x) => !usados.has(x.id) && zonaEx(x) === z && !dorBloqueia(c, x) && (sl.st !== 'calis' || (novas ? soCorpo(x) : ehCorpo(x) && semElastico(x))))
    .map((x): Nota => [x, nota(c, x, sl.t, eqs, sl.fn, sl.st)]).sort((a, b) => b[1] - a[1])[0];
  return m && m[1] >= base - tol ? m[0] : null;
}
/* no par (conjugado ou bi-set), prefere para o segundo exercício o mesmo tipo de equipamento do primeiro, sem perder qualidade */
const letrasEq = (x: Exercicio) => new Set((x.eq || '').replace(/[|+]/g, '').split(''));
export function mesmoEquip(c: CtxTreino, ex: Exercicio, ant: Exercicio, sl: Espaco, local: string, usados: Set<string>): Exercicio | null {
  const A = letrasEq(ant), igual = (x: Exercicio) => { const B = letrasEq(x); return (!A.size && !B.size) || [...B].some((ch) => A.has(ch)); };
  if (igual(ex)) return null;
  const eqs = eqDe(c, local), base = nota(c, ex, sl.t, eqs, sl.fn, sl.st),
    m = candidatos(c, sl.pd, local, false, sl.lim).filter((x) => !usados.has(x.id) && igual(x) && !dorBloqueia(c, x) && (sl.st !== 'calis' || !regrasNovas(c) || soCorpo(x)))
      .map((x): Nota => [x, nota(c, x, sl.t, eqs, sl.fn, sl.st)]).sort((a, b) => b[1] - a[1])[0];
  return m && m[1] >= base - 1 ? m[0] : null;
}
