/**
 * Tela Treino antes de começar (renderTreino do original com S.ativo vazio): gera a mesma marcação (texto) do original,
 * e as transformações feitas depois de desenhar (tcHero, dobrarAuto, cortarAuto e os cartões recolhíveis).
 * A execução do treino (S.ativo) entra numa etapa própria.
 */
import { br, esc, nf } from '../../shared/lib/format';
import { trocarEmojis } from '../../shared/lib/emojisDom';
import type { UnidadePeso } from '../../shared/lib/unidades';
import { alTreinoHtml } from './alongamentos';
import { cuidadosAberto, marcaCuidados, salvarCuidados } from './cuidados';
import { assimSugHtml, barraMontar, bannerRd, calHtml, dorRespHtml, dorVoltaHtml, vhead, wodHtml } from './blocos';
import { EX, ISO, LOCAIS, PAD, PAD_G } from './dados/biblioteca';
import { FICHA } from './dados/ficha';
import { animEx, imgsEx } from './demonstracao';
import { aquecHtml, blocoLetra, dorExecHtml, metodoHtml } from './detalhes';
import { cirRecente, dorBloqueia, dores } from './dor';
import { baseLista, candidatos, limOk } from './escolha';
import { ico } from './icones';
import { passos7Html } from './info';
import { circuitoEx, tempoDia } from './montagem';
import { exsDoDia, type DiaPlano, type Espaco } from './nota';
import { idoso, jovem, temEsp } from './perfil';
import { ciclo, nivelN } from './prescricao';
import { ehBarra, ehTempo, fmtDesc, fmtR, grupoEx, kgf, ladosEx, RD_AJ, rdAj, sugestao, ultimo } from './progressao';
import { temaMistura } from '../../shared/lib/tema';
import { assimMedida, cautela, estagnados, pedeLeve, pronto, proximoDia, type CtxHist, type Sessao } from './sessoes';
import type { Exercicio } from './tipos';
import { diaNoLocal } from './troca';
import { cardioDoTreino, cardioTreinoHtml } from './cardioTreino';
import { COMPAT, enx } from './compat';
import { exThumb } from './telaExercicios';
import { sessaoNavegacaoHtml } from './sessaoNavegacao';
import { descansoApos, grupoDe, rotuloGrupo, tecAuto, tecPode, tecResumoHtml, TECNICAS, alvoPiramide, type TecK } from './tecnicas';

/* ----- cartões compartilhados com o Início (versão em texto, como no original) ----- */
export function cardMontarHtml(c: CtxHist): string {
  const temCad = ['sexo', 'idade', 'peso', 'objetivo'].every((k) => c.cad[k]);
  return `<div class="card hero"><svg class="deco" viewBox="0 0 200 200" fill="none" stroke="#fff" stroke-width="10"><path d="M50 60v80M150 60v80M25 80v40M175 80v40M50 100h100"/></svg><h2>Vamos montar seu treino</h2><p>${temCad ? 'Já trouxemos seus dados do MeuPrato. Faltam só algumas perguntas sobre sua rotina de treino.' : enx('Responda 3 etapas rápidas: você, sua rotina e sua saúde. Leva uns 2 minutos.', 'Responda 7 perguntas rápidas e o app monta tudo.')}</p><a class="btn" href="#perfil" data-act="ir-wiz" style="margin-top:10px">Começar agora</a></div>`;
}
export function cardLeveHtml(c: CtxHist): string {
  const m = pedeLeve(c);
  if (ciclo(c).leve) return `<div class="alert ok"><b>Semana leve até ${br(String(c.cfg.leveAte))}.</b> Mesma carga, uma série a menos em cada exercício. <button class="btn ghost sm" data-act="leve-off">Encerrar</button></div>`;
  return m ? `<div class="alert info"><b>Hora de uma semana leve?</b> ${esc(m)}<div style="margin-top:8px"><button class="btn sm" data-act="leve-on">Fazer semana leve</button></div></div>` : '';
}
const ASSIM_G: Record<string, string[]> = { pernas: ['Quadríceps', 'Posterior de coxa', 'Glúteos', 'Panturrilha'], bracos: ['Bíceps', 'Tríceps'], tronco: ['Peito', 'Costas', 'Ombros'] };
const ladoN = (l?: string) => (l === 'dir' ? 'direito' : 'esquerdo');
const exUni = (ex: Exercicio) => !!((FICHA[ex.id] || {}).uni) || ex.pd === 'un' || /unil|altern|serrote/.test(ex.id);
function assimCuidados(c: CtxHist): string {
  const a = c.cfg.assim;
  if (!a || !a.tipo) return '';
  if (a.tipo === 'dismetria') return '<b>Perna mais curta (dismetria):</b> se a diferença passar de 1 cm ou der dor, vale uma avaliação com ortopedista, que pode indicar palmilha. No treino, entram exercícios de uma perna só e cuidado para manter a bacia nivelada.';
  const m = assimMedida(c);
  return '<b>Lado mais fraco ou menor:</b> o treino tem exercícios de um lado só, começando pelo lado mais fraco e igualando as repetições do lado forte. Diferenças pequenas entre os lados são comuns; com o tempo, a tendência é diminuir.' + (m ? ` <span>Na última avaliação do MeuPrato, a diferença foi de</span> ${nf(m.dif, 1)} cm (${nf(m.pct, 1)}%)<span>. Meça de novo em 4 a 8 semanas para acompanhar.</span>` : '');
}
export function notasEspHtml(c: CtxHist): string {
  const L: string[] = [];
  if (temEsp(c, 'g')) L.push('<b>Gestação:</b> sem exercícios deitada de costas a partir do 2º trimestre, sem saltos ou risco de queda. Treine num ritmo em que dá para conversar. Pare e procure sua equipe obstétrica se houver sangramento, perda de líquido, contrações dolorosas, tontura ou dor no peito.');
  if (temEsp(c, 'h')) L.push('<b>Pressão alta:</b> incluímos isometria (agachamento na parede ou prancha), o tipo de exercício que mais reduziu a pressão nos estudos. Não prenda a respiração durante o esforço.');
  if (temEsp(c, 'd')) L.push('<b>Diabetes:</b> combinar força e aeróbio controla melhor a glicose do que cada um sozinho. Levante e caminhe um pouco a cada 30 a 60 minutos sentado. Se usa insulina, atenção a sinais de hipoglicemia.');
  if (temEsp(c, 'fv')) L.push('<b>Fratura na coluna:</b> retiramos saltos e flexões fortes do tronco. Ao levantar peso, mantenha a coluna reta.');
  else if (temEsp(c, 'o')) L.push('<b>Osteoporose:</b> força progressiva e impacto moderado fortalecem o osso. Evitamos flexões fortes do tronco.');
  if (jovem(c)) L.push('<b>Menos de 18 anos:</b> treinar força é seguro e faz bem na adolescência, desde que a técnica venha antes da carga. Por isso as séries ficam entre 8 e 15 repetições, sempre com folga, e sem técnicas avançadas. O ideal é treinar com a orientação de um profissional de Educação Física e com o conhecimento do seu responsável.');
  if (idoso(c)) L.push('<b>Mais de 65 anos:</b> incluímos exercícios de equilíbrio em todos os treinos para reduzir o risco de quedas.');
  if (temEsp(c, 'm')) L.push('<b>Mounjaro, Ozempic ou similar:</b> parte do peso perdido pode ser músculo. O treino de força é a principal proteção; não pule os treinos e mantenha a proteína em dia no MeuPrato.');
  if (c.cfg.lims) L.push('<b>Dor ou limitação:</b> continue treinando, com versões mais leves e um exercício de reforço da região. Regra da dor: tudo bem até 5 numa escala de 0 a 10, desde que melhore até a manhã seguinte. Dor forte, que piora ou depois de uma queda: procure um profissional.');
  { const ac = assimCuidados(c); if (ac) L.push(ac); }
  for (const d of dores(c)) {
    if (d.reg === 'lombar' && d.cond === 'hernia') L.push('<b>Hérnia de disco:</b> sem carga nas costas, sem inclinar o tronco com peso e sem abdominais que dobram a coluna. Se a dor descer pela perna ou aparecer formigamento, pare o exercício.');
    if (cirRecente(d)) L.push('<b>Cirurgia no joelho há menos de 6 meses:</b> siga o protocolo do fisioterapeuta. O treino evita agachar, escadas e impacto até a liberação.');
  }
  const m = COMPAT.original ? '' : marcaCuidados(c);
  return L.length ? `<div class="card esp${m && cuidadosAberto(m, c.hoje) ? ' aberta' : ''}"${m ? ` data-dobra data-cuid="${m}" data-hoje="${c.hoje}"` : ''}><div class="chead"><h3>Cuidados no seu treino</h3></div><p class="esp-prof"><b>Procure um profissional.</b> <span>Seu treino é uma sugestão montada com as recomendações mais seguras para o seu caso, mas não substitui o acompanhamento de um profissional de Educação Física e do seu médico. Mostre este treino a eles antes de começar e sempre que tiver dúvidas.</span></p><ul>${L.map((x) => `<li>${x}</li>`).join('')}</ul></div>` : '';
}
export function assimHtml(c: CtxHist, ex: Exercicio, sl: Espaco): string {
  const a = c.cfg.assim as { tipo?: string; reg?: string; lado?: string } | undefined;
  if (!a || !a.tipo || sl.t === 'R' || sl.pot || ex.pd === 'mo') return '';
  const g = PAD_G[ex.pd];
  if (!(ASSIM_G[a.reg ?? ''] || []).includes(g ?? '')) return '';
  if (a.tipo === 'dismetria') return `<p class="sug dorx"><b>Perna mais curta:</b> <span>mantenha a bacia nivelada durante o movimento. Calço sob o pé ou palmilha, só se o ortopedista indicar.</span></p>`;
  return exUni(ex) ? `<p class="sug dorx"><b>Lado mais fraco:</b> <span>comece pelo lado</span> <b>${ladoN(a.lado)}</b><span>. No outro lado, faça o mesmo número de repetições, mesmo que consiga mais. Se a diferença for grande, faça 1 série a mais só com o lado mais fraco.</span></p>`
    : sl.t !== 'P' ? '' : `<p class="sug dorx"><b>Lado mais fraco:</b> <span>com barra ou máquina dos dois lados, veja se um lado sobe antes ou a barra entorta. Se acontecer, troque pela versão de um lado só (botão Trocar).</span></p>`;
}
/** busca do vídeo no YouTube (em inglês quando o app está em inglês) */
export function ytEx(id: string): string {
  const n = EX[id] ? EX[id]!.n : id, I = (globalThis as { I18N?: { lang?: string; t?(s: string): string } }).I18N, en = !!I && I.lang === 'en';
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(en ? I!.t!(n) + ' exercise proper form' : n + ' como fazer execução correta');
}

