/**
 * Tela Treino antes de começar (renderTreino do original com S.ativo vazio): gera a mesma marcação (texto) do original,
 * e as transformações feitas depois de desenhar (tcHero, dobrarAuto, cortarAuto e os cartões recolhíveis).
 * A execução do treino (S.ativo) entra numa etapa própria.
 */
import { br, esc, nf } from '../../shared/lib/format';
import { trocarEmojis } from '../../shared/lib/emojisDom';
import type { UnidadePeso } from '../../shared/lib/unidades';
import { alTreinoHtml } from './alongamentos';
import { assimSugHtml, barraMontar, bannerRd, calHtml, dorRespHtml, dorVoltaHtml, vhead, wodHtml } from './blocos';
import { EX, LOCAIS, PAD, PAD_G } from './dados/biblioteca';
import { FICHA } from './dados/ficha';
import { animEx } from './demonstracao';
import { aquecHtml, blocoLetra, dorExecHtml, metodoHtml } from './detalhes';
import { cirRecente, dorBloqueia, dores } from './dor';
import { baseLista, candidatos, limOk } from './escolha';
import { ico } from './icones';
import { passos7Html } from './info';
import { circuitoEx, tempoDia } from './montagem';
import { exsDoDia, type DiaPlano, type Espaco } from './nota';
import { idoso, jovem, temEsp } from './perfil';
import { ciclo, nivelN } from './prescricao';
import { ehBarra, fmtDesc, fmtR, grupoEx, ladosEx, RD_AJ, rdAj, sugestao } from './progressao';
import { assimMedida, cautela, estagnados, pedeLeve, pronto, proximoDia, type CtxHist } from './sessoes';
import type { Exercicio } from './tipos';

