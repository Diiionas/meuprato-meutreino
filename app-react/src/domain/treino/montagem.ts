/**
 * Montagem do plano de treino: divisão da semana, encaixe no tempo, conjugados e bi-sets, estilos (funcional, cross,
 * circuito, calistenia, híbrido), reparo dos braços e fusão de repetidos. Tradução fiel de divisao, divisaoEstilo,
 * estiloDia, cardioPlano, adaptarModalidade, caberNoTempo, aplicarEstiloT, montarMotor, montarCirc, repararBracos,
 * fundirRepetidos e gerarPlano do MeuTreino original. As funções alteram o plano recebido, como no original.
 */
import { EX, ISO, LOCAIS, PAD_G, REFL } from './dados/biblioteca';
import { TPL } from './dados/regras';
import { letrasDor } from './dor';
import { COMPAT } from './compat';
import { equilibrarSemana } from './equilibrio';
import { eqDe, limExcl, limOk, regrasNovas, temEq } from './escolha';
import { estiloT, exsDoDia, type DiaPlano, type Espaco } from './nota';
import { idoso, temEsp } from './perfil';
import { nivelN, presc } from './prescricao';
import type { CtxTreino } from './tipos';

export interface CardioPlano {
  vezes: number;
  min: number;
}
/** Plano gerado (users/{uid}/treino/plano). */
export interface PlanoGerado {
  criado: string;
  nome: string;
  dias: DiaPlano[];
  cardio: CardioPlano | null;
  dur: number;
  v: number;
  estilo: string;
  estiloT?: string;
  formato?: string;
  bib?: number;
  along?: Record<string, unknown>;
  [extra: string]: unknown;
}

/** lado mais fraco ou dismetria: região marcada (pernas, braços, tronco) */
export const assimReg = (c: CtxTreino): string | undefined => (c.cfg.assim && c.cfg.assim.tipo ? c.cfg.assim.reg : '');

/** o mesmo exercício escolhido em todos os locais */
export const escTodos = (id: string): Record<string, string> => Object.fromEntries(Object.keys(LOCAIS).map((l) => [l, id]));

export function estiloAviso(k: string, n: number): string {
  if (!n) return '';
  if (!COMPAT.original) { // textos revistos em 30/12/2026: com o mesmo total de séries, a frequência não muda o ganho de massa
    if ((k === 'abcd' && n < 4) || (k === 'abcde' && n < 5) || (k === 'ul' && n < 4) || ((k === 'ppl' || k === 'abc') && n !== 3 && n !== 6)) return `Com ${n} dia${n > 1 ? 's' : ''} por semana, os treinos entram em rodízio: você faz sempre o próximo da sequência.`;
    return k === 'full' && n >= 5 ? 'Corpo inteiro com 5 ou 6 dias funciona, mas cada treino fica mais curto. Uma divisão pode ser mais confortável.' : '';
  }
  if ((k === 'abcd' && n < 4) || (k === 'abcde' && n < 5)) return `Com ${n} dia${n > 1 ? 's' : ''} por semana os treinos entram em rodízio: você faz sempre o próximo da sequência, e cada músculo é treinado menos de 1 vez por semana. Para ganhar massa, o ideal é treinar cada músculo pelo menos 2 vezes; com poucos dias, corpo inteiro ou superior/inferior rendem mais.`;
  if (k === 'abcde') return 'Cada músculo é treinado 1 vez por semana. Funciona, mas os estudos mostram resultados um pouco melhores treinando cada músculo 2 vezes; se o tempo permitir, superior/inferior ou empurrar/puxar/pernas são alternativas.';
  if ((k === 'ul' && n < 4) || ((k === 'ppl' || k === 'abc') && n !== 3 && n !== 6)) return `Com ${n} dia${n > 1 ? 's' : ''} por semana os treinos entram em rodízio: você faz sempre o próximo da sequência, e cada músculo é treinado ${(k === 'ul' ? n / 2 : n / 3) < 1.5 ? 'cerca de 1 vez' : 'mais de 1 vez'} por semana.${(k === 'ul' ? n / 2 : n / 3) < 1.5 ? ' Para ganhar massa, o ideal é pelo menos 2 vezes; corpo inteiro funciona melhor com poucos dias.' : ''}`;
  if (k === 'full' && n >= 5) return 'Corpo inteiro com 5 ou 6 dias funciona, mas cada treino fica mais curto. Uma divisão pode ser mais confortável.';
  return '';
}

/** divisão da semana: [nome, sequência de modelos] */
export function divisao(c: CtxTreino, n: number): [string, string[]] {
  const nv = nivelN(c), e = c.cfg.estilo || 'auto';
  if (e !== 'auto') {
    const ciclo = (L: string[], k: number) => Array.from({ length: k }, (_, i) => L[i % L.length]!);
    let nome: string, seq: string[];
    if (e === 'full') { nome = 'Corpo inteiro'; seq = n <= 3 ? ['FA', 'FB', 'FC'].slice(0, Math.max(1, n)) : ciclo(['FA', 'FB', 'FC'], n); }
    else if (e === 'func') { nome = 'Funcional'; seq = n <= 3 ? ['FN1', 'FN2', 'FN3'].slice(0, Math.max(1, n)) : ciclo(['FN1', 'FN2', 'FN3'], n); }
    else if (e === 'ul') { nome = 'Superior e inferior'; seq = n === 6 ? ['SA', 'IA', 'SB', 'IB', 'SA', 'IA'] : ['SA', 'IA', 'SB', 'IB']; }
    else if (e === 'ppl') { nome = 'Empurrar, puxar e pernas'; seq = n === 6 ? ['PU', 'PL', 'LE', 'PU', 'PL', 'LE'] : ['PU', 'PL', 'LE']; }
    else if (e === 'abcd') { nome = 'ABCD por grupos musculares'; seq = ['GA', 'GB', 'C4', 'GD']; }
    else if (e === 'abcde') { nome = 'ABCDE (um grupo por dia)'; seq = ['EA', 'EB', 'EC', 'ED', 'EE']; }
    else { nome = 'ABC por grupos musculares'; seq = n === 6 ? ['GA', 'GB', 'GC', 'GA', 'GB', 'GC'] : ['GA', 'GB', 'GC']; }
    if (seq.length !== n) nome += ' (em rodízio)';
    else if (n === 6 && (e === 'ppl' || e === 'abc')) nome += ' (2x)';
    return [nome, seq];
  }
  if (n <= 1) return ['Corpo inteiro', ['FA']];
  if (n === 2) return ['Corpo inteiro A/B', ['FA', 'FB']];
  if (n === 3) return nv === 3 ? ['Empurrar, puxar e pernas', ['PU', 'PL', 'LE']] : ['Corpo inteiro A/B/C', ['FA', 'FB', 'FC']];
  if (n === 4) return ['Superior e inferior', ['SA', 'IA', 'SB', 'IB']];
  if (n === 5) return ['Superior/inferior + empurrar/puxar/pernas', ['SA', 'IA', 'PU', 'PL', 'LE']];
  return ['Empurrar, puxar e pernas (2x)', ['PU', 'PL', 'LE', 'PU', 'PL', 'LE']];
}

/** recomendação de divisão do treinador para os dias disponíveis (divRecomendada do original) */
export function divRecomendada(c: CtxTreino): string {
  const n = Math.min(6, Math.max(1, (c.cfg.diasSem || []).length || 3));
  return divisao({ ...c, cfg: { ...c.cfg, estilo: estiloT(c) === 'func' ? 'func' : 'auto' } }, n)[0];
}

