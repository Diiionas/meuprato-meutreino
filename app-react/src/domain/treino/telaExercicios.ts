/**
 * Aba Exercícios do MeuTreino: biblioteca com busca e filtros (renderExercicios), Recordes (recDados, recordesHtml),
 * métodos de treino (cardMetodos) e Alongamentos (renderAlongamentos, alSecao) com as mudanças do plano (alToggle,
 * alSugerir, alLimpar). Geram a mesma marcação (texto) do original.
 */
import { addD, br, esc } from '../../shared/lib/format';
import type { UnidadePeso } from '../../shared/lib/unidades';
import { AL_DIN, AL_EST, AL_MO, alDe, alDose, alMin, alSugestao, alThumb, mobNotasHtml, mobPlano } from './alongamentos';
import { anSvg, figSvg } from './animacao';
import { vhead } from './blocos';
import { COMPAT, enx } from './compat';
import { EX, EXL_IDS, GRUPOS, ISO, LOCAIS, PAD } from './dados/biblioteca';
import { FICHA } from './dados/ficha';
import { ANIMS, DEMOS, FIG, IMG } from './dados/midia';
import { METODOS_T } from './dados/textos';
import { thumbEx } from './demonstracao';
import { eqNomes, norm } from './dialogosExercicio';
import { eqDe, temEq } from './escolha';
import { ico } from './icones';
import type { DiaPlano } from './nota';
import { nivelN } from './prescricao';
import { grupoEx, kgf } from './progressao';
import { ehAjuda, pronto, rm1, sessL, type CtxHist } from './sessoes';
import type { Exercicio } from './tipos';

export const TIPOS_EX = ['Peso livre', 'Máquinas', 'Peso do corpo', 'Elásticos', 'Funcional'];
export function tipoEx(x: Exercicio): string { const e = x.eq || ''; if (!e) return 'Peso do corpo'; if (/m/.test(e)) return 'Máquinas'; if (/^e$|e\+/.test(e) || e === 'e') return 'Elásticos'; if (/[bhk]/.test(e)) return 'Peso livre'; return 'Funcional'; }
export const OBJ_EX = ['Força e massa muscular', 'Condicionamento', 'Reforço e prevenção', 'Equilíbrio', 'Mobilidade'];
export const objEx = (x: Exercicio): string => (x.pd === 'mo' ? 'Mobilidade' : x.pd === 'ca' ? 'Condicionamento' : x.pd === 'rf' || x.pd === 'iso' ? 'Reforço e prevenção' : x.pd === 'eq' ? 'Equilíbrio' : 'Força e massa muscular');

