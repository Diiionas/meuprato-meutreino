// @vitest-environment node
/** MeuTreino: tela Trocar ou criar treino, aviso de troca, motivo e prévia iguais ao original. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { addD, hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { EQ_OPC, ESTILOS, ESTILOS_T } from '../dados/regras';
import { MOTIVOS } from '../dados/perfil';
import { gerarPlano } from '../montagem';
import type { CtxHist } from '../sessoes';
import { depoisTela } from '../dobra';
import { avalTroca, guardaHtml, idsAtuais, idsLocal, montarHtml, nvExtra, prevNovoHtml, type NovoTreino } from '../telaMontar';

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
const HJ = hoje();

// comparação com o app original: regras novas de dez/2026 desligadas (ver compat.ts)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('Trocar ou criar treino', () => {
  it('tela, aviso, motivo e prévia em 120 perfis', async () => {
    try {
      const r = rng(101);
      const DB = semearDemoTreino() as Record<string, any>;
      const el = W.document.getElementById('v-montar');
      let html = '';
      for (let i = 0; i < 120; i++) {
        const cfg: any = { ...clone(DB['users/demo/treino/config']), nivel: pick(r, ['Iniciante', 'Intermediário', 'Avançado']), diasSem: sub(r, [0, 1, 2, 3, 4, 5, 6], 0.55), estiloT: pick(r, ESTILOS_T.map((x) => x[0])), estilo: pick(r, ESTILOS.map((x) => x[0])), eqPref: sub(r, EQ_OPC.map((x) => x[0]), 0.3).join(''), locais: pick(r, [['academia'], ['casa'], ['livre', 'academia']]) };
        if (cfg.diasSem.length < 2) cfg.diasSem = [1, 3, 5];
        if (r() < 0.15) delete cfg.criado;
        const cad = { ...DB['users/demo'].cad };
        const base: CtxHist = { cad, cfg, plano: null, hoje: HJ, sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
        const plano: any = gerarPlano(base);
        plano.criado = addD(HJ, -Math.floor(r() * 60));
        const sess: Record<string, any> = {};
        for (let k = 0; k < Math.floor(r() * 6); k++) sess['s' + k] = { id: 's' + k, data: addD(HJ, -k * 3), dia: 'A', itens: [] };
        const treinos = Array.from({ length: Math.floor(r() * 3) }, (_, k) => ({ id: 't' + k, ate: addD(HJ, -k * 20), plano: clone(plano) }));
        const c = { ...base, plano, sess } as CtxHist;
        const M = { montEst: r() < 0.4 ? pick(r, ESTILOS_T.map((x) => x[0])) : null, montEq: r() < 0.3 ? sub(r, EQ_OPC.map((x) => x[0]), 0.4).join('') : null, montSel: r() < 0.4 ? pick(r, ESTILOS.map((x) => x[0]).filter((x) => x !== 'func')) : null, montEqAb: r() < 0.3 };
        const st = () => Object.assign(O.S, clone({ cad, cfg, plano, sess, treinos, aero: {}, ...M, wiz: null }));
        st();
        O.renderMontar();
        { const a = ser(montarHtml(c, M)), b = el.innerHTML; let q = 0; while (q < a.length && a[q] === b[q]) q++; expect(a.slice(q - 5, q + 160), `${i}`).toBe(b.slice(q - 5, q + 160)); }
        if (i < 30) {
          await new Promise((ok) => setTimeout(ok, 40)); await new Promise((ok) => setTimeout(ok, 40));
          const meu = W.document.createElement('section'); meu.id = 'v-montar'; meu.innerHTML = montarHtml(c, M);
          depoisTela(meu);
          expect(meu.innerHTML, `${i} depois`).toBe(el.innerHTML);
          st();
        }
        O.abrir = (h: string) => { html = h; };
        // aviso de troca
        html = '';
        const acao = pick(r, ['trocar de treino', 'criar um novo treino']);
        void O.guardaT(acao);
        const meuG = guardaHtml(c, treinos as any, acao);
        expect(meuG == null ? '' : ser(meuG), `${i} aviso`).toBe(html ? ser(html) : '');
        if (html) {
          const box = W.document.createElement('div'); box.id = 'dlgBody'; box.innerHTML = html; W.document.body.appendChild(box);
          const m = pick(r, ['facil', 'dificil', 'naogosto', 'desconforto', 'objetivo', 'equip', 'outro']);
          O.avalTroca(m);
          const a = avalTroca(m);
          expect(ser(a.html), `${i} aval`).toBe(box.querySelector('#gtAval').innerHTML);
          expect([a.ok, a.desligado], `${i} aval botão`).toEqual([box.querySelector('#gtOk').textContent, box.querySelector('#gtOk').disabled]);
          box.remove();
        }
        // motivo e prévia
        st();
        for (const [m] of MOTIVOS) expect(ser(nvExtra(c, m)), `${i} extra ${m}`).toBe(ser(O.nvExtra(m)));
        expect(clone(idsAtuais(c)), `${i} ids`).toEqual(clone(O.idsAtuais()));
        expect(clone(idsLocal(c)), `${i} ids local`).toEqual(clone(O.idsLocal()));
        const NV: NovoTreino = r() < 0.5
          ? { m: pick(r, ['rotina', 'repetitivo', 'estilo', 'grupos']), off: 1 + Math.floor(r() * 3), atuais: idsAtuais(c), evitar: r() < 0.5 ? [] : idsAtuais(c), estilo: r() < 0.4 ? pick(r, ['auto', 'ul', 'full']) : null, foco: r() < 0.3 ? pick(r, ['', 'inf', 'sup']) : null, txt: '' }
          : { m: 'estilo', off: Math.floor(r() * 2), atuais: idsLocal(c), evitar: [], estilo: pick(r, ['auto', 'ul', 'ppl']), estiloT: pick(r, ESTILOS_T.map((x) => x[0])), eqPref: sub(r, EQ_OPC.map((x) => x[0]), 0.3).join(''), conj: 'auto', foco: null, txt: '' };
        O.NV = clone(NV);
        O.prevNovo();
        expect(ser(prevNovoHtml(c, NV)), `${i} prévia`).toBe(ser(html));
        expect(clone(NV.cand), `${i} candidato`).toEqual(clone(O.NV.cand));
        expect(clone(O.S.plano), `${i} plano intacto`).toEqual(clone(plano));
      }
    } catch (e) { const x = new Error(String((e as Error).message).slice(0, 4000)); x.stack = x.message; throw x; }
  });
});