export function divisaoEstilo(c: CtxTreino, n: number, st: string): [string, string[]] {
  const ciclo = (L: string[]) => Array.from({ length: n }, (_, i) => L[i % L.length]!);
  if (st === 'circ') return ['Circuito', ciclo(['CI1', 'CI2', 'CI3'])];
  if (st === 'cross') return ['Cross Training', ciclo(['CX1', 'CX2', 'CX3'])];
  if (st === 'calis') return ['Calistenia', n <= 1 ? ['CL3'] : n === 2 ? ['CL3', 'CL3'] : n === 3 ? ['CL1', 'CL2', 'CL3'] : ciclo(['CL1', 'CL2'])];
  if (st === 'func' && (c.cfg.estilo || 'auto') !== 'func') return ['Funcional', ciclo(['FN1', 'FN2', 'FN3'])];
  if (st === 'hib') {
    /* Híbrido (modelo dos programas de "atleta híbrido" e do HYROX): força pesada em dias próprios, dias de "motor"
       (cardio intercalado com estações de força-resistência) e aeróbio leve em zona 2 fora da academia.
       Força e aeróbio juntos não atrapalham a hipertrofia nem a força máxima (Schumann 2022); quando estão no mesmo dia,
       a força vem antes, porque o aeróbio antes reduz a força da sessão (Schumann 2022, efeito agudo). */
    const N = Math.min(6, Math.max(1, n));
    const seq = ({ 1: ['FA'], 2: ['FA', 'FB'], 3: ['FA', 'HM', 'FB'], 4: ['SA', 'IA', 'HM', 'FC'], 5: ['SA', 'IA', 'HM', 'FC', 'HM2'], 6: ['SA', 'IA', 'HM', 'SB', 'IB', 'HM2'] } as Record<number, string[]>)[N]!;
    return [N <= 2 ? 'Híbrido: força + condicionamento' : 'Híbrido: força + motor', seq];
  }
  return divisao(c, n);
}
export const estiloDia = (st: string, k: string): string => (st === 'hib' ? (/^HM/.test(k) ? 'motor' : 'trad') : st);

/* séries indiretas valem meia série: método "fracionado" (Pelland et al., 2024) */
const SEC_G: Record<string, string[]> = { eh: ['Ombros', 'Tríceps'], cr: ['Ombros'], ev: ['Tríceps'], po: ['Tríceps'], ph: ['Bíceps'], pv: ['Bíceps'], ag: ['Glúteos'], un: ['Glúteos'], qd: ['Glúteos'], gl: ['Posterior de coxa'] };
export function somaVol(v: Record<string, number>, pd: string, n: number): void {
  const g = PAD_G[pd];
  if (!g || !n) return;
  v[g] = (v[g] || 0) + n;
  for (const g2 of SEC_G[pd] || []) v[g2] = (v[g2] || 0) + n / 2;
}
export function volGrupos(p: { dias: DiaPlano[] }): Record<string, number> {
  const v: Record<string, number> = {};
  for (const d of p.dias) for (const x of d.slots) if (x.t !== 'R') somaVol(v, x.pd, x.s);
  return v;
}

/* circuito final do funcional: uma estação de corpo inteiro ou pernas, uma de braços e tronco e uma de fôlego */
const FIM_FUNC = [
  ['swing', 'agacha_livre', 'step_jack', 'afundo_reverso', 'sentar_levantar'],
  ['corda_naval', 'slam', 'mb_peito', 'escalador', 'prancha_ombro', 'socos_saco', 'boxe_sombra'],
  ['air_bike', 'burpee', 'remo', 'corda', 'burpee_sem_salto', 'desloc_lateral', 'bike', 'aceleracao_parede'],
];
/** estações do circuito final (nomes). `i` é a posição do treino na semana: cada dia recebe estações diferentes */
export function circuitoEx(c: CtxTreino, loc: string, i = 0): string[] {
  if (regrasNovas(c)) {
    const eqs = eqDe(c, loc), nv = nivelN(c), out: string[] = [];
    for (const cat of FIM_FUNC) {
      const L = cat.map((id) => EX[id]).filter((x) => !!x && x.lv <= nv && temEq(x, eqs) && limOk(c, x) && !(nv <= 1 && x.lim.includes('X')) && !out.includes(x.n) && !(x.id === 'burpee_sem_salto' && nv >= 3 && limOk(c, EX.burpee!)));
      if (L.length) out.push(L[i % L.length]!.n);
    }
    return out;
  }
  const ids = ['swing', 'polichinelo', 'corda', 'burpee', 'escada'];
  const L = ids.map((i) => EX[i]).filter((x) => !!x && x.lv <= nivelN(c) && temEq(x, eqDe(c, loc)) && limOk(c, x)).map((x) => x!.n);
  const base = L.slice(0, 3);
  /* treinos já salvos: a reserva com salto não entra para iniciantes nem para quem não pode saltar */
  const semSalto = !COMPAT.original && (nivelN(c) <= 1 || /[JX]/.test(limExcl(c)));
  if (base.length < 3) base.push(...[semSalto ? EX.step_jack!.n : 'Agachamento com salto baixo', 'Prancha com toque no ombro', 'Escalador (mountain climber)'].slice(0, 3 - base.length));
  return base;
}

/** duração estimada do dia, em minutos */
export function tempoDia(dia: DiaPlano): number {
  if (dia.circ && dia.circ.nb) return tempoCirc(dia)!;
  return Math.round(6 + dia.slots.reduce((s, x, i) => s + x.s * (0.75 + (x.bs === 2 ? 15 : x.bs ? 30 : (i > 0 && dia.slots[i - 1]!.bs ? Math.max(60, x.d) : x.d)) / 60) + 1, 0) + (dia.fin ? dia.fin.min : 0));
}

export function cardioPlano(c: CtxTreino): CardioPlano | null {
  const o = c.cad.objetivo, cc = c.cfg.cardio || 'auto';
  if (cc === 'nao') return null;
  const base = ({ 'Emagrecimento': [3, 30], 'Recomposição corporal': [2, 25], 'Manutenção': [2, 30], 'Hipertrofia': [2, 20], 'Desempenho esportivo': [2, 30] } as Record<string, [number, number]>)[o ?? ''] || [2, 30];
  if (cc === 'sim') base[0] = Math.max(base[0], 3);
  if (estiloT(c) === 'hib') { base[0] = Math.max(base[0], 2); base[1] = Math.max(base[1], 40); }
  return { vezes: base[0], min: base[1] };
}

