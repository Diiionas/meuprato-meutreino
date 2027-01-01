/**
 * Diálogos de exercício do MeuTreino: "como fazer" (dlgComo, com a biomecânica: bioHtml) e trocar exercício
 * (dlgTrocar, swItem, swLista). Geram a mesma marcação (texto) do original.
 */
import { esc } from '../../shared/lib/format';
import { COMPAT } from './compat';
import { EQ, EX, EXL_IDS, ISO, LIMS, LOCAIS, PAD, PI } from './dados/biblioteca';
import { dicaEx, notaImg } from './dados/correcoes';
import { FICHA } from './dados/ficha';
import { ANIM_ALIAS, ANIMS, DEMOS, FIG, IMG, IMG_IA, IMG_REPDB, IMG_UNICA } from './dados/midia';
import { PI_NOME } from './dados/textos';
import { animEx, imgId } from './demonstracao';
import { dorBloqueia } from './dor';
import { candidatos, eqDe, limOk, temEq } from './escolha';
import { ico } from './icones';
import { infoEx, subsEx } from './info';
import { exsDoDia, type DiaPlano } from './nota';
import { grupoEx } from './progressao';
import type { CtxHist } from './sessoes';
import { ytEx } from './telaTreino';
import type { Exercicio } from './tipos';
import { semelhanca } from './troca';

export const eqNomes = (e: string): string => e.split('|').map((a) => a.split('+').map((c) => EQ[c]).join(' + ')).join(' ou ');
export const norm = (s: unknown): string => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/* ----- biomecânica básica do exercício ----- */
const MONO = new Set(['bi', 'tr', 'el', 'ex', 'fl', 'pa', 'cr', 'po']);
const PLANO: Record<string, string> = { ag: 'sagital', qd: 'sagital', un: 'sagital', fl: 'sagital', ex: 'sagital', bi: 'sagital', tr: 'sagital', pa: 'sagital', gl: 'sagital', ev: 'frontal e sagital', el: 'frontal', pv: 'frontal', eh: 'transversal', cr: 'transversal', ph: 'transversal e sagital', po: 'transversal', co: 'vários' };
function cadeia(x: Exercicio): string | null {
  if (/flexão|barra fixa|paralela|agacha|afundo|búlgaro|avanço|prancha|step|subida|levantamento terra|stiff|sentar|ponte|elevação de quadril|burpee|mergulho/i.test(x.n)) return 'fechada (mãos ou pés fixos no apoio)';
  if (/extensora|flexora|rosca|crucifixo|elevação lateral|tríceps|puxada|remada|supino|desenvolvimento|voador|pulldown/i.test(x.n)) return 'aberta (a mão ou o pé se move livre)';
  return null;
}
export function bioHtml(id: string): string {
  const x = EX[id];
  if (!x || ['ca', 'eq', 'iso'].includes(x.pd)) return '';
  const mono = MONO.has(x.pd), cd = cadeia(x);
  return `<details class="aedet"><summary><b>Biomecânica</b><small>tipo, plano e ordem no treino</small></summary><dl class="exficha"><dt>Tipo</dt><dd>${mono ? 'Monoarticular: move uma articulação; isola o músculo' : 'Multiarticular: move várias articulações; trabalha mais músculos e permite cargas maiores'}</dd><dt>Padrão</dt><dd>${esc((PAD[x.pd] || [''])[0])}</dd>${PLANO[x.pd] ? `<dt>Plano de movimento</dt><dd>${PLANO[x.pd]}</dd>` : ''}${cd ? `<dt>Cadeia cinética</dt><dd>${cd}</dd>` : ''}<dt>Ordem no treino</dt><dd>${mono ? 'Depois dos exercícios multiarticulares, quando o cansaço atrapalha menos.' : 'No começo do treino, com mais energia e técnica.'}</dd><dt>Força e velocidade</dt><dd>Quanto mais pesada a carga, mais devagar ela sobe. Tentar subir rápido (mesmo que a carga suba devagar) recruta mais fibras; para potência, use cargas leves a moderadas e máxima velocidade.</dd></dl></details>`;
}

