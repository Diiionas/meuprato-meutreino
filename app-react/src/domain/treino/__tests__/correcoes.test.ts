/** Revisão de 1º/1/2027: músculos, passo a passo e ilustrações de toda a biblioteca, com tradução das frases novas. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EX } from '../dados/biblioteca';
import { dicaEx, imgId, notaImg } from '../dados/correcoes';
import { IMG } from '../dados/midia';
import { infoEx } from '../info';
import { sugestao } from '../progressao';

const RAIZ = `${process.cwd()}/public-treino/`;
const ORDEM = ['core', 'i18n-dic', 'i18n-ex2', 'i18n-v3', 'i18n-along', 'i18n-sessao', 'i18n-plano', 'i18n-pix', 'i18n-sinc', 'i18n-ux'].map((f) => `${f}.js`);
const MUDOS = new Set(['mo', 'ca']);

describe('revisão dos exercícios', () => {
  it('todo exercício de força tem músculo principal próprio e passo a passo', () => {
    for (const x of Object.values(EX)) {
      const I = infoEx(x.id);
      expect(I.prim, x.id).not.toMatch(/Região da limitação/);
      expect(I.passos.length, x.id).toBeGreaterThan(MUDOS.has(x.pd) ? 0 : 1);
    }
  });
  it('toda ilustração existe, inclusive as emprestadas', () => {
    for (const id of IMG) for (const k of ['-0', '-1']) expect(existsSync(`${RAIZ}ex/${imgId(id)}${k}.webp`), id + k).toBe(true);
    expect(imgId('rot_ext_polia')).toBe('rot_ext_el');
    expect(notaImg('rot_ext_polia')).toBeTruthy();
  });
  it('nome, passos, dica, músculos e cuidados de todos os exercícios têm tradução', () => {
    localStorage.setItem('idioma', 'en');
    for (const f of ORDEM) (0, eval)(readFileSync(`${RAIZ}i18n/${f}`, 'utf8'));
    const I18 = (globalThis as unknown as { I18N: { lang: string; coletar: boolean; falta: Set<string>; t(s: string): string } }).I18N;
    I18.lang = 'en';
    I18.coletar = true;
    for (const x of Object.values(EX)) {
      const I = infoEx(x.id);
      for (const t of [x.n, dicaEx(x), I.prim, I.sec, I.amp, I.cuid, notaImg(x.id) || '', ...I.passos, ...I.ori, ...I.erros]) I18.t(t);
    }
    expect([...I18.falta]).toEqual([]);
  });
});
it('dor alta nos exercícios por tempo não sugere segurar mais', () => {
  const c = { hoje: '2027-01-02', cfg: {}, cad: {}, dias: {}, sess: [{ id: 's', data: '2027-01-01', fim: '1', itens: [{ ex: 'prancha', dor: 8, ser: [{ r: 40 }, { r: 40 }] }] }] } as unknown as Parameters<typeof sugestao>[0];
  const t = sugestao(c, EX.prancha!, { pd: 'core', lo: 20, hi: 40 } as unknown as Parameters<typeof sugestao>[2], 'kg');
  expect(t?.txt).toBe('Na última vez a dor foi 8/10: segure menos tempo ou troque o exercício.');
});
