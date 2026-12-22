import { afterEach, describe, expect, it } from 'vitest';
import { exerciciosHtml, FILTROS_EX0 } from './telaExercicios';

const g = globalThis as { I18N?: unknown };
const achou = (busca: string) => /<b>Supino reto com barra<\/b>/.test(exerciciosHtml({ cfg: {}, cad: {}, sess: [], aer: [] } as never, 'lib', { ...FILTROS_EX0, busca, exLim: 999 }, 'kg'));

describe('busca da biblioteca em inglês', () => {
  const antes = g.I18N;
  afterEach(() => { g.I18N = antes; });
  it('acha pelo nome traduzido, sem ligar para maiúsculas, e continua achando em português', () => {
    g.I18N = { lang: 'en', t: (s: string) => (s === 'Supino reto com barra' ? 'Barbell bench press' : s) };
    expect(achou('BARBELL bench')).toBe(true);
    expect(achou('supino reto')).toBe(true);
    expect(achou('squat')).toBe(false);
  });
  it('em português não procura no inglês', () => {
    g.I18N = { lang: 'pt', t: () => 'Barbell bench press' };
    expect(achou('barbell bench')).toBe(false);
  });
});
