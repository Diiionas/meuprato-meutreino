/**
 * Cronômetro de descanso do treino em andamento, apito e tela ligada (iniciaTimer, tickTimer, agendarApito, apito,
 * fimDescanso, botaoSom, audioOn e wlSync do original). Os navegadores só liberam áudio depois de um toque do
 * usuário: o contexto é criado e "destravado" num toque durante o treino e reaproveitado. O apito é sintetizado, sem
 * arquivo para baixar, e funciona offline. Ele toca junto com a música de outros apps (veja usarSessao). Como no original, a caixa do cronômetro (#timerBox) é atualizada direto na página,
 * sem redesenhar a tela.
 */
import { ico } from '../../domain/treino/icones';
import { atualizarTimerDom } from './timerDom';
import { esc } from '../../shared/lib/format';
import { trocarEmojis } from '../../shared/lib/emojisDom';

/** descanso em andamento: fim (ms), total (s), rótulo ("Descanso", "Troca para A2") e restante quando pausado */
interface Timer { fim: number; tot: number; rot: string; resta?: number }
/** pausa do treino inteiro: total pausado (ms) e início da pausa atual */
export interface PausaTreino { tot: number; em: number | null }
/** volume do apito (S.cfg.somVol); desligado é S.cfg.som === false */
export type VolumeApito = 'alto' | 'normal' | 'baixo';
const GANHO: Record<VolumeApito, number> = { alto: 0.9, normal: 0.45, baixo: 0.15 };
export const volumeApito = (v: unknown): VolumeApito => (v === 'alto' || v === 'baixo' ? v : 'normal');
let timer: Timer | null = null, tInt: ReturnType<typeof setInterval> | undefined, apTO: ReturnType<typeof setTimeout> | undefined, apUlt = 0;
let AC: AudioContext | null = null;
/** apito ligado (S.cfg.som !== false) e o aviso de fim (toast), fornecidos pela tela */
let somLigado = () => true;
let volume: () => VolumeApito = () => 'normal';
/** apito com a tela bloqueada (S.cfg.somBloq): o descanso vira uma faixa de áudio que termina no apito */
let bloqLigado = () => false;
let avisar: (t: string) => void = () => {};
let temAtivo = () => false;
/** treino em andamento: início e pausas (guardados junto com o treino, no aparelho) */
let sessao: () => { ini: number; pausa?: PausaTreino } | null = () => null;
let salvarPausa: (p: PausaTreino) => void = () => {};
let fimAviso: () => void = () => {};
export function configurarDescanso(o: { som(): boolean; volume?(): VolumeApito; bloq?(): boolean; toast(t: string): void; ativo(): boolean; sessao?(): { ini: number; pausa?: PausaTreino } | null; salvarPausa?(p: PausaTreino): void; fimDescanso?(): void }): void {
  somLigado = o.som; avisar = o.toast; temAtivo = o.ativo;
  if (o.volume) volume = o.volume;
  if (o.bloq) bloqLigado = o.bloq;
  if (o.sessao) sessao = o.sessao;
  if (o.salvarPausa) salvarPausa = o.salvarPausa;
  if (o.fimDescanso) fimAviso = o.fimDescanso;
  restaurar();
}
export const descansoAtivo = (): boolean => !!timer;

function wav(n: number, sr: number, amostra?: (i: number) => number): string {
  const b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o: number, t: string) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  if (amostra) for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, amostra(i), true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
/** notas do apito: início (s), duração (s) e frequência (Hz) */
const NOTAS = [[0, 0.18, 2000], [0.28, 0.18, 2000], [0.56, 0.42, 2500]] as const;
/**
 * Diz ao iPhone como o som do app convive com o dos outros. 'ambient' toca junto com a música e respeita o modo
 * silencioso; 'playback' para a música (só na faixa da tela bloqueada). Sem essa API (iOS antigo, Android), o Web Audio
 * já se mistura. Por isso o apito comum nunca usa <audio>, que o iPhone trata como um tocador de música.
 */
