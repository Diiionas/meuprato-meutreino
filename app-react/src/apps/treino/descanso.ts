/**
 * Cronômetro de descanso do treino em andamento e tela ligada (iniciaTimer, tickTimer, fimDescanso e wlSync do original).
 * O som do fim do descanso é uma notificação, que chega com a tela apagada ou em outro app: veja avisoDescanso.ts.
 * Como no original, a caixa do cronômetro (#timerBox) é atualizada direto na página, sem redesenhar a tela.
 */
import { ico } from '../../domain/treino/icones';
import { agendarAviso, avisoJaAgendado, cancelarAviso } from './avisoDescanso';
import { atualizarTimerDom } from './timerDom';
import { esc } from '../../shared/lib/format';
import { trocarEmojis } from '../../shared/lib/emojisDom';

/** descanso em andamento: fim (ms), total (s), rótulo ("Descanso", "Troca para A2") e restante quando pausado */
interface Timer { fim: number; tot: number; rot: string; resta?: number }
/** pausa do treino inteiro: total pausado (ms) e início da pausa atual */
export interface PausaTreino { tot: number; em: number | null }
let timer: Timer | null = null, tInt: ReturnType<typeof setInterval> | undefined;
/** mensagem na tela (toast), fornecida pela tela */
let avisar: (t: string) => void = () => {};
let temAtivo = () => false;
/** treino em andamento: início e pausas (guardados junto com o treino, no aparelho) */
let sessao: () => { ini: number; pausa?: PausaTreino } | null = () => null;
let salvarPausa: (p: PausaTreino) => void = () => {};
let fimAviso: () => void = () => {};
export function configurarDescanso(o: { toast(t: string): void; ativo(): boolean; sessao?(): { ini: number; pausa?: PausaTreino } | null; salvarPausa?(p: PausaTreino): void; fimDescanso?(): void }): void {
  avisar = o.toast; temAtivo = o.ativo;
  if (o.sessao) sessao = o.sessao;
  if (o.salvarPausa) salvarPausa = o.salvarPausa;
  if (o.fimDescanso) fimAviso = o.fimDescanso;
  restaurar();
}
export const descansoAtivo = (): boolean => !!timer;

/** a notificação acompanha o cronômetro: agenda para o fim do descanso ou cancela se ele parou */
function sincronizarAviso(): void { if (timer && timer.resta == null) agendarAviso(timer.fim); else cancelarAviso(); }

