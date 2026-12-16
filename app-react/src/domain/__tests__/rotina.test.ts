// @vitest-environment node
/** Equivalência com o original: água, calendário, prontidão, gasto real, revisões e REDs. */
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../tools/oraculo.mjs';
import { CATALOGO_BASE } from '../alimentos/catalogo';
import { criarRestricoes } from '../alimentos/restricoes';
import { metas } from '../metas/calculo';
import { gerarPlano } from '../plano/gerar';
import { aguaBase, aguaMeta, minTreino } from '../rotina/agua';
import { ciclos, fracDia, inicioMacro, marcadores, semanasMacro, seqDias } from '../rotina/calendario';
import { cargaApp, rdAnalise, rdBase, rdScore, treinouApp } from '../prontidao/prontidao';
import { gastoReal, revisoes, riscoREDs } from '../metas/energia';
import type { Contexto, Dia } from '../contexto';
import { painelDados, rdMedias7 } from '../progresso/painel';
import { rdHist } from '../prontidao/prontidao';
import { cargaSemanal, exercicioDia } from '../metas/explicacao';
import { iso } from '../../shared/lib/format';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function contextoAleatorio(r: () => number): Contexto {
  const agora = Date.now();
  const dia = (k: number) => iso(new Date(agora - k * 864e5));
  const pick = <T,>(L: readonly T[]) => L[Math.floor(r() * L.length)]!;
  const cad: Contexto['cad'] = {
    idade: String(18 + Math.floor(r() * 50)), sexo: pick(['Masculino', 'Feminino']), altura: String(150 + Math.floor(r() * 45)), peso: String(50 + Math.floor(r() * 70)),
    objetivo: pick(['Emagrecimento', 'Hipertrofia', 'Manutenção', 'Recomposição corporal']), treinos: String(Math.floor(r() * 7)), fora: pick(['Pouco ativo', 'Ativo (anda bastante)', 'Sedentário (sentado quase o dia todo)']),
    refeicoes: String(3 + Math.floor(r() * 4)), duracao: pick(['', '45 min', '1h', '1,5 h', '90', 'uns 50 min']), clima: pick(['', 'ameno', 'quente', 'muito']),
    prazo: pick(['', '6 meses', '1 ano', '16 semanas', '3 meses']), pesagem: pick(['', 'diaria']), inicio: pick(['', '', dia(40), dia(90)]),
  };
  const reg: Contexto['reg'] = {};
  let p = Number(cad.peso);
  for (let k = 40; k >= 0; k--) if (r() < 0.5) { p += (r() - 0.6) * 0.5; reg[dia(k)] = { data: dia(k), peso: Math.round(p * 10) / 10 }; }
  const dias: Record<string, Dia> = {};
  for (let k = 35; k >= -3; k--) if (r() < 0.7) dias[dia(k)] = { data: dia(k), ref: Array.from({ length: 6 }, () => r() < 0.8), agua: Math.floor(r() * 3000), treino: r() < 0.5, treinoMin: r() < 0.5 ? 45 + Math.floor(r() * 60) : undefined, aerobio: r() < 0.2, aerobioMin: r() < 0.5 ? 30 : undefined, treinoNome: r() < 0.3 ? 'Pernas' : undefined, extraKcal: r() < 0.2 ? 300 : undefined } as Dia;
  const pront: Contexto['pront'] = {};
  const integra: Record<string, boolean> = r() < 0.3 ? { prontidao: false, treino: r() < 0.5 } : {};
  for (let k = 30; k >= 0; k--)
    if (r() < 0.75) {
      const id = integra.prontidao === false ? dia(k) + '_prato' : dia(k);
      pront[id] = { sq: 1 + Math.floor(r() * 5), sh: pick([4, 5.5, 6.5, 8, 10, '']), ac: 1 + Math.floor(r() * 5), es: 1 + Math.floor(r() * 5), rm: r() < 0.9 ? 1 + Math.floor(r() * 5) : '', di: 1 + Math.floor(r() * 5), dor: pick(['nao', 'leve', 'moderada', 'intensa', '']) };
    }
  const sessT: Contexto['sessT'] = {};
  const aeroT: Contexto['aeroT'] = {};
  for (let k = 30; k >= 0; k--) {
    if (r() < 0.4) sessT['s' + k] = { data: dia(k), min: 30 + Math.floor(r() * 60), dia: 'A', nome: r() < 0.5 ? 'Peito' : '', itens: [{ ser: [{ kg: 20 + Math.floor(r() * 40), r: 8 + Math.floor(r() * 5) }, { kg: '30', r: '10' }] }] } as never;
    if (r() < 0.15) aeroT['a' + k] = { data: dia(k), min: 20 + Math.floor(r() * 30) };
  }
  const avals = r() < 0.5 ? [{ data: dia(10), metodo: 'Fita métrica' }, { data: dia(37) }] : [];
  const livres = r() < 0.5 ? [{ d: dia(2), tipo: 'ref' }, { d: dia(-1), tipo: 'dia' }] : [];
  const hist = [{ d: dia(50), t: 'x' }];
  const m = metas({ cad, aj: {}, reg, avals: [] });
  const plano = m ? gerarPlano({ F: CATALOGO_BASE, R: criarRestricoes(cad, CATALOGO_BASE), cad, metas: m }) : null;
  if (plano && r() < 0.7) plano.criado = dia(Math.floor(r() * 60));
  return { cad, aj: {}, reg, dias, avals, plano, hist, livres, integra, pront, sessT, aeroT, unid: r() < 0.3 ? 'lb' : 'kg', agora };
}

