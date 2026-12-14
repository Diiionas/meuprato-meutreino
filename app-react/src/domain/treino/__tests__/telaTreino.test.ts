// @vitest-environment node
/** MeuTreino: a tela Treino (antes de começar) gera a mesma marcação do original, antes e depois das transformações. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { addD, hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { REG } from '../dados/regras';
import { gerarPlano } from '../montagem';
import { depoisTreino, treinoHtml } from '../telaTreino';
import type { CtxHist } from '../sessoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
let W: any, O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const espera = () => new Promise((r) => setTimeout(r, 40));
beforeAll(() => { W = carregarOriginal(); O = W.__O; (globalThis as any).document = W.document; });

/* a lista de exercícios e a barra de tempo mudaram de propósito em dez/2026 (técnicas, conjugados agrupados,
   unidade por exercício, barra de tempo): ficam fora desta comparação e têm testes próprios (treinoSessao.test.ts) */
function semLista(W: any, html: string): string {
  const d = W.document.createElement('section');
  d.innerHTML = html;
  d.querySelectorAll('.exl').forEach((x: any) => x.remove());
  d.querySelectorAll('#timerBox').forEach((x: any) => { x.innerHTML = ''; x.removeAttribute('class'); });
  return d.innerHTML;
}

// comparação com o app original: regras novas de dez/2026 desligadas (ver compat.ts)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('tela Treino', () => {
  it('mesma marcação do original em 120 perfis (com e sem as transformações)', async () => {
    const r = rng(77);
    const DB = semearDemoTreino() as Record<string, any>;
    const sess = Object.fromEntries(Object.entries(DB).filter(([k]) => k.includes('/sessoes/')).map(([k, v]) => [k.split('/').pop()!, v]));
    const el = W.document.getElementById('v-treino');
    for (let i = 0; i < 120; i++) {
      const cfg: any = { ...clone(DB['users/demo/treino/config']), estiloT: ['trad', 'func', 'cross', 'circ', 'calis', 'hib'][i % 6], nivel: ['Iniciante', 'Intermediário', 'Avançado'][Math.floor(r() * 3)], duracao: [30, 45, 60, 90][Math.floor(r() * 4)], diasSem: [1, 2, 3, 4, 5, 6].filter(() => r() < 0.6), locais: [['academia', 'casa'], ['casa'], ['praca', 'academia']][Math.floor(r() * 3)] };
      if (r() < 0.3) cfg.parq = [true];
      if (r() < 0.3) cfg.rdAj = { data: hoje(), ok: true, tipo: ['folga', 'reduzido', 'recup'][Math.floor(r() * 3)] };
      if (r() < 0.2) cfg.leveAte = addD(hoje(), 3);
      if (r() < 0.3) cfg.esp = ['g', 'h', 'o'].filter(() => r() < 0.5);
      if (r() < 0.3) cfg.assim = { tipo: ['forca', 'dismetria'][Math.floor(r() * 2)], reg: ['pernas', 'bracos', 'tronco'][Math.floor(r() * 3)], lado: 'esq' };
      if (r() < 0.4) { const reg = ['lombar', 'joelho', 'ombro'][Math.floor(r() * 3)]!; cfg.dores = [{ reg, cond: r() < 0.5 ? 'hernia' : '', provoca: REG[reg]!.mov.map((m) => m[0]).filter(() => r() < 0.4) }]; }
      const cad = { ...DB['users/demo'].cad, objetivo: ['Hipertrofia', 'Emagrecimento', 'Desempenho esportivo'][Math.floor(r() * 3)], idade: r() < 0.2 ? '70' : '29' };
      const base: CtxHist = { cad, cfg, plano: null, hoje: hoje(), sess, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
      const plano: any = gerarPlano(base);
      plano.criado = addD(hoje(), -Math.floor(r() * 60));
      const c: CtxHist = { ...base, plano };
      const dia = r() < 0.5 ? plano.dias[Math.floor(r() * plano.dias.length)].k : null, local = r() < 0.3 ? 'viagem' : null, u = r() < 0.3 ? 'lb' : 'kg';
      Object.assign(O.S, clone({ cad, cfg, plano, sess, unid: u, ativo: null, dia, local, alFeito: {} }));
      O.renderTreino();
      const orig1 = el.innerHTML;
      await espera(); await espera();
      // o laço das demonstrações alterna a classe "on" a cada 1,4 s no original: fora da comparação
      const orig2 = el.innerHTML.replace(/(class="exanim[^"]*?) on"/g, '$1"');
      const meu = W.document.createElement('section');
      meu.id = 'v-treino';
      const res = treinoHtml(c, { dia, local, u: u as 'kg' | 'lb' });
      meu.innerHTML = res.html;
      const { tcHero } = await import('../telaTreino');
      tcHero(meu);
      expect(semLista(W, meu.innerHTML), `perfil ${i}`).toBe(semLista(W, orig1));
      depoisTreino(meu);
      if (semLista(W, meu.innerHTML) !== semLista(W, orig2)) { const a = semLista(W, meu.innerHTML), b = semLista(W, orig2); let k = 0; while (a[k] === b[k]) k++; throw new Error(`perfil ${i}: ...${a.slice(k - 200, k + 300)}\n---ORIG---\n...${b.slice(k - 200, k + 300)}`); }
    }
  });
});