const NIVEL = ['', 'Iniciante', 'Intermediário', 'Avançado'];
/** posição mantida parada (isometria ou alongamento estático); carregar peso andando e rolo têm movimento */
const MOVE_ISO = /fazendeiro|garcom|carregamento|liberacao|torcao_sentado|alcance_estrela/;
const segura = (id: string): boolean => !COMPAT.original && ISO.has(id) && !MOVE_ISO.test(id);
/** "como fazer" de um exercício */
export function dlgComoHtml(id: string): string {
  const x = EX[id]!, I = infoEx(id), an = ANIMS[id];
  return `<h3 id="dlgTit">${esc(x.n)}</h3><div class="exm" style="margin:6px 0 10px"><span class="pill">${esc(String(grupoEx(x)))}</span><span>${NIVEL[x.lv]}</span></div>
   ${I.img ? animEx(id) + (notaImg(id) && (!an || ANIM_ALIAS.has(id)) && !DEMOS[id] ? `<p class="note exparec"><b>Movimento parecido.</b> ${esc(notaImg(id))}</p>` : '') + (DEMOS[id] ? `<p class="note" style="margin:4px 0 12px">Animação ilustrativa do Flow Exercise Dataset (domínio público).</p>` : '') + (an && !DEMOS[id] ? `<p class="note" style="margin:4px 0 12px">Animação do MeuTreino${an.v === 'frente' ? (/Vista de cima/.test(JSON.stringify(an.k)) ? ', vista de cima' : ', vista de frente') : ', vista de lado'}. Em vermelho, o músculo trabalhado; braço e perna mais claros são os do lado de lá. A etapa aparece no canto.</p>` : FIG[id] && !IMG.has(id) ? `<p class="note" style="margin:4px 0 12px">Animação ilustrativa feita pelo MeuTreino: mostra o movimento de forma simplificada, visto ${({ ytw: 'de cima', puxada_toalha: 'de frente' } as Record<string, string>)[id] || 'de lado. Os braços e pernas mais claros são os do lado mais próximo de você'}.</p>` : DEMOS[id] ? '' : (IMG_REPDB.has(id) ? `<p class="note" style="margin:4px 0 12px">${IMG_UNICA.has(id) || segura(id) ? 'Posição a manter.' : 'Posição inicial e final, em repetição.'} Ilustração: Exercise data by <a href="https://repdb.co" target="_blank" rel="noopener nofollow">RepDB (repdb.co)</a>.</p>` : (IMG_IA.has(imgId(id)) ? (segura(id) ? '<p class="note" style="margin:4px 0 12px">Posição inicial e posição a manter. Ilustração do MeuTreino; em vermelho, os músculos mais trabalhados.</p>' : '<p class="note" style="margin:4px 0 12px">Posição inicial e final, em repetição. Ilustração do MeuTreino; em vermelho, os músculos mais trabalhados.</p>') : '<p class="note" style="margin:4px 0 12px">Posição inicial e final, em repetição. Fotos: free-exercise-db (domínio público).</p>'))) : '<p class="note exsem">Ainda sem demonstração em imagem para este exercício: siga o passo a passo e o vídeo.</p>'}<a class="btn sec exvid" href="${ytEx(id)}" target="_blank" rel="noopener">${ico('video')}Ver o exercício em vídeo no YouTube</a>
   <dl class="exficha"><dt>Músculo principal</dt><dd>${esc(I.prim)}</dd><dt>Músculos secundários</dt><dd>${esc(I.sec)}</dd><dt>Equipamento</dt><dd>${x.eq ? esc(eqNomes(x.eq)) : 'Só o peso do corpo'}</dd><dt>Padrão de movimento</dt><dd>${esc(PI_NOME[PI[id] ?? ''] || (PAD[x.pd] ? PAD[x.pd]![0] : '—'))}${FICHA[id]?.uni ? ' · unilateral' : ''}${FICHA[id]?.lados ? ' · dos dois lados' : ''}</dd><dt>Complexidade</dt><dd>${NIVEL[x.lv]}</dd><dt>Modalidades</dt><dd>${esc(I.mods.join(', ') || '—')}</dd></dl>${FICHA[id]?.len ? '<p class="note exlen"><b>Trabalha o músculo alongado.</b> Exercícios assim tendem a dar mais ganho de massa: priorize a parte de baixo do movimento, com controle.</p>' : ''}
   <h4>Posição inicial</h4><p>${esc(I.passos[0])}</p>
   <h4>Execução</h4><ol class="expassos">${I.passos.slice(1).map((t) => `<li>${esc(t)}</li>`).join('')}${FICHA[id]?.lados ? '<li>Faça todas as repetições com a polia de um lado, vire e repita com ela do outro lado. Os dois lados juntos contam como uma série.</li>' : ''}</ol>
   ${dicaEx(x) ? `<p class="note"><b>Dica:</b> ${esc(dicaEx(x))}</p>` : ''}
   <h4>Amplitude</h4><p>${esc(I.amp)}</p>
   <h4>Orientações técnicas</h4><ul>${I.ori.map((t) => `<li>${esc(t)}</li>`).join('')}${segura(id) ? '<li>Fique parado na posição, sem balançar, e respire devagar.</li>' : '<li>Ritmo: cerca de 1 segundo para subir e 2 para descer.</li>'}</ul>
   <h4>Erros comuns</h4><ul>${I.erros.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
   <h4>Cuidados</h4><p>${esc(I.cuid)}${(() => { const L = [...x.lim].map((ch) => LIMS.find((l) => l[0] === ch)).filter((l): l is readonly [string, string] => !!l); return L.length ? ` Atenção se tiver ${L.map((l) => l[1].toLowerCase()).join(', ')}.` : ''; })()} Se doer na articulação acima de 5 de 10, pare e troque.</p>
   ${bioHtml(id)}${I.subs.length ? `<h4>Substituições</h4><div class="chipsf">${I.subs.map((k) => EX[k]!).map((e) => `<button class="cf" data-act="como" data-id="${e.id}">${esc(e.n)}</button>`).join('')}</div>` : ''}
   <div class="dlgbtns"><a class="btn sec" href="${ytEx(id)}" target="_blank" rel="noopener">${ico('video')}Vídeos no YouTube</a><button class="btn" data-act="dlg-no">Fechar</button></div>`;
}