function usarSessao(type: 'ambient' | 'playback'): void {
  try { const n = navigator as Navigator & { audioSession?: { type: string } }; if (n.audioSession && n.audioSession.type !== type) n.audioSession.type = type; } catch { /* sem sessão de áudio */ }
}
/** libera o som do apito; só mexe no áudio durante um treino e com o apito ligado, nunca ao abrir o app */
function audioOn(forcar = false): void {
  if (!forcar && (!somLigado() || !(timer || temAtivo()))) return;
  if (!abFim) usarSessao('ambient');
  try {
    if (!AC || AC.state === 'closed') { const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return; AC = new C(); }
    // no iPhone, uma ligação ou a tela bloqueada deixam o áudio "interrupted"
    if (AC.state !== 'running') AC.resume().catch(() => { /* espera o próximo toque */ });
  } catch { /* sem áudio */ }
}
function tocarNotas(ac: AudioContext): void {
  const t = ac.currentTime + 0.03, v = GANHO[volume()];
  NOTAS.forEach(([o, d, f]) => {
    const os = ac.createOscillator(), g = ac.createGain();
    os.type = 'triangle'; os.frequency.setValueAtTime(f, t + o);
    g.gain.setValueAtTime(0.0001, t + o); g.gain.exponentialRampToValueAtTime(v, t + o + 0.015); g.gain.setValueAtTime(v, t + o + d - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + o + d);
    os.connect(g); g.connect(ac.destination); os.start(t + o); os.stop(t + o + d + 0.02);
  });
}
/** toca o apito por cima da música */
export function apito(forcar = false): void {
  if (!somLigado() && !forcar) return;
  audioOn(forcar);
  const ac = AC, pedido = Date.now();
  if (!ac) return;
  try {
    if (ac.state === 'running') tocarNotas(ac);
    // áudio ainda acordando: toca se liberar logo; atrasado, o apito só confundiria
    else ac.resume().then(() => { if (Date.now() - pedido < 2000) tocarNotas(ac); }).catch(() => { /* sem áudio: fica o aviso na tela */ });
  } catch { /* sem áudio */ }
}
/* ----- apito com a tela bloqueada (dez/2026) -----
   Com a tela bloqueada, o celular congela os relógios da página e o apito comum não toca. Um áudio que já está tocando
   continua: então, ao começar o descanso (sempre num toque, o que libera o áudio), o app toca uma faixa de silêncio do
   tamanho do descanso que termina no apito. Pular, pausar ou mudar o tempo refaz ou para a faixa. Efeito colateral:
   como qualquer áudio, pausa a música de outros apps durante o descanso (por isso é opcional). */