/* ----- tempo do treino (com pausas) ----- */
const pausaDe = (): PausaTreino => (sessao() && sessao()!.pausa) || { tot: 0, em: null };
export const pausado = (): boolean => !!pausaDe().em;
/** tempo de treino decorrido (ms), sem as pausas */
export function decorrido(agora = Date.now()): number {
  const S = sessao();
  if (!S) return 0;
  const p = S.pausa || { tot: 0, em: null };
  return Math.max(0, agora - S.ini - p.tot - (p.em ? agora - p.em : 0));
}
const mmss = (ms: number) => { const t = Math.max(0, Math.round(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s).padStart(2, '0'); };

/* o descanso fica guardado no aparelho para sobreviver a recarregar a página ou o app ser fechado pelo sistema */
const LS_D = 'mt_descanso';
function guardar(): void { try { const S = sessao(); if (timer && S) localStorage.setItem(LS_D, JSON.stringify({ ...timer, ini: S.ini })); else localStorage.removeItem(LS_D); } catch { /* sem armazenamento */ } }
function restaurar(): void {
  if (timer) return;
  try {
    const x = JSON.parse(localStorage.getItem(LS_D) || 'null'), S = sessao();
    if (x && S && x.ini === S.ini && Number.isFinite(x.fim) && Number.isFinite(x.tot) && x.tot > 0 && (x.resta == null || (Number.isFinite(x.resta) && x.resta >= 0))) { timer = { fim: x.fim, tot: x.tot, rot: typeof x.rot === 'string' ? x.rot.slice(0, 100) : 'Descanso', ...(x.resta != null ? { resta: x.resta } : {}) }; if (timer.resta == null) avisoJaAgendado(timer.fim); clearInterval(tInt); tInt = setInterval(tickTimer, 500); }
  } catch { /* sem armazenamento */ }
}

/** Barra de tempo do treino (#timerBox): tempo total, descanso com barra de progresso e controles. */
export function barraHtml(agora = Date.now()): string {
  const S = sessao();
  if (!S) return '';
  const p = pausado(), tot = mmss(decorrido(agora));
  let desc = '';
  if (timer) {
    const r = timer.resta != null ? timer.resta : Math.max(0, timer.fim - agora), pct = Math.min(100, Math.max(0, 100 - (r / (timer.tot * 1000)) * 100));
    desc = `<div class="tb-desc"><div class="tb-track" role="progressbar" aria-label="${esc(timer.rot)}" aria-valuemin="0" aria-valuemax="${timer.tot}" aria-valuenow="${Math.min(timer.tot, Math.max(0, Math.round(timer.tot - r / 1000)))}"><i style="width:${pct.toFixed(1)}%"></i></div><div class="tb-linha"><button type="button" class="tb-b" data-act="timer-menos" aria-label="Diminuir 15 segundos">−15</button><div class="tb-dl"><b>${mmss(r)}</b><span>${esc(timer.rot)}</span></div><button type="button" class="tb-b" data-act="timer-mais" aria-label="Aumentar 15 segundos">+15</button><button type="button" class="tb-b tb-pular" data-act="timer-x">Pular</button></div></div>`;
  }
  return `<div class="tb-tot${p ? ' pz' : ''}"><span class="tb-rel">${ico('timer')}</span><b aria-label="Tempo de treino">${tot}</b>${p ? '<span class="tb-pz">pausado</span>' : ''}</div>${desc}<div class="tb-ctl"><button type="button" class="tb-b" data-act="treino-pausa" aria-pressed="${p}" aria-label="${p ? 'Retomar o treino' : 'Pausar o treino'}">${p ? '▶' : '❚❚'}</button></div>`;
}
export function tickTimer(): void {
  const b = document.getElementById('timerBox');
  const S = sessao();
  if (!S) { if (b) b.hidden = true; if (!timer) clearInterval(tInt); return; }
  if (timer && timer.resta == null) {
    const r = Math.ceil((timer.fim - Date.now()) / 1000);
    if (r <= 0) { timer = null; guardar(); try { navigator.vibrate?.([200, 100, 200]); } catch { /* sem vibração */ } avisar('Descanso terminado.'); fimAviso(); }
  }
  if (b) {
    b.hidden = false;
    b.classList.toggle('desc', !!timer);
    const agora = Date.now(), r = timer ? timer.resta ?? Math.max(0, timer.fim - agora) : 0;
    const chave = JSON.stringify([timer?.rot ?? null, timer?.tot ?? null, pausado()]);
    atualizarTimerDom(b, chave, () => barraHtml(agora), {
      total: mmss(decorrido(agora)),
      ...(timer ? { descanso: mmss(r), progresso: Math.min(100, Math.max(0, 100 - r / (timer.tot * 1000) * 100)), segundos: Math.min(timer.tot, Math.max(0, Math.round(timer.tot - r / 1000))) } : {}),
    }, trocarEmojis);
  }
  // tempo total no cabeçalho do layout "Mistura" (ambiente de teste)
  const tt = document.getElementById('mxTempo');
  if (tt) tt.textContent = mmss(decorrido());
}
/** liga o relógio da barra (o treino começa a contar sozinho) */
export function ligarRelogio(): void { clearInterval(tInt); tInt = setInterval(tickTimer, 500); tickTimer(); }
export function iniciaTimer(seg: number, rot = 'Descanso'): void {
  if (pausado()) retomar();
  timer = { fim: Date.now() + seg * 1000, tot: seg, rot };
  guardar();
  sincronizarAviso();
  ligarRelogio();
}
/** ±segundos no descanso em andamento (nunca abaixo de 0; o total da barra acompanha) */
export function ajustarDescanso(delta: number): void {
  if (!timer) return;
  if (timer.resta != null) timer.resta = Math.max(0, timer.resta + delta * 1000);
  else timer.fim = Math.max(Date.now(), timer.fim + delta * 1000);
  timer.tot = Math.max(5, timer.tot + delta);
  guardar();
  sincronizarAviso();
  tickTimer();
}
export function pularDescanso(): void { timer = null; guardar(); sincronizarAviso(); tickTimer(); }
/** pausa o treino inteiro (o tempo total e o descanso param) */
export function pausar(): void {
  const S = sessao();
  if (!S || pausado()) return;
  const agora = Date.now();
  salvarPausa({ tot: pausaDe().tot, em: agora });
  if (timer && timer.resta == null) { timer.resta = Math.max(0, timer.fim - agora); sincronizarAviso(); }
  guardar();
  tickTimer();
}
export function retomar(): void {
  const S = sessao(), p = pausaDe();
  if (!S || !p.em) return;
  const agora = Date.now();
  salvarPausa({ tot: p.tot + (agora - p.em), em: null });
  if (timer && timer.resta != null) { timer.fim = agora + timer.resta; delete timer.resta; sincronizarAviso(); }
  guardar();
  tickTimer();
}
/** o treino terminou ou foi cancelado */
export function encerrarRelogio(): void { timer = null; guardar(); sincronizarAviso(); clearInterval(tInt); tickTimer(); }
/** só para testes */
export const _estadoDescanso = (): Timer | null => (timer ? { ...timer } : null);

/* mantém a tela ligada enquanto há treino em andamento ou descanso contando */
let WL: WakeLockSentinel | null = null;
async function wlSync(): Promise<void> {
  const quer = !!(temAtivo() || timer) && document.visibilityState === 'visible' && 'wakeLock' in navigator;
  try {
    if (quer && !WL) { WL = await navigator.wakeLock.request('screen'); WL.addEventListener('release', () => { WL = null; }); }
    else if (!quer && WL) { const w = WL; WL = null; await w.release(); }
  } catch { WL = null; }
}
let ligado = false;
/** ouvintes globais do original: manter a tela ligada */
export function ligarDescanso(): void {
  if (ligado) return;
  ligado = true;
  setInterval(() => void wlSync(), 4000);
  document.addEventListener('visibilitychange', () => { void wlSync(); if (document.visibilityState === 'visible') tickTimer(); });
  addEventListener('pointerdown', () => setTimeout(() => void wlSync(), 300), { passive: true });
}