/* ----- treino adaptado à modalidade (aplicado ao gerar o plano) ----- */
const POT_ESC = { academia: 'agacha_salto', casa: 'agacha_salto', praca: 'agacha_salto', viagem: 'agacha_salto' };
export function adaptarModalidade(c: CtxTreino, dias: DiaPlano[]): DiaPlano[] {
  const M = new Set(c.cfg.mods || []),
    inf = (d: DiaPlano) => d.slots.some((x) => ['ag', 'qd', 'un'].includes(x.pd)),
    sup = (d: DiaPlano) => d.slots.some((x) => ['eh', 'ph', 'pv', 'ev'].includes(x.pd)),
    add = (d: DiaPlano, o: Espaco, ini?: boolean) => { const i = ini ? 0 : d.slots.length - (d.slots.at(-1)?.pd === 'co' ? 1 : 0); d.slots.splice(i, 0, o); };
  if (M.has('corrida') || M.has('ciclismo')) for (const d of dias) if (inf(d)) {
    if (!d.slots.some((x) => x.pd === 'un')) add(d, { pd: 'un', t: 'A', ...presc(c, 'A', 'un'), rot: 0, mod: 'Força em uma perna ajuda na corrida e no pedal.' });
    if (M.has('corrida') && !d.slots.some((x) => x.pd === 'pa')) add(d, { pd: 'pa', t: 'A', ...presc(c, 'A', 'pa'), rot: 0, mod: 'Panturrilha forte ajuda na economia de corrida.' });
  }
  if (M.has('natacao') && !(c.cfg.lims || '').includes('O')) for (const d of dias) if (sup(d) && !d.slots.some((x) => x.pd === 'rf' && x.lim === 'O')) {
    add(d, { pd: 'rf', lim: 'O', t: 'R', ...presc(c, 'R', 'rf'), rot: 0, mod: 'Reforço dos ombros para a natação.' });
    break;
  }
  if (M.has('lutas') || M.has('coletivos') || M.has('cross')) {
    const d = dias.find(inf);
    if (d && !d.slots.some((x) => x.pot)) add(d, { pd: 'ag', t: 'P', s: 3, lo: 3, hi: 5, d: 120, rir: 3, rot: 9, pot: 1, esc: { ...POT_ESC }, mod: 'Potência: cada repetição o mais rápido possível, com técnica limpa e sem chegar perto da falha.' }, true);
    for (const d2 of dias) if (!d2.slots.some((x) => x.pd === 'co')) d2.slots.push({ pd: 'co', t: 'A', ...presc(c, 'A', 'co'), rot: 1, mod: 'Core para transferir força nos golpes e mudanças de direção.' });
  }
  if (idoso(c)) {
    const d = dias.find(inf);
    if (d && !d.slots.some((x) => x.pot)) add(d, { pd: 'ag', t: 'P', s: 2, lo: 6, hi: 8, d: 90, rir: 3, rot: 8, pot: 1, mod: 'Potência para o dia a dia: suba rápido, desça devagar, com carga leve.' }, true);
  }
  return dias;
}

/* ----- conjugados, bi-sets e encaixe no tempo ----- */
const PARES_BS: [string, string][] = [['bi', 'tr'], ['eh', 'ph'], ['ev', 'pv'], ['eh', 'pv'], ['ev', 'ph'], ['cr', 'po'], ['el', 'po'], ['ex', 'fl'], ['gl', 'pa'], ['cr', 'co'], ['el', 'co'], ['un', 'co'], ['fl', 'pa'], ['ex', 'pa']];
/* agachamento e levantamento terra/stiff com barra ficam fora dos pares: pedem rack/espaço e cansam o corpo todo */
export function conjugar(d: DiaPlano, dur: number): void {
  const sl = d.slots || [], livre = (x: Espaco | undefined) => !!x && x.t !== 'R' && !x.bs && !x.pot && !x.fn && !x.skill && !x.esc, par = (j: number) => j > 0 && !!sl[j - 1]!.bs;
  for (const [a, b] of PARES_BS) {
    if (tempoDia(d) <= dur) return;
    let i = sl.findIndex((x, j) => x.pd === a && livre(x) && !par(j)), k = sl.findIndex((x, j) => x.pd === b && livre(x) && !par(j));
    while (i >= 0 && k >= 0) {
      if (k < i) [i, k] = [k, i];
      const y = sl.splice(k, 1)[0]!;
      sl.splice(i + 1, 0, y);
      if (sl[i + 2] && par(i + 2)) { sl.splice(i + 1, 1); sl.splice(k, 0, y); break; }
      sl[i]!.bs = 1;
      break;
    }
  }
}
export function bisetar(c: CtxTreino, d: DiaPlano, dur: number): void {
  if (nivelN(c) < 2) return;
  const sl = d.slots || [], G = (x: Espaco) => PAD_G[x.pd],
    livre = (x: Espaco | undefined) => !!x && x.t === 'A' && !x.bs && !x.pot && !x.fn && !['co', 'pa'].includes(x.pd), par = (j: number) => j > 0 && !!sl[j - 1]!.bs;
  for (let i = 0; i < sl.length && tempoDia(d) > dur; i++) {
    if (!livre(sl[i]) || par(i)) continue;
    const k = sl.findIndex((y, j) => j > i && livre(y) && !par(j) && G(y) === G(sl[i]!));
    if (k < 0) continue;
    const y = sl.splice(k, 1)[0]!;
    sl.splice(i + 1, 0, y);
    sl[i]!.bs = 2;
    i++;
  }
}
/* tira um exercício sem deixar par quebrado: se ele era o 2º de um par, o 1º volta a ser série normal */
export function tirarSlot(sl: Espaco[], k: number): void {
  if (k > 0 && sl[k - 1]!.bs) delete sl[k - 1]!.bs;
  sl.splice(k, 1);
}
/* garante pares limpos: cada par tem dois exercícios, sem emendar três seguidos e sem exercício de reforço no meio */
export function normalizarPares(d: DiaPlano): void {
  const sl = d.slots || [];
  for (let i = 0; i < sl.length; i++) {
    if (!sl[i]!.bs) continue;
    const y = sl[i + 1];
    if (!y || y.t === 'R' || sl[i]!.t === 'R') { delete sl[i]!.bs; continue; }
    delete y.bs;
    i++;
  }
}
/* músculos que trabalham como auxiliares em cada padrão (trabalho indireto) */
const SIN_T: Record<string, string[]> = { bi: ['ph', 'pv'], tr: ['eh', 'ev'], cr: ['eh'], el: ['ev'], po: ['ph', 'pv'], ex: ['ag', 'un'], fl: ['qd'], gl: ['ag', 'qd', 'un'] };
const PROT_T = ['tr', 'bi', 'gl', 'qd'], ORD_T = ['po', 'cr', 'el', 'ex', 'pa', 'co', 'un', 'fl', 'ev', 'ph', 'pv', 'eh', 'ag', 'qd', 'gl', 'bi', 'tr'];
export function caberNoTempo(c: CtxTreino, d: DiaPlano, dur: number, semana?: DiaPlano[]): void {
  /* Ordem para o treino caber no tempo, do que menos custa resultado para o que mais custa:
     1) descanso dentro da faixa recomendada; 2) tira exercício que repete o mesmo músculo no dia;
     3) principais de 4 para 3 séries; 4) acessórios de 3 para 2 séries; 5) tira acessório já treinado em outro dia;
     6) descanso no mínimo recomendado; 7) no máximo 2 conjugados: intermediário/avançado entre músculos opostos; iniciante, um principal com um acessório de músculo que ele não usa;
     8) último caso: principais com 2 séries e menos exercícios. */
  const sl = d.slots || [], G = (x: Espaco) => PAD_G[x.pd], fora = () => tempoDia(d) > dur, nF = () => sl.filter((x) => x.t !== 'R').length;
  if (!fora()) return;
  const rank = (x: Espaco) => { const i = ORD_T.indexOf(x.pd); return i < 0 ? 5 : i; };
  const noDia = (x: Espaco) => sl.some((y) => y !== x && y.t !== 'R' && G(y) === G(x));
  const naSemana = (x: Espaco) => (semana || []).some((o) => o !== d && (o.slots || []).some((y) => y.t !== 'R' && G(y) === G(x)));
  const protegido = (x: Espaco) => !!x.esc || (PROT_T.includes(x.pd) && !sl.some((y) => y !== x && y.pd === x.pd));
  const tira = (f: (x: Espaco) => boolean) => {
    let k = -1, bp = 1e9;
    sl.forEach((x, j) => { if (!f(x)) return; const v = rank(x); if (v < bp || (v === bp && j > k)) { bp = v; k = j; } });
    if (k < 0) return false;
    tirarSlot(sl, k);
    return true;
  };
  /* ao cortar séries, corta primeiro o músculo que já trabalha de forma indireta nos outros exercícios do dia
     (ex.: bíceps em dia com puxada/remada; tríceps em dia com supino/desenvolvimento), e não pela ordem da lista */
  const indir = (x: Espaco) => sl.reduce((a, y) => a + (y !== x && y.t !== 'R' && (SIN_T[x.pd] || []).includes(y.pd) ? (y.s || 0) : 0), 0);
  const menosSerie = (min: number, t: string) => {
    while (fora()) {
      const ps = sl.filter((x) => x.t === t && x.s > min && !x.skill && !x.pot);
      if (!ps.length) break;
      ps.sort((a, b) => b.s - a.s || indir(b) - indir(a))[0]!.s--;
    }
  };
  const minEx = Math.max(3, Math.min(5, Math.round(dur / 15)));
  const capP = c.cad.objetivo === 'Desempenho esportivo' ? 180 : 120;
  for (const x of sl) if (x.t !== 'R' && !x.pot) { const m = x.t === 'P' ? capP : 75; if (x.d > m) x.d = m; }
  if (!fora()) return;
  while (fora() && nF() > minEx && tira((x) => x.t === 'A' && noDia(x) && !protegido(x)));
  menosSerie(3, 'P');
  menosSerie(2, 'A');
  while (fora() && nF() > minEx && tira((x) => x.t === 'A' && !PROT_T.includes(x.pd) && naSemana(x)));
  while (fora() && nF() > minEx && tira((x) => x.t === 'P' && sl.some((y) => y !== x && y.t === 'P' && G(y) === G(x))));
  for (const x of sl) if (fora() && x.t !== 'R' && !x.pot) { const m = x.t === 'P' ? 90 : 60; if (x.d > m) x.d = m; }
  if (fora() && !d.circ) { if (nivelN(c) >= 2) conjugarMax(d, dur, 2); else pairPA(sl, 2, () => !fora()); } /* iniciante: principal + acessório de músculo pequeno */
  menosSerie(2, 'P');
  while (fora() && nF() > 3 && tira((x) => x.t === 'A' && !protegido(x)));
  while (fora() && nF() > 3 && tira((x) => x.t === 'A'));
}
/* iniciante: conjugado = exercício principal (músculo grande) + acessório de um músculo pequeno que o principal não usa
   (ex.: supino + rosca; remada + tríceps; agachamento + elevação lateral). Mais simples de executar e não cansa o mesmo músculo. */