export type SecaoEx = 'lib' | 'along' | 'rec';
export function exSeg(at: SecaoEx): string {
  const o: [SecaoEx, string, string][] = [['lib', 'Biblioteca', '#exercicios'], ['along', 'Alongamentos', '#alongamentos'], ['rec', 'Recordes', '#exercicios']];
  return `<nav class="segf exseg" aria-label="Partes de Exercícios">${o.map(([k, n, h]) => `<a href="${h}" data-act="exsec" data-v="${k}" ${k === at ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
}

/* ----- Recordes ----- */
interface Recorde { ex: string; e: number; kg: number; r: number; data: string; hist: { e: number; kg: number; r: number; data: string }[]; ganho: number | null; novo: boolean }
export function recDados(c: CtxHist): Recorde[] {
  const L = sessL(c).slice().sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0)), rec: Record<string, Omit<Recorde, 'ganho' | 'novo'>> = {};
  for (const s of L) for (const it of s.itens || []) for (const x of it.ser || []) {
    const kg = +(x.kg ?? 0) || 0, r = +(x.r ?? 0) || 0;
    if (!kg || !r || ISO.has(it.ex) || !EX[it.ex] || ehAjuda(it.ex)) continue;
    const e = rm1(kg, r), o = rec[it.ex] || (rec[it.ex] = { ex: it.ex, e: 0, kg: 0, r: 0, data: '', hist: [] });
    if (e > o.e + 0.01) { o.hist.push({ e, kg, r, data: s.data }); Object.assign(o, { e, kg, r, data: s.data }); }
  }
  const lim = addD(c.hoje, -30);
  return Object.values(rec).map((o) => { const antes = o.hist.filter((h) => h.data < lim).pop(); return { ...o, ganho: antes ? o.e - antes.e : null, novo: o.data >= lim }; });
}
export function recordesHtml(c: CtxHist, u: UnidadePeso): string {
  const R = recDados(c);
  if (!R.length) return `<div class="card"><p class="note" style="margin:0">Registre a carga e as repetições nas séries para ver seus recordes aqui.</p></div>`;
  const novos = R.filter((o) => o.novo).sort((a, b) => (a.data < b.data ? 1 : -1)), G: Record<string, Recorde[]> = {};
  R.forEach((o) => { const g = grupoEx(EX[o.ex]!) || 'Outros'; (G[g] = G[g] || []).push(o); });
  const linha = (o: Recorde) => `<li class="rc-li"><div class="grow"><b>${esc(EX[o.ex]!.n)}</b><small>${kgf(o.kg, u)} ${u} × ${o.r} · ${br(o.data)}</small></div><div class="rc-v"><b>${kgf(Math.round(o.e), u)} ${u}</b>${o.ganho != null && o.ganho > 0.4 ? `<small class="rc-up">+${kgf(Math.round(o.ganho), u)} ${u} no mês</small>` : o.novo ? '<small class="rc-up">novo</small>' : ''}</div></li>`;
  let h = `<div class="rc-kpis"><div class="card kpi"><div class="lab">Exercícios com recorde</div><div class="val">${R.length}</div></div><div class="card kpi"><div class="lab">Recordes nos últimos 30 dias</div><div class="val">${novos.length}</div></div></div>`;
  if (novos.length) h += `<div class="card rc-novos"><div class="chead"><h3>Recordes recentes</h3></div><div class="rc-cards">${novos.slice(0, 6).map((o) => `<div class="rc-card"><span>${esc(grupoEx(EX[o.ex]!) || '')}</span><b>${esc(EX[o.ex]!.n)}</b><p><strong>${kgf(o.kg, u)} ${u} × ${o.r}</strong></p><small>${br(o.data)}</small></div>`).join('')}</div></div>`;
  h += Object.keys(G).sort().map((g) => `<div class="card"><div class="chead"><h3>${esc(g)}</h3><span class="note">força estimada</span></div><ul class="rc-ul">${G[g]!.sort((a, b) => b.e - a.e).map(linha).join('')}</ul></div>`).join('');
  return h + `<p class="note">A força estimada é quanto você levantaria em uma única repetição, calculada a partir da sua melhor série. <button type="button" class="btn ghost sm" data-act="rm-info">Saiba mais</button></p>`;
}
export const RM_INFO = `<h3 id="dlgTit">Força estimada (1RM)</h3><p>É a carga que você provavelmente levantaria uma única vez, calculada pela fórmula de Epley a partir da sua melhor série: carga × (1 + repetições ÷ 30).</p><p class="note">Serve para acompanhar a evolução sem precisar testar o máximo, o que é mais seguro.</p><div class="dlgbtns"><button class="btn" data-act="dlg-no">Entendi</button></div>`;

export function cardMetodos(c: CtxHist): string {
  const nv = nivelN(c);
  return `<div class="card" style="margin-top:16px"><div class="chead"><h3>Métodos e técnicas de treino</h3></div><p class="note" style="margin-top:0">${enx('Técnicas avançadas não são melhores que as séries tradicionais. Com o mesmo número de séries, o ganho de massa é parecido; elas servem para economizar tempo ou variar. Use no máximo uma por exercício e nos exercícios finais do treino.', 'Servem para variar ou ganhar tempo. Use no máximo uma por exercício, no fim do treino.')}</p>
  ${METODOS_T.map(([n, como, quando, lim, para, lv]) => `<details class="aedet"><summary><b>${esc(n)}</b><small>${['', 'Para todos', 'Intermediário ou mais', 'Avançado'][lv]}${lv > nv ? ' · acima do seu nível atual' : ''}</small></summary><dl class="exficha"><dt>Como fazer</dt><dd>${esc(como)}</dd><dt>Quando usar</dt><dd>${esc(quando)}</dd><dt>Limitações</dt><dd>${esc(lim)}</dd><dt>Para quem</dt><dd>${esc(para)}</dd></dl></details>`).join('')}</div>`;
}

