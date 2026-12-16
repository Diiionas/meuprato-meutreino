// @vitest-environment node
/** Equivalência com o original: indicadores da avaliação, classificação e assimetrias. */
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../tools/oraculo.mjs';
import { assimAv, classInd, indic } from '../avaliacao/avaliacao';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
beforeAll(() => { O = carregarOriginal().__O; });
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const json = (x: unknown) => JSON.parse(JSON.stringify(x ?? null));

describe('avaliação igual ao original', () => {
  it('1000 avaliações aleatórias', () => {
    const r = rng(3);
    const opc = (p: number, a: number, b: number) => (r() < p ? String(Math.round((a + r() * (b - a)) * 10) / 10).replace(r() < 0.5 ? '.' : '#', ',') : r() < 0.5 ? '' : undefined);
    for (let n = 0; n < 1000; n++) {
      const cad = { sexo: r() < 0.5 ? 'Feminino' : 'Masculino', idade: String(13 + Math.floor(r() * 60)), altura: String(145 + Math.floor(r() * 50)) };
      const x: Record<string, unknown> = { peso: opc(0.8, 40, 140), cintura: opc(0.7, 55, 140), quadril: opc(0.6, 70, 140), pescoco: opc(0.6, 28, 48), abdomen: opc(0.5, 60, 140), altura: opc(0.3, 150, 200), braco: opc(0.5, 22, 45), braco_o: opc(0.5, 22, 45), coxa: opc(0.5, 40, 70), coxa_o: opc(0.5, 40, 70), ladoMed: r() < 0.5 ? 'esq' : 'dir' };
      O.S.cad = { ...cad };
      const I = indic(x, cad);
      expect(I).toEqual(json(O.indic(x)));
      for (const k of ['imc', 'rce', 'rcq', 'gNavy'] as const) if (I[k] != null) expect(classInd(k, I[k]!, cad)).toEqual(O.classInd(k, I[k]));
      expect(assimAv(x)).toEqual(json(O.assimAv(x)));
    }
  });
});
