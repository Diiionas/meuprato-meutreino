/**
 * Cronômetro de descanso do treino em andamento, apito e tela ligada (iniciaTimer, tickTimer, agendarApito, apito,
 * fimDescanso, botaoSom, audioOn e wlSync do original). Os navegadores só liberam áudio depois de um toque do
 * usuário: o contexto é criado e "destravado" no primeiro toque e reaproveitado. O apito é sintetizado, sem arquivo
 * para baixar, e funciona offline. Como no original, a caixa do cronômetro (#timerBox) é atualizada direto na página,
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
let timer: Timer | null = null, tInt: ReturnType<typeof setInterval> | undefined, apTO: ReturnType<typeof setTimeout> | undefined, apUlt = 0;
let AC: AudioContext | null = null, AU: HTMLAudioElement | null = null, AUok = false, AUpr = false;
let apAg: { fim: number; nos: OscillatorNode[] } | null = null;
/** apito ligado (S.cfg.som !== false) e o aviso de fim (toast), fornecidos pela tela */
let somLigado = () => true;
/** apito com a tela bloqueada (S.cfg.somBloq): o descanso vira uma faixa de áudio que termina no apito */
let bloqLigado = () => false;
let avisar: (t: string) => void = () => {};
let temAtivo = () => false;
/** treino em andamento: início e pausas (guardados junto com o treino, no aparelho) */
let sessao: () => { ini: number; pausa?: PausaTreino } | null = () => null;
let salvarPausa: (p: PausaTreino) => void = () => {};
let fimAviso: () => void = () => {};
export function configurarDescanso(o: { som(): boolean; bloq?(): boolean; toast(t: string): void; ativo(): boolean; sessao?(): { ini: number; pausa?: PausaTreino } | null; salvarPausa?(p: PausaTreino): void; fimDescanso?(): void }): void {
  somLigado = o.som; avisar = o.toast; temAtivo = o.ativo;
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
const silUrl = () => wav(2205, 22050);
function bipUrl(): string {
  const sr = 22050, T = [[0, 0.18, 2000], [0.28, 0.18, 2000], [0.56, 0.42, 2500]] as const;
  return wav(Math.ceil(sr * 1.05), sr, (i) => {
    const t = i / sr;
    let a = 0;
    for (const [o, d, f] of T) if (t >= o && t < o + d) { const e = Math.min(1, (t - o) / 0.012, (o + d - t) / 0.04); a += Math.sign(Math.sin(2 * Math.PI * f * t)) * 0.18 * e + Math.sin(2 * Math.PI * f * t) * 0.3 * e; }
    return Math.max(-1, Math.min(1, a)) * 32767;
  });
}
function audioOn(): void {
  try { const n = navigator as Navigator & { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = 'playback'; } catch { /* sem sessão de áudio */ }
  try {
    if (!AU) { AU = new Audio(silUrl()); AU.preload = 'auto'; AU.setAttribute('playsinline', ''); }
    if (!AUok && !AUpr) {
      AUpr = true;
      const p = AU.play();
      const ok = () => { try { AU!.pause(); } catch { /* */ } AU!.src = bipUrl(); AU!.load(); AUok = true; };
      if (p && p.then) p.then(ok).catch(() => { AUpr = false; }); else ok();
    }
  } catch { /* sem áudio */ }
  try {
    if (!AC) { const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return; AC = new C(); }
    if (AC.state === 'suspended') void AC.resume();
  } catch { /* sem áudio */ }
}
function apitoWA(em?: number): OscillatorNode[] | null {
  try {
    if (!AC) return null;
    const t = AC.currentTime + (em || 0.03), nos: OscillatorNode[] = [];
    ([[0, 0.18, 2000], [0.28, 0.18, 2000], [0.56, 0.42, 2500]] as const).forEach(([o, d, f]) => {
      const os = AC!.createOscillator(), g = AC!.createGain();
      os.type = 'triangle'; os.frequency.setValueAtTime(f, t + o);
      g.gain.setValueAtTime(0.0001, t + o); g.gain.exponentialRampToValueAtTime(0.32, t + o + 0.015); g.gain.setValueAtTime(0.32, t + o + d - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + o + d);
      os.connect(g); g.connect(AC!.destination); os.start(t + o); os.stop(t + o + d + 0.02); nos.push(os);
    });
    return nos;
  } catch { return null; }
}
function apito(forcar?: boolean, em?: number): OscillatorNode[] | null {
  if (!somLigado() && !forcar) return null;
  if (em) return null;
  try { audioOn(); if (AU && AUok) { AU.muted = false; AU.currentTime = 0; const p = AU.play(); if (p && p.catch) p.catch(() => apitoWA()); return []; } } catch { /* */ }
  return apitoWA();
}
/* ----- apito com a tela bloqueada (dez/2026) -----
   Com a tela bloqueada, o celular congela os relógios da página e o apito comum não toca. Um áudio que já está tocando
   continua: então, ao começar o descanso (sempre num toque, o que libera o áudio), o app toca uma faixa de silêncio do
   tamanho do descanso que termina no apito. Pular, pausar ou mudar o tempo refaz ou para a faixa. Efeito colateral:
   como qualquer áudio, pausa a música de outros apps durante o descanso (por isso é opcional). */
let AB: HTMLAudioElement | null = null, abUrl = '', abFim = 0;
const SR_T = 8000;
function trilhaUrl(seg: number): string {
  const ini = Math.max(0, seg), T = [[0, 0.18, 2000], [0.28, 0.18, 2000], [0.56, 0.42, 2500]] as const, n = Math.ceil(SR_T * (ini + 1.1));
  return wav(n, SR_T, (i) => {
    const t = i / SR_T - ini;
    if (t < 0) return 0;
    let a = 0;
    for (const [o, d, f] of T) if (t >= o && t < o + d) { const e = Math.min(1, (t - o) / 0.012, (o + d - t) / 0.04); a += Math.sin(2 * Math.PI * f * t) * 0.45 * e; }
    return Math.max(-1, Math.min(1, a)) * 32767;
  });
}
function pararTrilha(): void {
  abFim = 0;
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
    if (!AB) { AB = new Audio(); AB.setAttribute('playsinline', ''); AB.preload = 'auto'; }
    abUrl = trilhaUrl(seg); AB.src = abUrl;
    const ms = navigator.mediaSession as MediaSession | undefined;
    try { if (ms && typeof MediaMetadata !== 'undefined') ms.metadata = new MediaMetadata({ title: (timer.rot || 'Descanso') + ' · MeuTreino', artist: 'Apito no fim do descanso' }); } catch { /* */ }
    abFim = fim;
    const p = AB.play();
    if (p && p.catch) p.catch(() => { if (abFim === fim) abFim = 0; });
  } catch { abFim = 0; }
}
/** a faixa vai apitar neste fim? (aí o apito comum não toca, para não apitar duas vezes) */
const trilhaCobre = (fim: number): boolean => abFim === fim && !!AB && !AB.paused;
function cancelarApitoAg(): void { if (apAg) { apAg.nos.forEach((o) => { try { o.stop(); } catch { /* */ } }); apAg = null; } }
function fimDescanso(fim: number): void {
  if (apUlt === fim) return;
  apUlt = fim;
  if (!trilhaCobre(fim)) apito();
  abFim = 0;
  apAg = null;
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch { /* */ }
}
/* agenda o apito para o instante exato do fim; além do setTimeout, o apito já fica agendado no relógio do áudio */
function agendarApito(): void {
  clearTimeout(apTO);
  cancelarApitoAg();
  if (!timer || timer.resta != null) return;
  const fim = timer.fim, ms = fim - Date.now();
  if (ms <= 0) return;
  if (bloqLigado() && somLigado()) tocarTrilha();
  if (somLigado() && AC && AC.state === 'running') { const nos = apito(false, ms / 1000); if (nos) apAg = { fim, nos }; }
  apTO = setTimeout(() => { if (timer && timer.fim === fim) fimDescanso(fim); }, ms);
}
export const botaoBloq = (): string => `<button type="button" class="tb-b tbloq" data-act="som-bloq" aria-pressed="${bloqLigado() && somLigado()}" aria-label="Apito com a tela bloqueada" title="Apito com a tela bloqueada"${somLigado() ? '' : ' disabled'}>🔒</button>`;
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
    desc = `<div class="tb-desc"><div class="tb-dl"><span>${esc(timer.rot)}</span><b>${mmss(r)}</b></div><div class="tb-track" role="progressbar" aria-label="${esc(timer.rot)}" aria-valuemin="0" aria-valuemax="${timer.tot}" aria-valuenow="${Math.min(timer.tot, Math.max(0, Math.round(timer.tot - r / 1000)))}"><i style="width:${pct.toFixed(1)}%"></i></div></div><div class="tb-aj"><button type="button" class="tb-b" data-act="timer-menos" aria-label="Diminuir 15 segundos">−15</button><button type="button" class="tb-b" data-act="timer-mais" aria-label="Aumentar 15 segundos">+15</button><button type="button" class="tb-b tb-pular" data-act="timer-x">Pular</button></div>`;
  }
  return `<div class="tb-tot${p ? ' pz' : ''}"><span class="tb-rel">${ico('timer')}</span><b aria-label="Tempo de treino">${tot}</b>${p ? '<span class="tb-pz">pausado</span>' : ''}</div>${desc}<div class="tb-ctl"><button type="button" class="tb-b" data-act="treino-pausa" aria-pressed="${p}" aria-label="${p ? 'Retomar o treino' : 'Pausar o treino'}">${p ? '▶' : '❚❚'}</button>${botaoSom()}${botaoBloq()}</div>`;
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
    const chave = JSON.stringify([timer?.rot ?? null, timer?.tot ?? null, pausado(), somLigado(), bloqLigado()]);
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
export function pularDescanso(): void { timer = null; guardar(); clearTimeout(apTO); cancelarApitoAg(); pararTrilha(); tickTimer(); }
/** pausa o treino inteiro (o tempo total e o descanso param) */
export function pausar(): void {
  const S = sessao();
  if (!S || pausado()) return;
  const agora = Date.now();
  salvarPausa({ tot: pausaDe().tot, em: agora });
  if (timer && timer.resta == null) { timer.resta = Math.max(0, timer.fim - agora); clearTimeout(apTO); cancelarApitoAg(); pararTrilha(); }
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
export function encerrarRelogio(): void { timer = null; guardar(); clearTimeout(apTO); cancelarApitoAg(); pararTrilha(); clearInterval(tInt); tickTimer(); }
/** o som mudou: refaz o agendamento e a caixa */
export function somMudou(ligado: boolean): void {
  if (ligado) apito(true);
  if (timer) agendarApito(); else cancelarApitoAg();
  if (!ligado) pararTrilha();
  document.querySelectorAll('.tsom').forEach((x) => { if (!x.closest('#timerBox')) x.outerHTML = botaoSom(); });
  document.querySelectorAll('.tbloq').forEach((x) => { if (!x.closest('#timerBox')) x.outerHTML = botaoBloq(); });
  tickTimer();
  document.querySelectorAll('.tbox').forEach((x) => trocarEmojis(x));
}
/** o modo tela bloqueada mudou (num toque): começa ou para a faixa do descanso em andamento */
export function bloqMudou(ligado: boolean): void {
  if (ligado) tocarTrilha(); else pararTrilha();
  document.querySelectorAll('.tbloq').forEach((x) => { if (!x.closest('#timerBox')) x.outerHTML = botaoBloq(); });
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
  addEventListener('pointerdown', audioOn, { passive: true });
  addEventListener('keydown', audioOn);
  setInterval(() => void wlSync(), 4000);
  document.addEventListener('visibilitychange', () => { void wlSync(); if (document.visibilityState === 'visible') tickTimer(); });
  addEventListener('pointerdown', () => setTimeout(() => void wlSync(), 300), { passive: true });
}
