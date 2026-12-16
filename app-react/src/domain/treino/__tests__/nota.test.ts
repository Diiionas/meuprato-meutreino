// @vitest-environment node
/** MeuTreino: equivalência com o original da nota dos exercícios e da escolha automática de cada espaço do treino. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { hoje, iso } from '../../../shared/lib/format';
import { EX, LOCAIS } from '../dados/biblioteca';
import { NIVEIS, OBJ, REG } from '../dados/regras';
import { eqDe } from '../escolha';
import { autoEx, bonusPref, estiloT, exsDoDia, nota, notaCiencia, type DiaPlano, type Espaco } from '../nota';
import type { CtxTreino, Dor } from '../tipos';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const IDS = Object.keys(EX);
const PDS = [...new Set(Object.values(EX).map((x) => x.pd)), 'rf', 'iso'];
const ESTS = ['trad', 'func', 'cross', 'circ', 'calis', 'hib', 'motor', undefined];

function ctx(r: () => number): CtxTreino {
  const pick = <T,>(L: readonly T[]) => L[Math.floor(r() * L.length)]!;
  const cfg: CtxTreino['cfg'] = { nivel: pick([...NIVEIS.map((x) => x[0]), undefined]), estilo: pick(['auto', 'func', 'full', undefined]), estiloT: pick(ESTS) };
  if (r() < 0.5) cfg.eqPref = ['h', 'b', 'm', 'k', 'e', 'f', 'n', 's'].filter(() => r() < 0.3).join('');
  if (r() < 0.4) cfg.mods = ['corrida', 'coletivos', 'lutas', 'natacao'].filter(() => r() < 0.4);
  if (r() < 0.4) cfg.esp = ['g', 'h', 'o', 'fv'].filter(() => r() < 0.3);
  if (r() < 0.4) {
    const reg = pick(Object.keys(REG));
    const d: Dor = { reg, int: Math.floor(r() * 10), carga: pick(['', 'carga', 'sempre']), provoca: REG[reg]!.mov.map((m) => m[0]).filter(() => r() < 0.4) };
    cfg.dores = [d];
  }
  if (r() < 0.6) cfg.casaEq = ['h', 'e', 'k', 'n', 'f', 'b', 'm', 'c'].filter(() => r() < 0.5).join('');
  const plano = r() < 0.2 ? null : { criado: iso(new Date(Date.now() - Math.floor(r() * 200) * 864e5)), bib: pick([1, 2]), evitar: r() < 0.4 ? IDS.filter(() => r() < 0.05) : undefined };
  return { cad: { objetivo: pick([...OBJ, undefined]), idade: pick(['30', '70', '16']) }, cfg, plano, hoje: hoje(), gerando: r() < 0.3 };
}
function espaco(r: () => number): Espaco {
  const pick = <T,>(L: readonly T[]) => L[Math.floor(r() * L.length)]!;
  const pd = pick(PDS);
  const s: Espaco = { pd, t: pick(['P', 'A', 'R']), s: 3, d: 90, rot: Math.floor(r() * 5), st: pick(ESTS), fn: r() < 0.3 };
  if (pd === 'rf') s.lim = pick(['O', 'J', 'L', 'P']);
  if (r() < 0.2) s.pot = 1;
  if (r() < 0.25) s.esc = { [pick(Object.keys(LOCAIS))]: pick(IDS) };
  if (r() < 0.15) s.esc2 = { [pick(Object.keys(LOCAIS))]: pick(IDS) };
  if (r() < 0.25) s.bs = pick([1, 2]);
  return s;
}
function noOriginal(c: CtxTreino) {
  O.S.cad = clone(c.cad); O.S.cfg = clone(c.cfg); O.S.plano = c.plano ? clone(c.plano) : null; O.BIB_GERANDO = !!c.gerando;
}
const idOu = (x: any) => (x ? x.id : x ?? null);

beforeAll(() => { O = carregarOriginal().__O; });

// comparação com o app original: regras novas de dez/2026 desligadas (ver compat.ts)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('nota dos exercícios', () => {
  it('estiloT, bonusPref, nota e notaCiencia para toda a biblioteca em 30 perfis', () => {
    const r = rng(5);
    for (let i = 0; i < 30; i++) {
      const c = ctx(r); noOriginal(c);
      expect(estiloT(c)).toBe(O.estiloT());
      const local = Object.keys(LOCAIS)[i % 5]!, eqs = eqDe(c, local), sl = espaco(r);
      for (const ex of Object.values(EX)) {
        const x = O.EX[ex.id];
        for (const st of [undefined, 'calis', 'func', 'cross', 'circ']) {
          expect(bonusPref(c, ex, st)).toBeCloseTo(O.bonusPref(x, st), 12);
          expect(nota(c, ex, sl.t, eqs, sl.fn, st), ex.id).toBeCloseTo(O.nota(x, sl.t, eqs, sl.fn, st), 12);
        }
        expect(notaCiencia(c, ex, sl)).toBeCloseTo(O.notaCiencia(x, clone(sl)), 12);
      }
    }
  });
});

describe('escolha automática', () => {
  it('autoEx escolhe o mesmo exercício em 3000 espaços', () => {
    const r = rng(9);
    for (let i = 0; i < 3000; i++) {
      const c = i % 20 === 0 || i === 0 ? ctx(r) : ctx(r); noOriginal(c);
      const sl = espaco(r), local = [...Object.keys(LOCAIS)][Math.floor(r() * 5)]!;
      const usados = IDS.filter(() => r() < 0.1);
      expect(idOu(autoEx(c, sl, local, new Set(usados))), `${sl.pd}@${local}`).toBe(idOu(O.autoEx(clone(sl), local, new Set(usados))));
    }
  });
  it('exsDoDia monta os mesmos exercícios em 600 dias', () => {
    const r = rng(13);
    for (let i = 0; i < 600; i++) {
      const c = ctx(r); noOriginal(c);
      const dia: DiaPlano = { k: 'A', nome: 'x', slots: Array.from({ length: 4 + Math.floor(r() * 5) }, () => espaco(r)) };
      if (r() < 0.2) dia.circ = { nb: 2, voltas: 2, trans: 20, entreVoltas: 60, entreBlocos: 90 };
      for (const local of Object.keys(LOCAIS))
        expect(exsDoDia(c, dia, local).map(idOu), local).toEqual(O.exsDoDia(clone(dia), local).map(idOu));
    }
  });
});