function noOriginal(c: Contexto) {
  Object.assign(O.S, clone({ cad: c.cad, aj: c.aj, reg: c.reg, dias: c.dias, avals: c.avals, plano: c.plano, hist: c.hist, livres: c.livres, integra: c.integra, pront: c.pront, sessT: c.sessT, aeroT: c.aeroT }));
  O.S.unid = c.unid;
}
const json = (x: unknown) => JSON.parse(JSON.stringify(x ?? null));

beforeAll(() => {
  O = carregarOriginal().__O;
});

describe('rotina e prontidão iguais ao original', () => {
  it('200 contextos aleatórios', () => {
    const r = rng(99);
    for (let n = 0; n < 200; n++) {
      const c = contextoAleatorio(r);
      noOriginal(c);
      const hoje = iso(new Date(c.agora));
      expect(minTreino(c.cad.duracao)).toBe(O.minTreino());
      expect(aguaBase(c)).toEqual(json(O.aguaBase()));
      for (let k = -2; k < 3; k++) {
        const d = iso(new Date(c.agora - k * 864e5));
        expect(aguaMeta(c, d)).toEqual(json(O.aguaMeta(d)));
      }
      expect(inicioMacro(c)).toBe(O.inicioMacro());
      expect(semanasMacro(c.cad.prazo)).toBe(O.semanasMacro());
      const { fase, seg, ...cc } = ciclos(c);
      const { fase: fo, seg: so, ...co } = O.ciclos();
      expect(cc).toEqual(json(co));
      expect(seg.getTime()).toBe(so.getTime());
      for (let i = 1; i <= cc.nM; i++) expect([...fase(i)]).toEqual([...fo(i)]);
      for (let k = -3; k < 45; k++) {
        const d = iso(new Date(c.agora - k * 864e5));
        expect(marcadores(c, d), `${n} ${d}`).toEqual(json(O.marcadores(d)));
        expect(fracDia(c, d)).toBe(O.fracDia(d));
        expect(treinouApp(c, d)).toBe(O.treinouApp(d));
      }
      expect(seqDias(c)).toBe(O.seqDias());
      expect(cargaApp(c)).toEqual(json(O.cargaApp()));
      expect(rdBase(c)).toEqual(json(O.rdBase()));
      for (let k = 0; k < 6; k++) {
        const d = iso(new Date(c.agora - k * 864e5));
        expect(rdScore(c.pront[d] ?? null)).toEqual(json(O.rdScore(O.S.pront[d] ?? null)));
        expect(rdAnalise(c, d), `análise ${n} ${d}`).toEqual(json(O.rdAnalise(d)));
      }
      expect(rdAnalise(c)).toEqual(json(O.rdAnalise()));
      expect(gastoReal(c)).toEqual(json(O.gastoReal()));
      const rv = revisoes(c);
      const ro = O.revisoes();
      expect(rv.map((x) => [x.t, x.p])).toEqual(ro.map((x: any) => [x.t, x.p]));
      const m = metas({ cad: c.cad, aj: c.aj, reg: c.reg, avals: c.avals });
      expect(riscoREDs(c, m, null)).toEqual(json(O.riscoREDs(m ? O.metas() : null)));
      expect(painelDados(c), `painel ${n}`).toEqual(json(O.painelDados()));
      expect(rdMedias7(c)).toEqual(json(O.rdMedias7()));
      expect(cargaSemanal(c)).toEqual(json(O.cargaSemanal()));
      if (m) expect(exercicioDia(c, m)).toEqual(json(O.exercicioDia(O.metas())));
      expect(rdHist(c, 30)).toEqual(json(O.rdHist(30)));
      void hoje;
    }
  });
});