/** Série anotada no treino em andamento (carga sempre em kg; u/uv guardam o que foi digitado em lb). */
export interface SerieAtiva { kg?: number | string; r?: number | string; rir?: number | string; ok?: boolean; u?: string; uv?: string; x?: number | boolean; [k: string]: unknown }
export interface ItemAtivo { ser?: SerieAtiva[]; dor?: number | string | null; tec?: string; ex?: string; [k: string]: unknown }
/** Treino em andamento (S.ativo do original, guardado no aparelho em mt_ativo_{uid}). */
export interface TreinoAtivo { dia: string; local: string; ini: number; data: string; itens: (ItemAtivo | null | undefined)[]; wod?: { fmt: string; min: number; v: number } | null; [k: string]: unknown }

export interface OpcoesTreino {
  /** treino escolhido (S.dia) e local de hoje (S.local) */
  dia?: string | null;
  local?: string | null;
  u: UnidadePeso;
  /** treino em andamento, exercício em foco (S.exFoco) e alongamentos marcados (S.alFeito) */
  ativo?: TreinoAtivo | null;
  exFoco?: number | null;
  alFeito?: Record<string, Record<string, boolean>>;
  /** cardio junto ao treino: quantas vezes a pessoa tocou em trocar (sem o campo, o cartão não aparece) */
  cardioOff?: number;
}

const LB = 2.20462;
/** carga da série para o campo (em lb quando o app está em lb) */
export function kgVal(r: SerieAtiva | undefined, u: UnidadePeso): string {
  if (!r || r.kg == null || r.kg === '') return '';
  if (r.u === u && r.uv != null) return r.uv;
  if (u !== 'lb') return String(r.kg);
  const v = parseFloat(String(r.kg).replace(',', '.'));
  return isFinite(v) ? String(Math.round(v * LB * 10) / 10).replace('.', ',') : '';
}