const PA_OK: Record<string, string[]> = { eh: ['bi', 'pa', 'co', 'po'], ev: ['bi', 'pa', 'co'], ph: ['tr', 'pa', 'co', 'el'], pv: ['tr', 'pa', 'co', 'el'], ag: ['bi', 'tr', 'el', 'po', 'co'], un: ['bi', 'tr', 'el', 'po', 'co'], qd: ['bi', 'tr', 'el', 'po'] };
export function pairPA(sl: Espaco[], max: number, pronto?: () => boolean): void {
  let n = sl.filter((x) => x.bs === 1).length;
  const par = (j: number) => j > 0 && !!sl[j - 1]!.bs, livre = (x: Espaco | undefined) => !!x && x.t !== 'R' && !x.bs && !x.pot && !x.skill && !x.esc;
  for (let i = 0; i < sl.length && n < max; i++) {
    if (pronto && pronto()) return;
    const x = sl[i]!;
    if (x.t !== 'P' || !PA_OK[x.pd] || !livre(x) || par(i)) continue;
    let k = -1;
    for (const pd of PA_OK[x.pd]!) { k = sl.findIndex((y, j) => j > i && y.pd === pd && y.t !== 'P' && livre(y) && !par(j)); if (k >= 0) break; }
    if (k < 0) continue;
    const y = sl.splice(k, 1)[0]!;
    sl.splice(i + 1, 0, y);
    if (sl[i + 2] && par(i + 2)) { sl.splice(i + 1, 1); sl.splice(k, 0, y); continue; }
    x.bs = 1; x.d = 30; n++; i++;
  }
}
/* no máximo "max" conjugados no dia: primeiro só entre acessórios, depois, se ainda faltar tempo, com um principal */
export function conjugarMax(d: DiaPlano, dur: number, max: number): void {
  const sl = d.slots || [], nPar = () => sl.filter((x) => x.bs === 1).length, par = (j: number) => j > 0 && !!sl[j - 1]!.bs;
  for (const soA of [true, false]) {
    const livre = (x: Espaco | undefined) => !!x && x.t !== 'R' && !x.bs && !x.pot && !x.fn && !x.skill && !x.esc && (!soA || x.t === 'A');
    for (const [a, b] of PARES_BS) {
      if (tempoDia(d) <= dur || nPar() >= max) return;
      let i = sl.findIndex((x, j) => x.pd === a && livre(x) && !par(j)), k = sl.findIndex((x, j) => x.pd === b && livre(x) && !par(j));
      if (i < 0 || k < 0) continue;
      if (k < i) [i, k] = [k, i];
      const y = sl.splice(k, 1)[0]!;
      sl.splice(i + 1, 0, y);
      if (sl[i + 2] && par(i + 2)) { sl.splice(i + 1, 1); sl.splice(k, 0, y); continue; }
      sl[i]!.bs = 1;
    }
  }
}

/* ----- estilos ----- */
/* condicionamento (cross e híbrido): formatos que mudam a cada dia */
export function wodDe(i: number, dur: number): { fmt: string; min: number; rot: number } {
  const f = ['AMRAP', 'EMOM', 'Por tempo'][i % 3]!, min = dur >= 75 ? 20 : dur >= 60 ? 15 : dur >= 45 ? 12 : 8;
  return { fmt: f, min, rot: i };
}

export function aplicarEstiloT(c: CtxTreino, p: PlanoGerado): PlanoGerado {
  const st = estiloT(c), dur = Number(c.cfg.duracao) || 60, nv = nivelN(c);
  p.estiloT = st;
  p.dias.forEach((d, i) => {
    const ds = d.st || st, sl = d.slots;
    if (ds === 'motor') { montarMotor(c, d, dur); return; }
    if (ds === 'func') {
      for (const x of sl) {
        if (x.pot || x.t === 'R') continue;
        if (x.t === 'P') { x.s = 3; x.lo = nv <= 1 ? 10 : 8; x.hi = nv <= 1 ? 12 : 10; x.d = 60; } else { x.s = Math.min(3, x.s); x.lo = 10; x.hi = 12; x.d = 45; }
        if (x.esc && /fazendeiro|carregamento/.test(x.esc.academia || '')) { x.seg = '30–40 m'; x.d = 60; }
      }
      /* aula de funcional: força em pares (A1/A2) alternando padrões diferentes, como nas aulas de grupo */
      if (nv < 2) { pairPA(sl, 2); } else {
        const fs = sl.filter((x) => x.t === 'P' && !x.pot);
        for (let j = 0; j + 1 < fs.length; j += 2) {
          const a = sl.indexOf(fs[j]!), b = sl.indexOf(fs[j + 1]!);
          if (b === a + 1 && PAD_G[fs[j]!.pd] !== PAD_G[fs[j + 1]!.pd]) { fs[j]!.bs = 1; fs[j]!.d = 30; fs[j + 1]!.d = 75; }
        }
      }
      const salto = ['agacha_salto', 'salto_horizontal', 'salto_lateral'][i % 3]!, podeSaltar = !regrasNovas(c) || limOk(c, EX[salto]!);
      if (nv >= 2 && podeSaltar && !sl.some((x) => x.pot)) sl.unshift({ pd: 'ag', t: 'P', s: 3, lo: 4, hi: 6, d: 60, rir: 3, rot: 0, pot: 1, st: ds, esc: escTodos(salto), esc2: escTodos('agacha_salto'), mod: 'Potência: salte o mais alto que conseguir e aterrisse macio. Descanse o bastante para cada série sair explosiva.' });
      if (regrasNovas(c)) parFuncional(d, i, dur);
      if (st === 'hib') { d.wod = wodDe(i, dur); d.fin = { min: d.wod.min, tipo: 'wod' }; }
    } else if (ds === 'circ') {
      for (const x of sl) if (x.t !== 'R') { x.lo = nv <= 1 ? 12 : 10; x.hi = nv <= 1 ? 15 : 12; }
      montarCirc(c, d, dur);
    } else if (ds === 'cross') { /* aula de cross: aquecimento, UM levantamento principal (10–20 min), WOD (10–20 min) e volta à calma */
      for (const x of sl) {
        if (x.t === 'R') continue;
        if (x.t === 'P') { x.s = nv <= 1 ? 4 : 5; x.lo = nv <= 1 ? 6 : 3; x.hi = nv <= 1 ? 8 : 5; x.d = nv <= 1 ? 120 : 150; x.mod = nv <= 1 ? 'Aprenda o movimento com carga moderada; suba a carga só com a técnica perfeita.' : 'Suba a carga a cada série até uma carga pesada com técnica limpa.'; }
        else { x.s = 3; x.lo = nv <= 1 ? 8 : 6; x.hi = nv <= 1 ? 10 : 8; x.d = 60; }
      }
      d.wod = wodDe(i, dur); d.fin = { min: d.wod.min, tipo: 'wod' };
    } else if (ds === 'calis') {
      const k = Math.min(2, Math.max(0, nv - 1));
      /* avançado: a perna do dia de puxar também é numa perna só (o agachamento livre fica fácil e sobrava só o com salto) */
      if (nv >= 3 && regrasNovas(c)) for (const x of sl) if (x.pd === 'ag' && !x.pot && !x.esc) { x.pd = 'un'; x.rot = 1; }
      for (const x of sl) {
        if (x.t === 'R') continue;
        if (x.t === 'P') { x.s = nv <= 1 ? 3 : 4; x.lo = [8, 6, 5][k]; x.hi = [10, 8, 7][k]; x.d = 90; x.mod = 'Progressão: quando fizer todas as séries no topo da faixa sobrando 1 ou 2 repetições, passe para a variação mais difícil.'; }
        else { x.s = 3; x.lo = [12, 10, 8][k]; x.hi = [15, 12, 10][k]; x.d = 60; }
      }
      /* empurrar + puxar em par, como nos programas de calistenia (economiza tempo e equilibra o corpo) */
      if (nv < 2) { pairPA(sl, 2); } else {
        const a = sl.find((x) => ['eh', 'ev'].includes(x.pd) && x.t === 'P'), b = sl.find((x) => ['pv', 'ph'].includes(x.pd) && x.t === 'P');
        if (a && b) { sl.splice(sl.indexOf(b), 1); sl.splice(sl.indexOf(a) + 1, 0, b); a.bs = 1; a.d = 30; }
      }
      let sk: string[] | undefined = nv <= 1 ? ['co', 'hollow'] : nv === 2 ? ['co', 'lsit'] : ['ev', 'parada_parede'];
      /* a habilidade é fixa e não passava pelos bloqueios (lombar, punho, ombro, gestação): desce para uma que a pessoa possa fazer */
      if (regrasNovas(c) && !limOk(c, EX[sk[1]!]!)) sk = ['lsit', 'hollow', 'prancha', 'prancha_lat'].filter((id) => EX[id]!.lv <= nv && limOk(c, EX[id]!)).map((id) => ['co', id])[0];
      if (sk && !sl.some((x) => x.skill)) sl.unshift({ pd: sk[0]!, t: 'A', s: 3, lo: 1, hi: 1, seg: nv <= 1 ? '20–30 s' : '15–25 s', d: 60, rir: 3, rot: 0, skill: 1, st: ds, esc: escTodos(sk[1]!), esc2: escTodos(regrasNovas(c) ? (limOk(c, EX.hollow!) ? 'hollow' : 'prancha') : sk[1] === 'hollow' ? 'prancha' : 'hollow'), mod: 'Habilidade: segure a posição com técnica perfeita e pare antes de perder a forma. Vem primeiro porque pede o corpo descansado.' });
    }
  });
  if (st === 'hib' && !p.dias.some((d) => d.st === 'motor')) p.dias.forEach((d, i) => { d.wod = wodDe(i + 1, dur); d.wod.min = Math.min(d.wod.min, 12); d.fin = { min: d.wod.min, tipo: 'wod' }; });
  if (st === 'circ') p.formato = 'circuito';
  for (const d of p.dias) if (tempoDia(d) > dur && !d.circ) caberNoTempo(c, d, dur, p.dias);
  return p;
}

/* funcional: um par a mais por treino, braços (empurrar ou puxar) com glúteo ou posterior de coxa. O modelo tinha só um
   empurrar e um puxar por dia e nenhuma elevação de quadril nem flexão de joelho. Só entra se couber no tempo escolhido;
   se precisar, o circuito final encurta até 6 min. */
const PAR_FUNC = [['ev', 'gl'], ['ph', 'fl'], ['pv', 'gl']];
function parFuncional(d: DiaPlano, i: number, dur: number): void {
  const [a, b0] = PAR_FUNC[i % 3]!, b = d.slots.some((x) => x.pd === b0) ? (b0 === 'gl' ? 'fl' : 'gl') : b0!, sl = d.slots, fim = d.fin?.min;
  let k = sl.findIndex((x) => x.pd === 'co');
  if (k < 0) k = sl.length;
  if (k > 0 && sl[k - 1]!.bs) k++;
  for (const s of [3, 2]) {
    const novo = (pd: string, dd: number, bs?: number): Espaco => ({ pd, t: 'A', s, lo: 10, hi: 12, d: dd, rir: 2, rot: 1, st: 'func', fn: 1, ...(bs ? { bs } : {}) });
    sl.splice(k, 0, novo(a!, 30, 1), novo(b, 60));
    const sobra = dur - tempoDia(d) + (fim || 0);
    if (sobra >= (fim ? 6 : 0)) { if (d.fin) d.fin.min = Math.min(fim!, Math.floor(sobra / 2) * 2); return; }
    sl.splice(k, 2);
  }
}

