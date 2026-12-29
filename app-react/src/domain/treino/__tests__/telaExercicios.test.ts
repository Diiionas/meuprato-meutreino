// @vitest-environment node
/** MeuTreino: Exercícios (biblioteca, filtros, recordes) e Alongamentos iguais ao original, e as mudanças no plano. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { GRUPOS, LOCAIS } from '../dados/biblioteca';
import { REG } from '../dados/regras';
import { ico } from '../icones';
import { gerarPlano } from '../montagem';
import type { CtxHist } from '../sessoes';
import { alLimpar, alongamentosHtml, alSugerir, alToggle, AL_IDS_TESTE, exerciciosHtml, OBJ_EX, TIPOS_EX } from './apoioExercicios';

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

function perfil(r: () => number, DB: Record<string, any>, sess: Record<string, any>) {
  const cfg: any = { ...clone(DB['users/demo/treino/config']), estiloT: pick(r, ['trad', 'func', 'cross', 'calis', 'hib']), nivel: pick(r, ['Iniciante', 'Intermediário', 'Avançado']), diasSem: [1, 2, 3, 4, 5].filter(() => r() < 0.6) };
  if (r() < 0.4) { const reg = pick(r, ['lombar', 'joelho', 'ombro', 'pescoco', 'quadril', 'punho']); cfg.dores = [{ reg, cond: r() < 0.5 ? 'hernia' : '', ponto: r() < 0.3 ? 'Desce pela perna' : '', provoca: (REG[reg]?.mov || []).map((m: any) => m[0]).filter(() => r() < 0.4) }]; }
  if (r() < 0.3) cfg.esp = ['g', 'h', 'o', 'd'].filter(() => r() < 0.5);
  const cad = { ...DB['users/demo'].cad, idade: r() < 0.2 ? '70' : '29' };
  const base: CtxHist = { cad, cfg, plano: null, hoje: hoje(), sess, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
  const plano: any = r() < 0.15 ? null : gerarPlano(base);
  if (plano && r() < 0.4) { plano.along = { [plano.dias[0].k]: { aq: AL_IDS_TESTE.filter(() => r() < 0.1), pos: r() < 0.5 ? undefined : [] } }; }
  return { ...base, plano } as CtxHist;
}

describe('aba Exercícios', () => {
  it('biblioteca, filtros e recordes em 150 combinações', () => {
    const r = rng(41);
    const DB = semearDemoTreino() as Record<string, any>;
    const sess0 = Object.fromEntries(Object.entries(DB).filter(([k]) => k.includes('/sessoes/')).map(([k, v]) => [k.split('/').pop()!, v]));
    const el = W.document.getElementById('v-exercicios');
    for (let i = 0; i < 150; i++) {
      const sess = r() < 0.15 ? {} : sess0, c = perfil(r, DB, sess), u = r() < 0.3 ? 'lb' : 'kg';
      const F = { busca: r() < 0.3 ? pick(r, ['agacha', 'Remada', 'elástico', 'xyz', 'supíno', 'peito']) : '', fGrupo: r() < 0.3 ? pick(r, ['', ...GRUPOS]) : '', fLocal: r() < 0.2 ? pick(r, Object.keys(LOCAIS)) : '', fTipo: r() < 0.2 ? pick(r, TIPOS_EX) : '', fNivel: r() < 0.2 ? Math.floor(r() * 4) : 0, fObj: r() < 0.2 ? pick(r, OBJ_EX) : '', exLim: pick(r, [24, 48, 400]) };
      const sec = r() < 0.25 ? 'rec' : 'lib';
      Object.assign(O.S, clone({ cad: c.cad, cfg: c.cfg, plano: c.plano, sess, unid: u, exSec: sec, ...F }));
      O.renderExercicios();
      expect(ser(exerciciosHtml(c, sec as any, F, u as any)), `${i}`).toBe(el.innerHTML);
    }
  });
  it('alongamentos e as mudanças no plano em 120 perfis', async () => { try { await alongTeste(); } catch (e) { const x = new Error(String((e as Error).message).slice(0, 3000)); x.stack = x.message; throw x; } });
});
async function alongTeste() {
  let feitas = 0;
  {
    const r = rng(43);
    const DB = semearDemoTreino() as Record<string, any>;
    const el = W.document.getElementById('v-alongamentos');
    O.put = async () => true; O.refs = { plano: {} }; O.toast = () => {}; O.render = () => {}; O.confirmar = async () => true;
    for (let i = 0; i < 120; i++) {
      let c = perfil(r, DB, {});
      const dias = (c.plano as any)?.dias || [];
      const alDia = r() < 0.6 ? (r() < 0.3 ? '*' : r() < 0.8 ? (dias[Math.floor(r() * dias.length)] || {}).k ?? null : 'Z') : null;
      const dia = r() < 0.4 ? (dias[0] || {}).k ?? null : null, alFil = r() < 0.5 ? pick(r, ['aq', 'pos', '']) : null;
      Object.assign(O.S, clone({ cad: c.cad, cfg: c.cfg, plano: c.plano, sess: {}, alDia, dia, alFil }));
      O.renderAlongamentos();
      // o original não tinha o desenho do ícone "x" (botão de remover) e mostrava a palavra "undefined" no lugar
      const meuHtml = alongamentosHtml(c, { alDia, dia, alFil });
      expect(meuHtml).not.toContain('undefined');
      expect(ser(meuHtml), `${i}`).toBe(el.innerHTML.replaceAll('undefined</svg>', `${W.document.createRange().createContextualFragment(ico('x')).firstChild.innerHTML}</svg>`));
      // mudanças: 3 ações seguidas, comparando o plano resultante
      const k = O.S.alDia;
      for (let j = 0; j < 3 && c.plano; j++) {
        const t = pick(r, ['aq', 'pos'] as const), op = r(), id = pick(r, AL_IDS_TESTE);
        const kk = op < 0.5 ? k : dias.length ? pick(r, dias.map((d: any) => d.k)) : k;
        let meu;
        if (op < 0.6) { meu = alToggle(c, kk, t, id); await O.alToggle(kk, t, id); }
        else if (op < 0.85) { meu = alSugerir(c, kk, t); await O.alSugerir(kk, t); }
        else { meu = alLimpar(c, kk, t); await O.alLimpar(kk, t); }
        if (meu) { c = { ...c, plano: meu.plano }; feitas++; }
        expect(clone(c.plano), `${i}/${j}`).toEqual(clone(O.S.plano));
      }
    }
  }
  expect(feitas).toBeGreaterThan(150);
}

// comparação com o original (desde dez/2026 o "Registrar" saiu das sub-abas e foi para o centro da barra de baixo)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });
