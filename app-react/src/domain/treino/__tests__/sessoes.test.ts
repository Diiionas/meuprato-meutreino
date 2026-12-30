// @vitest-environment node
/** MeuTreino: equivalência com o original do histórico (semana, constância, cargas paradas, calendário, pesagem). */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { addD, hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { assimMedida, cautela, diaInfo, diasSemPeso, estagnados, pedeLeve, proximoDia, pronto, segDe, semanaSess, seqSemanas, seriesSess, sessL, volSess, type CtxHist } from '../sessoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** perfis a partir da demonstração, com variações sorteadas */
function ctx(r: () => number): CtxHist {
  const DB = semearDemoTreino(Date.now() - Math.floor(r() * 40) * 864e5) as Record<string, any>;
  const col = (p: string) => Object.fromEntries(Object.entries(DB).filter(([k]) => k.startsWith('users/demo/' + p + '/')).map(([k, v]) => [k.split('/').pop()!, { id: k.split('/').pop(), ...v }]));
  const sess = col('sessoes'), aero = col('aerobio'), dias = col('dias');
  for (const k of Object.keys(sess)) if (r() < 0.15) delete sess[k]; else if (r() < 0.2) sess[k].rpe = 'Difícil';
  const regT: Record<string, any> = {};
  for (let i = 0; i < 30; i++) if (r() < 0.2) { const d = addD(hoje(), -i - Math.floor(r() * 10)); regT[d] = { data: d, peso: 80 + r() * 5 }; }
  const avalT = r() < 0.5 ? [{ data: addD(hoje(), -5), coxa: 55 + r() * 4, coxa_o: 56, braco: 33, braco_o: 33 + r() * 3, ladoMed: r() < 0.5 ? 'esq' : 'dir' }] : [];
  const cfg = { ...DB['users/demo/treino/config'], diasSem: [1, 2, 3, 4, 5, 6, 0].filter(() => r() < 0.6), nivel: ['Iniciante', 'Intermediário', 'Avançado'][Math.floor(r() * 3)] };
  if (r() < 0.3) cfg.parq = [true]; if (r() < 0.2) cfg.parqLib = hoje(); if (r() < 0.3) cfg.leveIni = addD(hoje(), -70);
  if (r() < 0.2) delete cfg.criado;
  return { cad: DB['users/demo'].cad, cfg, plano: r() < 0.1 ? null : DB['users/demo/treino/plano'], hoje: hoje(), sess, aero, dias, regT, avalT,
    integra: r() < 0.3 ? { nutricao: false } : {}, dieta: r() < 0.3 ? null : DB['users/demo/dados/plano'] };
}
function noOriginal(c: CtxHist) {
  Object.assign(O.S, clone({ cad: c.cad, cfg: c.cfg, plano: c.plano, sess: c.sess, aero: c.aero, dias: c.dias, regT: c.regT, avalT: c.avalT, integra: c.integra, dieta: c.dieta }));
}

beforeAll(() => { O = carregarOriginal().__O; });

// mudanças de 30/12/2026 (cargas paradas, barra assistida, posição parada) ficam fora da comparação com o original
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('histórico do MeuTreino', () => {
  it('mesmos resultados do original em 150 perfis', () => {
    const r = rng(5);
    for (let i = 0; i < 150; i++) {
      const c = ctx(r); noOriginal(c);
      expect([pronto(c), cautela(c)]).toEqual([O.pronto(), O.cautela()]);
      expect(sessL(c).map((s) => s.id)).toEqual(O.sessL().map((s: any) => s.id));
      expect(proximoDia(c)?.k ?? null).toBe(O.proximoDia()?.k ?? null);
      for (const s of sessL(c)) expect([volSess(s), seriesSess(s)]).toEqual([O.volSess(s), O.seriesSess(s)]);
      const seg = segDe(hoje());
      expect(seg).toBe(O.segDe(hoje()));
      expect(semanaSess(c, seg).length).toBe(O.semanaSess(seg).length);
      expect(seqSemanas(c)).toBe(O.seqSemanas());
      expect(estagnados(c)).toEqual(clone(O.estagnados()));
      if (c.plano) expect(pedeLeve(c)).toBe(O.pedeLeve());
      for (let k = -10; k <= 7; k++) { const d = addD(hoje(), k); expect(clone(diaInfo(c, d))).toEqual(clone(O.diaInfo(d))); }
      expect(diasSemPeso(c)).toEqual(clone(O.diasSemPeso()));
      expect(assimMedida(c)).toEqual(clone(O.assimMedida()));
    }
  }, 120_000);
});
