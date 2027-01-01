// @vitest-environment node
/** MeuTreino: textos do exercício no treino (informações, passo a passo, método, aquecimento, dor) iguais ao original. */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { COMPAT } from '../compat';
import { addD, hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { EX } from '../dados/biblioteca';
import { REG } from '../dados/regras';
import { aquecHtml, dorExecHtml, metodoHtml } from '../detalhes';
import { infoEx, passos7Html } from '../info';
import { gerarPlano } from '../montagem';
import { exsDoDia } from '../nota';
import { sugestao } from '../progressao';
import type { CtxHist } from '../sessoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
beforeAll(() => { O = carregarOriginal().__O; });

describe('textos do exercício', () => {
  afterEach(() => { COMPAT.original = false; });
  it('infoEx e passo a passo de toda a biblioteca', () => {
    COMPAT.original = true;
    for (const id of Object.keys(EX)) {
      expect(clone(infoEx(id)), id).toEqual(clone(O.infoEx(id)));
      expect(passos7Html(id), id).toBe(O.passos7Html(id));
    }
  });
  it('método, aquecimento e dor em planos de todos os estilos', () => {
    const r = rng(21);
    const DB = semearDemoTreino() as Record<string, any>;
    const sess = Object.fromEntries(Object.entries(DB).filter(([k]) => k.includes('/sessoes/')).map(([k, v]) => [k.split('/').pop()!, v]));
    let n = 0;
    for (let i = 0; i < 80; i++) {
      const cfg: any = { ...clone(DB['users/demo/treino/config']), estiloT: ['trad', 'func', 'cross', 'circ', 'calis', 'hib'][i % 6], nivel: ['Iniciante', 'Intermediário', 'Avançado'][Math.floor(r() * 3)], duracao: [30, 45, 60, 90][Math.floor(r() * 4)], diasSem: [1, 2, 3, 4, 5, 6].filter(() => r() < 0.6) };
      if (r() < 0.3) cfg.parq = [true];
      if (r() < 0.4) { const reg = ['lombar', 'joelho', 'ombro', 'punho'][Math.floor(r() * 4)]!; cfg.dores = [{ reg, cond: r() < 0.5 ? 'hernia' : '', provoca: [], voltaDesde: r() < 0.5 ? addD(hoje(), -10) : undefined }]; cfg.dorResp = r() < 0.5 ? { r: 'pior', em: addD(hoje(), -2) } : undefined; }
      const cad = { ...DB['users/demo'].cad, objetivo: ['Hipertrofia', 'Recomposição corporal', 'Emagrecimento', 'Desempenho esportivo'][Math.floor(r() * 4)] };
      const base: CtxHist = { cad, cfg, plano: null, hoje: hoje(), sess, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
      const plano = gerarPlano(base);
      if (r() < 0.3) (plano as any).formato = 'circuito';
      const c: CtxHist = { ...base, plano };
      const u = r() < 0.3 ? 'lb' : 'kg', AJ = [null, 'reduzido', 'folga'][Math.floor(r() * 3)] as any;
      Object.assign(O.S, clone({ cad, cfg, plano, sess, unid: u, ativo: null }));
      for (const d of plano.dias) {
        const exs = exsDoDia(c, d, 'academia');
        d.slots.forEach((sl, j) => {
          const ex = exs[j];
          if (!ex) return;
          const x = O.EX[ex.id], D = clone(d);
          // o original procura o espaço dentro do dia pelo próprio objeto: passa o espaço da mesma cópia
          expect(metodoHtml(c, j, ex, sl, d), ex.id).toBe(O.metodoHtml(j, x, D.slots[j], D, 0));
          const sg = sugestao(c, ex, sl, u);
          expect(aquecHtml(c, j, ex, sl, d, sg, AJ, u), ex.id).toBe(O.aquecHtml(j, x, D.slots[j], D, sg ? clone(sg) : null, AJ));
          expect(dorExecHtml(c, ex, sl)).toBe(O.dorExecHtml(x, clone(sl)));
          n++;
        });
      }
    }
    expect(n).toBeGreaterThan(1000);
    expect(Object.keys(REG).length).toBeGreaterThan(0);
  });
});
