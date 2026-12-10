/**
 * Cronômetro de descanso do treino em andamento, apito e tela ligada (iniciaTimer, tickTimer, agendarApito, apito,
 * fimDescanso, botaoSom, audioOn e wlSync do original). Os navegadores só liberam áudio depois de um toque do
 * usuário: o contexto é criado e "destravado" no primeiro toque e reaproveitado. O apito é sintetizado, sem arquivo
 * para baixar, e funciona offline. Como no original, a caixa do cronômetro (#timerBox) é atualizada direto na página,
 * sem redesenhar a tela.
 */
import { ico } from '../../domain/treino/icones';
import { trocarEmojis } from '../../shared/lib/emojisDom';

interface Timer { fim: number; tot: number }
let timer: Timer | null = null, tInt: ReturnType<typeof setInterval> | undefined, apTO: ReturnType<typeof setTimeout> | undefined, apUlt = 0;
let AC: AudioContext | null = null, AU: HTMLAudioElement | null = null, AUok = false, AUpr = false;
let apAg: { fim: number; nos: OscillatorNode[] } | null = null;
/** apito ligado (S.cfg.som !== false) e o aviso de fim (toast), fornecidos pela tela */
let somLigado = () => true;
let avisar: (t: string) => void = () => {};
let temAtivo = () => false;
export function configurarDescanso(o: { som(): boolean; toast(t: string): void; ativo(): boolean }): void { somLigado = o.som; avisar = o.toast; temAtivo = o.ativo; }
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
function cancelarApitoAg(): void { if (apAg) { apAg.nos.forEach((o) => { try { o.stop(); } catch { /* */ } }); apAg = null; } }
function fimDescanso(fim: number): void {
  if (apUlt === fim) return;
  apUlt = fim;
  apito();
  apAg = null;
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch { /* */ }
}
/* agenda o apito para o instante exato do fim; além do setTimeout, o apito já fica agendado no relógio do áudio */
function agendarApito(): void {
  clearTimeout(apTO);
  cancelarApitoAg();
  if (!timer) return;
  const fim = timer.fim, ms = fim - Date.now();
  if (ms <= 0) return;
  if (somLigado() && AC && AC.state === 'running') { const nos = apito(false, ms / 1000); if (nos) apAg = { fim, nos }; }
  apTO = setTimeout(() => { if (timer && timer.fim === fim) fimDescanso(fim); }, ms);
}
export const botaoSom = (): string => `<button type="button" class="btn ghost sm tsom" data-act="som" aria-pressed="${somLigado()}" aria-label="${somLigado() ? 'Desligar' : 'Ligar'} o apito do descanso" title="Apito no fim do descanso">${somLigado() ? '🔔' : '🔕'}</button>`;

export function tickTimer(): void {
  const b = document.getElementById('timerBox');
  if (!timer) { if (b) b.hidden = true; clearInterval(tInt); return; }
  const r = Math.ceil((timer.fim - Date.now()) / 1000);
  if (r <= 0) { const fim = timer.fim; timer = null; clearInterval(tInt); if (b) b.hidden = true; fimDescanso(fim); avisar('Descanso terminado: próxima série!'); return; }
  if (b) { b.hidden = false; b.innerHTML = `${ico('timer')}<b>${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}</b><span>descanso</span>${botaoSom()}<button class="btn ghost sm" data-act="timer-x">Pular</button>`; trocarEmojis(b); }
}
export function iniciaTimer(seg: number): void {
  timer = { fim: Date.now() + seg * 1000, tot: seg };
  agendarApito();
  clearInterval(tInt);
  tInt = setInterval(tickTimer, 500);
  tickTimer();
}
export function pularDescanso(): void { timer = null; clearTimeout(apTO); cancelarApitoAg(); tickTimer(); }
/** o som mudou: refaz o agendamento e a caixa */
export function somMudou(ligado: boolean): void {
  if (ligado) apito(true);
  if (timer) agendarApito(); else cancelarApitoAg();
  document.querySelectorAll('.tsom').forEach((x) => { x.outerHTML = botaoSom(); });
  document.querySelectorAll('.tbox').forEach((x) => trocarEmojis(x));
}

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
  document.addEventListener('visibilitychange', () => void wlSync());
  addEventListener('pointerdown', () => setTimeout(() => void wlSync(), 300), { passive: true });
}
