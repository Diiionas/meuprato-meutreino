/**
 * Técnicas avançadas do MeuTreino: catálogo (nome, instrução curta, etapas, descanso, campos de registro e explicação)
 * e seleção automática. O treino já chega estruturado: a pessoa não precisa escolher técnica.
 *
 * Critérios da seleção (nesta ordem, o primeiro que barra encerra):
 *  1. Segurança: nada para menores de 18, iniciantes, gestação, fratura vertebral, cautela clínica, semana leve, prontidão reduzida,
 *     exercícios isométricos, de reforço, equilíbrio, potência, cardio ou habilidade.
 *     Técnicas de falha também ficam fora para pressão alta e mais de 65 anos.
 *  2. Recuperação: nenhuma técnica extenuante no 1º mesociclo (base), na semana 4 de cada bloco (alívio) e em semanas leves.
 *  3. Complexidade: técnicas que levam perto da falha (drop, rest-pause, myo-reps) só em exercícios estáveis
 *     (máquina, polia, halteres em apoio) e nos acessórios; nunca em agachamento livre, terra ou exercícios técnicos com barra.
 *  4. Objetivo: hipertrofia/recomposição → drop, rest-pause, myo-reps (mais estímulo por tempo; Weakley et al., 2017;
 *     Krzysztofik et al., 2019); força/desempenho → séries cluster e pirâmide nos principais (manter a qualidade das
 *     repetições pesadas; Tufano et al., 2017); emagrecimento/saúde → conjugados (mesmo volume em menos tempo, Iversen et al., 2021).
 *  5. Dose: no máximo 1 técnica de falha por treino para intermediários e 2 para avançados, sempre na última série.
 */
import { esc } from '../../shared/lib/format';
import { ISO } from './dados/biblioteca';
import { ehCorpo, type DiaPlano, type Espaco } from './nota';
import { idoso, jovem, temEsp } from './perfil';
import { ciclo, nivelN } from './prescricao';
import { rdAj } from './progressao';
import { cautela, type CtxHist } from './sessoes';
import type { Exercicio } from './tipos';

export type TecK = '' | 'drop' | 'rp' | 'myo' | 'cluster' | 'piramide' | 'super' | 'biset' | 'triset';

/** Etapa extra registrada na última série (minissérie). `mesmaCarga`: a carga é a da série principal. */
export interface EtapaExtra { lab: string; mesmaCarga: boolean; pausa: number }
export interface Tecnica {
  k: Exclude<TecK, ''>;
  nome: string;
  /** uma linha: o que fazer, no momento do treino */
  curta: string;
  /** etapas numeradas, curtas */
  passos: string[];
  /** explicação complementar (botão de informações) */
  info: string;
  /** minisséries registradas depois da última série */
  extras: EtapaExtra[];
  /** a técnica leva perto da falha (limite por treino) */
  falha: boolean;
  /** grupo de exercícios (conjugado, bi-set, tri-set) */
  grupo: boolean;
}

export const TECNICAS: Record<Exclude<TecK, ''>, Tecnica> = {
  drop: {
    k: 'drop', nome: 'Drop-set', falha: true, grupo: false,
    curta: 'Na última série, ao chegar perto da falha, tire 20–30% da carga e continue sem descanso. Faça isso 2 vezes.',
    passos: ['Faça a série normal até ficar a 1 repetição da falha.', 'Sem descansar, reduza a carga em 20–30% e repita até perto da falha.', 'Reduza de novo e faça a última minissérie.'],
    info: 'O drop-set junta mais repetições perto da falha em pouco tempo. Em estudos, ele produziu ganho de massa parecido com séries tradicionais usando menos tempo de treino (Coleman et al., 2023). Por ser cansativo, entra só na última série de um exercício de máquina, polia ou halteres, e não em todos os treinos.',
    extras: [{ lab: 'Drop 1', mesmaCarga: false, pausa: 0 }, { lab: 'Drop 2', mesmaCarga: false, pausa: 0 }],
  },
  rp: {
    k: 'rp', nome: 'Rest-pause', falha: true, grupo: false,
    curta: 'Na última série, pare perto da falha, respire 15–20 s e faça mais repetições com a mesma carga. Repita 2 vezes.',
    passos: ['Faça a série normal até ficar a 1 repetição da falha.', 'Solte a carga e respire 15–20 s.', 'Com a mesma carga, faça o máximo de repetições com boa técnica.', 'Mais 15–20 s e a última minissérie.'],
    info: 'O rest-pause usa pausas curtas para somar repetições eficazes com a mesma carga. Mantém o estímulo da série pesada em menos tempo (Prestes et al., 2019). A técnica entra só na última série, em exercícios estáveis.',
    extras: [{ lab: '+ 15 s', mesmaCarga: true, pausa: 15 }, { lab: '+ 15 s', mesmaCarga: true, pausa: 15 }],
  },
  myo: {
    k: 'myo', nome: 'Myo-reps', falha: true, grupo: false,
    curta: 'Depois da última série, faça minisséries de 3–5 repetições com a mesma carga e 5 respirações (≈10 s) entre elas.',
    passos: ['Série de ativação: 12–20 repetições, a 1–2 da falha.', 'Respire 5 vezes (cerca de 10 s).', 'Faça 3–5 repetições. Repita até 3 minisséries ou até não completar 3 repetições.'],
    info: 'Myo-reps é uma variação do rest-pause com pausas ainda menores. As repetições finais de cada minissérie são as mais exigentes, o que torna o método eficiente para hipertrofia com pouco tempo (Krzysztofik et al., 2019). Indicada para quem já treina há bastante tempo.',
    extras: [{ lab: 'Mini 1', mesmaCarga: true, pausa: 10 }, { lab: 'Mini 2', mesmaCarga: true, pausa: 10 }, { lab: 'Mini 3', mesmaCarga: true, pausa: 10 }],
  },
  cluster: {
    k: 'cluster', nome: 'Série cluster', falha: false, grupo: false,
    curta: 'Divida cada série em blocos de 2–3 repetições com 20 s de pausa entre eles. Anote o total da série.',
    passos: ['Faça 2–3 repetições rápidas e com técnica perfeita.', 'Pausa de 20 s, ainda no aparelho.', 'Repita até completar as repetições da série.'],
    info: 'Nas séries cluster, pequenas pausas dentro da série mantêm a velocidade e a técnica das repetições pesadas. São usadas para força e potência, porque a qualidade de cada repetição importa mais que o cansaço (Tufano et al., 2017).',
    extras: [],
  },
  piramide: {
    k: 'piramide', nome: 'Pirâmide crescente', falha: false, grupo: false,
    curta: 'A cada série, aumente um pouco a carga e faça menos repetições (ex.: 10 → 8 → 6).',
    passos: ['1ª série: carga moderada, mais repetições.', 'Aumente 5–10% a carga e faça menos repetições.', 'Última série: a mais pesada, ainda com 1–2 repetições de folga.'],
    info: 'A pirâmide crescente aproxima gradualmente a carga mais pesada do dia, o que serve de preparação e permite trabalhar força com menos risco. Força e massa evoluem de forma parecida à de cargas fixas com o mesmo esforço (Fink et al., 2018).',
    extras: [],
  },
  super: {
    k: 'super', nome: 'Conjugado', falha: false, grupo: true,
    curta: 'Faça uma série de cada exercício em sequência. Descanse só depois do último.',
    passos: ['Série do 1º exercício.', 'Troque de aparelho (até 30 s) e faça a série do 2º.', 'Descanse e comece a próxima rodada.'],
    info: 'No conjugado, os exercícios trabalham músculos diferentes (normalmente opostos, como empurrar e puxar). Um descansa enquanto o outro trabalha, então o treino rende o mesmo volume em bem menos tempo, sem perder carga (Iversen et al., 2021).',
    extras: [],
  },
  biset: {
    k: 'biset', nome: 'Bi-set', falha: false, grupo: true,
    curta: 'Dois exercícios do mesmo músculo em sequência, sem pausa. Descanse depois do segundo.',
    passos: ['Série do 1º exercício.', 'Sem pausa, série do 2º (pode usar um pouco menos de carga).', 'Descanse e comece a próxima rodada.'],
    info: 'O bi-set junta dois exercícios para o mesmo músculo. Aumenta o tempo do músculo sob tensão e economiza tempo de treino. O segundo exercício rende menos: reduzir a carga é esperado.',
    extras: [],
  },
  triset: {
    k: 'triset', nome: 'Tri-set', falha: false, grupo: true,
    curta: 'Três exercícios em sequência, quase sem pausa. Descanse depois do terceiro.',
    passos: ['Série do 1º exercício.', 'Logo em seguida, o 2º.', 'Logo em seguida, o 3º. Descanse e repita.'],
    info: 'O tri-set encadeia três exercícios para economizar tempo. Exige boa condição e só entra para quem já treina há bastante tempo, com exercícios do mesmo aparelho ou próximos, para não ocupar vários aparelhos na academia.',
    extras: [],
  },
};
export const nomeTec = (k: string): string => (k && (TECNICAS as Record<string, Tecnica>)[k] ? (TECNICAS as Record<string, Tecnica>)[k]!.nome : 'Séries normais');

