// @vitest-environment node
/** MeuTreino: a demonstração de cada exercício (animação, quadros ou imagens) gera o mesmo SVG/HTML do original. */
import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { anSvg } from '../animacao';
import { EX } from '../dados/biblioteca';
import { ANIMS } from '../dados/midia';
import { animEx, thumbEx } from '../demonstracao';

describe('demonstrações', () => {
  it('animEx e miniatura iguais ao original para toda a biblioteca', () => {
    const O = carregarOriginal().__O;
    let n = 0;
    for (const id of Object.keys(EX)) {
      for (const cls of ['', 'mini']) expect(animEx(id, cls), id).toBe(O.animEx(id, cls));
      expect(thumbEx(id)).toBe(O.thumbEx(id));
      if (animEx(id)) n++;
    }
    for (const [id, d] of Object.entries(ANIMS)) expect(anSvg(d, false), id).toBe(O.anSvg(O.ANIMS[id], false));
    expect(n).toBeGreaterThan(600);
  });
});
