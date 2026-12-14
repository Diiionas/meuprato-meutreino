// @vitest-environment node
/** MeuTreino: anilhas e aquecimento e ficha em PDF iguais ao original. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { anilhasHtml, dlgAnilhasHtml } from '../anilhas';
import { EX } from '../dados/biblioteca';
import { pdfHtml } from '../fichaPdf';
import { gerarPlano } from '../montagem';
import { ehBarra } from '../progressao';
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

describe('anilhas e PDF', () => {
  it('anilhas: cargas, barras e unidades', () => {
    const r = rng(9);
    for (const u of ['kg', 'lb'] as const) {
      O.S.unid = u;
      for (const barra of u === 'lb' ? [45, 35, 25] : [20, 15, 10]) {
        for (let i = 0; i < 200; i++) {
          const kg = i < 3 ? [0, -1, barra][i]! : Math.round(r() * 3000) / 10;
          expect(anilhasHtml(kg, barra, u), `${u} ${barra} ${kg}`).toBe(O.anilhasHtml(kg, barra));
        }
        expect(anilhasHtml(null, barra, u)).toBe(O.anilhasHtml(null, barra));
      }
      let html = '';
      O.abrir = (h: string) => { html = h; };
      for (const id of Object.keys(EX).filter((k) => ehBarra(EX[k]))) {
        for (const kg of [0, 37.5, 100]) { try { O.dlgAnilhas(id, kg); } catch { /* o original liga os eventos depois de abrir; aqui abrir é simulado */ } expect(dlgAnilhasHtml(id, kg, u), `${id} ${kg}`).toBe(html); }
      }
    }
  });
  it('ficha em PDF em 60 perfis', () => {
    const r = rng(31);
    const DB = semearDemoTreino() as Record<string, any>;
    const data = new Date().toLocaleDateString('pt-BR');
    for (let i = 0; i < 60; i++) {
      const cfg: any = { ...clone(DB['users/demo/treino/config']), estiloT: ['trad', 'func', 'cross', 'circ', 'calis', 'hib'][i % 6], nivel: ['Iniciante', 'Intermediário', 'Avançado'][Math.floor(r() * 3)], duracao: [30, 45, 60, 90][Math.floor(r() * 4)], diasSem: [1, 2, 3, 4, 5, 6].filter(() => r() < 0.6), locais: [['academia', 'casa'], ['casa'], ['livre', 'condominio']][Math.floor(r() * 3)] };
      const cad = { ...DB['users/demo'].cad, objetivo: ['Hipertrofia', 'Emagrecimento', 'Desempenho esportivo'][Math.floor(r() * 3)] };
      const base: CtxHist = { cad, cfg, plano: null, hoje: hoje(), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
      const plano: any = gerarPlano(base), c: CtxHist = { ...base, plano };
      const nome = i % 3 ? 'Ana <Souza>' : '';
      Object.assign(O.S, clone({ cad, cfg, plano, nome, unid: 'kg' }));
      for (const loc of cfg.locais.concat('viagem')) { let a = '', b = ''; try { a = pdfHtml(c, loc, nome, data); b = O.pdfHtml(loc); } catch (e) { throw new Error(`${i} ${loc}: ${String((e as Error).message)}`); } expect(a, `${i} ${loc}`).toBe(b); }
    }
  });
});