/** Padrões em que não se usa técnica nenhuma (reforço, equilíbrio, isometria, cardio, core e panturrilha à parte). */
const SEM_TEC = ['rf', 'eq', 'iso', 'ca'];
/** Exercícios estáveis para técnicas de falha: máquina/polia (m) ou halteres (h), sem barra livre. */
export function estavel(ex: Exercicio): boolean {
  return (ex.eq || '').split('|').some((a) => /[mh]/.test(a) && !a.includes('b'));
}
/** Com carga que dá para reduzir rápido (drop-set): máquina/polia ou halteres. */
const reduzivel = (ex: Exercicio) => estavel(ex);
/** agachamento, dobradiça de quadril e perna unilateral: técnica e equilíbrio primeiro, sem falha */
const COMPLEXO = new Set(['ag', 'qd', 'un']);

/** Pode receber alguma técnica? (segurança e recuperação) */
export function tecPode(c: CtxHist, ex: Exercicio, sl: Espaco): boolean {
  return !jovem(c) && !temEsp(c, 'g') && !temEsp(c, 'fv') && nivelN(c) >= 2 && !ISO.has(ex.id) && !SEM_TEC.includes(sl.pd) && !sl.pot && !sl.skill && !cautela(c) && !['reduzido', 'recup'].includes(rdAj(c) ?? '');
}
/** Semana em que técnicas extenuantes ficam de fora (base, alívio, semana leve). */
export function semanaSemFalha(c: CtxHist): boolean {
  const C = ciclo(c);
  return !!C.leve || C.meso === 1 || C.sm === 4;
}
const objetivo = (c: CtxHist) => c.cad.objetivo || '';
const hiper = (c: CtxHist) => ['Hipertrofia', 'Recomposição corporal'].includes(objetivo(c)) || !objetivo(c);
const forca = (c: CtxHist) => ['Força', 'Desempenho esportivo'].includes(objetivo(c));

/**
 * Técnica prescrita para o espaço i do dia (sem depender da escolha do usuário).
 * Grupos (conjugado, bi-set, tri-set) vêm da montagem (sl.bs) e valem para todos a partir do intermediário;
 * dentro de um grupo não se soma técnica de falha.
 */
export function tecAuto(c: CtxHist, dia: DiaPlano, i: number, ex: Exercicio, sl: Espaco): TecK {
  if (!tecPode(c, ex, sl)) return '';
  const g = grupoDe(dia, i);
  if (g) return g.tipo;
  if (['co', 'pa'].includes(sl.pd) || dia.circ || ['motor', 'cross', 'circ'].includes(sl.st ?? '')) return '';
  const nv = nivelN(c);
  // principais: força → cluster (intermediário) ou pirâmide (avançado, 1º principal do dia); nunca técnica de falha
  if (sl.t === 'P') {
    if (!forca(c) || semanaSemFalha(c)) return '';
    const principais = dia.slots.map((x, j) => (x.t === 'P' && !x.pot && !x.skill ? j : -1)).filter((j) => j >= 0);
    if (principais[0] === i) return nv >= 3 ? 'piramide' : 'cluster';
    return '';
  }
  if (sl.t !== 'A' || semanaSemFalha(c) || !estavel(ex) || COMPLEXO.has(ex.pd)) return '';
  // pressão alta e mais de 65 anos: sem séries até perto da falha (esforço máximo e apneia elevam a pressão)
  if (temEsp(c, 'h') || idoso(c)) return '';
  // acessórios: técnicas de falha nos últimos acessórios estáveis do dia (1 para intermediário, 2 para avançado)
  const ac = dia.slots.map((x, j) => (x.t === 'A' && !SEM_TEC.includes(x.pd) && !['co', 'pa'].includes(x.pd) && !x.pot && !x.skill && !grupoDe(dia, j) ? j : -1)).filter((j) => j >= 0);
  const pos = ac.length - 1 - ac.indexOf(i);
  if (ac.indexOf(i) < 0) return '';
  const max = nv >= 3 ? 2 : 1;
  if (pos >= max) return '';
  const isolado = ['bi', 'tr', 'el', 'cr', 'ex', 'fl', 'po'].includes(sl.pd);
  if (forca(c)) return pos === 0 ? 'rp' : '';
  if (!hiper(c)) return pos === 0 && isolado && reduzivel(ex) ? 'drop' : '';
  if (pos === 0) return isolado && reduzivel(ex) ? 'drop' : 'rp';
  return 'myo';
}

