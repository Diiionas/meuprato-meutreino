// @vitest-environment node
/** MeuTreino: questionário de dor (etapas e leitura) e lembretes iguais ao original. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { ALERTAS, REG } from '../dados/regras';
import { gerarPlano } from '../montagem';
import type { CtxHist } from '../sessoes';
import { dorColeta, dorEtapaHtml, dorNova, type DorQ } from '../questionarioDor';
import { dlgLembretesHtml, itensLembreteT } from '../lembretes';

/* eslint-disable @typescript-eslint/no-explicit-any */
let W: any, O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const pick = <T,>(r: () => number, L: readonly T[]): T => L[Math.floor(r() * L.length)]!;
const sub = <T,>(r: () => number, L: readonly T[], p: number): T[] => L.filter(() => r() < p);
beforeAll(() => { W = carregarOriginal(); O = W.__O; (globalThis as any).document = W.document; O.evento = () => {}; });
const ser = (h: string) => { const d = W.document.createElement('section'); d.innerHTML = h; return d.innerHTML; };

function dorAleatoria(r: () => number): DorQ {
  if (r() < 0.2) return dorNova();
  const reg = pick(r, Object.keys(REG)), R = REG[reg]!;
  return { ...dorNova(), reg, lado: R.lado ? pick(r, ['esq', 'dir', 'ambos']) : '', ponto: pick(r, ['', ...R.pontos]), tipo: pick(r, ['', 'art', 'mus']), inicio: pick(r, ['', 'agudo', 'cron']), padrao: pick(r, ['', 'mov']), int: Math.floor(r() * 11), provoca: sub(r, R.mov.map((m) => m[0]), 0.4), semProb: sub(r, R.mov.map((m) => m[0]), 0.3), carga: pick(r, ['', 'carga', 'sempre']), diag: r() < 0.3 ? 'Tendinite <x>' : '', restr: r() < 0.3 ? 'Evitar "peso"' : '', alertas: sub(r, ALERTAS, 0.1), ...(reg === 'lombar' && r() < 0.5 ? { cond: 'hernia' } : {}), ...(reg === 'joelho' && r() < 0.5 ? { cir: 'lca', cirTempo: pick(r, ['6m', '12m', 'mais']) } : {}) } as DorQ;
}

// comparação com o app original: textos enxutos de dez/2026 desligados (ver compat.ts)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('questionário de dor', () => {
  it('6 etapas e a leitura de cada uma em 150 dores', () => {
    try {
      const r = rng(91);
      let html = '';
      O.abrir = (h: string) => { html = h; };
      O.render = () => {};
      for (let i = 0; i < 150; i++) {
        const d0 = dorAleatoria(r), idx = r() < 0.5 ? 0 : null;
        for (let et = 0; et < 6; et++) {
          if (et > 0 && !d0.reg) break;
          O.DQ = { d: clone(d0), idx, et };
          O.dorEtapa();
          expect(ser(dorEtapaHtml(clone(d0), et, idx != null)), `${i} etapa ${et}`).toBe(ser(html));
          if (et === 5) continue;
          // preenche o diálogo do original ao acaso e compara a leitura
          const box = W.document.createElement('div'); box.id = 'dlgBody'; box.innerHTML = html; W.document.body.appendChild(box);
          for (const x of box.querySelectorAll('input[type=checkbox],input[type=radio]')) x.checked = r() < 0.4;
          for (const s of box.querySelectorAll('select')) s.selectedIndex = Math.floor(r() * s.options.length);
          const rg = box.querySelector('#dq_int'); if (rg) rg.value = String(Math.floor(r() * 11));
          const F = box.querySelector('#fDor');
          const leitor = { val: (id: string) => (box.querySelector('#' + id) as any)?.value ?? '', rv: (n: string) => { const x = F.querySelector(`input[name="${n}"]:checked`); return x ? x.value : ''; }, cv: (n: string) => [...F.querySelectorAll(`input[name="${n}"]:checked`)].map((x: any) => x.value) };
          const meu = clone(d0), errMeu = dorColeta(meu, et, leitor);
          const errOrig = O.dorColeta();
          expect(errMeu, `${i} coleta ${et}`).toBe(errOrig);
          expect(clone(meu), `${i} coleta ${et} dados`).toEqual(clone(O.DQ.d));
          box.remove();
        }
      }
    } catch (e) { const x = new Error(String((e as Error).message).slice(0, 4000)); x.stack = x.message; throw x; }
  });
  it('lembretes em 60 perfis', () => {
    try {
      const r = rng(93);
      const DB = semearDemoTreino() as Record<string, any>;
      let html = '';
      O.abrir = (h: string) => { html = h; };
      for (let i = 0; i < 60; i++) {
        const cfg: any = { ...clone(DB['users/demo/treino/config']), diasSem: sub(r, [0, 1, 2, 3, 4, 5, 6], 0.5) };
        const base: CtxHist = { cad: DB['users/demo'].cad, cfg, plano: null, hoje: hoje(), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
        const plano: any = cfg.diasSem.length >= 2 && r() < 0.8 ? gerarPlano(base) : null;
        if (plano && r() < 0.4) delete plano.cardio;
        const lemb: Record<string, { on?: boolean; h?: string }> = r() < 0.5 ? {} : { treino: { on: r() < 0.5, h: '06:30' } };
        W.localStorage.setItem('lemb_treino', JSON.stringify(lemb));
        Object.assign(O.S, clone({ cfg, plano }));
        const I = itensLembreteT({ ...base, plano });
        expect(clone(I), `${i} itens`).toEqual(clone(O.itensLembrete()));
        if (!I.length) continue;
        O.dlgLembretes();
        expect(ser(dlgLembretesHtml(I, lemb)), `${i}`).toBe(ser(html));
      }
    } catch (e) { const x = new Error(String((e as Error).message).slice(0, 4000)); x.stack = x.message; throw x; }
  });
});
