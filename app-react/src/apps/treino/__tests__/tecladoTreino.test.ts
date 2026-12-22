/** Teclado próprio do treino: números, − e + e avanço até concluir a série. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { conferirTecladoTreino, ligarTecladoTreino } from '../tecladoTreino';

let desligar = () => {}, toque = true;
const carga = vi.fn(), mudou = vi.fn(), feita = vi.fn();
const TELA = '<div class="sets"><div class="set"><label id="lk"><input id="kg" data-set="kg" data-passo="2.5" data-u="kg" data-i="0" data-j="0" value="20"></label><label id="lr"><input id="reps" data-set="r" data-i="0" data-j="0" placeholder="8"></label><button data-act="set-ok" aria-pressed="false">ok</button></div></div><p id="fora">x</p>';
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const teclado = () => document.querySelector<HTMLElement>('.tt')!;
const t = (k: string) => teclado().querySelector<HTMLButtonElement>(`[data-k="${k}"]`)!;
beforeEach(() => {
  toque = true;
  [carga, mudou, feita].forEach((f) => f.mockClear());
  vi.stubGlobal('matchMedia', () => ({ matches: toque }));
  vi.stubGlobal('scrollBy', vi.fn());
  document.body.innerHTML = `<div id="v-treino">${TELA}</div>`;
  document.querySelector('[data-act="set-ok"]')!.addEventListener('click', feita);
  desligar = ligarTecladoTreino({ carga, mudou });
});
afterEach(() => { desligar(); vi.unstubAllGlobals(); });

describe('teclado do treino', () => {
  it('tocar na carga abre o teclado do app sem dar foco ao campo (o do iPhone não abre)', () => {
    el('lk').click();
    expect(teclado().hidden).toBe(false);
    expect(document.activeElement).toBe(document.body);
    expect(t('mais').textContent!.replace(/\u00a0/g, ' ')).toBe('+ 2,5 kg');
    t('mais').click(); t('menos').click();
    expect(carga.mock.calls).toEqual([[el('kg'), 2.5], [el('kg'), -2.5]]);
  });
  it('o primeiro número substitui a carga, com uma vírgula só, e apagar tira o último', () => {
    el('lk').click();
    for (const k of ['2', '7', 'dec', 'dec', '5']) t(k).click();
    expect(el('kg').value).toBe('27,5');
    t('apagar').click();
    expect(el('kg').value).toBe('27,');
    expect(mudou).toHaveBeenLastCalledWith(el('kg'));
  });
  it('Próximo vai para as repetições e Feita conclui a série e fecha', () => {
    el('lk').click();
    t('ok').click();
    expect(t('ok').textContent).toBe('Feita');
    expect(t('dec').disabled).toBe(true);
    t('mais').click();
    expect(el('reps').value).toBe('9'); // parte da sugestão
    t('ok').click();
    expect(feita).toHaveBeenCalledTimes(1);
    expect(teclado().hidden).toBe(true);
  });
  it('não desmarca uma série já concluída', () => {
    document.querySelector('[data-act="set-ok"]')!.setAttribute('aria-pressed', 'true');
    el('lr').click(); t('ok').click();
    expect(feita).not.toHaveBeenCalled();
  });
  it('tocar fora fecha; redesenhar mantém o mesmo campo ou fecha se ele sumiu', () => {
    el('lk').click(); el('fora').click();
    expect(teclado().hidden).toBe(true);
    el('lk').click();
    document.getElementById('v-treino')!.innerHTML = TELA;
    conferirTecladoTreino();
    expect(el('kg').classList.contains('tt-alvo')).toBe(true);
    document.getElementById('v-treino')!.innerHTML = '';
    conferirTecladoTreino();
    expect(teclado().hidden).toBe(true);
  });
  it('no computador o campo funciona como antes', () => {
    toque = false;
    el('lk').click();
    expect(teclado().hidden).toBe(true);
  });
});