let AB: HTMLAudioElement | null = null, abUrl = '', abFim = 0;
const SR_T = 8000;
function trilhaUrl(seg: number): string {
  const ini = Math.max(0, seg), v = GANHO[volume()], n = Math.ceil(SR_T * (ini + 1.1));
  return wav(n, SR_T, (i) => {
    const t = i / SR_T - ini;
    if (t < 0) return 0;
    let a = 0;
    for (const [o, d, f] of NOTAS) if (t >= o && t < o + d) { const e = Math.min(1, (t - o) / 0.012, (o + d - t) / 0.04); a += Math.sin(2 * Math.PI * f * t) * v * e; }
    return Math.max(-1, Math.min(1, a)) * 32767;
  });
}
function pararTrilha(): void {
  abFim = 0;
  if (AB) usarSessao('ambient');
  try { if (AB) { AB.pause(); AB.removeAttribute('src'); AB.load(); } } catch { /* */ }
  if (abUrl) { try { URL.revokeObjectURL(abUrl); } catch { /* */ } abUrl = ''; }
}
/** toca a faixa até o fim do descanso; devolve false se o navegador não deixou (então vale o apito comum) */
function tocarTrilha(): void {
  pararTrilha();
  if (!timer || timer.resta != null || !somLigado() || !bloqLigado()) return;
  const fim = timer.fim, seg = (fim - Date.now()) / 1000;
  if (seg <= 0.5) return;
  try {
    if (!AB) { AB = new Audio(); AB.setAttribute('playsinline', ''); AB.preload = 'auto'; AB.addEventListener('ended', pararTrilha); }
    usarSessao('playback');
    abUrl = trilhaUrl(seg); AB.src = abUrl;
    const ms = navigator.mediaSession as MediaSession | undefined;
    try { if (ms && typeof MediaMetadata !== 'undefined') ms.metadata = new MediaMetadata({ title: (timer.rot || 'Descanso') + ' · MeuTreino', artist: 'Apito no fim do descanso' }); } catch { /* */ }
    abFim = fim;
    const p = AB.play();
    if (p && p.catch) p.catch(() => { if (abFim === fim) pararTrilha(); });
  } catch { pararTrilha(); }
}
/** a faixa vai apitar neste fim? (aí o apito comum não toca, para não apitar duas vezes) */
const trilhaCobre = (fim: number): boolean => abFim === fim && !!AB && !AB.paused;
function fimDescanso(fim: number): void {
  if (apUlt === fim) return;
  apUlt = fim;
  if (!trilhaCobre(fim)) apito();
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch { /* */ }
}
/* agenda o apito para o fim do descanso */
function agendarApito(): void {
  clearTimeout(apTO);
  if (!timer || timer.resta != null) return;
  const fim = timer.fim, ms = fim - Date.now();
  if (ms <= 0) return;
  if (bloqLigado() && somLigado()) tocarTrilha();
  apTO = setTimeout(() => { if (timer && timer.fim === fim) fimDescanso(fim); }, ms);
}
/** na barra: abre os ajustes de som do descanso */
const botaoSomBarra = (): string => `<button type="button" class="tb-b tb-som" data-act="som-descanso" aria-haspopup="dialog" aria-label="Som do descanso" title="Som do descanso">${somLigado() ? '🔔' : '🔕'}</button>`;
/** ajustes de som do descanso: volume e tela bloqueada */
export function somDescansoHtml(): string {
  const at = somLigado() ? volume() : 'off';
  const op = ([['alto', 'Alto'], ['normal', 'Normal'], ['baixo', 'Baixo'], ['off', 'Desligado']] as const)
    .map(([k, t]) => `<button type="button" data-act="som-vol" data-v="${k}" aria-pressed="${at === k}">${t}</button>`).join('');
  return `<h3 id="dlgTit">Som do descanso</h3><div class="sd-vol" role="group" aria-label="Volume do apito">${op}</div><p class="note">O apito toca junto com a sua música. No iPhone em modo silencioso, ele não faz som.</p><button type="button" class="sd-bloq" data-act="som-bloq" role="switch" aria-checked="${bloqLigado()}"${somLigado() ? '' : ' disabled'}><span><b>Apitar com a tela bloqueada</b><small>Pausa a música de outros apps durante o descanso.</small></span><i aria-hidden="true"></i></button><div class="dlgbtns"><button type="button" class="btn" data-act="dlg-no">Pronto</button></div>`;
}
export const botaoSom = (): string => `<button type="button" class="tb-b tsom" data-act="som" aria-pressed="${somLigado()}" aria-label="${somLigado() ? 'Desligar' : 'Ligar'} o apito do descanso" title="Apito no fim do descanso">${somLigado() ? '🔔' : '🔕'}</button>`;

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
    if (x && S && x.ini === S.ini && Number.isFinite(x.fim) && Number.isFinite(x.tot) && x.tot > 0 && (x.resta == null || (Number.isFinite(x.resta) && x.resta >= 0))) { timer = { fim: x.fim, tot: x.tot, rot: typeof x.rot === 'string' ? x.rot.slice(0, 100) : 'Descanso', ...(x.resta != null ? { resta: x.resta } : {}) }; agendarApito(); clearInterval(tInt); tInt = setInterval(tickTimer, 500); }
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
  return `<div class="tb-tot${p ? ' pz' : ''}"><span class="tb-rel">${ico('timer')}</span><b aria-label="Tempo de treino">${tot}</b>${p ? '<span class="tb-pz">pausado</span>' : ''}</div>${desc}<div class="tb-ctl"><button type="button" class="tb-b" data-act="treino-pausa" aria-pressed="${p}" aria-label="${p ? 'Retomar o treino' : 'Pausar o treino'}">${p ? '▶' : '❚❚'}</button>${botaoSomBarra()}</div>`;
}
export function tickTimer(): void {
  const b = document.getElementById('timerBox');
  const S = sessao();
  if (!S) { if (b) b.hidden = true; if (!timer) clearInterval(tInt); return; }
  if (timer && timer.resta == null) {
    const r = Math.ceil((timer.fim - Date.now()) / 1000);
    if (r <= 0) { const fim = timer.fim; timer = null; guardar(); fimDescanso(fim); avisar('Descanso terminado.'); fimAviso(); }
  }
  if (b) {
    b.hidden = false;
    b.classList.toggle('desc', !!timer);
    const agora = Date.now(), r = timer ? timer.resta ?? Math.max(0, timer.fim - agora) : 0;
    const chave = JSON.stringify([timer?.rot ?? null, timer?.tot ?? null, pausado(), somLigado()]);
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
  audioOn(); // o descanso começa num toque: é a hora de liberar o som
  guardar();
  agendarApito();
  ligarRelogio();
}
/** ±segundos no descanso em andamento (nunca abaixo de 0; o total da barra acompanha) */
export function ajustarDescanso(delta: number): void {
  if (!timer) return;
  if (timer.resta != null) timer.resta = Math.max(0, timer.resta + delta * 1000);
  else timer.fim = Math.max(Date.now(), timer.fim + delta * 1000);
  timer.tot = Math.max(5, timer.tot + delta);
  guardar();
  agendarApito();
  tickTimer();
}
export function pularDescanso(): void { timer = null; guardar(); clearTimeout(apTO); pararTrilha(); tickTimer(); }
/** pausa o treino inteiro (o tempo total e o descanso param) */
export function pausar(): void {
  const S = sessao();
  if (!S || pausado()) return;
  const agora = Date.now();
  salvarPausa({ tot: pausaDe().tot, em: agora });
  if (timer && timer.resta == null) { timer.resta = Math.max(0, timer.fim - agora); clearTimeout(apTO); pararTrilha(); }
  guardar();
  tickTimer();
}
export function retomar(): void {
  const S = sessao(), p = pausaDe();
  if (!S || !p.em) return;
  const agora = Date.now();
  salvarPausa({ tot: p.tot + (agora - p.em), em: null });
  if (timer && timer.resta != null) { timer.fim = agora + timer.resta; delete timer.resta; agendarApito(); }
  guardar();
  tickTimer();
}
/** o treino terminou ou foi cancelado */
export function encerrarRelogio(): void { timer = null; guardar(); clearTimeout(apTO); pararTrilha(); clearInterval(tInt); tickTimer(); }
/** o som mudou: refaz o agendamento e a caixa */
export function somMudou(ligado: boolean): void {
  if (ligado) apito(true);
  if (timer) agendarApito();
  if (!ligado) pararTrilha();
  document.querySelectorAll('.tsom').forEach((x) => { if (!x.closest('#timerBox')) x.outerHTML = botaoSom(); });
  tickTimer();
  document.querySelectorAll('.tbox').forEach((x) => trocarEmojis(x));
}
/** o modo tela bloqueada mudou (num toque): começa ou para a faixa do descanso em andamento */
export function bloqMudou(ligado: boolean): void {
  if (ligado) tocarTrilha(); else pararTrilha();
  tickTimer();
}
export const _trilhaAtiva = (): boolean => abFim > 0;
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
/** ouvintes globais do original: destravar o áudio no primeiro toque e manter a tela ligada */
export function ligarDescanso(): void {
  if (ligado) return;
  ligado = true;
  // no iPhone, só o fim do toque libera o som
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, () => audioOn(), { passive: true });
  setInterval(() => void wlSync(), 4000);
  document.addEventListener('visibilitychange', () => { void wlSync(); if (document.visibilityState === 'visible') { audioOn(); tickTimer(); } });
  addEventListener('pointerdown', () => setTimeout(() => void wlSync(), 300), { passive: true });
}
