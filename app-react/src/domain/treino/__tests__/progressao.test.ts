// @vitest-environment node
/** MeuTreino: equivalência com o original da sugestão de carga, do ajuste pela prontidão e dos detalhes do exercício. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { addD, hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { EX } from '../dados/biblioteca';
import { REG } from '../dados/regras';
import { exsDoDia } from '../nota';
import { ehBarra, fmtDesc, fmtR, grupoEx, ladosEx, rdAj, rdSug, sugestao } from '../progressao';
import type { CtxHist } from '../sessoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function ctx(r: () => number): CtxHist {
  const DB = semearDemoTreino() as Record<string, any>;
  const sess: Record<string, any> = Object.fromEntries(Object.entries(DB).filter(([k]) => k.includes('/sessoes/')).map(([k, v]) => [k.split('/').pop()!, clone(v)]));
  for (const s of Object.values(sess)) for (const it of s.itens) {
    if (r() < 0.3) it.dor = Math.floor(r() * 10);
    for (const z of it.ser) { if (r() < 0.5) z.rir = Math.floor(r() * 5); if (r() < 0.2) z.r = Math.floor(r() * 16); if (r() < 0.1) z.kg = ''; if (r() < 0.05) z.x = 1; }
  }
  const cfg = clone(DB['users/demo/treino/config']);
  if (r() < 0.3) cfg.parq = [true];
  if (r() < 0.3) { cfg.dores = [{ reg: ['lombar', 'joelho', 'ombro'][Math.floor(r() * 3)], cond: r() < 0.5 ? 'hernia' : '', provoca: [] }]; cfg.dorResp = { r: 'pior', em: addD(hoje(), -Math.floor(r() * 10)) }; }
  if (r() < 0.3) cfg.rdAj = { data: r() < 0.7 ? hoje() : addD(hoje(), -1), ok: r() < 0.8, tipo: ['folga', 'reduzido', 'recup'][Math.floor(r() * 3)] };
  return { cad: DB['users/demo'].cad, cfg, plano: DB['users/demo/treino/plano'], hoje: hoje(), sess, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
}

beforeAll(() => { O = carregarOriginal().__O; });

// mudanças de 30/12/2026 (cargas paradas, barra assistida, posição parada) ficam fora da comparação com o original
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('progressão e detalhes', () => {
  it('sugestão de carga igual ao original para cada exercício do plano, em kg e lb', () => {
    const r = rng(3);
    let n = 0;
    for (let i = 0; i < 60; i++) {
      const c = ctx(r), u = r() < 0.3 ? 'lb' : 'kg';
      Object.assign(O.S, clone({ cad: c.cad, cfg: c.cfg, plano: c.plano, sess: c.sess, unid: u, ativo: null }));
      expect(rdAj(c)).toBe(O.rdAj());
      for (const d of (c.plano as any).dias) {
        const exs = exsDoDia(c, d, 'academia');
        d.slots.forEach((sl: any, j: number) => {
          const ex = exs[j];
          if (!ex) return;
          const a = sugestao(c, ex, sl, u), b = O.sugestao(O.EX[ex.id], clone(sl));
          expect(a, ex.id).toEqual(b ? clone(b) : null);
          if (a) n++;
        });
      }
    }
    expect(n).toBeGreaterThan(500);
  });
  it('ajuste pela prontidão (rdSug) em 3000 análises', () => {
    const r = rng(9);
    const v = () => (r() < 0.15 ? null : [0, 0.25, 0.4, 0.5, 0.75, 1][Math.floor(r() * 6)]!);
    for (let i = 0; i < 3000; i++) {
      const an: any = { score: r() < 0.1 ? null : Math.floor(r() * 101), n: { sq: v(), sh: v(), ac: v(), es: v(), rm: v(), dor: v(), di: v() }, r: { dor: ['nao', 'leve', 'moderada', 'intensa'][Math.floor(r() * 4)] }, cargaAlta: r() < 0.2, dorFort: r() < 0.15 };
      expect(rdSug(an)).toBe(O.rdSug(clone(an)));
    }
  });
  it('grupo, lados, faixa, barra e descanso de toda a biblioteca', () => {
    for (const ex of Object.values(EX)) {
      const x = O.EX[ex.id];
      expect([grupoEx(ex), ladosEx(ex.id), ehBarra(ex)]).toEqual([O.grupoEx(x), O.ladosEx(ex.id), O.ehBarra(x)]);
      for (const sl of [{ lo: 8, hi: 12 }, { seg: '30 s', lo: 1, hi: 1 }] as any[]) expect(fmtR(ex, sl)).toBe(O.fmtR(x, sl));
    }
    for (const d of [15, 30, 45, 60, 90, 119, 120, 150, 180, 240]) expect(fmtDesc(d)).toBe(O.fmtDesc(d));
    expect(Object.keys(REG).length).toBeGreaterThan(5);
  });
});