/* ----- conferência final dos planos novos (30/12/2026) ----- */
const PERNA = ['ag', 'qd', 'un'], SEM_PESO = ['eh', 'ev', 'ph', 'pv', ...PERNA], LEVES = new Set(['sentar_levantar', 'agacha_livre', 'flexao_parede', 'superman']);
/** exercícios fixos que a pessoa não pode fazer, espaços sem nenhum exercício e faixas de repetição pesadas demais para quem está sem carga */
function conferirPlano(c: CtxTreino, p: PlanoGerado): void {
  const locs = c.cfg.locais && c.cfg.locais.length ? c.cfg.locais : ['academia'], nv = nivelN(c), calis = p.estiloT === 'calis';
  for (const d of p.dias) {
    /* exercício fixo do modelo (não escolhido pela pessoa) também respeita os bloqueios: sem isso, vai para a escolha automática */
    for (const x of d.slots) if (x.t !== 'R' && !x.skill) for (const e of ['esc', 'esc2'] as const) {
      const m = x[e], id = m && Object.values(m)[0];
      if (id && EX[id] && !limOk(c, EX[id]!)) { delete x[e]; if (x.pot) x.fora = 1; }
    }
    /* salto bloqueado: sai o espaço de potência inteiro */
    for (let i = d.slots.length - 1; i >= 0; i--) if (d.slots[i]!.fora) { if (d.slots.length > 3) tirarSlot(d.slots, i); else delete d.slots[i]!.fora; }
    const listas = () => locs.map((l) => exsDoDia(c, d, l));
    /* nenhum exercício possível em nenhum local (ex.: flexão de joelho para gestante sem equipamento): glúteo no lugar, ou sai */
    for (let i = d.slots.length - 1; i >= 0; i--) {
      if (d.slots[i]!.t === 'R' || listas().some((L) => L[i])) continue;
      if (d.slots[i]!.pd === 'fl') { d.slots[i]!.pd = 'gl'; if (listas().some((L) => L[i])) continue; }
      if (d.slots.length > 3) tirarSlot(d.slots, i);
    }
    /* treino curto com reforços: o circuito final cede até 4 min para não estourar o tempo escolhido */
    const passa = tempoDia(d) - (Number(c.cfg.duracao) || 60);
    if (passa > 0 && d.fin && d.fin.tipo === 'circuito') d.fin.min = Math.max(4, d.fin.min - passa);
    if (d.circ) continue;
    const Ls = listas();
    d.slots.forEach((x, i) => {
      if (x.t === 'R' || x.pot || x.skill || x.seg || !SEM_PESO.includes(x.pd)) return;
      /* só a descida (barra e mergulho negativos) cansa muito mais o músculo: poucas repetições, em qualquer estilo */
      if (Ls.every((L) => ['barra_neg', 'mergulho_neg'].includes(L[i]?.id ?? ''))) { [x.lo, x.hi] = [4, 6]; return; }
      if ((x.hi || 0) > 10) return;
      const leve = Ls.every((L, k) => { const e = L[i]; return !!e && !e.eq && e.lv <= 2 && !ISO.has(e.id) && (calis || LEVES.has(e.id) || !/[bhkm]/.test(eqDe(c, locs[k]!))); });
      if (!leve || (calis && nv <= 1 && !PERNA.includes(x.pd))) return;
      [x.lo, x.hi] = nv >= 3 ? [12, 20] : [10, 15];
      x.d = Math.min(x.d, 90);
      if (p.estiloT === 'cross' && x.t === 'P') x.mod = 'Sem peso: desça em 3 segundos, suba rápido e pare quando ainda daria para fazer 1 ou 2 repetições.';
    });
  }
}

/* Circuito em blocos: ninguém faz 7 ou 8 exercícios seguidos com qualidade. As estações são agrupadas em blocos de
   2 a 3 exercícios (o modelo de circuito usado em pesquisa e academias: poucos exercícios em sequência, voltas e pausa).
   Faz-se 1 série de cada exercício do bloco em sequência (cerca de 15 s para trocar), descansa no fim da volta e repete;
   depois de todas as voltas, descansa e passa ao próximo bloco. O número de voltas (2 a 4; até 3 para iniciantes) é o
   maior que cabe no tempo do treino; se nem 2 voltas couberem, sai o acessório menos importante. */
export function blocosDe(n: number): number[] {
  if (n <= 3) return [n];
  if (n === 4) return [2, 2];
  if (n === 5) return [3, 2];
  if (n === 6) return [3, 3];
  if (n === 7) return [3, 2, 2];
  return [3, 3, ...blocosDe(n - 6)];
}
export function tempoCirc(d: DiaPlano): number | null {
  const c = d.circ;
  if (!c || !c.nb) return null;
  const est = d.slots.filter((x) => x.cb != null);
  let t = 6;
  for (let b = 0; b < c.nb; b++) {
    const B = est.filter((x) => x.cb === b), w = B.reduce((s, x) => s + (x.w || c.work || 42) / 60 + c.trans / 60, 0);
    t += c.voltas * w + (c.voltas - 1) * c.entreVoltas / 60 + (b < c.nb - 1 ? c.entreBlocos / 60 : 0);
  }
  t += d.slots.filter((x) => x.cb == null).reduce((s, x) => s + x.s * (0.75 + x.d / 60) + 1, 0);
  return Math.round(t + (d.fin ? d.fin.min : 0));
}
/* Dia de motor (híbrido): cardio e estações de força-resistência se alternando, sem pausa entre eles, em 2 a 4 voltas.
   Cardio em ritmo forte, mas sustentável (PSE 7 de 10); estações com carga moderada. É o formato do HYROX e dos
   treinos de "atleta híbrido". */
