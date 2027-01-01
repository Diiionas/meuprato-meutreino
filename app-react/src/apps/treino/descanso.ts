/**
 * Cronômetro de descanso do treino em andamento, apito e tela ligada (iniciaTimer, tickTimer, agendarApito, apito,
 * fimDescanso, botaoSom, audioOn e wlSync do original). Os navegadores só liberam áudio depois de um toque do
 * usuário: o contexto é criado e "destravado" num toque durante o treino e reaproveitado. O apito é sintetizado, sem
 * arquivo para baixar, e funciona offline. Ele toca junto com a música de outros apps (veja misturarSom). Como no original, a caixa do cronômetro (#timerBox) é atualizada direto na página,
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
let avisar: (t: string) => void = () => {};
let temAtivo = () => false;
/** treino em andamento: início e pausas (guardados junto com o treino, no aparelho) */
let sessao: () => { ini: number; pausa?: PausaTreino } | null = () => null;
let salvarPausa: (p: PausaTreino) => void = () => {};
let fimAviso: () => void = () => {};
export function configurarDescanso(o: { som(): boolean; volume?(): VolumeApito; toast(t: string): void; ativo(): boolean; sessao?(): { ini: number; pausa?: PausaTreino } | null; salvarPausa?(p: PausaTreino): void; fimDescanso?(): void }): void {
  somLigado = o.som; avisar = o.toast; temAtivo = o.ativo;
  if (o.volume) volume = o.volume;
  if (o.sessao) sessao = o.sessao;
  if (o.salvarPausa) salvarPausa = o.salvarPausa;
  if (o.fimDescanso) fimAviso = o.fimDescanso;
  restaurar();
}
export const descansoAtivo = (): boolean => !!timer;

/** notas do apito: início (s), duração (s) e frequência (Hz) */
const NOTAS = [[0, 0.18, 2000], [0.28, 0.18, 2000], [0.56, 0.42, 2500]] as const;
/**
 * Diz ao iPhone como o som do app convive com o dos outros. 'ambient' toca junto com a música e respeita o modo
 * silencioso. Sem essa API (iOS antigo, Android), o Web Audio já se mistura. O apito nunca usa <audio> nem o modo
 * 'playback': o iPhone os trata como um tocador de música, para a música da pessoa e não a retoma depois. Por isso não há
 * apito com a tela bloqueada (a opção que existia parava a música e saiu em 22/12/2026).
 */
function misturarSom(): void {
  try { const n = navigator as Navigator & { audioSession?: { type: string } }; if (n.audioSession && n.audioSession.type !== 'ambient') n.audioSession.type = 'ambient'; } catch { /* sem sessão de áudio */ }
}
/**
 * No iPhone, depois de ir a outro app (abrir a música, por exemplo) e voltar, o áudio da página pode dizer que está tocando
 * e não sair nenhum som: o Safari acha que a sessão ainda está ativa e não a reativa. Só um áudio novo resolve, com a sessão
 * passando por 'auto' antes de voltar a 'ambient' (mesma correção de github.com/moku-labs/game/pull/169).
 * Mas o iPhone só liga um áudio novo dentro de um toque: a troca espera o próximo toque (clique), e até lá o áudio antigo, que já
 * foi liberado, é reativado (reativarAudio). Trocar sem toque deixava o apito mudo até a pessoa tocar na tela.
 */
