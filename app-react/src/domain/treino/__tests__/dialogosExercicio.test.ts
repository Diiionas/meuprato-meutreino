// @vitest-environment node
/** MeuTreino: "como fazer" e trocar exercício (lista e busca) iguais ao original. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { EX } from '../dados/biblioteca';
import { REG } from '../dados/regras';
import { dlgComoHtml, dlgTrocar, swLista } from '../dialogosExercicio';
import { gerarPlano } from '../montagem';
import type { CtxHist } from '../sessoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
beforeAll(() => { O = carregarOriginal().__O; O.evento = () => {}; });

// comparação com o app original: regras novas de dez/2026 desligadas (ver compat.ts)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('diálogos de exercício', () => {
  it('"como fazer" de toda a biblioteca', () => {
    let html = '';
    O.abrir = (h: string) => { html = h; };
    for (const id of Object.keys(EX)) { O.dlgComo(id); expect(dlgComoHtml(id), id).toBe(html); }
  });
  it('trocar exercício: lista e busca em 60 perfis', () => {
    const r = rng(5);
    const DB = semearDemoTreino() as Record<string, any>;
    let html = '';
    O.abrir = (h: string) => { html = h; };
    const buscas = ['', 'supino', 'remada halter', 'búlgaro', 'xyz', 'perna', 'costas', 'Rosca'];
    for (let i = 0; i < 60; i++) {
      const cfg: any = { ...clone(DB['users/demo/treino/config']), estiloT: ['trad', 'func', 'calis'][i % 3], casaEq: ['he', 'hkb', ''][i % 3] };
      if (r() < 0.4) { const reg = ['lombar', 'joelho', 'ombro'][Math.floor(r() * 3)]!; cfg.dores = [{ reg, provoca: REG[reg]!.mov.map((m) => m[0]).filter(() => r() < 0.5) }]; }
      if (r() < 0.3) cfg.lims = 'OJ';
      const base: CtxHist = { cad: DB['users/demo'].cad, cfg, plano: null, hoje: hoje(), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
      const plano: any = gerarPlano(base), c: CtxHist = { ...base, plano };
      const dia = plano.dias[i % plano.dias.length], loc = ['academia', 'casa', 'viagem'][Math.floor(r() * 3)]!;
      Object.assign(O.S, clone({ cad: c.cad, cfg, plano, ativo: null, dia: dia.k, local: loc }));
      for (let j = 0; j < dia.slots.length; j++) {
        O.dlgTrocar(j);
        const t = dlgTrocar(c, dia, j, loc);
        expect(t.html, `${dia.k}${j}@${loc}`).toBe(html);
        for (const q of buscas) { O.SW.q = q; t.SW.q = q; expect(swLista(c, t.SW), q).toBe(O.swLista()); }
      }
    }
  });
});