export function montarMotor(c: CtxTreino, d: DiaPlano, dur: number): void {
  const nv = nivelN(c), cm = nv <= 1 ? 2 : 3;
  d.slots = d.slots.filter((x) => x.t !== 'R');
  d.slots.forEach((x) => {
    x.st = 'motor'; x.cb = 0;
    if (x.pd === 'ca') { x.w = cm * 60; x.seg = cm + ' min'; x.lo = 1; x.hi = 1; x.mod = 'Ritmo forte, mas que daria para manter por 20 minutos (esforço 7 de 10).'; }
    else {
      x.w = 50; x.lo = 10; x.hi = 15; x.seg = null;
      if (x.pd === 'co') { x.esc = escTodos('fazendeiro'); x.esc2 = escTodos('prancha'); x.seg = '40 m'; x.mod = 'Carregamento: ande firme, ombros para trás.'; }
    }
  });
  const circ = { voltas: 2, trans: 20, entreVoltas: 120, entreBlocos: 0, nb: 1, motor: 1 };
  d.circ = circ;
  for (let g = 0; g < 8; g++) {
    let ok = false;
    for (const v of [4, 3, 2]) { if (nv <= 1 && v === 4) continue; circ.voltas = v; if (tempoCirc(d)! <= dur) { ok = true; break; } }
    if (ok) break;
    const ca = d.slots.filter((x) => x.pd === 'ca');
    if (ca.length && ca[0]!.w! > 120) { ca.forEach((x) => { x.w! -= 60; x.seg = (x.w! / 60) + ' min'; }); continue; }
    const j = [...d.slots].reverse().find((x) => x.pd !== 'ca' && x.pd !== 'co') || [...d.slots].reverse().find((x) => x.pd === 'ca');
    if (!j || d.slots.length <= 3) break;
    d.slots.splice(d.slots.indexOf(j), 1);
  }
  const V = circ.voltas;
  d.slots.forEach((x, i) => { x.s = V; x.d = i === d.slots.length - 1 ? circ.entreVoltas : circ.trans; });
}
export function montarCirc(c: CtxTreino, d: DiaPlano, dur: number): void {
  const nv = nivelN(c), W = nv <= 1 ? 30 : nv === 2 ? 40 : 45;
  d.slots = [...d.slots.filter((x) => x.t !== 'R'), ...d.slots.filter((x) => x.t === 'R')];
  const circ = { voltas: 2, trans: nv >= 3 ? 15 : 20, entreVoltas: nv <= 1 ? 90 : 60, entreBlocos: 90, nb: 0, work: W };
  d.circ = circ;
  for (let guard = 0; guard < 10; guard++) {
    const est = d.slots.filter((x) => x.t !== 'R' && !x.pot && !x.skill);
    d.slots.forEach((x) => { delete x.cb; });
    const tam = blocosDe(est.length);
    let i = 0;
    tam.forEach((t, b) => { for (let j = 0; j < t; j++) est[i + j]!.cb = b; i += t; });
    circ.nb = tam.length;
    let ok = false;
    for (const v of [4, 3, 2]) { if (nv <= 1 && v === 4) continue; circ.voltas = v; if (tempoCirc(d)! <= dur) { ok = true; break; } }
    if (ok || est.length <= 4) break;
    const j = [...est].reverse().find((x) => x.t === 'A' && x.pd !== 'ca') || [...est].reverse().find((x) => x.t === 'A') || est[est.length - 1]!;
    d.slots.splice(d.slots.indexOf(j), 1);
  }
  /* sobrou tempo (treino de 60–90 min): acrescenta blocos de 2 acessórios que ainda não estão no dia, até encher o tempo */
  const extras = ['co', 'tr', 'bi', 'el', 'gl', 'po', 'pa'];
  for (let g = 0; g < 3; g++) {
    const est = d.slots.filter((x) => x.cb != null), fol = dur - tempoCirc(d)!, faltam = extras.filter((pd) => !d.slots.some((x) => x.pd === pd));
    const custo = circ.voltas * 2 * (W / 60 + circ.trans / 60) + (circ.voltas - 1) * circ.entreVoltas / 60 + circ.entreBlocos / 60;
    if (fol < custo || est.length >= 11 || faltam.length < 2) break;
    const nb = circ.nb, iR = d.slots.findIndex((x) => x.t === 'R'), pos = iR < 0 ? d.slots.length : iR;
    d.slots.splice(pos, 0, ...faltam.slice(0, 2).map((pd): Espaco => ({ pd, t: 'A', s: circ.voltas, lo: 12, hi: 15, d: 15, rir: 2, rot: 0, st: 'circ', cb: nb })));
    circ.nb = nb + 1;
  }
  const V = circ.voltas, est = d.slots.filter((x) => x.cb != null);
  est.forEach((x, i) => { x.s = V; x.d = (i === est.length - 1 || est[i + 1]!.cb !== x.cb) ? circ.entreVoltas : circ.trans; });
  if (circ.work) d.slots.forEach((x) => { if (x.cb != null && !x.w) x.seg = W + ' s'; });
}

/* ----- reparos depois de montar ----- */
export function repararBracos(c: CtxTreino, p: PlanoGerado, todos?: boolean): boolean {
  if (!p || !Array.isArray(p.dias)) return false;
  const dur = Number(c.cfg && c.cfg.duracao) || Number(p.dur) || 60, fn = (c.cfg && c.cfg.estilo) === 'func';
  const push = (d: DiaPlano) => d.st !== 'motor' && (d.slots || []).some((x) => x.pd === 'eh' || x.pd === 'ev'),
    pull = (d: DiaPlano) => d.st !== 'motor' && (d.slots || []).some((x) => x.pd === 'ph' || x.pd === 'pv'),
    tem = (d: DiaPlano, pd: string) => (d.slots || []).some((x) => x.pd === pd);
  const add = (d: DiaPlano, pd: string) => {
    const sl = d.slots, pr = presc(c, 'A', pd), o: Espaco = { pd, t: 'A', s: pr.s, lo: pr.lo, hi: pr.hi, d: pr.d, rir: pr.rir, rot: 0 };
    if (fn) { o.fn = 1; o.s = Math.min(o.s, 3); o.d = Math.min(o.d, 60); }
    let fim = sl.length && sl[sl.length - 1]!.pd === 'co' ? sl.length - 1 : sl.length;
    if (fim > 0 && sl[fim - 1]!.bs) fim = sl.length;
    sl.splice(fim, 0, o);
  };
  const toc = new Set<DiaPlano>();
  for (const d of p.dias) {
    const nm = d.nome || '';
    if (/Superior|Empurrar|tríceps|Braços/i.test(nm) && push(d) && !tem(d, 'tr')) { add(d, 'tr'); toc.add(d); }
  }
  /* a semana inteira sem tríceps ou sem bíceps: entra em um dia que já treina empurrar/puxar
     (no estilo funcional, escolhido pelo usuário, não entram exercícios isolados de braço) */
  if (!fn && !['func', 'cross', 'circ'].includes(p.estiloT ?? '')) {
    if (!p.dias.some((d) => tem(d, 'tr'))) { const d = p.dias.find(push); if (d) { add(d, 'tr'); toc.add(d); } }
    if (!p.dias.some((d) => tem(d, 'bi'))) { const d = p.dias.find(pull); if (d) { add(d, 'bi'); toc.add(d); } }
  }
  for (const d of p.dias) { if (toc.has(d) || (todos && tempoDia(d) > dur)) caberNoTempo(c, d, dur, p.dias); normalizarPares(d); }
  return toc.size > 0;
}

/* Sem equipamento há poucas opções para alguns grupos (ex.: bíceps só com a rosca com toalha). Quando dois espaços do
   mesmo dia caem no mesmo exercício em todos os locais do usuário, viram um exercício só com as séries somadas (até 5). */
export function fundirRepetidos(c: CtxTreino, p: PlanoGerado): PlanoGerado {
  const locs = c.cfg && c.cfg.locais && c.cfg.locais.length ? c.cfg.locais : ['academia'];
  for (const d of p.dias || []) {
    let rep = true;
    while (rep) {
      rep = false;
      const listas = locs.map((l) => exsDoDia(c, d, l).map((x) => x && x.id));
      for (let j = 1; j < d.slots.length && !rep; j++) {
        if (d.slots[j]!.t === 'R') continue;
        const i = listas[0]!.findIndex((id, k) => k < j && id && id === listas[0]![j] && d.slots[k]!.t !== 'R');
        if (i < 0 || !listas.every((L) => L[j] && L[i] === L[j])) continue;
        d.slots[i]!.s = Math.min(5, d.slots[i]!.s + d.slots[j]!.s);
        tirarSlot(d.slots, j);
        rep = true;
      }
    }
    normalizarPares(d);
  }
  return p;
}

/* ----- geração ----- */
/** Gera um plano novo. Enquanto monta, os exercícios novos da biblioteca valem (BIB_GERANDO do original). */
export function gerarPlano(c0: CtxTreino): PlanoGerado {
  const c: CtxTreino = { ...c0, gerando: true };
  const al = c.plano && (c.plano.along as Record<string, unknown> | undefined);
  const p = gerarPlano0(c);
  p.bib = COMPAT.original ? 2 : 3;
  if (al) { p.along = {}; for (const d of p.dias) if (al[d.k]) p.along[d.k] = al[d.k]; }
  return p;
}

