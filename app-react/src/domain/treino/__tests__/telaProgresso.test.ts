// @vitest-environment node
/** MeuTreino: tela Progresso, treino feito, conquistas e relatório iguais ao original. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { addD, hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { EX, LOCAIS } from '../dados/biblioteca';
import { gerarPlano } from '../montagem';
import type { CtxHist } from '../sessoes';
import { depoisTela } from '../dobra';
import { dlgConquistasHtml, dlgEstagHtml, dlgSessHtml, progressoHtml, relatorioHtml } from '../telaProgresso';

/* eslint-disable @typescript-eslint/no-explicit-any */
let W: any, O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const pick = <T,>(r: () => number, L: readonly T[]): T => L[Math.floor(r() * L.length)]!;
beforeAll(() => { W = carregarOriginal(); O = W.__O; (globalThis as any).document = W.document; O.evento = () => {}; });
const ser = (h: string) => { const d = W.document.createElement('section'); d.innerHTML = h; return d.innerHTML; };
const EXS = Object.keys(EX);

function perfil(r: () => number, DB: Record<string, any>) {
  const cfg: any = { ...clone(DB['users/demo/treino/config']), nivel: pick(r, ['Iniciante', 'Intermediário', 'Avançado']), diasSem: [0, 1, 2, 3, 4, 5, 6].filter(() => r() < 0.5) };
  if (r() < 0.2) cfg.leveAte = addD(hoje(), 3);
  const cad = { ...DB['users/demo'].cad };
  const sess: Record<string, any> = {};
  const ns = r() < 0.12 ? 0 : Math.floor(r() * 30);
  for (let i = 0; i < ns; i++) {
    const itens = Array.from({ length: 2 + Math.floor(r() * 4) }, () => { const ex = pick(r, EXS); return { ex, pd: EX[ex]!.pd, ser: Array.from({ length: 2 + Math.floor(r() * 3) }, () => ({ kg: r() < 0.8 ? Math.round(r() * 120) : '', r: 3 + Math.floor(r() * 13), ok: true, ...(r() < 0.1 ? { x: 1 } : {}) })) }; });
    const s: any = { id: 's' + (100 + i), data: addD(hoje(), -Math.floor(r() * 70)), dia: pick(r, ['A', 'B', 'C']), nome: pick(r, ['Superiores', 'Inferiores', 'Corpo todo']), min: 20 + Math.floor(r() * 60), local: pick(r, Object.keys(LOCAIS)), itens, ini: i };
    if (r() < 0.2) s.rpe = pick(r, ['Leve', 'Moderado', 'Pesado']);
    if (r() < 0.2) { const fmt = pick(r, ['AMRAP', 'EMOM', 'Por tempo']); s.wod = { fmt, min: pick(r, [10, 12]), v: fmt === 'Por tempo' ? 300 + Math.floor(r() * 300) : 5 + Math.floor(r() * 10) }; }
    sess[s.id] = s;
  }
  const aero: Record<string, any> = {};
  for (let i = 0; i < Math.floor(r() * 8); i++) aero['a' + i] = { id: 'a' + i, data: addD(hoje(), -Math.floor(r() * 40)), mod: 'corrida', min: 30, pse: 5 };
  const integra: any = r() < 0.5 ? {} : { nutricao: r() < 0.5, prontidao: r() < 0.5 };
  const pront: Record<string, any> = {};
  if (r() < 0.7) for (let i = 0; i < 70; i++) if (r() < 0.6) { const d = addD(hoje(), -i), id = integra.prontidao === false ? d + '_treino' : d; const o: any = { data: d }; for (const k of ['sq', 'ac', 'es', 'rm', 'di']) if (r() < 0.9) o[k] = 1 + Math.floor(r() * 5); if (r() < 0.8) o.sh = 4 + Math.floor(r() * 12) / 2; if (r() < 0.7) o.dor = pick(r, ['nao', 'leve', 'moderada', 'intensa']); pront[id] = o; }
  const regT: Record<string, any> = {};
  if (r() < 0.6) for (let i = 0; i < 6; i++) regT['r' + i] = { data: addD(hoje(), -i * 9), peso: 70 + Math.round(r() * 100) / 10 };
  const dieta = r() < 0.5 ? { refeicoes: [1, 2, 3, 4] } : null;
  const dias: Record<string, any> = {};
  for (let i = 0; i < 8; i++) if (r() < 0.6) dias[addD(hoje(), -i)] = { ref: [true, r() < 0.5, true, r() < 0.3] };
  const base: CtxHist = { cad, cfg, plano: null, hoje: hoje(), sess, aero, dias, regT, avalT: [], integra, dieta };
  const plano: any = r() < 0.15 ? null : gerarPlano(base);
  return { c: { ...base, plano } as CtxHist, pront };
}

