/** Botões − e + da carga acima do teclado do celular. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { conferirBarraCarga, ligarBarraCarga } from '../barraCarga';

let desligar = () => {}, toque = true;
const mudou = vi.fn();
const barra = () => document.querySelector<HTMLElement>('.barra-carga')!;
beforeEach(() => {
  toque = true;
  mudou.mockClear();
  vi.stubGlobal('matchMedia', () => ({ matches: toque }));
  document.body.innerHTML = '<div id="v-treino"><input id="kg" data-set="kg" data-passo="2.5" data-u="kg"><input id="reps" data-set="r"></div>';
  desligar = ligarBarraCarga(mudou);
});
afterEach(() => { desligar(); vi.unstubAllGlobals(); });
const el = (id: string) => document.getElementById(id) as HTMLInputElement;

describe('barra − e + da carga', () => {
  it('aparece só com o campo de carga em foco e muda a carga pelo passo', () => {
    expect(barra().hidden).toBe(true);
    el('kg').focus();
    expect(barra().hidden).toBe(false);
    const [menos, mais] = [...barra().querySelectorAll('button')];
    expect(mais!.textContent!.replace(/\u00a0/g, ' ')).toBe('+ 2,5 kg');
    mais!.click(); menos!.click();
    expect(mudou.mock.calls).toEqual([[el('kg'), 2.5], [el('kg'), -2.5]]);
    el('reps').focus();
    expect(barra().hidden).toBe(true);
  });
  it('tocar na barra não fecha o teclado', () => {
    el('kg').focus();
    const e = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    barra().querySelector('button')!.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
  });
  it('some quando a tela é redesenhada sem o campo e quando desliga', () => {
    el('kg').focus();
    const velho = el('kg');
    velho.remove();
    conferirBarraCarga();
    expect(barra().hidden).toBe(true);
    desligar();
    expect(barra()).toBeNull();
  });
  it('no computador os botões continuam no campo e a barra não aparece', () => {
    toque = false;
    el('kg').focus();
    expect(barra().hidden).toBe(true);
  });
});
