// @vitest-environment node
/** Equivalência com o original: dados fictícios do painel e indicadores em vários períodos. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../tools/oraculo.mjs';
import { biCalc, biDemo, continuidade, somaDias } from '../admin/bi';
import { hoje } from '../../shared/lib/format';
import { COMPAT } from '../treino/compat';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
// os preços da demonstração mudaram de propósito (tabela de dez/2026)
beforeAll(() => { COMPAT.original = true; O = carregarOriginal().__O; });
afterAll(() => { COMPAT.original = false; });
const semEm = (x: any) => ({ ...x, em: '' });
const json = (x: unknown) => JSON.parse(JSON.stringify(x, (_k, v) => (v && typeof v === 'object' && typeof v.has === 'function' && typeof v.size === 'number' ? [...v] : typeof v === 'function' ? undefined : v)));

describe('painel do administrador igual ao original', () => {
  it('dados da demonstração e indicadores', () => {
    const hj = hoje();
    const B = biDemo(hj);
    const Bo = O.biDemo();
    expect(semEm(json(B))).toEqual(semEm(json(Bo)));
    O.S.bi = Bo;
    for (const per of [{ dias: 7 }, { dias: 30 }, { dias: 90 }, { dias: 0, ini: somaDias(hj, -60), fim: somaDias(hj, -10) }, undefined]) {
      O.S.biPer = per;
      const C = biCalc(B, per, hj), Co = O.biCalc();
      expect(json(C)).toEqual(json(Co));
      expect(json(C.porMes((m) => m + '!'))).toEqual(json(Co.porMes((m: string) => m + '!')));
      for (const t of ['acesso', 'dieta_gerada', 'registro_dia', 'sessao_concluida']) { expect(C.cont(t)).toBe(Co.cont(t)); expect(C.contU(t)).toBe(Co.contU(t)); }
      void continuidade(B, C);
    }
  });
});