// mudanças de 30/12/2026 (cargas paradas, barra assistida, posição parada) ficam fora da comparação com o original
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('Progresso', () => {
  it('tela, treino feito, conquistas e relatório em 200 perfis', async () => {
    try {
      const r = rng(71);
      const DB = semearDemoTreino() as Record<string, any>;
      const el = W.document.getElementById('v-progresso');
      for (let i = 0; i < 200; i++) {
        const { c, pront } = perfil(r, DB), u = r() < 0.3 ? 'lb' : 'kg', rdPer = r() < 0.5 ? 30 : 7, volOff = r() < 0.4 ? 1 : 0, nome = pick(r, ['Ana', 'João <J>']);
        Object.assign(O.S, clone({ cad: c.cad, cfg: c.cfg, plano: c.plano, sess: c.sess, aero: c.aero, integra: c.integra, pront, regT: c.regT, dieta: c.dieta, dias: c.dias, unid: u, rdPer, volOff, nome, email: 'a@b.c' }));
        O.renderProgresso();
        const orig1 = el.innerHTML;
        expect(ser(progressoHtml(c, { pront, rdPer, volOff, u: u as any })), `${i}`).toBe(orig1);
        if (i < 50) {
          await new Promise((ok) => setTimeout(ok, 40)); await new Promise((ok) => setTimeout(ok, 40));
          const meu = W.document.createElement('section'); meu.id = 'v-progresso'; meu.innerHTML = progressoHtml(c, { pront, rdPer, volOff, u: u as any });
          depoisTela(meu);
          expect(meu.innerHTML, `${i} depois`).toBe(el.innerHTML);
        }
        // o original tem tarefas assíncronas que zeram S.pront depois de desenhar: estado de novo antes dos diálogos
        Object.assign(O.S, clone({ cad: c.cad, cfg: c.cfg, plano: c.plano, sess: c.sess, aero: c.aero, integra: c.integra, pront, regT: c.regT, dieta: c.dieta, dias: c.dias, unid: u, nome }));
        let html = '';
        O.abrir = (h: string) => { html = h; };
        const ids = Object.keys(c.sess);
        if (ids.length) { const id = pick(r, ids); O.dlgSess(id); expect(ser(dlgSessHtml(c, id, u as any)!), `${i} sess`).toBe(ser(html)); }
        O.dlgConquistas(); expect(ser(dlgConquistasHtml(c, u as any)), `${i} conq`).toBe(ser(html));
        { const a = ser(relatorioHtml(c, pront, nome, u as any)), b = ser(O.relatorioHtml()); let k = 0; while (k < a.length && a[k] === b[k]) k++; expect(JSON.stringify(a.slice(k - 10, k + 160)), `${i} relat`).toBe(JSON.stringify(b.slice(k - 10, k + 160))); }
      }
    } catch (e) { const x = new Error(String((e as Error).message).slice(0, 4000)); x.stack = x.message; throw x; }
  });
});

describe('Ver dicas (tela Hoje)', () => {
  it('mostra todos os exercícios contados no aviso, com o tempo sem melhora e as dicas', () => {
    const L = EXS.slice(0, 8).map((ex, i) => ({ ex, desde: hoje(), sem: i + 1, n: 3 }));
    const d = W.document.createElement('div');
    d.innerHTML = dlgEstagHtml(L);
    const itens = [...d.querySelectorAll('.estag li')] as HTMLElement[];
    expect(itens.map((x) => x.querySelector('b')!.textContent)).toEqual(L.map((x) => EX[x.ex]!.n));
    expect(itens[0]!.textContent).toContain('sem melhora há 1 semana (3 treinos)');
    expect(d.querySelectorAll('.refs li').length).toBe(4);
    expect(d.querySelector('[data-act="dlg-no"]')).not.toBeNull();
  });
});
