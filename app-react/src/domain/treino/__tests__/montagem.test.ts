// @vitest-environment node
/** MeuTreino: equivalência com o original da montagem do plano inteiro (divisão, tempo, pares, estilos e reparos). */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { hoje, iso } from '../../../shared/lib/format';
import { EX, LOCAIS } from '../dados/biblioteca';
import { COMPAT } from '../compat';
import { NIVEIS, OBJ, REG } from '../dados/regras';
import { cardioPlano, divRecomendada, divisao, estiloAviso, gerarPlano } from '../montagem';
import type { CtxTreino, Dor } from '../tipos';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const IDS = Object.keys(EX);
const ESTILOS = ['auto', 'full', 'func', 'ul', 'ppl', 'abc', 'abcd', 'abcde', undefined];

function ctx(r: () => number): CtxTreino {
  const pick = <T,>(L: readonly T[]) => L[Math.floor(r() * L.length)]!;
  const sub = <T,>(L: readonly T[], p = 0.4) => L.filter(() => r() < p);
  const cfg: CtxTreino['cfg'] = {
    nivel: pick([...NIVEIS.map((x) => x[0]), undefined]), estilo: pick(ESTILOS), estiloT: pick(['trad', 'func', 'cross', 'circ', 'calis', 'hib', undefined, undefined]),
    diasSem: sub([0, 1, 2, 3, 4, 5, 6], r()), duracao: pick([20, 30, 45, 60, 75, 90, 120, '', '50', undefined]),
    foco: pick(['', 'inf', 'sup', undefined]), cardio: pick(['auto', 'sim', 'nao', undefined]),
  };
  if (r() < 0.4) cfg.mods = sub(['musc', 'corrida', 'ciclismo', 'natacao', 'lutas', 'coletivos', 'cross', 'danca']);
  if (r() < 0.2) cfg.assim = { tipo: pick(['forca', 'tamanho', 'dismetria', '']), reg: pick(['pernas', 'bracos', 'tronco']) };
  if (r() < 0.5) cfg.locais = sub(Object.keys(LOCAIS), 0.5);
  if (r() < 0.4) cfg.esp = sub(['g', 'h', 'd', 'o', 'fv', 'm'], 0.25);
  if (r() < 0.35) {
    cfg.dores = Array.from({ length: 1 + Math.floor(r() * 2) }, () => {
      const reg = pick(Object.keys(REG));
      const d: Dor = { reg, int: Math.floor(r() * 10), carga: pick(['', 'carga', 'sempre']), provoca: sub(REG[reg]!.mov.map((m) => m[0])) };
      if (r() < 0.3) d.antigo = true;
      return d;
    });
  } else if (r() < 0.3) cfg.lims = sub(['J', 'L', 'O', 'P']).join('');
  if (r() < 0.6) cfg.casaEq = sub(['h', 'e', 'k', 'n', 'f', 'b', 'm', 'c', 'q', 's', 'p']).join('');
  if (r() < 0.4) cfg.eqPref = sub(['h', 'b', 'm', 'k', 'e', 'f', 's']).join('');
  const plano = r() < 0.3 ? null : {
    criado: iso(new Date(Date.now() - Math.floor(r() * 200) * 864e5)), bib: pick([1, 2, undefined]),
    evitar: r() < 0.3 ? sub(IDS, 0.03) : undefined, along: r() < 0.3 ? { A: { x: 1 }, C: ['y'] } : undefined,
  };
  return { cad: { objetivo: pick([...OBJ, undefined]), idade: pick(['30', '70', '16', '45', '']) }, cfg, plano, hoje: hoje() };
}
function noOriginal(c: CtxTreino) {
  O.S.cad = clone(c.cad); O.S.cfg = clone(c.cfg); O.S.plano = c.plano ? clone(c.plano) : null; O.BIB_GERANDO = false;
}

beforeAll(() => { O = carregarOriginal().__O; });

// comparação com o app original: regras novas de dez/2026 desligadas (ver compat.ts)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('montagem do plano', () => {
  it('divisao, divRecomendada, estiloAviso e cardioPlano', () => {
    const r = rng(3);
    for (let i = 0; i < 300; i++) {
      const c = ctx(r); noOriginal(c);
      for (let n = 0; n <= 7; n++) expect(divisao(c, n)).toEqual(clone(O.divisao(n)));
      expect(divRecomendada(c)).toBe(O.divRecomendada());
      expect(O.S.cfg).toEqual(clone(c.cfg));
      expect(cardioPlano(c)).toEqual(clone(O.cardioPlano()));
    }
    for (const k of ESTILOS) for (let n = 0; n <= 7; n++) expect(estiloAviso(k ?? '', n)).toBe(O.estiloAviso(k ?? '', n));
  });

  it('gera o mesmo plano inteiro em 800 perfis', () => {
    const r = rng(17);
    const estilos = new Set<string>();
    for (let i = 0; i < 800; i++) {
      const c = ctx(r); noOriginal(c);
      const meu = gerarPlano(c), orig = O.gerarPlano();
      expect(clone(meu), `perfil ${i}: ${JSON.stringify(c.cfg)}`).toEqual(clone(orig));
      expect(O.BIB_GERANDO).toBe(false);
      estilos.add(meu.estiloT + '/' + meu.dias.length);
    }
    expect(estilos.size).toBeGreaterThan(25);
  }, 120_000);
});