function gerarPlano0(c: CtxTreino): PlanoGerado {
  /* periodização ondulatória diária: só para avançados com objetivo de desempenho (força máxima). Em treinados, ondular
     volume e intensidade aumenta mais a força; para massa muscular não faz diferença (Moesgaard et al., 2022). */
  const ondular = nivelN(c) === 3 && c.cad.objetivo === 'Desempenho esportivo' && estiloT(c) === 'trad';
  const n = Math.min(6, Math.max(1, (c.cfg.diasSem || []).length || 3)), stG = estiloT(c), [nome, seq] = divisaoEstilo(c, n, stG),
    dur = Number(c.cfg.duracao) || 60, occ: Record<string, number> = {}, foco = c.cfg.foco || '';
  const dias: DiaPlano[] = seq.map((k, i) => {
    const [tn, sl] = TPL[k]!, stD = estiloDia(stG, k), fn = stD === 'func' || c.cfg.estilo === 'func';
    const slots: Espaco[] = sl.map(([pd, t, e1, e2]) => {
      occ[pd] = (occ[pd] || 0) + 1;
      const pr = presc(c, t, pd), o: Espaco = { pd, t, s: pr.s, lo: pr.lo, hi: pr.hi, d: pr.d, rir: pr.rir, rot: occ[pd]! - 1, st: stD };
      if (e1) { o.esc = escTodos(e1); if (e2) o.esc2 = escTodos(e2); }
      if (ondular && t === 'P' && occ[pd]! % 2 === 0 && !['co', 'rf', 'eq', 'iso', 'ca'].includes(pd)) { o.lo = 6; o.hi = 8; o.d = 150; o.ond = 1; }
      if (fn) { o.fn = 1; o.s = Math.min(o.s, 3); if (t === 'A') o.d = Math.min(o.d, 60); }
      return o;
    });
    if (assimReg(c) === 'pernas' && /Corpo|Inferior|Pernas|Funcional/.test(tn)) {
      const u = slots.find((x) => x.pd === 'un');
      if (u) u.assim = 1; else slots.splice(Math.min(3, slots.length), 0, { pd: 'un', t: 'A', ...presc(c, 'A', 'un'), rot: 0, assim: 1 });
    }
    if (foco === 'inf' && /Corpo|Inferior|Pernas|Funcional/.test(tn) && !slots.some((x) => x.pd === 'gl')) slots.splice(slots.length - 1, 0, { pd: 'gl', t: 'A', ...presc(c, 'A', 'gl'), rot: 0 });
    if (foco === 'sup' && /Corpo|Superior|Empurrar|Puxar|Peito|Costas|Funcional/.test(tn) && !slots.some((x) => x.pd === 'el')) slots.splice(slots.length - 1, 0, { pd: 'el', t: 'A', ...presc(c, 'A', 'el'), rot: 1 });
    const lims = [...new Set([...(c.cfg.lims || ''), ...letrasDor(c)])].filter((ch) => REFL[ch]), extra: Espaco[] = [];
    if (lims.length) { const ch = lims[i % lims.length]!; extra.push({ pd: 'rf', lim: ch, t: 'R', ...presc(c, 'R', 'rf'), rot: i }); }
    if (idoso(c)) extra.push({ pd: 'eq', t: 'R', ...presc(c, 'R', 'eq'), rot: i });
    if (temEsp(c, 'h') && i < 3) extra.push({ pd: 'iso', t: 'R', ...presc(c, 'R', 'iso'), rot: i, seg: '1–2 min' });
    slots.splice(slots.length - (slots.at(-1)?.pd === 'co' ? 1 : 0), 0, ...extra);
    return { k: String.fromCharCode(65 + i), nome: tn, slots, st: stD };
  });
  adaptarModalidade(c, dias.filter((d) => d.st !== 'motor'));
  /* exercícios acrescentados (lado mais fraco, foco, modalidade) também seguem a regra "só com o corpo" */
  const marcaCalis = (L: DiaPlano[]) => { if (stG === 'calis' && regrasNovas(c)) for (const d of L) for (const x of d.slots) if (x.t !== 'R' && !x.st) x.st = 'calis'; };
  marcaCalis(dias);
  const cp = cardioPlano(c);
  /* musculação tradicional: a semana inteira é equilibrada para cerca de 10 séries por músculo (ver equilibrio.ts).
     Gestantes ficam com o volume do modelo, sem acréscimo automático. */
  const equilibra = !COMPAT.original && stG === 'trad' && c.cfg.estilo !== 'func' && !temEsp(c, 'g');
  if (equilibra) { for (const d of dias) caberNoTempo(c, d, dur, dias); equilibrarSemana(c, dias, dur); }
  for (const d of dias) {
    if (d.st === 'motor' || d.st === 'circ') continue;
    caberNoTempo(c, d, dur, dias);
    const fn = d.st === 'func' || c.cfg.estilo === 'func';
    if (fn && c.cfg.cardio !== 'nao') {
      d.fin = { min: dur <= 30 ? 6 : 8, tipo: 'circuito' };
      caberNoTempo(c, d, dur, dias);
      d.fin = { min: Math.max(6, Math.min(12, Math.floor((dur - (tempoDia(d) - d.fin.min)) / 2) * 2)), tipo: 'circuito' };
      continue;
    }
    const sobra = dur - tempoDia(d);
    if (cp && sobra >= 12 && c.cad.objetivo !== 'Hipertrofia') d.fin = { min: Math.min(20, Math.floor((sobra - 2) / 5) * 5), tipo: 'moderado' };
  }
  /* volume semanal: para ganhar músculo, buscar cerca de 10 séries por grupo (ACSM 2026; Pelland 2024) */
  if (!equilibra && ['Hipertrofia', 'Recomposição corporal', 'Emagrecimento'].includes(c.cad.objetivo ?? '')) {
    const vol = volGrupos({ dias });
    for (const g of ['Peito', 'Costas', 'Quadríceps', 'Posterior de coxa', 'Glúteos', 'Ombros']) if ((vol[g] || 0) < 10) for (const d of dias) {
      if (d.circ || d.st === 'motor' || d.st === 'circ') continue;
      const sl = d.slots.find((x) => x.t === 'A' && PAD_G[x.pd] === g && x.s < 4);
      if (!sl) continue;
      sl.s++;
      if (tempoDia(d) > dur) { sl.s--; continue; }
      if ((volGrupos({ dias })[g] || 0) >= 10) break;
    }
  }
  const p: PlanoGerado = { criado: c.hoje, nome, dias, cardio: cp, dur, v: 1, estilo: c.cfg.estilo || 'auto' };
  const pf = aplicarEstiloT(c, p);
  repararBracos(c, pf, true);
  marcaCalis(pf.dias);
  fundirRepetidos(c, pf);
  /* o reparo dos braços e a fusão de repetidos mexem nas séries: confere de novo */
  if (equilibra) { equilibrarSemana(c, pf.dias, dur); fundirRepetidos(c, pf); }
  if (regrasNovas(c)) conferirPlano(c, pf);
  for (const d of pf.dias) if (d.circ) (d.st === 'motor' ? montarMotor : montarCirc)(c, d, dur);
  return pf;
}