/* ----- trocar exercício: lista do mesmo padrão + busca por nome em todos os que dá para fazer no local ----- */
export interface Troca { i: number; L: Exercicio[]; out: Exercicio[]; loc: string; atual: Exercicio | null; q: string;
  /** os mais parecidos com o atual ficam no alto da lista, em um quadro próprio */
  perto?: number;
  /** exercícios que já estão no treino do dia */
  noDia?: ReadonlySet<string> }
function swItem(c: CtxHist, x: Exercicio, i: number, atual: Exercicio | null, tag?: string): string {
  return `<li><button class="sw-o" data-act="troca-ok" data-i="${i}" data-id="${x.id}" ${x.id === atual?.id ? 'aria-current="true"' : ''}><span class="sw-n"><b>${esc(x.n)}</b><small>${tag ? esc(tag) + ' · ' : ''}${x.eq ? esc(eqNomes(x.eq)) : 'Peso do corpo'}</small></span><span class="sw-q">${x.id === atual?.id ? 'atual' : '●'.repeat(x.lv)}</span><span class="sw-d ${limOk(c, x) ? 'eq' : 'up'}">${limOk(c, x) ? '' : 'evite: sua limitação'}</span></button></li>`;
}
export function swLista(c: CtxHist, SW: Troca): string {
  const { i, L, out, loc, atual } = SW, q = norm(SW.q);
  const tag = (x: Exercicio) => (x.id !== atual?.id && SW.noDia?.has(x.id) ? 'já está neste treino' : undefined), k = SW.perto || 0, sec = (t: string) => `<li class="sw-sec">${t}</li>`;
  if (!q) return `<ul class="sw-list">${k ? sec('Mais parecidos') : ''}${L.map((x, j) => (k && j === k ? sec('Outras opções') : '') + swItem(c, x, i, atual, tag(x))).join('')}</ul>${out.length ? `<p class="sw-l" style="margin-top:12px">Precisam de equipamento que não tem neste local: ${esc(out.slice(0, 6).map((x) => x.n).join(', '))}${out.length > 6 ? '…' : ''}</p>` : ''}`;
  const I = (globalThis as { I18N?: { lang?: string; t?(s: string): string } }).I18N;
  const ws = q.split(/\s+/).filter(Boolean), en = !!I && I.lang === 'en', ok = (x: Exercicio) => { const t = norm(x.n + ' ' + (en ? I!.t!(x.n) : '') + ' ' + (PAD[x.pd] || [''])[0] + ' ' + (grupoEx(x) || '')); return ws.every((w) => t.includes(w)); },
    da = new Set(L.map((x) => x.id)), eqs = eqDe(c, loc), todos = EXL_IDS.map((x) => EX[x]!).filter((x) => x && ok(x)),
    mesmo = L.filter(ok), outros = todos.filter((x) => !da.has(x.id) && temEq(x, eqs) && !dorBloqueia(c, x)).sort((a, b) => (Number(limOk(c, b)) - Number(limOk(c, a))) || (!COMPAT.original && atual ? semelhanca(c, atual, b) - semelhanca(c, atual, a) : 0) || a.n.localeCompare(b.n)), semEq = todos.filter((x) => !da.has(x.id) && !temEq(x, eqs));
  if (!mesmo.length && !outros.length) return `<p class="sw-vazio">Nenhum exercício encontrado para “${esc(SW.q.trim())}” neste local.</p>${semEq.length ? `<p class="sw-l">Precisam de equipamento que não tem aqui: ${esc(semEq.slice(0, 6).map((x) => x.n).join(', '))}${semEq.length > 6 ? '…' : ''}</p>` : ''}`;
  return `<ul class="sw-list">${mesmo.map((x) => swItem(c, x, i, atual, tag(x))).join('')}${outros.length ? `<li class="sw-sec">${mesmo.length ? 'Outros exercícios' : 'Exercícios de outros grupos'}</li>` : ''}${outros.slice(0, 40).map((x) => swItem(c, x, i, atual, grupoEx(x))).join('')}</ul>${semEq.length ? `<p class="sw-l" style="margin-top:12px">Precisam de equipamento que não tem neste local: ${esc(semEq.slice(0, 6).map((x) => x.n).join(', '))}${semEq.length > 6 ? '…' : ''}</p>` : ''}`;
}
/** prepara a troca do espaço i do dia (dlgTrocar): estado da busca e a marcação do diálogo */
export function dlgTrocar(c: CtxHist, dia: DiaPlano, i: number, loc: string): { SW: Troca; html: string } {
  const sl = dia.slots[i]!, exs = exsDoDia(c, dia, loc), atual = exs[i] ?? null;
  const L = (() => {
    const cs = candidatos(c, sl.pd, loc, false, sl.lim, true), sb = atual ? subsEx(atual.id) : [];
    cs.sort((a, b) => (sb.includes(a.id) ? sb.indexOf(a.id) : 99) - (sb.includes(b.id) ? sb.indexOf(b.id) : 99));
    /* os que pedem cuidado pela limitação marcada aparecem no fim, com aviso; os bloqueados por dor atual continuam fora */
    const cuid = candidatos(c, sl.pd, loc, true, sl.lim, true).filter((x) => !cs.includes(x) && !dorBloqueia(c, x));
    return [...cs, ...cuid];
  })(), out = EXL_IDS.map((x) => EX[x]!).filter((x) => x.pd === sl.pd && !L.includes(x));
  const SW: Troca = { i, L, out, loc, atual, q: '' };
  if (!COMPAT.original && atual) {
    /* ordem: o atual, os mais parecidos, os que já estão no treino e, no fim, os que pedem cuidado */
    const noDia = new Set(exs.flatMap((x) => (x && x.id !== atual.id ? [x.id] : []))), nota = new Map(L.map((x) => [x.id, x.id === atual.id ? Infinity : semelhanca(c, atual, x)]));
    const fila = (x: Exercicio) => (x.id === atual.id ? 0 : !limOk(c, x) ? 3 : noDia.has(x.id) ? 2 : 1);
    L.sort((a, b) => fila(a) - fila(b) || (nota.get(b.id)! - nota.get(a.id)! || 0) || a.n.localeCompare(b.n));
    const bons = L.filter((x) => fila(x) <= 1).length, temAtual = L[0]?.id === atual.id ? 1 : 0;
    SW.noDia = noDia;
    if (L.length > 7 + temAtual) SW.perto = Math.min(bons, 6 + temAtual);
  }
  const html = `<div class="sw-h"><div><b>Trocar ${esc(atual?.n || '')}</b><span>Opções de ${esc(PAD[sl.pd]![0].toLowerCase())} para ${esc(LOCAIS[loc]![0].toLowerCase())}</span></div><button class="btn ghost sm" data-act="dlg-no" aria-label="Fechar">✕</button></div><div class="sw-busca"><input type="search" id="swBusca" placeholder="Buscar exercício (ex.: búlgaro)" aria-label="Buscar exercício" autocomplete="off" enterkeyhint="search"></div><div id="swRes">${swLista(c, SW)}</div>`;
  return { SW, html };
}
