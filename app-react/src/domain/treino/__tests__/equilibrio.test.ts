// @vitest-environment node
/** MeuTreino: cada músculo perto de 10 séries por semana na musculação tradicional, sem passar do tempo. */
import { afterEach, describe, expect, it } from 'vitest';
import { COMPAT } from '../compat';
import { PAD_G } from '../dados/biblioteca';
import { MUSCULOS_META, seriesSemana } from '../equilibrio';
import { gerarPlano, tempoDia, type PlanoGerado } from '../montagem';
import { exsDoDia } from '../nota';
import type { CfgTreino, CtxTreino } from '../tipos';

const ctx = (cfg: CfgTreino & { n: number }, objetivo = 'Hipertrofia', idade = '35'): CtxTreino => {
  const { n, ...resto } = cfg;
  return { cad: { objetivo, idade }, cfg: { locais: ['academia'], estiloT: 'trad', estilo: 'auto', diasSem: [1, 2, 3, 4, 5, 6].slice(0, n), ...resto }, plano: null, hoje: '2026-12-28' };
};
const series = (c: CtxTreino, p: PlanoGerado) => seriesSemana(c, p.dias);
const NIVEIS = ['Iniciante', 'Intermediário', 'Avançado'];
afterEach(() => { COMPAT.original = false; });

describe('equilíbrio da semana', () => {
  it('superiores, intermediário, 4 dias de 60 min: peito igual às costas e 2 exercícios de cada', () => {
    const c = ctx({ n: 4, nivel: 'Intermediário', duracao: 60 });
    COMPAT.original = true;
    const antes = series(c, gerarPlano(c));
    expect([antes['Peito'], antes['Costas']]).toEqual([6, 12]);
    COMPAT.original = false;
    const p = gerarPlano(c), v = series(c, p);
    expect(v['Peito']).toBeGreaterThanOrEqual(10);
    for (const d of p.dias.filter((x) => x.nome === 'Superior')) for (const g of ['Peito', 'Costas']) {
      expect(d.slots.filter((x) => PAD_G[x.pd] === g).length, `${d.k} ${g}`).toBe(2);
    }
  });

  it('4 a 6 dias de 60 min ou mais: todos os músculos entre 8 e 13 séries', () => {
    for (const nivel of NIVEIS) for (const n of [4, 5, 6]) for (const duracao of [60, 75]) for (const o of ['Hipertrofia', 'Emagrecimento']) {
      const c = ctx({ n, nivel, duracao }, o), v = series(c, gerarPlano(c));
      for (const g of MUSCULOS_META) {
        expect(v[g], `${nivel} ${n}d ${duracao}min ${o} ${g}`).toBeGreaterThanOrEqual(8);
        expect(v[g], `${nivel} ${n}d ${duracao}min ${o} ${g}`).toBeLessThanOrEqual(13);
      }
    }
  });

  it('todas as divisões: respeita o tempo e não repete exercício no dia', () => {
    for (const estilo of ['full', 'ul', 'ppl', 'abc', 'abcd', 'abcde']) for (const nivel of NIVEIS) for (const n of [2, 3, 5]) for (const duracao of [30, 45, 75]) {
      const c = ctx({ n, nivel, duracao, estilo }), p = gerarPlano(c);
      for (const d of p.dias) {
        const onde = `${estilo} ${nivel} ${n}d ${duracao}min ${d.k}`, ids = exsDoDia({ ...c, plano: p }, d, 'academia').map((x) => x?.id);
        expect(tempoDia(d), onde).toBeLessThanOrEqual(duracao);
        expect(new Set(ids).size, onde).toBe(ids.length);
        d.slots.forEach((x, i) => { if (x.bs) expect(d.slots[i + 1], onde).toBeTruthy(); });
      }
    }
  });

  it('menor de 18 anos: no máximo 3 séries por exercício', () => {
    const c = ctx({ n: 3, nivel: 'Avançado', duracao: 90 }, 'Hipertrofia', '16');
    for (const d of gerarPlano(c).dias) for (const x of d.slots) expect(x.s).toBeLessThanOrEqual(3);
  });

  it('gestante e estilos com formato próprio ficam como eram (funcional e calistenia: ver estilos3012.test.ts)', () => {
    for (const cfg of [{ esp: ['g'] }, { estiloT: 'circ' }, { estiloT: 'cross' }, { estiloT: 'hib' }]) {
      const c = ctx({ n: 4, nivel: 'Intermediário', duracao: 60, ...cfg });
      const novo = gerarPlano(c);
      COMPAT.original = true;
      /* única mudança: a barra negativa do Cross passou para 4 a 6 repetições */
      const semNeg = (p: PlanoGerado) => ({ ...p, bib: 2, dias: p.dias.map((d) => ({ ...d, slots: d.slots.map((x) => (x.esc?.academia === 'barra_neg' ? { ...x, lo: 0, hi: 0 } : x)) })) });
      expect(semNeg(novo)).toEqual(semNeg(gerarPlano(c)));
      COMPAT.original = false;
    }
  });
});