let velho = false, resumoEm = 0, marca: { ac: AudioContext; som: number; hora: number } | null = null;
function renovarAudio(): void {
  velho = false; resumoEm = 0; marca = null;
  if (!AC) return;
  soltarAudio();
  const antigo = AC;
  AC = null;
  try { void antigo.close().catch(() => { /* já fechado */ }); } catch { /* já fechado */ }
  try { const n = navigator as Navigator & { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = 'auto'; } catch { /* sem sessão de áudio */ }
}
/** sem toque: pausa e retoma o áudio já liberado, com a sessão de novo em 'ambient', para o iPhone ligar o som outra vez */
function reativarAudio(ac: AudioContext): Promise<void> {
  try { const n = navigator as Navigator & { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = 'auto'; } catch { /* sem sessão de áudio */ }
  misturarSom();
  const zerar = () => { if (marca) marca = { ac, som: ac.currentTime, hora: Date.now() }; };
  zerar();
  return Promise.all([ac.suspend().catch(() => { /* já parado */ }), ac.resume()]).then(zerar);
}
/** o relógio do áudio quase não andou desde o começo do descanso: ele diz que toca, mas morreu */
const audioMorto = (): boolean => !!marca && marca.ac === AC && Date.now() - marca.hora > 2000 && (marca.ac.currentTime - marca.som) * 1000 < (Date.now() - marca.hora) / 2;
/** libera o som do apito; só mexe no áudio durante um treino e com o apito ligado, nunca ao abrir o app. toque: dentro de um clique */
function audioOn(forcar = false, toque = false): void {
  if (!forcar && (!somLigado() || !(timer || temAtivo()))) return;
  // voltou de outro app, ou o pedido anterior para acordar o áudio não foi atendido: começa um áudio novo
  if (AC && toque && (velho || (AC.state !== 'running' && resumoEm && Date.now() - resumoEm > 1000))) renovarAudio();
  misturarSom();
  try {
    if (!AC || AC.state === 'closed') { const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return; AC = new C(); }
    // no iPhone, uma ligação ou a tela bloqueada deixam o áudio "interrupted"
    if (AC.state === 'running') resumoEm = 0;
    else { resumoEm ||= Date.now(); AC.resume().catch(() => { /* espera o próximo toque */ }); }
    manterAcordado();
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
  if (forcar && audioMorto()) renovarAudio();
  audioOn(forcar, forcar);
  const ac = AC, pedido = Date.now();
  if (!ac) return;
  try {
    const morto = audioMorto();
    if (ac.state === 'running' && !morto) tocarNotas(ac);
    // áudio ainda acordando: toca se liberar logo; atrasado, o apito só confundiria
    else (morto ? reativarAudio(ac) : ac.resume()).then(() => { if (Date.now() - pedido < 2000) tocarNotas(ac); }).catch(() => { /* sem áudio: fica o aviso na tela */ });
  } catch { /* sem áudio */ }
}
/* Durante o descanso, um som baixo demais para ouvir (zero absoluto o Safari trata como silêncio) mantém o áudio acordado no modo que se mistura: sem isso, com a música de outro app
   tocando, o iPhone pode deixar o áudio da página parado e o apito não sai. */
let mudo: ConstantSourceNode | null = null;
function manterAcordado(): void {
  if (mudo || !AC || !timer || timer.resta != null || !somLigado()) return;
  try { const g = AC.createGain(); g.gain.value = 0.0001; mudo = AC.createConstantSource(); mudo.connect(g); g.connect(AC.destination); mudo.start(); marca = { ac: AC, som: AC.currentTime, hora: Date.now() }; } catch { mudo = null; }
}
function soltarAudio(): void { try { mudo?.stop(); mudo?.disconnect(); } catch { /* já parado */ } mudo = null; }
function fimDescanso(fim: number): void {
  if (apUlt === fim) return;
  apUlt = fim;
  apito();
  soltarAudio();
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch { /* */ }
}
/* agenda o apito para o fim do descanso */
function agendarApito(): void {
  clearTimeout(apTO);
  if (!timer || timer.resta != null) return;
  const fim = timer.fim, ms = fim - Date.now();
  if (ms <= 0) return;
  manterAcordado();
  apTO = setTimeout(() => { if (timer && timer.fim === fim) fimDescanso(fim); }, ms);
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
  return `<div class="tb-tot${p ? ' pz' : ''}"><span class="tb-rel">${ico('timer')}</span><b aria-label="Tempo de treino">${tot}</b>${p ? '<span class="tb-pz">pausado</span>' : ''}</div>${desc}<div class="tb-ctl"><button type="button" class="tb-b" data-act="treino-pausa" aria-pressed="${p}" aria-label="${p ? 'Retomar o treino' : 'Pausar o treino'}">${p ? '▶' : '❚❚'}</button></div>`;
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
  audioOn(false, true); // o descanso começa num toque: é a hora de liberar o som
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
export function pularDescanso(): void { timer = null; guardar(); clearTimeout(apTO); soltarAudio(); tickTimer(); }
/** pausa o treino inteiro (o tempo total e o descanso param) */
export function pausar(): void {
  const S = sessao();
  if (!S || pausado()) return;
  const agora = Date.now();
  salvarPausa({ tot: pausaDe().tot, em: agora });
  if (timer && timer.resta == null) { timer.resta = Math.max(0, timer.fim - agora); clearTimeout(apTO); soltarAudio(); }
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
export function encerrarRelogio(): void { timer = null; guardar(); clearTimeout(apTO); soltarAudio(); clearInterval(tInt); tickTimer(); }
/** o som mudou: refaz o agendamento e a caixa */
export function somMudou(ligado: boolean): void {
  if (ligado) apito(true);
  if (timer) agendarApito();
  if (!ligado) soltarAudio();
  document.querySelectorAll('.tsom').forEach((x) => { if (!x.closest('#timerBox')) x.outerHTML = botaoSom(); });
  tickTimer();
  document.querySelectorAll('.tbox').forEach((x) => trocarEmojis(x));
}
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
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, () => audioOn(false, ev === 'click' || ev === 'keydown'), { passive: true });
  setInterval(() => void wlSync(), 4000);
  document.addEventListener('visibilitychange', () => {
    void wlSync();
    if (document.visibilityState !== 'visible') { velho = !!AC; return; }
    tickTimer();
    // logo ao voltar o iPhone ainda recusa o áudio: espera 1 s, se nenhum toque vier antes
    setTimeout(() => { if (document.visibilityState === 'visible' && velho && AC && somLigado() && (timer || temAtivo())) reativarAudio(AC).catch(() => { /* espera o próximo toque */ }); }, 1000);
  });
  addEventListener('pointerdown', () => setTimeout(() => void wlSync(), 300), { passive: true });
}
