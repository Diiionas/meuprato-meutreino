// @vitest-environment node
/** MeuTreino: equivalência com o original da biblioteca, da prescrição, das dores e da escolha de candidatos. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { hoje, iso } from '../../../shared/lib/format';
import { EX, EXL_IDS, ISO, LOCAIS, NOVOS_IDS, REFL } from '../dados/biblioteca';
import { FICHA } from '../dados/ficha';
import { NIVEIS, OBJ, QX, REG, SIMPLES, TPL } from '../dados/regras';
import { ciclo, nivelN, presc } from '../prescricao';
import { dorAlerta, dorBloqueia, exclDe, letrasDor, provEf } from '../dor';
import { candidatos, eqDe, limExcl, limLetras, limOk } from '../escolha';
import { idoso, jovem } from '../perfil';
import { COMPAT } from '../compat';
import type { CtxTreino, Dor } from '../tipos';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const conj = (x: any) => (x && typeof x.has === 'function' && !Array.isArray(x) ? [...x].sort() : x);
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function dorAleatoria(r: () => number): Dor {
  const pick = <T,>(L: readonly T[]) => L[Math.floor(r() * L.length)]!;
  const reg = pick([...Object.keys(REG), 'inexistente']);
  const movs = (REG[reg]?.mov || []).map((m) => m[0]);
  const sub = () => movs.filter(() => r() < 0.4);
  const d: Dor = { reg, lado: pick(['esq', 'dir', 'ambos', '']), int: Math.floor(r() * 11), carga: pick(['', 'carga', 'sempre', 'leve']), provoca: sub() };
  if (r() < 0.3) d.volta = sub();
  if (r() < 0.2) d.alertas = ['Perda de força'];
  if (r() < 0.3) d.ponto = pick(REG[reg]?.pontos || ['x']);
  if (reg === 'lombar' && r() < 0.5) d.cond = pick(['hernia', 'nao']);
  if (reg === 'joelho' && r() < 0.6) { d.cir = pick(['nao', 'lca', 'menisco', 'outra']); d.cirTempo = pick(['6m', '12m', '24m', 'mais']); }
  if (r() < 0.3) d.antigo = true;
  return d;
}

function ctxAleatorio(r: () => number): CtxTreino {
  const pick = <T,>(L: readonly T[]) => L[Math.floor(r() * L.length)]!;
  const cfg: CtxTreino['cfg'] = { nivel: pick([...NIVEIS.map((x) => x[0]), undefined, 'outro']) };
  if (r() < 0.5) cfg.esp = ['g', 'h', 'd', 'o', 'fv', 'm'].filter(() => r() < 0.3);
  if (r() < 0.5) cfg.dores = Array.from({ length: Math.floor(r() * 3) }, () => dorAleatoria(r));
  else if (r() < 0.5) cfg.lims = ['J', 'L', 'O', 'P'].filter(() => r() < 0.4).join('');
  if (r() < 0.6) cfg.casaEq = ['h', 'e', 'k', 'n', 'f', 'b', 'm', 'c', 'q'].filter(() => r() < 0.4).join('');
  if (r() < 0.3) cfg.leveAte = iso(new Date(Date.now() + (Math.floor(r() * 10) - 5) * 864e5));
  const cad: CtxTreino['cad'] = { objetivo: pick([...OBJ, undefined]), idade: pick([undefined, '', '15', '17', '18', '30', '64', '65', '70', '40,5']) };
  const plano = r() < 0.2 ? null : { criado: iso(new Date(Date.now() - Math.floor(r() * 120) * 864e5)), bib: pick([undefined, 1, 2]) };
  return { cad, cfg, plano, hoje: hoje() };
}
function noOriginal(c: CtxTreino) {
  O.S.cad = clone(c.cad); O.S.cfg = clone(c.cfg); O.S.plano = c.plano ? clone(c.plano) : null;
  O.BIB_GERANDO = !!c.gerando;
}

beforeAll(() => { O = carregarOriginal().__O; });

describe('biblioteca de exercícios (gerada do original)', () => {
  it('exercícios, fichas e tabelas iguais aos do original carregado', () => {
    expect(clone(EX)).toEqual(clone(O.EX));
    expect(EXL_IDS).toEqual(O.EXL.map((x: any) => x[0]));
    expect(clone(FICHA)).toEqual(clone(O.FICHA));
    expect(clone(REFL)).toEqual(clone(O.REFL));
    expect(conj(NOVOS_IDS)).toEqual(conj(O.NOVOS_IDS));
    expect(conj(ISO)).toEqual(conj(O.ISO));
    expect(conj(SIMPLES)).toEqual(conj(O.SIMPLES));
    expect(clone(QX)).toEqual(clone(O.QX));
    expect(clone(TPL)).toEqual(clone(O.TPL));
    expect(clone(REG)).toEqual(clone(O.REG));
    expect(clone(LOCAIS)).toEqual(clone(O.LOCAIS));
  });
});

describe('prescrição, ciclo e perfil', () => {
  const PDS = [...new Set(Object.values(EX).map((x) => x.pd)), 'rf', 'iso'];
  it('presc, nivelN, ciclo, idoso e jovem em 300 perfis', () => {
    const r = rng(7);
    for (let i = 0; i < 300; i++) {
      const c = ctxAleatorio(r);
      noOriginal(c);
      expect(nivelN(c)).toBe(O.nivelN());
      expect([idoso(c), jovem(c)]).toEqual([O.idoso(), O.jovem()]);
      expect(ciclo(c)).toEqual(clone(O.ciclo()));
      for (const pd of PDS) for (const t of ['P', 'A', 'R']) expect(presc(c, t, pd), `${pd}/${t}`).toEqual(clone(O.presc(t, pd)));
    }
  });
});

describe('dores e limitações', () => {
  beforeAll(() => { COMPAT.original = true; });
  afterAll(() => { COMPAT.original = false; });
  it('exclusões, alertas e bloqueio de cada exercício em 400 dores', () => {
    const r = rng(11);
    for (let i = 0; i < 400; i++) {
      const d = dorAleatoria(r);
      expect(provEf(d)).toEqual(O.provEf(clone(d)));
      expect(dorAlerta(d)).toBe(O.dorAlerta(clone(d)));
      const a = exclDe(d), b = O.exclDe(clone(d));
      expect({ pd: conj(a.pd), id: conj(a.id), tag: a.tag, ok: conj(a.ok) }).toEqual({ pd: conj(b.pd), id: conj(b.id), tag: b.tag, ok: conj(b.ok) });
    }
  });
  it('limLetras, limExcl, letrasDor, limOk e dorBloqueia para toda a biblioteca em 60 perfis', () => {
    const r = rng(23);
    for (let i = 0; i < 60; i++) {
      const c = ctxAleatorio(r);
      noOriginal(c);
      expect([limLetras(c), limExcl(c), limExcl(c, true), letrasDor(c)]).toEqual([O.limLetras(), O.limExcl(), O.limExcl(true), O.letrasDor()]);
      for (const ex of Object.values(EX)) {
        const x = O.EX[ex.id];
        expect([dorBloqueia(c, ex), limOk(c, ex), limOk(c, ex, true)], ex.id).toEqual([O.dorBloqueia(x), O.limOk(x), O.limOk(x, true)]);
      }
    }
  });
});

describe('candidatos de cada espaço', () => {
  it('mesmos exercícios, na mesma ordem, por padrão, local e opções em 40 perfis', () => {
    const r = rng(31);
    const PDS = [...new Set(Object.values(EX).map((x) => x.pd))];
    for (let i = 0; i < 40; i++) {
      const c = ctxAleatorio(r);
      c.gerando = r() < 0.3;
      noOriginal(c);
      for (const local of [...Object.keys(LOCAIS), 'outro']) {
        expect(eqDe(c, local)).toBe(O.eqDe(local));
        for (const pd of PDS) for (const [ign, todos] of [[false, false], [true, false], [false, true]] as const)
          expect(candidatos(c, pd, local, ign, undefined, todos).map((x) => x.id), `${pd}@${local}`).toEqual(O.candidatos(pd, local, ign, undefined, todos).map((x: any) => x.id));
        for (const lim of ['O', 'J', 'L', 'P', 'Z']) expect(candidatos(c, 'rf', local, false, lim).map((x) => x.id)).toEqual(O.candidatos('rf', local, false, lim).map((x: any) => x.id));
        expect(candidatos(c, 'iso', local).map((x) => x.id)).toEqual(O.candidatos('iso', local).map((x: any) => x.id));
      }
    }
  });
});