/* ----- Biblioteca ----- */
export interface FiltrosEx { busca: string; fGrupo: string; fLocal: string; fTipo: string; fNivel: number; fObj: string; exLim: number }
export const FILTROS_EX0: FiltrosEx = { busca: '', fGrupo: '', fLocal: '', fTipo: '', fNivel: 0, fObj: '', exLim: 24 };
/** miniatura parada do exercício (biblioteca e lista de exercícios da ficha) */
export const exThumb = (x: Exercicio): string => (ANIMS[x.id] && !DEMOS[x.id] ? `<span class="exth fg anfig" aria-hidden="true">${anSvg(ANIMS[x.id]!, false)}</span>`
  : DEMOS[x.id] ? `<span class="exth dm" aria-hidden="true"><img src="demo/f${DEMOS[x.id]!.f}-0.svg" alt="" loading="lazy" width="43" height="43"></span>`
    : FIG[x.id] && !IMG.has(x.id) ? `<span class="exth fg" aria-hidden="true">${figSvg(FIG[x.id]!, false)}</span>`
      : IMG.has(x.id) ? `<img class="exth" src="ex/${thumbEx(x.id)}" alt="" loading="lazy" width="64" height="43">` : '<span class="exth vazio" aria-hidden="true"></span>');
export function exerciciosHtml(c: CtxHist, sec: SecaoEx, F: FiltrosEx, u: UnidadePeso): string {
  if (sec === 'rec') return vhead('exercicios', 'Recordes', 'Sua melhor série em cada exercício') + exSeg('rec') + recordesHtml(c, u);
  const q = norm(F.busca), g = F.fGrupo, l = F.fLocal, tp = F.fTipo || '', nv = F.fNivel || 0, ob = F.fObj || '', lim = F.exLim || 24;
  // em inglês, a pessoa pesquisa pelo nome traduzido que vê na lista (o português continua valendo)
  const I = (globalThis as { I18N?: { lang?: string; t?: (s: string) => string } }).I18N, en = I?.lang === 'en' && I.t ? I.t : null;
  const texto = (x: Exercicio) => norm(x.n + ' ' + (en ? en(x.n) + ' ' : '') + (PAD[x.pd] || [''])[0]);
  const L = EXL_IDS.map((x) => EX[x]!).filter((x) => (!g || grupoEx(x) === g) && (!l || temEq(x, eqDe(c, l))) && (!q || texto(x).includes(q)) && (!tp || tipoEx(x) === tp) && (!nv || x.lv === nv) && (!ob || objEx(x) === ob));
  if (!COMPAT.original) L.sort((a, b) => a.lv - b.lv); // os mais simples primeiro
  const nf = [tp, nv, ob, l].filter(Boolean).length;
  const h = vhead('exercicios', 'Exercícios', `${EXL_IDS.length} exercícios para academia, casa, praça e viagem`) + exSeg('lib') + `<div class="card" style="margin-bottom:16px"><label class="f" style="margin:0 0 12px">${COMPAT.original ? 'Buscar' : '<span class="sr">Buscar</span>'}<input type="search" id="exBusca" value="${esc(F.busca)}" placeholder="Ex.: agachamento, remada, elástico"></label>
   <div class="fil"><span class="lab${COMPAT.original ? '' : ' sr'}">Grupo</span><div class="chipsf">${['', ...GRUPOS].map((x) => `<button class="cf" aria-pressed="${x === g}" data-act="f-grupo" data-v="${esc(x)}">${x || 'Todos'}</button>`).join('')}</div></div>
   <details class="maisf"${tp || nv || ob || l ? ' open' : ''}><summary>${ico('filtro')}Mais filtros${nf ? ` (${nf})` : ''}</summary>
   <div class="fil"><span class="lab">Equipamento</span><div class="chipsf">${['', ...TIPOS_EX].map((x) => `<button class="cf" aria-pressed="${x === tp}" data-act="f-tipo" data-v="${esc(x)}">${x || 'Todos'}</button>`).join('')}</div></div>
   <div class="fil"><span class="lab">Objetivo</span><div class="chipsf">${['', ...OBJ_EX].map((x) => `<button class="cf" aria-pressed="${x === ob}" data-act="f-obj" data-v="${esc(x)}">${x || 'Todos'}</button>`).join('')}</div></div>
   <div class="fil"><span class="lab">Complexidade</span><div class="chipsf">${[0, 1, 2, 3].map((x) => `<button class="cf" aria-pressed="${x === nv}" data-act="f-nivel" data-v="${x}">${['Todas', 'Iniciante', 'Intermediário', 'Avançado'][x]}</button>`).join('')}</div></div>
   <div class="fil"><span class="lab">Dá para fazer em</span><div class="chipsf">${['', ...Object.keys(LOCAIS)].map((x) => `<button class="cf" aria-pressed="${x === l}" data-act="f-local" data-v="${x}">${x ? esc(LOCAIS[x]![0]) : 'Qualquer lugar'}</button>`).join('')}</div></div></details></div>
   <p class="note">${L.length} ${L.length === 1 ? 'exercício' : 'exercícios'}</p><ul class="exlib">${L.slice(0, lim).map((x) => `<li><button class="sw-o" data-act="como" data-id="${x.id}">${exThumb(x)}<span class="sw-n"><b>${esc(x.n)}</b><small>${esc(grupoEx(x))} · ${x.eq ? esc(eqNomes(x.eq)) : 'Peso do corpo'}</small></span>${COMPAT.original ? `<span class="sw-q">${'●'.repeat(x.lv)}<span class="dim">${'●'.repeat(3 - x.lv)}</span></span>` : `<span class="sw-q sw-nv">${['', 'Iniciante', 'Intermediário', 'Avançado'][x.lv]}</span>`}</button></li>`).join('') || '<li class="sw-vazio">Nada encontrado com esses filtros.</li>'}</ul>${L.length > lim ? `<div class="exmaisb"><button class="btn sec" data-act="ex-mais">Mostrar mais ${Math.min(24, L.length - lim)}</button></div>` : ''}`;
  return h + cardMetodos(c);
}