/* ----- técnicas avançadas (catálogo e seleção em tecnicas.ts) ----- */
export { tecPode };
/** técnica prescrita automaticamente para o espaço i do dia do treino (em andamento ou escolhido) */
export function tecPresc(c: CtxHist, A: TreinoAtivo | null | undefined, i: number, ex: Exercicio, sl: Espaco, diaK?: string): TecK {
  if (COMPAT.original) return tecPrescOriginal(c, A, i, ex, sl) as TecK;
  const dia = ((c.plano?.dias || []) as DiaPlano[]).find((d) => d.k === (A ? A.dia : diaK));
  return dia ? tecAuto(c, dia, i, ex, sl) : '';
}
/* regra anterior (só no modo de comparação com o original, ver compat.ts) */
function tecPrescOriginal(c: CtxHist, A: TreinoAtivo | null | undefined, i: number, ex: Exercicio, sl: Espaco): string {
  const dias = (c.plano?.dias || []) as DiaPlano[];
  const pode = !jovem(c) && !ISO.has(ex.id) && !['rf', 'eq', 'iso', 'ca'].includes(sl.pd) && !sl.pot && !cautela(c) && !['reduzido', 'recup'].includes(rdAj(c) ?? '');
  if (A && sl.bs && pode) { const dia = dias.find((d) => d.k === A.dia); if (dia && dia.slots[i + 1]) return sl.bs === 2 ? 'biset' : 'super'; }
  if (!A || !pode || sl.t !== 'A' || ['co', 'pa'].includes(sl.pd)) return '';
  const nv = nivelN(c), C = ciclo(c);
  if (nv <= 1 || C.leve || C.meso === 1 || C.sm === 4) return '';
  const dia = dias.find((d) => d.k === A.dia);
  if (!dia) return '';
  const ac = dia.slots.map((x, j) => (x.t === 'A' && !['co', 'pa', 'rf', 'eq', 'iso', 'ca'].includes(x.pd) && !x.pot ? j : -1)).filter((j) => j >= 0);
  const pos = ac.length - 1 - ac.indexOf(i);
  if (pos === 0) return ['bi', 'tr', 'el', 'cr', 'ex', 'fl', 'po'].includes(sl.pd) ? 'drop' : 'rp';
  if (pos === 1 && nv >= 3) return 'myo';
  return '';
}
/** técnica em uso: a prescrita, ou "séries normais" se a pessoa preferiu hoje (it.tec = '') */
export function tecDe(c: CtxHist, A: TreinoAtivo | null | undefined, i: number, ex: Exercicio, sl: Espaco, diaK?: string): TecK {
  const it = (A && A.itens[i]) || {};
  if (COMPAT.original) return (it.tec != null ? it.tec : tecPresc(c, A, i, ex, sl, diaK)) as TecK;
  const auto = tecPresc(c, A, i, ex, sl, diaK);
  if (it.tec != null && auto && !TECNICAS[auto].grupo) return (it.tec === auto || it.tec === '' ? it.tec : auto) as TecK;
  return auto;
}
/** unidade de carga de um exercício: a escolhida para ele, senão a unidade geral */
export const unEx = (c: { cfg: Record<string, unknown> }, id: string, u: UnidadePeso): UnidadePeso => {
  const m = c.cfg.unidEx as Record<string, string> | undefined;
  return m && (m[id] === 'kg' || m[id] === 'lb') ? (m[id] as UnidadePeso) : u;
};
/** minisséries da técnica, registradas depois da última série (índices s, s+1...) */
/** número e unidade na mesma linha ("10 kg", "75 s"), com espaço que não quebra */
const junto = (t: string): string => (COMPAT.original ? t : t.replace(/(\d) (?=(?:kg|lb|s|min|repetiç))/g, '$1\u00a0'));
function extrasHtml(tc: TecK, i: number, s: number, reg: SerieAtiva[], u: UnidadePeso, dPasso: string): string {
  if (!tc) return '';
  const E = TECNICAS[tc].extras;
  if (!E.length) return '';
  return `<div class="xsets" aria-label="Minisséries de ${esc(TECNICAS[tc].nome)}">${E.map((e, k) => { const j = s + k, r = reg[j] || {}; return `<div class="set comrir xset${r.ok ? ' on' : ''}"><span class="sn xl">${esc(e.lab)}</span>${e.mesmaCarga ? '<span class="xmc">mesma carga</span>' : `<label><input type="text" inputmode="decimal" value="${kgVal(r, u)}" placeholder="${u}" data-set="kg" data-x="1" data-u="${u}" data-i="${i}" data-j="${j}"${dPasso} aria-label="Carga ${esc(e.lab)}"><small>${u}</small></label>`}<label><input type="text" inputmode="numeric" value="${r.r ?? ''}" placeholder="reps" data-set="r" data-x="1" data-i="${i}" data-j="${j}" aria-label="Repetições ${esc(e.lab)}"><small>reps</small></label><button class="tk" data-act="set-ok" data-x="1" data-k="${k}" data-i="${i}" data-j="${j}" aria-pressed="${!!r.ok}" aria-label="Concluir ${esc(e.lab)}">${ico('ok')}</button></div>`; }).join('')}</div>`;
}
/** dor anotada em cada exercício (para quem tem limitação) */
export function dorHtml(A: TreinoAtivo, i: number): string {
  const v = (A.itens[i] || {}).dor as number | string | null | undefined;
  return `<div class="dor"><label>Dor neste exercício (0 a 10)<select data-dor="${i}"><option value="">—</option>${Array.from({ length: 11 }, (_, n) => `<option ${v === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${(v as number) > 5 ? `<p class="alert">Dor acima de 5: reduza a carga ou troque o exercício. Se não melhorar até amanhã, procure um profissional. <button class="btn ghost sm" data-act="trocar" data-i="${i}">Trocar</button></p>` : v != null && v !== '' ? '<span class="note">Dentro do aceitável. Confira se melhora até amanhã.</span>' : ''}</div>`;
}

/** passo dos botões − e + da carga, pelo equipamento, na unidade mostrada (barra e halteres: 2 kg; kettlebell: 4 kg;
 *  máquinas e polias: 5 kg; caneleira e o resto: 1 kg; em libras, os passos comuns de cada um) */
/** carga inicial do botão + quando ainda não há carga escrita nem sugerida: barra olímpica vazia (20 kg ou 45 lb) */
export function cargaInicial(ex: Exercicio, u: UnidadePeso): number {
  return ['b', 'h', 'k', 'm', 'a'].find((x) => (ex.eq || '').includes(x)) === 'b' ? (u === 'lb' ? 45 : 20) : 0;
}
export function passoCarga(ex: Exercicio, u: UnidadePeso): number {
  const e = ex.eq || '', k = ['b', 'h', 'k', 'm', 'a'].find((x) => e.includes(x));
  const P: Record<string, [number, number]> = { b: [2, 5], h: [2, 5], k: [4, 10], m: [5, 10], a: [1, 2.5] };
  const v: [number, number] = k ? P[k]! : [1, 2.5];
  return u === 'lb' ? v[1] : v[0];
}
/** nome curto da ficha para o seletor: sem o que vier entre parênteses */
const dia1 = (n: unknown) => String(n ?? '').replace(/\s*\(.*\)\s*$/, '');
const numTela = (n: number) => String(n).replace('.', ',');

/** Marcação da tela Treino (antes de começar ou com o treino em andamento). Devolve também o dia e o local usados. */
export function treinoHtml(c: CtxHist, o: OpcoesTreino): { html: string; dia: string | null; local: string | null } {
  if (!pronto(c)) return { html: vhead('treino', 'Treino') + cardMontarHtml(c), dia: null, local: null };
  const P = c.plano!, dias = P.dias as DiaPlano[], px = proximoDia(c)!, A = o.ativo || null;
  const dia0 = dias.find((d) => d.k === (A ? A.dia : o.dia)) || px;
  const EST = new Set(ciclo(c).leve ? [] : estagnados(c).map((x) => x.ex)), AJ = rdAj(c);
  const locais = (c.cfg.locais as string[] | undefined) || [];
  const loc = A ? A.local : (o.local || locais[0]!), exs = exsDoDia(c, dia0, loc), dia = diaNoLocal(c, dia0, loc, exs), C = ciclo(c), u = o.u;
  /* layout da prévia "Mistura" (ambiente de teste) com treino em andamento: cabeçalho próprio, sem sub-abas */
  const MX = !COMPAT.original && temaMistura() && !!A;
  let h = MX ? '' : !A && !COMPAT.original
    ? vhead('treino', 'Treinos', `${esc(String(P.nome))} · ${dias.length} treinos que se revezam`, `<a class="btn sec sm" href="#montar">${ico('troca')}Trocar ou criar</a>`)
    : vhead('treino', A ? `Treino ${dia.k} em andamento` : 'Treino', A ? `Começou às ${new Date(A.ini).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · ${esc(LOCAIS[loc]![0])}` : `${esc(String(P.nome))} · ${dias.length} treinos que se revezam`, '');
  const CD = o.cardioOff == null ? null : cardioDoTreino(c, dia, loc, o.cardioOff, A ? A.ini : undefined, !!A);
  const resumo = `${exs.filter(Boolean).length} exercícios · cerca de ${tempoDia(dia)} min · ${CD && CD.extra ? `+ ${CD.min} min de cardio · ` : ''}${AJ ? RD_AJ[AJ].t.toLowerCase() + ' pela prontidão · ' : ''}${cautela(c) ? 'intensidade leve por segurança: folga de ' + Math.max(3, dia.slots[0]!.rir ?? 0) + '+ repetições' : C.leve ? 'semana leve (1 série a menos)' : 'folga de ' + dia.slots[0]!.rir + ' repetições'} <button type="button" class="ibtn" data-act="folga-info" aria-label="O que é folga?">${ico('info')}</button>`;
  if (!A) {
    h += dorRespHtml(c, false) + dorVoltaHtml(c, false) + assimSugHtml(c, false);
    const L = Object.keys(LOCAIS).filter((k) => locais.includes(k) || k === 'viagem');
    h += `<div class="card tcomp"><div class="tc-top"><div class="segf tc-dias${COMPAT.original ? '' : ' tc-fichas'}" role="group" aria-label="Escolha o treino">${dias.map((d) => `<button aria-pressed="${d.k === dia.k}" data-act="dia" data-k="${d.k}" title="${d.k === px.k ? 'Próximo da sequência' : ''}">Treino ${d.k}${COMPAT.original ? '' : `<small>${esc(dia1(d.nome))}</small>`}${d.k === px.k ? '<i class="prox" aria-label="próximo"></i>' : ''}</button>`).join('')}</div>
      <label class="tc-loc">${ico('pin')}<span class="sr">Onde vai treinar hoje</span><select data-ch="local-hoje" aria-label="Onde vai treinar hoje">${L.map((k) => `<option value="${k}" ${k === loc ? 'selected' : ''}>${esc(LOCAIS[k]![0])}</option>`).join('')}</select></label></div>
      <div class="tc-sum"><div><h3${COMPAT.original ? '' : ' class="sr"'}>${esc(dia.nome)}</h3><p class="note">${resumo}</p></div><button class="btn" data-act="iniciar">${ico('play')}Iniciar treino</button></div>
      <div class="tc-pe"><p class="note tc-ger">${ico('timer')}Antes: 5 min de aquecimento leve.</p><button class="btn ghost sm" data-act="pdf">${ico('pdf')}Baixar ficha</button></div></div>`;
  } else if (!MX) h += `<div class="card dhead"><div><h3>${esc(dia.nome)}</h3><p class="note" style="margin:2px 0 0">${resumo}</p></div></div>`;
  const menos = C.leve || cautela(c) || AJ === 'reduzido' || AJ === 'recup';
  if (A) {
    const tot = dia.slots.reduce((t, sl, i) => t + (exs[i] ? (menos ? Math.max(1, sl.s - 1) : sl.s) : 0), 0), fe = A.itens.reduce((t, x) => t + ((x && x.ser) || []).filter((z) => z && z.ok).length, 0);
    if (MX) h += `<!--mxh-->${fe}/${tot}<!--/mxh-->`;
    else h += `<div class="tprog" role="progressbar" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${fe}" aria-label="Progresso do treino"><div><b>${fe} de ${tot} séries</b><span>${Math.round(fe / Math.max(1, tot) * 100)}%</span></div><div class="track"><i style="width:${Math.min(100, fe / Math.max(1, tot) * 100)}%"></i></div></div>`;
  }
  if (!A) h += cardLeveHtml(c);
  h += bannerRd(c) + notasEspHtml(c);
  h += alTreinoHtml(c, dia, 'aq', !!A, (o.alFeito || {})[dia.k + 'aq']);
  const nSer = (sl: Espaco) => (menos ? Math.max(1, sl.s - 1) : sl.s);
  const okN = (i: number) => ((A && (A.itens[i] || {}).ser) || []).filter((x, j) => x && x.ok && j < nSer(dia.slots[i]!)).length;
  const _fe = dia.slots.map((sl, i) => (!A || !exs[i] ? true : okN(i) >= nSer(sl)));
  const FOCO = A && !dia.circ ? (o.exFoco != null && _fe[o.exFoco] === false ? o.exFoco : _fe.indexOf(false)) : -1;
  const gF = FOCO >= 0 ? grupoDe(dia, FOCO) : null;
  if (MX) {
    const ord = dia.slots.map((_, i) => i).filter((i) => !!exs[i]), pos = FOCO >= 0 ? ord.indexOf(FOCO) + 1 : 0;
    const lista = sessaoNavegacaoHtml(ord.map((i) => ({
      indice: i, nome: exs[i]!.n,
      registros: ((A && A.itens[i]?.ser) || []).filter((z) => z?.ok).length,
      atual: i === FOCO,
    })));
    h = h.replace(/<!--mxh-->(\d+)\/(\d+)<!--\/mxh-->/, (_m, fe: string, tot: string) => {
      const pc = Math.min(100, (+fe / Math.max(1, +tot)) * 100);
      return `<div class="mt15-session-head"><div><p>Sessão em andamento</p><h1 id="h-treino">${esc(`Treino ${dia.k}`)}</h1><span class="mt15-session-name">${esc(dia.nome || '')}</span></div><div class="mt15-session-meta"><b>${fe}/${tot}</b><span>Séries registradas</span></div></div>`
        + `<div class="mx-ses-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${fe}" aria-label="${fe} de ${tot} séries"><i style="width:${pc.toFixed(1)}%"></i></div>`
        + (pos > 0 ? `<p class="mt15-current">Exercício ${pos} de ${ord.length}</p>` : '')
        + lista;
    });
  }
  const ehFoco = (i: number) => FOCO < 0 || i === FOCO || (!!gF && i >= gF.ini && i < gF.ini + gF.n);
  /* no grupo, o próximo exercício é o primeiro com menos séries feitas (A1 → A2 → A1...) */
  const proxGrupo = (g: { ini: number; n: number }) => { const L = Array.from({ length: g.n }, (_, k) => (exs[g.ini + k] ? okN(g.ini + k) : 99)), m = Math.min(...L); return g.ini + L.indexOf(m); };
  /* modo foco: depois da 1ª série, o aquecimento específico fica recolhido (toque para rever) */
  const aqRecolhe = (x: string, feito: boolean) => (!x || !feito || COMPAT.original ? x : `<details class="aqdob"><summary>${ico('timer')}${x.includes('<b>Preparação</b>') ? 'Preparação' : 'Aquecimento específico'}</summary>${x.replace(/<b>(Aquecimento específico|Preparação)<\/b>/, '')}</details>`);
  const PROX = MX ? dia.slots.findIndex((_, i) => !!exs[i] && _fe[i] === false && !ehFoco(i)) : -1;
  const cartao = (sl: Espaco, i: number): string => {
    const ex = exs[i];
    if (!ex) return `<div class="card exc"><p class="note">${baseLista(sl.pd, sl.lim).filter((x): x is Exercicio => !!x).every((x) => dorBloqueia(c, x)) ? `Exercícios de ${esc(PAD[sl.pd]![0].toLowerCase())} estão pausados por causa da dor que você registrou. Faça os exercícios de reforço do treino e reavalie a dor em Perfil.` : `Nenhum exercício de ${esc(PAD[sl.pd]![0].toLowerCase())} disponível neste local. Pule ou troque o local.`}</p></div>`;
    const ue = unEx(c, ex.id, u), g = grupoDe(dia, i), s = nSer(sl), sg = sugestao(c, ex, sl, ue, A ? A.data : null),
      rest = descansoApos(dia, i, sl.d + (AJ ? 30 : 0)), dd = rest.seg, reg: SerieAtiva[] = A ? (A.itens[i] || {}).ser || [] : [];
    const tc = tecDe(c, A, i, ex, sl, dia.k), auto = tecPresc(c, A, i, ex, sl, dia.k), tcSolo = tc && !TECNICAS[tc].grupo ? tc : '';
    const pir = tcSolo === 'piramide' ? alvoPiramide(s, sl.lo ?? Math.max(1, (sl.hi ?? 10) - 4), sl.hi ?? 10) : null;
    const _ft = !!A && okN(i) >= s, _mini = !!A && !_ft && !ehFoco(i), _fc = !!A && !_ft && !_mini;
    let corpo = '';
    if (A) {
      const iso = ehTempo(ex.id);
      /* modo foco: botões − e + pequenos dentro da carga da próxima série do exercício da vez (digitar continua valendo) */
      const jProx = Array.from({ length: s }, (_, j) => j).find((j) => !(reg[j] || {}).ok) ?? -1, stp = !COMPAT.original && _fc && !iso && jProx >= 0, ps = passoCarga(ex, ue);
      /* carga sugerida para cada série: a da série anterior deste exercício (é o mais comum repetir) ou a sugestão do app */
      const kgAnt = (j: number) => { for (let k = j - 1; k >= 0; k--) { const v = kgVal(reg[k], ue); if (v) return v; } return ''; };
      const phKg = (j: number) => (!COMPAT.original && kgAnt(j)) || (sg && sg.kg ? kgf(sg.kg, ue) : ue);
      const passoBtn = (j: number, d: number) => `<button type="button" class="kgb" data-act="kg-passo" data-i="${i}" data-j="${j}" data-d="${d}" aria-label="${d < 0 ? 'Diminuir' : 'Aumentar'} ${numTela(Math.abs(d))} ${ue} na série ${j + 1}">${d < 0 ? '−' : '+'}</button>`;
      /* passo dos botões − e + do teclado do treino (tecladoTreino.ts) */
      const dPasso = COMPAT.original || iso ? '' : ` data-passo="${ps}"${cargaInicial(ex, ue) ? ` data-ini="${cargaInicial(ex, ue)}"` : ''}`;
      /* coluna "anterior" (dez/2026, estilo Hevy): o que foi feito em cada série na última vez; o tema padrão esconde */
      const antS = COMPAT.original ? null : ultimo(c, ex.id, A.data);
      const antTxt = (j: number) => { const z = antS && antS.ser[j]; if (!z || z.r == null || z.r === '') return '—'; const kg = Number(String(z.kg ?? '').replace(',', '.')); return iso ? `${z.r} s` : kg > 0 ? `${kgf(kg, ue)} × ${z.r}` : `${z.r} reps`; };
      const antCel = (j: number) => (COMPAT.original ? '' : `<span class="ant" aria-label="Última vez na série ${j + 1}">${antTxt(j)}</span>`);
      corpo = `<div class="sets">${iso ? '' : `<div class="set comrir sethd">${COMPAT.original ? '<span></span>' : '<span class="snh">série</span><span class="ant">anterior</span>'}<span class="chd">carga<button type="button" class="unbtn" data-act="unid-ex" data-id="${ex.id}" data-u="${ue}" aria-label="Carga deste exercício em ${ue}. Toque para trocar para ${ue === 'lb' ? 'kg' : 'lb'}">${ue} ⇄</button></span><span>reps</span><span class="fhd">folga<button type="button" class="ibtn" data-act="folga-info" aria-label="O que é folga?">${ico('info')}</button></span>${COMPAT.original ? '<span></span>' : '<span class="fh">feita</span>'}</div>`}${Array.from({ length: s }, (_, j) => { const r = reg[j] || {}, ult = j === s - 1 && !!tcSolo && TECNICAS[tcSolo as Exclude<TecK, ''>].extras.length > 0; const ultOk = MX && !!r.ok && !(reg[j + 1] || {}).ok; return `<div class="set${r.ok ? ' on' : ''}${iso ? '' : ' comrir'}${ult ? ' tecult' : ''}${ultOk ? ' ultok' : ''}"><span class="sn">${j + 1}</span>${antCel(j)}${stp && j === jProx ? `<div class="kgcel" role="group" aria-label="Carga da série ${j + 1}">${passoBtn(j, -ps)}<label><input type="text" inputmode="decimal" placeholder="${phKg(j)}" value="${kgVal(r, ue)}" data-set="kg" data-u="${ue}" data-i="${i}" data-j="${j}"${dPasso} aria-label="Carga da série ${j + 1} em ${ue}"><small>${ue}</small></label>${passoBtn(j, ps)}</div>` : `<label><input type="text" inputmode="decimal" placeholder="${phKg(j)}" value="${kgVal(r, ue)}" data-set="kg" data-u="${ue}" data-i="${i}" data-j="${j}"${dPasso} aria-label="Carga da série ${j + 1} em ${ue}"><small>${ue}</small></label>`}<label><input type="text" inputmode="numeric" placeholder="${iso ? 'seg' : pir ? pir[j] : sl.hi}" value="${r.r ?? ''}" data-set="r" data-i="${i}" data-j="${j}" aria-label="${iso ? 'Segundos' : 'Repetições'} da série ${j + 1}"><small>${iso ? 'seg' : 'reps'}</small></label>${iso ? '' : `<label class="rirf">${MX ? '<span class="rirt">Quantas reps ainda faria?</span>' : ''}<select data-set="rir" data-i="${i}" data-j="${j}" aria-label="Folga da série ${j + 1}: repetições que ainda faria"><option value="">–</option>${[0, 1, 2, 3, 4].map((n) => `<option value="${n}" ${r.rir != null && r.rir !== '' && Number(r.rir) === n ? 'selected' : ''}>${n === 4 ? '4+' : n}</option>`).join('')}</select></label>`}<button class="tk" data-act="set-ok" data-i="${i}" data-j="${j}" aria-pressed="${!!r.ok}" aria-label="Concluir série ${j + 1}">${ico('ok')}</button></div>`; }).join('')}${extrasHtml(tcSolo as TecK, i, s, reg, ue, dPasso)}</div>`;
    }
    const agora = !!A && !!g && !_ft && proxGrupo(g) === i && ehFoco(i);
    const rot = g ? rotuloGrupo(g) : String(i + 1);
    const descTxt = rest.troca ? `troca ${dd} s` : (dd >= 120 ? nf(dd / 60, 1).replace(',0', '') + ' min' : dd + ' s');
    /* fora da sessão: uma linha por exercício (foto, nome e séries). Tocar abre a execução, o aquecimento e os detalhes */
    if (!A && !COMPAT.original) {
      return `<div class="card exc linha${g ? ' emgrupo' : ''}"${g ? ` data-g="${g.ini}"` : ''}><details class="exmais exd"><summary>${exThumb(ex)}<span class="exl-t"><b>${g ? `<span class="exl-g">${rot}</span> ` : ''}${esc(ex.n)}</b><span class="exl-m"><span>${s} × ${pir ? pir.join('-') : fmtR(ex, sl)}${ladosEx(ex.id) ? ' cada lado' : ''}</span><span>${esc(String(grupoEx(ex)))}</span></span>${limOk(c, ex) || sl.t === 'R' ? '' : '<span class="warn">⚠ pode forçar sua limitação: vá devagar ou troque</span>'}${sl.t === 'R' ? '<span class="pill ok">reforço</span>' : ''}${sl.pot ? '<span class="pill">potência</span>' : ''}${sl.mod && !sl.pot && !['motor', 'calis', 'cross'].includes(sl.st ?? '') ? '<span class="pill ok">modalidade</span>' : ''}</span></summary><div class="exl-d"><div class="exdemo">${animEx(ex.id, 'mini')}</div><p class="note">Descanso: ${descTxt}</p>${sg ? `<p class="sug sug1"><span>Última vez: ${esc(junto(sg.ult))}</span> ${esc(junto(sg.txt))}${EST.has(ex.id) ? ' <b>Carga parada há algumas semanas:</b> se continuar assim, troque por uma variação.' : ''}</p>` : ''}${ehBarra(ex) ? `<button class="btn sec sm" data-act="anilhas" data-id="${ex.id}" data-kg="${sg && sg.kg ? sg.kg : ''}">${ico('anilha')}Anilhas</button>` : ''}${assimHtml(c, ex, sl)}${g ? '' : metodoHtml(c, i, ex, sl, dia)}${aquecHtml(c, i, ex, sl, dia, sg, AJ, ue)}${passos7Html(ex.id)}<a class="btn sec sm exvid" href="${ytEx(ex.id)}" target="_blank" rel="noopener">${ico('video')}Ver vídeo no YouTube</a></div></details><button class="btn ghost sm exl-x" data-act="trocar" data-i="${i}" aria-label="Trocar ${esc(ex.n)}">${ico('troca')}</button>${tcSolo ? tecResumoHtml(tcSolo as TecK, i, false) : ''}${dorExecHtml(c, ex, sl)}</div>`;
    }
    return `<div class="card exc${_ft ? ' feito' : ''}${_mini ? ' mini' : ''}${A && !_ft && !_mini && FOCO >= 0 && (!g || agora) ? ' foco' : ''}${g ? ' emgrupo' : ''}${agora ? ' agora' : ''}${i === PROX ? ' aseguir' : ''}"${g ? ` data-g="${g.ini}"` : ''}><div class="exh"><span class="exn${g ? ' gl' : ''}">${_ft ? ico('ok') : rot}</span><div class="grow"${A ? ` data-act="ex-foco" data-i="${i}" role="button" tabindex="0" aria-label="Abrir ${esc(ex.n)}"` : ''}>${i === PROX ? '<span class="asg">A seguir</span>' : ''}<b>${esc(ex.n)}</b>${agora ? '<span class="agr">agora</span>' : ''}<div class="exm"><span class="pill">${esc(String(grupoEx(ex)))}</span><span>${s} × ${pir ? pir.join('-') : fmtR(ex, sl)}${ladosEx(ex.id) ? ' cada lado' : ''}</span>${limOk(c, ex) || sl.t === 'R' ? '' : '<span class="warn">⚠ pode forçar sua limitação: vá devagar ou troque</span>'}${sl.t === 'R' ? '<span class="pill ok">reforço</span>' : ''}${sl.pot ? '<span class="pill">potência</span>' : ''}${sl.mod && !sl.pot && !['motor', 'calis', 'cross'].includes(sl.st ?? '') ? '<span class="pill ok">modalidade</span>' : ''}<span>${ico('timer')}${descTxt}</span></div></div>
      <div class="exa"><button class="btn ghost sm" data-act="trocar" data-i="${i}" aria-label="Trocar ${esc(ex.n)}">${ico('troca')}<span class="hide-s">Trocar</span></button>${ehBarra(ex) ? `<button class="btn ghost sm" data-act="anilhas" data-id="${ex.id}" data-kg="${sg && sg.kg ? sg.kg : ''}" aria-label="Anilhas e aquecimento de ${esc(ex.n)}">${ico('anilha')}<span class="hide-s">Anilhas</span></button>` : ''}</div></div>
      ${_fc ? (COMPAT.original ? `<div class="exdemo exfoto">${animEx(ex.id, 'mini')}</div>` : `<button type="button" class="exdemo exfoto" data-act="ex-tela" data-id="${esc(ex.id)}" aria-label="Ver a demonstração de ${esc(ex.n)} em tela cheia">${animEx(ex.id, 'mini')}<span class="exfoto-zoom" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></span></button>`) : ''}${tcSolo && !_ft ? tecResumoHtml(tcSolo as TecK, i, !!A && tc !== auto) : !tc && auto && A && !TECNICAS[auto].grupo && !_ft ? `<p class="tecv">Séries normais hoje <button type="button" class="lnk" data-act="tec-auto" data-i="${i}">usar ${esc(TECNICAS[auto].nome)}</button></p>` : ''}${sg ? `<p class="sug sug1"><span>Última vez: ${esc(junto(sg.ult))}</span> ${esc(junto(sg.txt))}${EST.has(ex.id) ? ' <b>Carga parada há algumas semanas:</b> se continuar assim, troque por uma variação.' : ''}</p>` : ''}${dorExecHtml(c, ex, sl)}${A ? (g ? '' : metodoHtml(c, i, ex, sl, dia)) + aqRecolhe(aquecHtml(c, i, ex, sl, dia, sg, AJ, ue), okN(i) > 0) : ''}${corpo}<details class="exmais exd"><summary>${ico('info')}Como fazer, aquecimento e detalhes</summary>${_fc ? '' : `<div class="exdemo">${animEx(ex.id, 'mini')}</div>`}${assimHtml(c, ex, sl)}${A ? '' : (g ? '' : metodoHtml(c, i, ex, sl, dia)) + aquecHtml(c, i, ex, sl, dia, sg, AJ, ue)}${passos7Html(ex.id)}<a class="btn sec sm exvid" href="${ytEx(ex.id)}" target="_blank" rel="noopener">${ico('video')}Ver vídeo no YouTube</a></details>${A && c.cfg.lims ? dorHtml(A, i) : ''}</div>`;
  };
  /* cabeçalho do grupo (conjugado, bi-set, tri-set): ordem, rodadas e quando descansar */
  const cabGrupo = (i: number): string => {
    const g = grupoDe(dia, i)!, t = TECNICAS[g.tipo], ult = String.fromCharCode(64 + g.num) + g.n, sF = nSer(dia.slots[g.ini]!);
    const rod = A ? Math.min(...Array.from({ length: g.n }, (_, k) => (exs[g.ini + k] ? okN(g.ini + k) : sF))) : 0;
    const d = descansoApos(dia, g.ini + g.n - 1, dia.slots[g.ini + g.n - 1]!.d + (AJ ? 30 : 0)).seg;
    return `<div class="cjg-h"><div><b>${esc(t.nome)} ${g.num}</b><span>${Array.from({ length: g.n }, (_, k) => String.fromCharCode(64 + g.num) + (k + 1)).join(' → ')} · descanso ${d >= 120 ? nf(d / 60, 1).replace(',0', '') + ' min' : d + ' s'} depois do ${ult}</span></div>${A ? `<span class="cjg-r" aria-label="Rodadas concluídas">${Math.min(rod, sF)}/${sF}</span>` : ''}<button type="button" class="ibtn" data-act="tec-info" data-k="${g.tipo}" data-i="${i}" aria-label="Como fazer ${esc(t.nome)}">i</button></div>`;
  };
  /* modo foco: a foto do próximo exercício é baixada antes (ver depois de desenhar, em TelaTreino) */
  let proxImg = '';
  if (A && FOCO >= 0 && !COMPAT.original) {
    const fimF = gF ? gF.ini + gF.n : FOCO + 1, nx = dia.slots.findIndex((_, k) => k >= fimF && !!exs[k] && _fe[k] === false);
    if (nx >= 0) proxImg = imgsEx(exs[nx]!.id).join(' ');
  }
  h += '<div class="exl' + (A ? ' ativa' : '') + (MX ? ' mt15-session' : '') + '"' + (proxImg ? ` data-prox-img="${esc(proxImg)}"` : '') + '>' + dia.slots.map((sl, i) => {
    const cbH = dia.circ && dia.circ.nb && sl.cb != null && (i === 0 || dia.slots[i - 1]!.cb !== sl.cb) ? `<div class="cbloco"><b>Bloco ${blocoLetra(sl.cb)}</b><span>${dia.slots.filter((x) => x.cb === sl.cb).length} exercícios em sequência${dia.circ.motor ? '' : dia.circ.work ? ` · ${dia.circ.work} s em cada um, ${dia.circ.trans} s para trocar` : ''} · ${dia.circ.voltas} voltas · ${fmtDesc(dia.circ.entreVoltas)} entre voltas</span></div>` : '';
    const g = grupoDe(dia, i);
    const abre = g && g.pos === 0 ? `<div class="cjg" role="group" aria-label="${esc(TECNICAS[g.tipo].nome)} ${g.num}">${cabGrupo(i)}` : '', fecha = g && g.pos === g.n - 1 ? '</div>' : '';
    return cbH + abre + cartao(sl, i) + fecha;
  }).join('') + (CD ? cardioTreinoHtml(CD, !!A, !_fe.includes(false)) : '') + '</div>';
  h += alTreinoHtml(c, dia, 'pos', !!A, (o.alFeito || {})[dia.k + 'pos']);
  const fin = dia.fin as ({ min: number; tipo: string; cross?: boolean }) | undefined;
  if (dia.wod) h += wodHtml(c, dia.wod, loc, !!A && A.dia === dia.k, A ? A.wod : null);
  else if (fin && fin.cross) h += `<div class="card"><h3>Final: condicionamento de ${fin.min} min (AMRAP)</h3><p class="note">O máximo de voltas possível em ${fin.min} min, com técnica limpa: ${esc(circuitoEx(c, loc).join(' → '))}, ${nivelN(c) <= 1 ? '8' : '12'} repetições de cada (ou 30 s nos exercícios de tempo). Anote quantas voltas fez para tentar superar na próxima.</p></div>`;
  else if (fin && fin.tipo === 'circuito') h += `<div class="card"><h3>Final: ${fin.min} min de circuito</h3><p class="note">Faça em sequência, 40 segundos de esforço e 20 de descanso, e repita até fechar o tempo: ${esc(circuitoEx(c, loc, Math.max(0, (c.plano!.dias || []).findIndex((x) => x.k === dia.k))).join(' → '))}. Ritmo forte, mas com a técnica sempre limpa.</p></div>`;
  else if (fin && !CD) h += `<div class="card"><h3>Final: ${fin.min} min de cardio moderado</h3><p class="note">${esc(candidatos(c, 'ca', loc).slice(0, 3).map((x) => x.n).join(', ') || 'Caminhada rápida')}. Ritmo em que dá para conversar, mas não cantar.</p></div>`;
  if (!A) h += calHtml(c);
  if (A) h += `<div class="fimbar${MX ? ' mt15-dock' : ''}"><div id="timerBox" class="tbox" hidden></div><button class="btn sec" data-act="cancelar">Cancelar</button><button class="btn" data-act="concluir">${ico('ok')}Concluir treino</button></div>`;
  return { html: h + (A || !COMPAT.original ? '' : barraMontar(c)), dia: dia.k, local: loc };
}

/* ----- depois de desenhar (mesmas transformações do original) ----- */
/** cartão do treino em destaque: "Treino A" grande e os dias como botões curtos */
export function tcHero(el: Element): void {
  const c = el.querySelector('.card.tcomp');
  if (!c || c.classList.contains('tc-hero')) return;
  c.classList.add('tc-hero');
  if (!COMPAT.original) return; // as fichas já saem prontas em treinoHtml
  const bs = [...c.querySelectorAll<HTMLElement>('.tc-dias [data-act="dia"]')], on = bs.find((b) => b.getAttribute('aria-pressed') === 'true') || bs[0];
  bs.forEach((b) => { const k = b.dataset.k!, dot = b.querySelector('.prox'); b.textContent = k; if (dot) b.appendChild(dot); b.setAttribute('aria-label', 'Treino ' + k); b.setAttribute('data-i18n-off', ''); });
  const d = c.querySelector<HTMLElement>('.tc-dias');
  if (d && bs.length > 1) { const sp = c.ownerDocument.createElement('span'); sp.className = 'tc-tl'; sp.textContent = 'Trocar treino'; d.prepend(sp); } else if (d) d.style.display = 'none';
  const cab = c.querySelector('.tc-sum > div');
  if (cab && on) { const t = c.ownerDocument.createElement('h2'); t.className = 'tc-big'; t.textContent = 'Treino ' + on.dataset.k; cab.prepend(t); }
}
const DOBRA_SO = ['.cal', '.albloco'], CORTES = ['.cal'];
/** cartões recolhíveis da tela Treino (dobrarAuto com a regra "treino") */
export function dobrarTreino(v: Element): void {
  const cards = [...v.querySelectorAll<HTMLElement>('.card')].filter((c) => !c.parentElement!.closest('.card') && !c.closest('.wiz,dialog'));
  for (const c of cards) {
    if (c.dataset.dobraFeito) continue;
    c.dataset.dobraFeito = '1';
    let h = c.querySelector(':scope>.chead');
    if (!h) { const f = c.firstElementChild; if (f && /^H[23]$/.test(f.tagName)) { h = c.ownerDocument.createElement('div'); h.className = 'chead'; c.insertBefore(h, f); h.appendChild(f); } }
    if (!h || c.hasAttribute('data-dobra')) continue;
    if (DOBRA_SO.some((sel) => c.matches(sel))) c.setAttribute('data-dobra', '');
  }
}
/** cartões escondidos na tela Treino (cortarAuto com a regra "treino") */
export function cortarTreino(v: Element): void {
  for (const c of v.querySelectorAll<HTMLElement>('.card')) {
    if (c.parentElement!.closest('.card')) continue;
    if (CORTES.some((sel) => c.matches(sel))) { c.style.display = 'none'; c.setAttribute('data-cortado', ''); }
  }
}
/* cartões abertos: o estado vale enquanto o app estiver aberto (mesmo conjunto para todas as telas) */
const abertas = new Set<string>();
const titCard = (c: Element) => (c.querySelector(':scope>.chead h3') || {}).textContent || '';
/** botão de abrir/fechar dos cartões recolhíveis */
export function prepDobra(r: Element): void {
  (r.matches('.card[data-dobra]') ? [r] : [...r.querySelectorAll('.card[data-dobra]')]).forEach((c) => {
    const h = c.querySelector<HTMLElement>(':scope>.chead');
    if (!h || h.dataset.dobraOk) return;
    h.dataset.dobraOk = '1';
    const b = c.ownerDocument.createElement('button');
    b.type = 'button';
    b.className = 'btn ghost sm dobra-b';
    const set = () => { const o = c.classList.contains('aberta'); b.setAttribute('aria-expanded', String(o)); b.setAttribute('aria-label', titCard(c)); b.innerHTML = '<svg class="li" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'; };
    const cuid = (c as HTMLElement).dataset.cuid;
    if (!cuid && abertas.has(titCard(c))) c.classList.add('aberta');
    set();
    b.addEventListener('click', () => { c.classList.toggle('aberta'); if (cuid) { salvarCuidados(cuid, (c as HTMLElement).dataset.hoje || '', c.classList.contains('aberta')); set(); return; } const t = titCard(c); if (c.classList.contains('aberta')) abertas.add(t); else abertas.delete(t); set(); });
    h.addEventListener('click', (e) => { const t = e.target as Element; if (t.closest('button,a,input,select,label') && !t.closest('.dobra-b')) return; if (t.closest('.dobra-b')) return; b.click(); });
    h.appendChild(b);
  });
}
/** tudo o que o original faz depois de desenhar a tela Treino */
export function depoisTreino(el: Element): void {
  tcHero(el);
  dobrarTreino(el);
  cortarTreino(el);
  prepDobra(el);
  for (const alvo of el.querySelectorAll<HTMLElement>('.exh [role="button"][data-act="ex-foco"]')) {
    alvo.onkeydown = (ev) => {
      if (ev.target !== alvo || (ev.key !== 'Enter' && ev.key !== ' ')) return;
      ev.preventDefault(); alvo.click();
    };
  }
  trocarEmojis(el);
}

/** sessão gravada ao concluir o treino (concluirTreino do original): só as séries feitas, com a técnica e a dor */
export function montarSessao(c: CtxHist, A: TreinoAtivo, rpe: string, agora = Date.now()): Sessao & { id: string; dia: string; min: number } {
  const dia0 = ((c.plano?.dias || []) as DiaPlano[]).find((d) => d.k === A.dia)!, exs = exsDoDia(c, dia0, A.local), dia = diaNoLocal(c, dia0, A.local, exs);
  const num0 = (v: unknown) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
  const itens = dia.slots.map((sl, i) => ({
    ex: exs[i]?.id, pd: sl.pd,
    ser: ((A.itens[i] || {}).ser || []).filter((x) => x && x.ok).map((x) => ({ kg: num0(x.kg) || 0, r: num0(x.r) || (ehTempo(exs[i]?.id ?? '') ? 30 : sl.hi), ...(x.rir != null && x.rir !== '' && num0(x.rir) != null ? { rir: num0(x.rir) } : {}), ...(x.x ? { x: 1 } : {}), ...(x.x && x.lab ? { lab: String(x.lab) } : {}) })),
    ...(exs[i] && tecDe(c, A, i, exs[i]!, sl) ? { tec: tecDe(c, A, i, exs[i]!, sl) } : {}),
    ...((A.itens[i] || {}).dor != null ? { dor: A.itens[i]!.dor } : {}),
  })).filter((x) => x.ex && x.ser.length);
  const pz = (A.pausa as { tot?: number; em?: number | null } | undefined) || {}, pausado = (pz.tot || 0) + (pz.em ? agora - pz.em : 0);
  const min = Math.max(1, Math.round((agora - A.ini - pausado) / 6e4));
  return {
    id: A.data + '_' + A.dia + '_' + String(A.ini).slice(-5), data: A.data, dia: A.dia, nome: dia.nome, local: A.local, ini: A.ini, fim: agora, min: Math.min(min, 240), rpe: rpe || '', itens,
    ...(A.wod && A.wod.v != null && dia.wod && A.wod.fmt === dia.wod.fmt ? { wod: { fmt: A.wod.fmt, min: A.wod.min, v: A.wod.v } } : {}),
  } as unknown as Sessao & { id: string; dia: string; min: number }; // itens sem exercício já saíram no filtro
}