/* ----- cartões compartilhados com o Início (versão em texto, como no original) ----- */
export function cardMontarHtml(c: CtxHist): string {
  const temCad = ['sexo', 'idade', 'peso', 'objetivo'].every((k) => c.cad[k]);
  return `<div class="card hero"><svg class="deco" viewBox="0 0 200 200" fill="none" stroke="#fff" stroke-width="10"><path d="M50 60v80M150 60v80M25 80v40M175 80v40M50 100h100"/></svg><h2>Vamos montar seu treino</h2><p>${temCad ? 'Já trouxemos seus dados do MeuPrato. Faltam só algumas perguntas sobre sua rotina de treino.' : 'Responda 3 etapas rápidas: você, sua rotina e sua saúde. Leva uns 2 minutos.'}</p><a class="btn" href="#perfil" data-act="ir-wiz" style="margin-top:10px">Começar agora</a></div>`;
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
  return L.length ? `<div class="card esp"><div class="chead"><h3>Cuidados no seu treino</h3></div><p class="esp-prof"><b>Procure um profissional.</b> <span>Seu treino é uma sugestão montada com as recomendações mais seguras para o seu caso, mas não substitui o acompanhamento de um profissional de Educação Física e do seu médico. Mostre este treino a eles antes de começar e sempre que tiver dúvidas.</span></p><ul>${L.map((x) => `<li>${x}</li>`).join('')}</ul></div>` : '';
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

export interface OpcoesTreino {
  /** treino escolhido (S.dia) e local de hoje (S.local) */
  dia?: string | null;
  local?: string | null;
  u: UnidadePeso;
}

/** Marcação da tela Treino antes de começar. Devolve também o dia e o local usados. */
export function treinoHtml(c: CtxHist, o: OpcoesTreino): { html: string; dia: string | null; local: string | null } {
  if (!pronto(c)) return { html: vhead('treino', 'Treino') + cardMontarHtml(c), dia: null, local: null };
  const P = c.plano!, dias = P.dias as DiaPlano[], px = proximoDia(c)!;
  const dia = dias.find((d) => d.k === o.dia) || px;
  const EST = new Set(ciclo(c).leve ? [] : estagnados(c).map((x) => x.ex)), AJ = rdAj(c);
  const locais = (c.cfg.locais as string[] | undefined) || [];
  const loc = o.local || locais[0]!, exs = exsDoDia(c, dia, loc), C = ciclo(c), u = o.u;
  let h = vhead('treino', 'Treino', `${esc(String(P.nome))} · ${dias.length} treinos que se revezam`, '');
  const resumo = `${exs.filter(Boolean).length} exercícios · cerca de ${tempoDia(dia)} min · ${AJ ? RD_AJ[AJ].t.toLowerCase() + ' pela prontidão · ' : ''}${cautela(c) ? 'intensidade leve por segurança: folga de ' + Math.max(3, dia.slots[0]!.rir ?? 0) + '+ repetições' : C.leve ? 'semana leve (1 série a menos)' : 'folga de ' + dia.slots[0]!.rir + ' repetições'} <button type="button" class="ibtn" data-act="folga-info" aria-label="O que é folga?">${ico('info')}</button>`;
  h += dorRespHtml(c, false) + dorVoltaHtml(c, false) + assimSugHtml(c, false);
  const L = Object.keys(LOCAIS).filter((k) => locais.includes(k) || k === 'viagem');
  h += `<div class="card tcomp"><div class="tc-top"><div class="segf tc-dias" role="group" aria-label="Escolha o treino">${dias.map((d) => `<button aria-pressed="${d.k === dia.k}" data-act="dia" data-k="${d.k}" title="${d.k === px.k ? 'Próximo da sequência' : ''}">Treino ${d.k}${d.k === px.k ? '<i class="prox" aria-label="próximo"></i>' : ''}</button>`).join('')}</div>
      <label class="tc-loc">${ico('pin')}<span class="sr">Onde vai treinar hoje</span><select data-ch="local-hoje" aria-label="Onde vai treinar hoje">${L.map((k) => `<option value="${k}" ${k === loc ? 'selected' : ''}>${esc(LOCAIS[k]![0])}</option>`).join('')}</select></label></div>
      <div class="tc-sum"><div><h3>${esc(dia.nome)}</h3><p class="note">${resumo}</p></div><button class="btn" data-act="iniciar">${ico('play')}Iniciar treino</button></div>
      <div class="tc-pe"><p class="note tc-ger">${ico('timer')}Antes: 5 min de aquecimento leve.</p><button class="btn ghost sm" data-act="pdf">${ico('pdf')}Baixar ficha</button></div></div>`;
  h += cardLeveHtml(c);
  h += bannerRd(c) + notasEspHtml(c);
  h += alTreinoHtml(c, dia, 'aq', false);
  h += '<div class="exl">' + dia.slots.map((sl, i) => {
    const ex = exs[i];
    const cbH = dia.circ && dia.circ.nb && sl.cb != null && (i === 0 || dia.slots[i - 1]!.cb !== sl.cb) ? `<div class="cbloco"><b>Bloco ${blocoLetra(sl.cb)}</b><span>${dia.slots.filter((x) => x.cb === sl.cb).length} exercícios em sequência${dia.circ.motor ? '' : dia.circ.work ? ` · ${dia.circ.work} s em cada um, ${dia.circ.trans} s para trocar` : ''} · ${dia.circ.voltas} voltas · ${fmtDesc(dia.circ.entreVoltas)} entre voltas</span></div>` : '';
    return cbH + (() => {
      if (!ex) return `<div class="card exc"><p class="note">${baseLista(sl.pd, sl.lim).filter((x): x is Exercicio => !!x).every((x) => dorBloqueia(c, x)) ? `Exercícios de ${esc(PAD[sl.pd]![0].toLowerCase())} estão pausados por causa da dor que você registrou. Faça os exercícios de reforço do treino e reavalie a dor em Perfil.` : `Nenhum exercício de ${esc(PAD[sl.pd]![0].toLowerCase())} disponível neste local. Pule ou troque o local.`}</p></div>`;
      const s = (C.leve || cautela(c) || AJ === 'reduzido' || AJ === 'recup') ? Math.max(1, sl.s - 1) : sl.s, sg = sugestao(c, ex, sl, u),
        dd = sl.bs && dia.slots[i + 1] ? (sl.bs === 2 ? 15 : 30) : sl.d + (AJ ? 30 : 0);
      return `<div class="card exc"><div class="exh"><span class="exn">${i + 1}</span><div class="grow"><b>${esc(ex.n)}</b><div class="exm"><span class="pill">${esc(String(grupoEx(ex)))}</span><span>${s} × ${fmtR(ex, sl)}${ladosEx(ex.id) ? ' cada lado' : ''}</span>${limOk(c, ex) || sl.t === 'R' ? '' : '<span class="warn">⚠ pode forçar sua limitação: vá devagar ou troque</span>'}${sl.t === 'R' ? '<span class="pill ok">reforço</span>' : ''}${sl.pot ? '<span class="pill">potência</span>' : ''}${sl.bs && dia.slots[i + 1] ? `<span class="pill">${sl.bs === 2 ? 'bi-set' : 'conjugado'} · 1º</span>` : ''}${i > 0 && dia.slots[i - 1]!.bs ? `<span class="pill">${dia.slots[i - 1]!.bs === 2 ? 'bi-set' : 'conjugado'} · 2º</span>` : ''}${sl.mod && !sl.pot && !['motor', 'calis', 'cross'].includes(sl.st ?? '') ? '<span class="pill ok">modalidade</span>' : ''}<span>${ico('timer')}${dd >= 120 ? nf(dd / 60, 1).replace(',0', '') + ' min' : dd + ' s'}</span></div></div>
      <div class="exa"><button class="btn ghost sm" data-act="trocar" data-i="${i}" aria-label="Trocar ${esc(ex.n)}">${ico('troca')}<span class="hide-s">Trocar</span></button>${ehBarra(ex) ? `<button class="btn ghost sm" data-act="anilhas" data-id="${ex.id}" data-kg="${sg && sg.kg ? sg.kg : ''}" aria-label="Anilhas e aquecimento de ${esc(ex.n)}">${ico('anilha')}<span class="hide-s">Anilhas</span></button>` : ''}</div></div>
      ${sg ? `<p class="sug sug1"><span>Última vez: ${esc(sg.ult)}</span> ${esc(sg.txt)}${EST.has(ex.id) ? ' <b>Carga parada há algumas semanas:</b> se continuar assim, troque por uma variação.' : ''}</p>` : ''}${dorExecHtml(c, ex, sl)}<details class="exmais exd"><summary>${ico('info')}Como fazer, aquecimento e detalhes</summary><div class="exdemo">${animEx(ex.id, 'mini')}</div>${assimHtml(c, ex, sl)}${metodoHtml(c, i, ex, sl, dia) + aquecHtml(c, i, ex, sl, dia, sg, AJ, u)}${passos7Html(ex.id)}<a class="btn sec sm exvid" href="${ytEx(ex.id)}" target="_blank" rel="noopener">${ico('video')}Ver vídeo no YouTube</a></details></div>`;
    })();
  }).join('') + '</div>';
  h += alTreinoHtml(c, dia, 'pos', false);
  const fin = dia.fin as ({ min: number; tipo: string; cross?: boolean }) | undefined;
  if (dia.wod) h += wodHtml(c, dia.wod, loc, false);
  else if (fin && fin.cross) h += `<div class="card"><h3>Final: condicionamento de ${fin.min} min (AMRAP)</h3><p class="note">O máximo de voltas possível em ${fin.min} min, com técnica limpa: ${esc(circuitoEx(c, loc).join(' → '))}, ${nivelN(c) <= 1 ? '8' : '12'} repetições de cada (ou 30 s nos exercícios de tempo). Anote quantas voltas fez para tentar superar na próxima.</p></div>`;
  else if (fin && fin.tipo === 'circuito') h += `<div class="card"><h3>Final: ${fin.min} min de circuito</h3><p class="note">Faça em sequência, 40 segundos de esforço e 20 de descanso, e repita até fechar o tempo: ${esc(circuitoEx(c, loc).join(' → '))}. Ritmo forte, mas com a técnica sempre limpa.</p></div>`;
  else if (fin) h += `<div class="card"><h3>Final: ${fin.min} min de cardio moderado</h3><p class="note">${esc(candidatos(c, 'ca', loc).slice(0, 3).map((x) => x.n).join(', ') || 'Caminhada rápida')}. Ritmo em que dá para conversar, mas não cantar.</p></div>`;
  h += calHtml(c);
  return { html: h + barraMontar(c), dia: dia.k, local: loc };
}

/* ----- depois de desenhar (mesmas transformações do original) ----- */
/** cartão do treino em destaque: "Treino A" grande e os dias como botões curtos */
export function tcHero(el: Element): void {
  const c = el.querySelector('.card.tcomp');
  if (!c || c.classList.contains('tc-hero')) return;
  c.classList.add('tc-hero');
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
    if (abertas.has(titCard(c))) c.classList.add('aberta');
    set();
    b.addEventListener('click', () => { c.classList.toggle('aberta'); const t = titCard(c); if (c.classList.contains('aberta')) abertas.add(t); else abertas.delete(t); set(); });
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
  trocarEmojis(el);
}