/* ----- Alongamentos ----- */
type Tipo = 'aq' | 'pos';
export function alSecao(k: string, t: Tipo, L: string[]): string {
  return `<div class="alsec"><div class="chead"><h4>${t === 'aq' ? 'Aquecimento' : 'Pós-treino'}</h4><span class="note">${L.length ? `${L.length} ${L.length === 1 ? 'exercício' : 'exercícios'} · cerca de ${alMin(L)} min` : 'Nada ainda'}</span></div>${L.length ? `<ul class="alul">${L.map((id) => { const x = EX[id]!; return `<li><button class="alcomo" data-act="como" data-id="${id}">${alThumb(x)}<span><b>${esc(x.n)}</b><small>${alDose(x)}</small></span></button><button class="btn ghost sm alx" data-act="al-del" data-k="${k}" data-t="${t}" data-id="${id}" aria-label="Remover ${esc(x.n)}">${ico('x')}</button></li>`; }).join('')}</ul><button class="btn ghost sm" data-act="al-limpar" data-k="${k}" data-t="${t}" style="margin-top:6px">Apagar a lista</button>` : `<p class="note" style="margin:6px 0 0">${t === 'aq' ? enx('Escolha abaixo a mobilidade para antes do treino, ou use a sugestão pronta.', 'Escolha abaixo ou use a sugestão.') : enx('Escolha abaixo os alongamentos para depois do treino, ou use a sugestão pronta.', 'Escolha abaixo ou use a sugestão.')}</p>`}</div>`;
}
const diasP = (c: CtxHist): DiaPlano[] => (pronto(c) ? ((c.plano!.dias || []) as DiaPlano[]) : []);
/** treino escolhido na tela (alDia), como o original corrige quando não existe mais */
export function alDiaEfetivo(c: CtxHist, alDia: string | null, dia: string | null): string {
  const dias = diasP(c);
  return alDia && (alDia === '*' || dias.some((d) => d.k === alDia)) ? alDia : ((dias.find((d) => d.k === dia) || dias[0] || ({} as Partial<DiaPlano>)).k || '');
}
export function alongamentosHtml(c: CtxHist, o: { alDia: string | null; dia: string | null; alFil: string | null }): string {
  let h = vhead('alongamentos', 'Alongamentos', 'Mobilidade para aquecer e alongamentos para depois do treino') + exSeg('along');
  h += mobNotasHtml(c);
  const MP = mobPlano(c), dias = diasP(c), k = alDiaEfetivo(c, o.alDia, o.dia);
  const cur = dias.length && k !== '*' ? alDe(c, k) : { aq: [] as string[], pos: [] as string[] };
  if (!dias.length) h += `<div class="card"><p class="note" style="margin:0">${enx('Monte seu treino primeiro para escolher em quais treinos entram o aquecimento e o pós-treino. Enquanto isso, veja os exercícios abaixo.', 'Monte seu treino para usar o aquecimento e o pós-treino.')}</p></div>`;
  else {
    h += `<div class="card"><div class="chead"><h3>Adicionar a qual treino?</h3></div><div class="segf" role="group" aria-label="Escolha o treino">${dias.map((d) => `<button aria-pressed="${d.k === k}" data-act="al-dia" data-k="${d.k}">Treino ${d.k}</button>`).join('')}<button aria-pressed="${k === '*'}" data-act="al-dia" data-k="*">Todos os treinos</button></div>`;
    if (k === '*') h += `<p class="note">${enx('O que você adicionar agora entra no aquecimento ou no pós-treino de todos os treinos. Para tirar um exercício, escolha o treino.', 'O que você adicionar entra em todos os treinos. Para tirar, escolha o treino.')}</p>`;
    else { const d = dias.find((x) => x.k === k)!; h += `<p class="note" style="margin-top:10px">Treino ${k} · ${esc(d.nome)}</p>` + alSecao(k, 'aq', cur.aq) + alSecao(k, 'pos', cur.pos); }
    h += `<div class="albtns"><button class="btn sec sm" data-act="al-sug" data-t="aq">${ico('mais')}Aquecimento sugerido</button><button class="btn sec sm" data-act="al-sug" data-t="pos">${ico('mais')}Pós-treino sugerido</button></div><p class="note" style="margin-top:8px">A sugestão escolhe os exercícios pelos músculos que o treino trabalha.</p></div>`;
  }
  const f = o.alFil == null ? 'aq' : o.alFil;
  h += `<div class="fil" style="margin:16px 0 8px"><div class="chipsf">${[['aq', 'Para aquecer'], ['pos', 'Para depois do treino'], ['', 'Todos']].map(([v, n]) => `<button class="cf" aria-pressed="${v === f}" data-act="al-fil" data-v="${v}">${n}</button>`).join('')}</div></div>`;
  h += `<p class="note">${f === 'aq' ? enx('Antes do treino, prefira a mobilidade em movimento: prepara as articulações sem tirar força. Faça de 8 a 10 repetições de cada.', 'Antes do treino: 8 a 10 repetições de cada.') : f === 'pos' ? enx('Depois do treino ou em outro horário, segure cada alongamento de 20 a 40 segundos, sem dor e respirando devagar.', 'Depois do treino: 20 a 40 segundos cada, sem dor.') : 'Todos os exercícios de mobilidade e alongamento do app.'}</p>`;
  const L = f === 'aq' ? AL_DIN() : f === 'pos' ? AL_EST() : AL_MO();
  h += `<ul class="exlib allist">${L.map((x) => { const na = cur.aq.includes(x.id), np = cur.pos.includes(x.id); return `<li><div class="sw-o alit"><button class="alcomo" data-act="como" data-id="${x.id}">${alThumb(x)}<span class="sw-n"><b>${esc(x.n)}</b><small>${esc(((FICHA[x.id] || {}).m || [[]])[0]!.join(', '))} · ${alDose(x)}</small>${MP.ev.has(x.id) ? `<small class="warn-t"><span>Evite no seu caso:</span> <span>${esc(MP.ev.get(x.id))}</span></small>` : ''}</span></button>${dias.length ? `<span class="alacts"><button class="btn ghost sm" data-act="al-add" data-t="aq" data-id="${x.id}" aria-pressed="${na}">${ico(na ? 'ok' : 'mais')}Aquecimento</button><button class="btn ghost sm" data-act="al-add" data-t="pos" data-id="${x.id}" aria-pressed="${np}">${ico(np ? 'ok' : 'mais')}Pós-treino</button></span>` : ''}</div></li>`; }).join('')}</ul>`;
  return h;
}