/** Grupo (conjugado, bi-set ou tri-set) a que o espaço i pertence, com a posição e o tamanho. */
export interface Grupo { ini: number; n: number; pos: number; tipo: 'super' | 'biset' | 'triset'; num: number }
export function grupoDe(dia: DiaPlano, i: number): Grupo | null {
  const sl = dia.slots;
  if (!sl[i] || dia.circ) return null;
  let ini = i;
  while (ini > 0 && sl[ini - 1]!.bs) ini--;
  if (!sl[ini]!.bs && ini === i) return null;
  let fim = ini;
  while (sl[fim]!.bs && sl[fim + 1]) fim++;
  const n = fim - ini + 1;
  if (n < 2 || i > fim) return null;
  const tipo = n >= 3 ? 'triset' : sl[ini]!.bs === 2 ? 'biset' : 'super';
  // número do grupo no dia (1, 2, 3...)
  let num = 0;
  for (let j = 0; j <= ini; j++) if (sl[j]!.bs && (j === 0 || !sl[j - 1]!.bs)) num++;
  return { ini, n, pos: i - ini, tipo, num };
}
export const rotuloGrupo = (g: Grupo): string => String.fromCharCode(64 + g.num) + (g.pos + 1);

/** Descanso depois da série do exercício i (s): dentro do grupo, só a troca; no último do grupo, o descanso normal. */
export function descansoApos(dia: DiaPlano, i: number, base: number): { seg: number; troca: boolean } {
  const g = grupoDe(dia, i);
  if (g && g.pos < g.n - 1) return { seg: g.tipo === 'super' ? 30 : 15, troca: true };
  if (g) return { seg: Math.max(base, dia.slots[g.ini + g.n - 1]!.d || base), troca: false };
  return { seg: base, troca: false };
}

/** Marcação compacta da técnica no cartão do exercício: nome discreto, 1 linha do que fazer e botão de informações. */
export function tecResumoHtml(k: TecK, i: number, troca?: boolean): string {
  if (!k) return '';
  const t = TECNICAS[k];
  return `<div class="tecbx" data-tec="${k}"><div class="tecl"><span class="tecn">${esc(t.nome)}</span><button type="button" class="ibtn" data-act="tec-info" data-i="${i}" data-k="${k}" aria-label="Como fazer ${esc(t.nome)}">i</button></div><p>${esc(t.curta)}</p>${troca ? '<p class="tecv">Você trocou para esta técnica.</p>' : ''}</div>`;
}
/** Diálogo de informações: etapas, explicação e a opção de fazer séries normais hoje. */
export function tecInfoHtml(k: TecK, i: number, auto: TecK): string {
  if (!k) return '';
  const t = TECNICAS[k];
  return `<h3 id="dlgTit">${esc(t.nome)}</h3><ol class="tecpassos">${t.passos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol><p class="note">${esc(t.info)}</p>${!t.grupo ? `<div class="dlgbtns">${k === auto ? `<button class="btn sec" data-act="tec-normal" data-i="${i}">Fazer séries normais hoje</button>` : auto ? `<button class="btn sec" data-act="tec-auto" data-i="${i}">Voltar à técnica sugerida</button>` : ''}<button class="btn" data-act="dlg-no">Entendi</button></div>` : '<div class="dlgbtns"><button class="btn" data-act="dlg-no">Entendi</button></div>'}`;
}
/** Repetições-alvo de cada série da pirâmide (de hi para lo). */
export function alvoPiramide(s: number, lo: number, hi: number): number[] {
  if (s <= 1) return [hi];
  return Array.from({ length: s }, (_, j) => Math.round(hi - ((hi - lo) * j) / (s - 1)));
}
/** Técnicas de falha usadas no dia (para o limite por treino). */
export const contaFalha = (ks: TecK[]): number => ks.filter((k) => k && TECNICAS[k as Exclude<TecK, ''>].falha).length;
export { ehCorpo };
