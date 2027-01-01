/** O apito do descanso toca junto com a música de outros apps (sessão 'ambient' e Web Audio, sem <audio>). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let contextos = 0, notas = 0, ganhos: number[] = [], audios = 0, mudos = 0, estado = 'running', congelado = false, fechados = 0, reativados = 0, gesto = false;
class ContextoFalso {
  /** como no iPhone: um áudio criado fora de um toque não liga sozinho */
  liberado = gesto;
  state = gesto ? estado : 'suspended'; destination = {}; criado = Date.now(); parado = congelado;
  constructor() { contextos++; }
  get currentTime() { return this.parado || this.state !== 'running' ? 0 : (Date.now() - this.criado) / 1000; }
  close() { this.state = 'closed'; fechados++; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  resume() { this.liberado ||= gesto; if (!this.liberado) return new Promise<void>(() => {}); if (this.parado) reativados++; this.parado = false; this.state = 'running'; return Promise.resolve(); }
  createOscillator() { return { type: '', frequency: { setValueAtTime() {} }, connect() {}, start() { notas++; }, stop() {} }; }
  createConstantSource() { return { connect() {}, disconnect() {}, start() { mudos++; }, stop() { mudos--; } }; }
  createGain() { return { gain: { value: 1, setValueAtTime(v: number) { ganhos.push(v); }, exponentialRampToValueAtTime() {} }, connect() {} }; }
}
class AudioFalso {
  src = ''; paused = true; ouvintes: Record<string, () => void> = {};
  constructor() { audios++; }
  setAttribute() {} removeAttribute() {} load() {}
  addEventListener(e: string, f: () => void) { this.ouvintes[e] = f; }
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}
const sessaoAudio = { type: 'auto' };
let D: typeof import('../descanso');
let treino = false, som = true, vol: 'alto' | 'normal' | 'baixo' = 'normal';
/** ouvintes globais de cada cópia do módulo, retirados no fim de cada teste */
let soltar: (() => void)[] = [];
const noToque = (f: () => void) => { gesto = true; try { f(); } finally { gesto = false; } };
const toque = () => noToque(() => dispatchEvent(new Event('click')));
/** marcar a série: o descanso começa dentro de um toque */
const descansar = (s: number) => noToque(() => D.iniciaTimer(s));

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  localStorage.clear();
  contextos = notas = audios = mudos = fechados = reativados = 0; gesto = false; congelado = false; ganhos = []; estado = 'running'; sessaoAudio.type = 'auto';
  treino = false; som = true; vol = 'normal';
  vi.stubGlobal('AudioContext', ContextoFalso);
  vi.stubGlobal('Audio', AudioFalso);
  Object.defineProperty(navigator, 'audioSession', { value: sessaoAudio, configurable: true });
  URL.createObjectURL = (() => 'blob:faixa') as typeof URL.createObjectURL;
  URL.revokeObjectURL = (() => {}) as typeof URL.revokeObjectURL;
  D = await import('../descanso');
  const ini = Date.now();
  let pausa: import('../descanso').PausaTreino | undefined;
  D.configurarDescanso({ som: () => som, volume: () => vol, toast: () => {}, ativo: () => treino, sessao: () => (treino ? { ini, pausa } : null), salvarPausa: (p) => { pausa = p; } });
  const original = window.addEventListener.bind(window);
  vi.stubGlobal('addEventListener', (e: string, f: EventListener) => { original(e, f); soltar.push(() => window.removeEventListener(e, f)); });
  const noDoc = document.addEventListener.bind(document);
  const espia = vi.spyOn(document, 'addEventListener').mockImplementation((e: string, f: unknown) => { noDoc(e, f as EventListener); soltar.push(() => document.removeEventListener(e, f as EventListener)); });
  D.ligarDescanso();
  espia.mockRestore();
});
afterEach(() => { D.encerrarRelogio(); soltar.forEach((f) => f()); soltar = []; vi.useRealTimers(); vi.unstubAllGlobals(); Reflect.deleteProperty(navigator, 'audioSession'); });

