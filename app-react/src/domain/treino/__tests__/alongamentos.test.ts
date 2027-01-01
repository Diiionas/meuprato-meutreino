// @vitest-environment node
/** MeuTreino: aquecimento e pós-treino (mobilidade do coach, listas e blocos do treino) iguais ao original. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { alDe, alTreinoHtml, mobNotasHtml, mobPlano } from '../alongamentos';
import { REG } from '../dados/regras';
import { AL_MO } from '../alongamentos';
import type { CtxHist } from '../sessoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
beforeAll(() => { O = carregarOriginal().__O; });

// mudanças de 30/12/2026 (cargas paradas, barra assistida, posição parada) ficam fora da comparação com o original
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('alongamentos do treino', () => {
  it('mesmos blocos, listas e notas em 300 perfis', () => {
    const r = rng(41);
    const DB = semearDemoTreino() as Record<string, any>;
    const MO = AL_MO().map((x) => x.id);
    for (let i = 0; i < 300; i++) {
      const cfg: any = clone(DB['users/demo/treino/config']);
      cfg.esp = ['g', 'h', 'd', 'o', 'fv'].filter(() => r() < 0.2);
      cfg.dores = Object.keys(REG).filter(() => r() < 0.25).map((reg) => ({ reg, ponto: r() < 0.3 ? (REG[reg]!.pontos.at(-1) || '') : (r() < 0.3 ? 'virilha' : ''), cond: r() < 0.4 ? 'hernia' : '', provoca: REG[reg]!.mov.map((m) => m[0]).filter(() => r() < 0.4) }));
      const plano: any = clone(DB['users/demo/treino/plano']);
      if (r() < 0.4) plano.along = Object.fromEntries(plano.dias.filter(() => r() < 0.6).map((d: any) => [d.k, { aq: r() < 0.7 ? MO.filter(() => r() < 0.05) : undefined, pos: r() < 0.5 ? MO.filter(() => r() < 0.05) : undefined }]));
      const cad = { ...DB['users/demo'].cad, idade: r() < 0.2 ? '70' : '30' };
      const c: CtxHist = { cad, cfg, plano, hoje: hoje(), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
      const feitos: Record<string, Record<string, boolean>> = {};
      for (const d of plano.dias) for (const t of ['aq', 'pos'] as const) feitos[d.k + t] = Object.fromEntries(alDe(c, d.k)[t].filter(() => r() < 0.4).map((id) => [id, true]));
      Object.assign(O.S, clone({ cad, cfg, plano, alFeito: feitos }));
      const M = mobPlano(c), M2 = O.mobPlano();
      expect({ aq: M.aq, pos: M.pos, notas: M.notas, ev: [...M.ev] }).toEqual({ aq: M2.aq, pos: M2.pos, notas: M2.notas, ev: [...M2.ev] });
      expect(mobNotasHtml(c)).toBe(O.mobNotasHtml());
      for (const d of plano.dias) {
        expect(alDe(c, d.k)).toEqual(clone(O.alDe(d.k)));
        for (const t of ['aq', 'pos'] as const) for (const A of [false, true]) expect(alTreinoHtml(c, d, t, A, feitos[d.k + t]), d.k + t).toBe(O.alTreinoHtml(clone(d), t, A ? {} : null));
      }
    }
  });
});
