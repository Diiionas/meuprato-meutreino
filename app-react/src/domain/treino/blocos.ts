/**
 * Blocos de texto da tela Treino: cabeçalho e sub-abas (vhead, subAbas), aviso da prontidão (bannerRd), condicionamento
 * (wodHtml), "Trocar ou criar treino" (barraMontar), perguntas sobre a dor (dorRespHtml, dorVoltaHtml), diferença entre
 * os lados (assimSugHtml) e o planejamento (calHtml). Geram a mesma marcação (texto) do original.
 */
import { COMPAT } from './compat';
import { addD, br, esc, nf } from '../../shared/lib/format';
import { EX } from './dados/biblioteca';
import { REG, ESTILOS_T } from './dados/regras';
import { provAuto, dores } from './dor';
import { eqDe, limOk, temEq } from './escolha';
import { ico } from './icones';
import { estiloT } from './nota';
import { ciclo, nivelN } from './prescricao';
import { diasEntre, RD_AJ, rdAj } from './progressao';
import { assimMedida, sessL, type CtxHist, type Sessao } from './sessoes';
import type { Dor, Exercicio } from './tipos';

/* ----- cabeçalho (o "Registrar" saiu das sub-abas em dez/2026: fica no centro da barra de baixo e no menu lateral) ----- */
export function subAbas(v: string): string {
  // Fichas/Cardio ficam no alternador da moldura (Shell) e Exercícios é uma aba da barra de baixo
  if (!COMPAT.original) return '';
  const g = [['treino', 'Treino'], ['aerobio', 'Cardio'], ['exercicios', 'Exercícios']];
  if (!g.some(([k]) => k === v) && v !== 'alongamentos') return '';
  return `<div class="subrow"><nav class="subtabs" aria-label="Seções de treino">${g.map(([k, n]) => `<a href="#${k}" ${k === v || (k === 'exercicios' && v === 'alongamentos') ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>${COMPAT.original ? `<button type="button" class="btn sec sm subreg" data-act="b-reg" aria-label="Registrar treino, cardio ou peso">${ico('mais')}<span>Registrar</span></button>` : ''}</div>`;
}
export const vhead = (id: string, t: string, sub?: string, acts = ''): string => subAbas(id) + `<div class="vhead"><div><h1 id="h-${id}">${t}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${acts}</div>`;

/* ----- prontidão ----- */
export function bannerRd(c: CtxHist): string {
  const a = rdAj(c);
  if (!a) return '';
  return `<div class="alert info" style="margin-bottom:14px"><b>${RD_AJ[a].t} (pela sua prontidão).</b> ${a === 'recup' ? 'A sugestão é trocar por caminhada leve ou mobilidade. Se for treinar, o treino abaixo já está reduzido.' : a === 'reduzido' ? 'Uma série a menos, mais folga e 30 s a mais de descanso.' : '1 repetição a mais de folga e 30 s a mais de descanso.'} <button class="btn ghost sm" data-act="rd-desfaz">Voltar ao plano</button></div>`;
}

/* ----- condicionamento (cross e híbrido) ----- */
const WOD_EX = ['swing', 'thruster_h', 'burpee', 'agacha_salto', 'escalador', 'corda', 'remo', 'polichinelo', 'flexao', 'barra', 'circuito_k'];
const WOD_CAT = [['remo', 'corda', 'air_bike', 'bike', 'ski_erg', 'polichinelo', 'skipping'], ['swing', 'thruster_h', 'wall_ball', 'kb_clean', 'goblet', 'agacha_livre', 'afundo'], ['burpee', 'flexao', 'barra', 'escalador', 'remada_inv', 'abd_supra', 'burpee_sem_salto']];
export interface Wod { fmt: string; min: number; rot?: number; v?: number }
export function wodExs(c: CtxHist, w: Wod, loc: string): Exercicio[] {
  const nv = nivelN(c), eqs = eqDe(c, loc), r = w.rot || 0, ok = (x: Exercicio | undefined): x is Exercicio => !!x && temEq(x, eqs) && limOk(c, x) && x.lv <= nv + (nv >= 3 ? 1 : 0);
  const out: Exercicio[] = [];
  for (const cat of WOD_CAT) { const L = cat.map((id) => EX[id]).filter(ok); if (L.length) out.push(L[r % L.length]!); }
  if (out.length < 3) for (const x of WOD_EX.map((id) => EX[id]).filter(ok)) if (out.length < 3 && !out.includes(x)) out.push(x);
  return out;
}
export const WOD_LAB: Record<string, string> = { 'AMRAP': 'Voltas completas', 'EMOM': 'Minutos cumpridos', 'Por tempo': 'Seu tempo (mm:ss)' };
export const mmss = (sg: number): string => `${Math.floor(sg / 60)}:${String(Math.round(sg % 60)).padStart(2, '0')}`;
export function wodTxt(w: Wod | undefined): string {
  if (!w || w.v == null) return '–';
  return w.fmt === 'Por tempo' ? mmss(w.v) : w.fmt === 'EMOM' ? `${w.v} de ${w.min} min` : `${w.v} volta${w.v === 1 ? '' : 's'}`;
}
type SessWod = Sessao & { wod: Wod };
export const wodHist = (c: CtxHist, fmt?: string): SessWod[] => sessL(c).filter((s): s is SessWod => !!s.wod && (s.wod as Wod).v != null && (!fmt || (s.wod as Wod).fmt === fmt));
export function wodMelhor(c: CtxHist, fmt: string): SessWod | null {
  const L = wodHist(c, fmt).filter((s) => Number(s.wod.min) === Number(wodHist(c, fmt)[0]?.wod.min));
  if (!L.length) return null;
  return L.reduce((a, b) => (fmt === 'Por tempo' ? (b.wod.v! < a.wod.v! ? b : a) : (b.wod.v! > a.wod.v! ? b : a)));
}
/** `ativoWod`: o WOD registrado no treino em andamento deste dia (S.ativo.wod), se houver */
export function wodHtml(c: CtxHist, w: Wod, loc: string, ativo: boolean, ativoWod?: Wod | null): string {
  const L = wodExs(c, w, loc), nv = nivelN(c), rep = nv <= 1 ? [8, 10, 8] : nv === 2 ? [12, 15, 10] : [15, 20, 12],
    q = (x: Exercicio, k: number) => (['corda', 'remo', 'escalador', 'polichinelo', 'air_bike', 'bike', 'ski_erg', 'skipping'].includes(x.id) ? (nv <= 1 ? '30 s' : '40 s') : rep[k % 3] + ' rep.');
  if (!L.length) return '';
  const nomes = L.map((x, k) => `<li><b>${q(x, k)}</b> ${esc(x.n)}</li>`).join('');
  const como = w.fmt === 'AMRAP' ? `O máximo de voltas possível em <b>${w.min} min</b>, sem pausa programada. Anote as voltas para tentar superar na próxima.` : w.fmt === 'EMOM' ? `A cada minuto, por <b>${w.min} min</b>, faça um exercício da lista, em sequência. O que sobrar do minuto é seu descanso. Se não sobrar nada, diminua as repetições.` : `<b>3 voltas</b> da lista o mais rápido possível, com técnica limpa (limite de ${w.min} min). Anote o tempo.`;
  const ult = wodHist(c, w.fmt)[0], v = ativo && ativoWod && ativoWod.fmt === w.fmt ? ativoWod.v : null;
  const reg = ativo ? `<label class="wodreg"><span>${WOD_LAB[w.fmt]}</span><input data-ch="wod-v" ${w.fmt === 'Por tempo' ? 'inputmode="numeric" placeholder="mm:ss" pattern="[0-9:]*"' : `type="number" inputmode="numeric" min="0" max="${w.fmt === 'EMOM' ? w.min : 200}" placeholder="${w.fmt === 'EMOM' ? '0 a ' + w.min : 'ex.: 6'}"`} value="${v != null ? (w.fmt === 'Por tempo' ? mmss(v) : v) : ''}" aria-label="${WOD_LAB[w.fmt]}"></label>` : '';
  const melhor = wodMelhor(c, w.fmt);
  return `<div class="card wod"><div class="chead"><h3>Condicionamento: ${w.fmt}</h3><span class="pill">${w.min} min</span></div><p style="margin-top:0">${como}</p><ul class="wodl">${nomes}</ul>${ult ? `<p class="wodult">${ico('relogio')}Última vez: <b>${wodTxt(ult.wod)}</b> em ${br(ult.data).slice(0, 5)}${melhor && melhor !== ult ? ` · melhor: <b>${wodTxt(melhor.wod)}</b>` : ''}</p>` : ''}${reg}<p class="note" style="margin-bottom:0">Ritmo forte, mas sem perder a técnica. Use cargas que permitam fazer as repetições sem parar por muito tempo.</p></div>`;
}

/* ----- trocar ou criar treino ----- */
export const nomeEstiloT = (k: string): string => (ESTILOS_T.find((x) => x[0] === k) || ESTILOS_T[0]!)[1];
export const barraMontar = (c: CtxHist): string => `<a class="card montbar" href="#montar"><span class="mb-ico" aria-hidden="true">${ico('troca')}</span><span class="mb-t"><b>Trocar ou criar treino</b><small>Atual: ${esc(String(c.plano!.nome))} · ${esc(nomeEstiloT(estiloT(c)))}</small></span><span class="mb-seta" aria-hidden="true">›</span></a>`;

/* ----- dor: resposta depois do treino e volta gradual ----- */
export const ladoTxt = (d: Dor): string => (d.lado === 'esq' ? 'esquerdo' : d.lado === 'dir' ? 'direito' : d.lado === 'ambos' ? 'dos dois lados' : '');
export function dorTitulo(d: Dor): string { const R = REG[d.reg]; return R ? R.n + (R.lado && d.lado ? ' ' + ladoTxt(d) : '') : '—'; }
const idxDor = (c: CtxHist, d: Dor) => (c.cfg.dores || []).indexOf(d);
const MOVN = (d: Dor, k: string) => (REG[d.reg]!.mov.find((m) => m[0] === k) || [k, k])[1];
const voltaCand = (d: Dor) => { const au = provAuto(d), v = new Set(d.volta || []); return (d.provoca || []).filter((k) => !v.has(k) && !au.includes(k)); };
const piorDesde = (c: CtxHist, data: string) => ((c.cfg.dorRespH as { r?: string; em?: string }[] | undefined) || []).some((r) => r.r === 'pior' && String(r.em) >= data);

export function dorRespHtml(c: CtxHist, ativo: boolean): string {
  if (ativo || !dores(c).length) return '';
  const u = sessL(c)[0];
  if (!u) return '';
  const dd = diasEntre(u.data, c.hoje);
  if (dd < 1 || dd > 3) return '';
  const r = c.cfg.dorResp as { ref?: string } | undefined;
  if (r && r.ref === u.data) return '';
  return `<div class="card dorresp"><h3>Como está a dor hoje?</h3><p class="note">Compare com como estava antes do último treino. A resposta ajusta a carga do próximo.</p><div class="segf" role="group" aria-label="Como está a dor hoje">${[['melhor', 'Melhor'], ['igual', 'Igual'], ['pior', 'Pior']].map(([v, l]) => `<button type="button" data-act="dor-resp" data-v="${v}">${l}</button>`).join('')}</div></div>`;
}
export function dorVoltaHtml(c: CtxHist, ativo: boolean): string {
  if (ativo) return '';
  const L = dores(c);
  for (const d of L) {
    const vd = d.voltaDesde as string | undefined;
    if (vd && (d.volta || []).length && piorDesde(c, vd) && diasEntre(vd, c.hoje) <= 28 && d.voltaDesfazAdiar !== vd)
      return `<div class="card dorresp"><h3>A dor piorou depois da volta gradual</h3><p class="note"><b>${esc(dorTitulo(d))}</b>: <b>${esc(MOVN(d, d.volta![d.volta!.length - 1]!))}</b>. Quer tirar esse movimento de novo por mais um tempo?</p><div class="dlgbtns"><button type="button" class="btn sec" data-act="dor-desvolta-nao" data-i="${idxDor(c, d)}">Manter</button><button type="button" class="btn" data-act="dor-desvolta" data-i="${idxDor(c, d)}">Tirar de novo</button></div></div>`;
  }
  for (const d of L) {
    const cand = voltaCand(d);
    if (!cand.length) continue;
    const base = [d.atualizado, d.criado, d.voltaDesde, d.voltaAdiar].filter(Boolean).map(String).sort().pop();
    if (!base || diasEntre(base, c.hoje) < 14) continue;
    if (piorDesde(c, addD(c.hoje, -14)) || sessL(c).filter((x) => x.data >= addD(c.hoje, -14)).length < 3) continue;
    return `<div class="card dorresp"><h3>Pronto para a volta gradual?</h3><p class="note">Faz 2 semanas sem piora: <b>${esc(dorTitulo(d))}</b>. Quer testar a volta de <b>${esc(MOVN(d, cand[0]!))}</b>, começando com amplitude menor e carga leve?</p><div class="dlgbtns"><button type="button" class="btn sec" data-act="dor-volta-nao" data-i="${idxDor(c, d)}">Ainda não</button><button type="button" class="btn" data-act="dor-volta" data-i="${idxDor(c, d)}" data-k="${cand[0]}">Testar a volta</button></div></div>`;
  }
  return '';
}

/* ----- diferença entre os lados (perimetria do MeuPrato) ----- */
const ladoN = (l: string) => (l === 'dir' ? 'direito' : 'esquerdo');
export function assimSugHtml(c: CtxHist, ativo: boolean): string {
  if (ativo) return '';
  const m = assimMedida(c);
  if (!m || m.pct < 5) return '';
  const a = c.cfg.assim;
  if (a && a.tipo && a.reg === m.reg) return '';
  if (c.cfg.assimRecusa === m.data) return '';
  return `<div class="card dorresp"><h3>Diferença entre os lados</h3><p class="note"><span>Na sua avaliação do MeuPrato:</span> <b>${m.n}</b> <span>do lado</span> <b>${ladoN(m.lado)}</b> <span>${nf(m.dif, 1)} cm menor (${nf(m.pct, 1)}%). Acima de 5% vale ajustar: exercícios de um lado só, começando pelo lado menor.</span></p><div class="dlgbtns"><button type="button" class="btn sec" data-act="assim-nao">Agora não</button><button type="button" class="btn" data-act="assim-on">Ajustar o treino</button></div></div>`;
}

/* ----- planejamento (macro e mesociclo) ----- */
export function calHtml(c: CtxHist): string {
  const C = ciclo(c), nM = 3;
  return `<div class="card cal"><div class="chead"><h3>Seu planejamento</h3><span class="pill">${esc(String(c.plano!.nome))}</span></div>
   <div class="ciclo"><div class="cl-lab"><b>Macrociclo</b><span>${C.meso > nM ? 'concluído: hora de variar os exercícios' : `semana ${C.sem} de ${nM * 4}`}</span></div><div class="mbar">${Array.from({ length: nM }, (_, i) => `<div class="mseg ${i + 1 < C.meso ? 'feito' : i + 1 === C.meso ? 'agora' : ''}" title="Mesociclo ${i + 1}">${i + 1 === C.meso ? `<i style="width:${Math.min(100, C.sm / 4 * 100)}%"></i>` : ''}</div>`).join('')}</div></div>
   <div class="ciclo"><div class="cl-lab"><b>Mesociclo ${Math.min(C.meso, nM)} de ${nM}</b><span class="pill">${C.leve ? 'Semana leve' : C.fase}</span></div><p class="note" style="margin:4px 0 0">${C.leve ? 'Semana de recuperação: mesma carga, uma série a menos em cada exercício. Isso ajuda o corpo a absorver o treino.' : C.fase === 'Adaptação' ? 'Aprenda bem os movimentos e termine cada série com folga de 2 a 3 repetições.' : C.fase === 'Progressão' ? 'Hora de subir carga ou repetições sempre que bater o topo da faixa.' : 'Mantenha a técnica e continue progredindo devagar.'} Semana ${C.sm} de 4.</p></div>
   <p class="note" style="margin-bottom:0">Os dias da semana estão no Calendário do Início.</p></div>`;
}

/** resultado do condicionamento digitado (mm:ss no "Por tempo"; número nos outros) */
export function lerWodV(fmt: string, t0: unknown): number | null {
  const t = String(t0 || '').trim();
  if (!t) return null;
  if (fmt === 'Por tempo') {
    const m = t.match(/^(\d{1,3})(?::(\d{1,2}))?$/);
    if (!m) return null;
    const sg = m[2] != null ? Number(m[1]) * 60 + Number(m[2]) : Number(m[1]) * 60;
    return sg > 0 && sg <= 7200 ? sg : null;
  }
  const n = Math.round(Number(t.replace(',', '.')));
  return Number.isFinite(n) && n >= 0 && n <= 500 ? n : null;
}