/* mudanças no plano: recebem um contexto e devolvem o plano novo (cópia) e a mensagem; null se nada a fazer */
type Along = Record<string, { aq?: string[]; pos?: string[] }>;
type PlanoAl = NonNullable<CtxHist['plano']> & { along?: Along };
const copia = (c: CtxHist): PlanoAl => structuredClone(c.plano) as PlanoAl;
export function alToggle(c: CtxHist, k: string, t: Tipo, id: string): { plano: PlanoAl; msg: string } | null {
  if (!pronto(c) || !EX[id]) return null;
  const P = copia(c), A = (P.along = P.along || {}), todos = k === '*', ks = todos ? ((P.dias || []) as DiaPlano[]).map((d) => d.k) : [k];
  let add = false;
  for (const kk of ks) {
    const cur = alDe({ ...c, plano: P }, kk), d = (A[kk] = A[kk] || {});
    if (!Array.isArray(d.aq)) d.aq = cur.aq.slice();
    if (!Array.isArray(d.pos)) d.pos = cur.pos.slice();
    const L = d[t]!, i = L.indexOf(id);
    if (todos) { if (i < 0) { L.push(id); add = true; } } else if (i >= 0) L.splice(i, 1); else { L.push(id); add = true; }
  }
  return { plano: P, msg: add ? (t === 'aq' ? 'Adicionado ao aquecimento' : 'Adicionado ao pós-treino') + (todos ? ' de todos os treinos' : '') : 'Removido' };
}
export function alSugerir(c: CtxHist, k: string, t: Tipo): { plano: PlanoAl; msg: string } | null {
  if (!pronto(c)) return null;
  const P = copia(c), A = (P.along = P.along || {}), dias = (P.dias || []) as DiaPlano[], ks = k === '*' ? dias.map((d) => d.k) : [k];
  for (const kk of ks) {
    const dia = dias.find((d) => d.k === kk);
    if (!dia) continue;
    const d = (A[kk] = A[kk] || {});
    d.aq = d.aq || []; d.pos = d.pos || [];
    for (const id of alSugestao({ ...c, plano: P }, dia, t)) if (!d[t]!.includes(id)) d[t]!.push(id);
  }
  return { plano: P, msg: t === 'aq' ? 'Aquecimento sugerido adicionado' : 'Pós-treino sugerido adicionado' };
}
export function alLimpar(c: CtxHist, k: string, t: Tipo): { plano: PlanoAl; msg: string } | null {
  if (!pronto(c) || !((c.plano as PlanoAl).along || {})[k]) return null;
  const P = copia(c);
  P.along![k]![t] = [];
  return { plano: P, msg: 'Lista apagada' };
}