describe('apito junto com a música', () => {
  it('abrir o app e tocar na tela sem treino não mexe no áudio do celular', () => {
    toque();
    expect([contextos, audios, sessaoAudio.type]).toEqual([0, 0, 'auto']);
  });
  it('no treino, o descanso apita uma vez em modo que se mistura, sem tocador de música', () => {
    treino = true;
    toque();
    descansar(60);
    expect(sessaoAudio.type).toBe('ambient');
    vi.advanceTimersByTime(59_000);
    expect(notas).toBe(0);
    vi.advanceTimersByTime(3_000);
    expect(notas).toBe(3);
    expect([contextos, audios, sessaoAudio.type]).toEqual([1, 0, 'ambient']);
  });
  it('áudio interrompido pelo iPhone é retomado na hora do apito', async () => {
    treino = true; estado = 'interrupted';
    noToque(() => D.apito());
    await vi.advanceTimersByTimeAsync(0);
    expect(notas).toBe(3);
  });
  const visivel = (v: boolean) => { Object.defineProperty(document, 'visibilityState', { value: v ? 'visible' : 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
  it('voltar do app de música troca o áudio, que no iPhone volta mudo, e o descanso apita', () => {
    treino = true;
    toque();
    visivel(false); visivel(true);
    toque();
    expect([contextos, fechados, sessaoAudio.type]).toEqual([2, 1, 'ambient']);
    descansar(10);
    vi.advanceTimersByTime(11_000);
    expect(notas).toBe(3);
    expect(contextos).toBe(2);
  });
  it('voltar no meio do descanso, sem tocar na tela, reativa o áudio já liberado e apita', async () => {
    treino = true;
    descansar(30);
    visivel(false); await vi.advanceTimersByTimeAsync(5_000); visivel(true);
    await vi.advanceTimersByTimeAsync(1_500);
    expect([contextos, mudos]).toEqual([1, 1]);
    await vi.advanceTimersByTimeAsync(25_000);
    expect(notas).toBe(3);
  });
  it('voltar e só rolar a tela não troca o áudio; o toque seguinte troca', async () => {
    treino = true;
    descansar(30);
    visivel(false); visivel(true);
    dispatchEvent(new Event('pointerdown')); dispatchEvent(new Event('touchend'));
    await vi.advanceTimersByTimeAsync(3_000);
    expect(contextos).toBe(1);
    toque();
    expect(contextos).toBe(2);
    await vi.advanceTimersByTimeAsync(28_000);
    expect(notas).toBe(3);
  });
  it('áudio que diz que toca, mas parou no tempo, é reativado na hora do apito, sem precisar de toque', async () => {
    treino = true; congelado = true;
    descansar(10);
    await vi.advanceTimersByTimeAsync(11_000);
    expect([contextos, reativados, notas]).toEqual([1, 1, 3]);
  });
  it('com o som desligado não apita nem abre o áudio', () => {
    treino = true; som = false;
    toque(); descansar(10);
    vi.advanceTimersByTime(12_000);
    expect([contextos, notas]).toEqual([0, 0]);
  });
  it('o volume escolhido muda a força do apito', () => {
    treino = true;
    const pico = (v: typeof vol) => { vol = v; ganhos = []; noToque(() => D.apito()); return Math.max(...ganhos); };
    expect(pico('alto')).toBeGreaterThan(pico('normal'));
    expect(pico('normal')).toBeGreaterThan(pico('baixo'));
    expect(D.volumeApito('qualquer')).toBe('normal');
  });
  it('do começo ao fim do descanso, nunca vira tocador de música, mesmo para quem tinha ligado o apito com a tela bloqueada', () => {
    treino = true;
    const tipos: string[] = [];
    Object.defineProperty(navigator, 'audioSession', { value: { get type() { return tipos.at(-1) ?? 'auto'; }, set type(v: string) { tipos.push(v); } }, configurable: true });
    descansar(60); D.ajustarDescanso(15); toque(); D.pausar(); D.retomar(); D.pularDescanso();
    descansar(5); vi.advanceTimersByTime(7_000);
    expect(notas).toBe(3);
    expect([tipos, audios]).toEqual([['ambient'], 0]);
  });
  it('um som mudo mantém o áudio acordado só enquanto o descanso conta', () => {
    treino = true;
    descansar(60);
    expect(mudos).toBe(1);
    D.ajustarDescanso(15);
    expect(mudos).toBe(1);
    D.pausar();
    expect(mudos).toBe(0);
    D.retomar();
    expect(mudos).toBe(1);
    D.pularDescanso();
    expect(mudos).toBe(0);
    descansar(5); vi.advanceTimersByTime(7_000);
    expect(mudos).toBe(0);
  });
  it('os ajustes de som ficam nas Configurações, fora da barra do treino', () => {
    treino = true;
    const h = D.barraHtml();
    expect(h).toContain('data-act="treino-pausa"');
    expect(h).not.toContain('som');
  });
});
