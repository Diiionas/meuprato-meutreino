/** O apito do descanso toca junto com a música de outros apps (sessão 'ambient' e Web Audio, sem <audio>). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let contextos = 0, notas = 0, ganhos: number[] = [], audios = 0, mudos = 0, estado = 'running';
class ContextoFalso {
  state = estado; currentTime = 0; destination = {};
  constructor() { contextos++; }
  resume() { this.state = 'running'; return Promise.resolve(); }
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
const toque = () => dispatchEvent(new Event('click'));

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  localStorage.clear();
  contextos = notas = audios = mudos = 0; ganhos = []; estado = 'running'; sessaoAudio.type = 'auto';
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
  D.ligarDescanso();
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
    D.iniciaTimer(60);
    expect(sessaoAudio.type).toBe('ambient');
    vi.advanceTimersByTime(59_000);
    expect(notas).toBe(0);
    vi.advanceTimersByTime(3_000);
    expect(notas).toBe(3);
    expect([contextos, audios, sessaoAudio.type]).toEqual([1, 0, 'ambient']);
  });
  it('áudio interrompido pelo iPhone é retomado na hora do apito', async () => {
    treino = true; estado = 'interrupted';
    D.apito();
    await vi.advanceTimersByTimeAsync(0);
    expect(notas).toBe(3);
  });
  it('com o som desligado não apita nem abre o áudio', () => {
    treino = true; som = false;
    toque(); D.iniciaTimer(10);
    vi.advanceTimersByTime(12_000);
    expect([contextos, notas]).toEqual([0, 0]);
  });
  it('o volume escolhido muda a força do apito', () => {
    treino = true;
    const pico = (v: typeof vol) => { vol = v; ganhos = []; D.apito(); return Math.max(...ganhos); };
    expect(pico('alto')).toBeGreaterThan(pico('normal'));
    expect(pico('normal')).toBeGreaterThan(pico('baixo'));
    expect(D.volumeApito('qualquer')).toBe('normal');
  });
  it('do começo ao fim do descanso, nunca vira tocador de música, mesmo para quem tinha ligado o apito com a tela bloqueada', () => {
    treino = true;
    const tipos: string[] = [];
    Object.defineProperty(navigator, 'audioSession', { value: { get type() { return tipos.at(-1) ?? 'auto'; }, set type(v: string) { tipos.push(v); } }, configurable: true });
    D.iniciaTimer(60); D.ajustarDescanso(15); toque(); D.pausar(); D.retomar(); D.pularDescanso();
    D.iniciaTimer(5); vi.advanceTimersByTime(7_000);
    expect(notas).toBe(3);
    expect([tipos, audios]).toEqual([['ambient'], 0]);
  });
  it('um som mudo mantém o áudio acordado só enquanto o descanso conta', () => {
    treino = true;
    D.iniciaTimer(60);
    expect(mudos).toBe(1);
    D.ajustarDescanso(15);
    expect(mudos).toBe(1);
    D.pausar();
    expect(mudos).toBe(0);
    D.retomar();
    expect(mudos).toBe(1);
    D.pularDescanso();
    expect(mudos).toBe(0);
    D.iniciaTimer(5); vi.advanceTimersByTime(7_000);
    expect(mudos).toBe(0);
  });
  it('os ajustes de som ficam nas Configurações, fora da barra do treino', () => {
    treino = true;
    const h = D.barraHtml();
    expect(h).toContain('data-act="treino-pausa"');
    expect(h).not.toContain('som');
  });
});
