/** Apito com a tela bloqueada (dez/2026): o descanso vira uma faixa de áudio que termina no apito. */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const tocadas: { src: string; play: number; pause: number }[] = [];
class AudioFalso {
  src = ''; paused = true; preload = ''; muted = false; currentTime = 0;
  constructor(src?: string) { if (src) this.src = src; tocadas.push(this as unknown as { src: string; play: number; pause: number }); (this as unknown as { play_: number }).play_ = 0; }
  setAttribute() {} addEventListener() {} removeAttribute() { this.src = ''; } load() {}
  play() { this.paused = false; (this as unknown as { n: number }).n = ((this as unknown as { n: number }).n || 0) + 1; return Promise.resolve(); }
  pause() { this.paused = true; }
}
let urls = 0;
beforeAll(() => {
  vi.stubGlobal('Audio', AudioFalso);
  URL.createObjectURL = (() => 'blob:faixa' + ++urls) as typeof URL.createObjectURL;
  URL.revokeObjectURL = (() => {}) as typeof URL.revokeObjectURL;
});
afterAll(() => vi.unstubAllGlobals());

const D = await import('../descanso');

describe('apito com a tela bloqueada', () => {
  it('ligado: o descanso toca uma faixa até o apito; pular ou pausar para a faixa; desligado: nada toca', () => {
    let bloq = true;
    const sess = { ini: Date.now() };
    D.configurarDescanso({ som: () => true, bloq: () => bloq, toast: () => {}, ativo: () => true, sessao: () => sess });
    D.iniciaTimer(90);
    expect(D._trilhaAtiva()).toBe(true);
    const faixa = tocadas.find((a) => a.src.startsWith('blob:faixa'))!;
    expect(faixa).toBeTruthy();
    expect((faixa as unknown as { paused: boolean }).paused).toBe(false);
    D.pularDescanso();
    expect(D._trilhaAtiva()).toBe(false);
    expect((faixa as unknown as { paused: boolean }).paused).toBe(true);
    D.iniciaTimer(60);
    expect(D._trilhaAtiva()).toBe(true);
    D.ajustarDescanso(15); // refaz a faixa com o novo tempo
    expect(D._trilhaAtiva()).toBe(true);
    D.pausar();
    expect(D._trilhaAtiva()).toBe(false);
    D.encerrarRelogio();
    bloq = false;
    D.iniciaTimer(60);
    expect(D._trilhaAtiva()).toBe(false);
    D.encerrarRelogio();
  });
  it('a opção fica nos ajustes de som, abertos pela barra do treino', () => {
    expect(D.barraHtml()).toContain('data-act="som-descanso"');
    expect(D.somDescansoHtml()).toContain('data-act="som-bloq"');
  });
});
