// @vitest-environment node
/** MeuTreino: a tela Treino com o treino em andamento gera a mesma marcação do original. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { addD, hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { alDe } from '../alongamentos';
import { gerarPlano } from '../montagem';
import { exsDoDia } from '../nota';
import { tcHero, treinoHtml, type TreinoAtivo } from '../telaTreino';
import type { CtxHist } from '../sessoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
let W: any, O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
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

describe('tela Treino em andamento', () => {
  it('mesma marcação do original em 150 treinos em andamento', () => {
    const r = rng(91);
    const DB = semearDemoTreino() as Record<string, any>;
    const sess = Object.fromEntries(Object.entries(DB).filter(([k]) => k.includes('/sessoes/')).map(([k, v]) => [k.split('/').pop()!, v]));
    const el = W.document.getElementById('v-treino');
    for (let i = 0; i < 150; i++) {
      const cfg: any = { ...clone(DB['users/demo/treino/config']), estiloT: ['trad', 'func', 'cross', 'circ', 'calis', 'hib'][i % 6], nivel: ['Iniciante', 'Intermediário', 'Avançado'][Math.floor(r() * 3)], duracao: [30, 45, 60, 90][Math.floor(r() * 4)] };
      if (r() < 0.3) cfg.lims = 'J';
      if (r() < 0.2) cfg.parq = [true];
      if (r() < 0.2) cfg.rdAj = { data: hoje(), ok: true, tipo: ['folga', 'reduzido'][Math.floor(r() * 2)] };
      const cad = { ...DB['users/demo'].cad, idade: r() < 0.1 ? '16' : '29' };
      const base: CtxHist = { cad, cfg, plano: null, hoje: hoje(), sess, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
      const plano: any = gerarPlano(base);
      plano.criado = addD(hoje(), -Math.floor(r() * 80));
      const c: CtxHist = { ...base, plano };
      const dia = plano.dias[Math.floor(r() * plano.dias.length)], local = ['academia', 'casa', 'viagem'][Math.floor(r() * 3)]!;
      const exs = exsDoDia(c, dia, local);
      const A: TreinoAtivo = { dia: dia.k, local, ini: Date.now() - 20 * 6e4, data: hoje(), itens: dia.slots.map((sl: any, j: number) => (r() < 0.6 && exs[j] ? {
        ser: Array.from({ length: sl.s + 1 }, () => (r() < 0.5 ? { kg: r() < 0.8 ? Math.round(r() * 80) : '', r: Math.floor(r() * 15), rir: r() < 0.5 ? Math.floor(r() * 5) : '', ok: r() < 0.6 } : null)).map((x) => x || {}),
        dor: r() < 0.3 ? Math.floor(r() * 10) : undefined, tec: r() < 0.2 ? ['', 'drop', 'rp', 'myo', 'cluster'][Math.floor(r() * 5)] : undefined,
      } : null)) };
      if (dia.wod && r() < 0.5) A.wod = { fmt: dia.wod.fmt, min: dia.wod.min, v: Math.floor(r() * 10) };
      const u = r() < 0.3 ? 'lb' : 'kg', exFoco = r() < 0.4 ? Math.floor(r() * dia.slots.length) : null;
      const alFeito: Record<string, Record<string, boolean>> = {};
      for (const t of ['aq', 'pos'] as const) alFeito[dia.k + t] = Object.fromEntries(alDe(c, dia.k)[t].filter(() => r() < 0.5).map((id) => [id, true]));
      Object.assign(O.S, clone({ cad, cfg, plano, sess, unid: u, ativo: A, dia: dia.k, local, exFoco, alFeito }));
      O.renderTreino();
      const orig = el.innerHTML;
      const meu = W.document.createElement('section');
      meu.innerHTML = treinoHtml(c, { u: u as 'kg' | 'lb', ativo: A, exFoco, alFeito }).html;
      tcHero(meu);
      if (semLista(W, meu.innerHTML) !== semLista(W, orig)) { const a = semLista(W, meu.innerHTML), b = semLista(W, orig); let k = 0; while (a[k] === b[k]) k++; throw new Error(`treino ${i}: ...${a.slice(k - 200, k + 300)}\n---ORIG---\n...${b.slice(k - 200, k + 300)}`); }
    }
    expect(true).toBe(true);
  });
});
