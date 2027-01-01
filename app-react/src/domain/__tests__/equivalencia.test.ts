// @vitest-environment node
/**
 * Equivalência com o app original: as mesmas entradas, aleatórias e com semente fixa,
 * passam pela versão TypeScript e pelas funções originais (carregadas pelo oráculo).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../tools/oraculo.mjs';
import { CATALOGO_BASE } from '../alimentos/catalogo';
import { acharAlimentos, equivalentes, migrarPlano, mk, momento, substituto, sugestoes, tagsTreino, tot } from '../alimentos/itens';
import { alternarAlergia, ALERG, criarRestricoes, perf } from '../alimentos/restricoes';
import { FORA, OBJ, PERFIS, GEST_FASES, type Cadastro } from '../cadastro/questoes';
import { metas } from '../metas/calculo';
import { COMPAT } from '../treino/compat';
import { adesao, conselho, tendencia } from '../metas/acompanhamento';
import { bloqueioPlano, situacaoPeso } from '../metas/situacao';
import { gerarPlano } from '../plano/gerar';
import type { Registro } from '../metas/tipos';
import type { Plano } from '../alimentos/tipos';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
const F = CATALOGO_BASE;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

/** gerador pseudoaleatório com semente (resultados reproduzíveis) */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const PALAVRAS = ['arroz', 'feijão', 'frango', 'ovos', 'batata', 'banana', 'café', 'peixe', 'carne', 'leite', 'iogurte', 'pão', 'tapioca', 'água com gás', 'maçã', 'aveia', 'tofu'];
const ALERGIAS = ['Nenhuma', 'leite', 'lactose', 'ovo', 'glúten', 'amendoim', 'castanhas', 'soja', 'peixe', 'camarão', 'gergelim'];

function cadastroAleatorio(r: () => number): Cadastro {
  const pick = <T,>(L: readonly T[]) => L[Math.floor(r() * L.length)]!;
  const sub = <T,>(L: readonly T[], p: number) => L.filter(() => r() < p);
  return {
    idade: String(r() < 0.05 ? 10 : r() < 0.2 ? 12 + Math.floor(r() * 6) : 18 + Math.floor(r() * 60)),
    sexo: pick(['Masculino', 'Feminino']),
    altura: String(145 + Math.floor(r() * 55)),
    peso: String(Math.round((38 + r() * 110) * 10) / 10),
    objetivo: pick([...OBJ, '']),
    treinos: String(Math.floor(r() * 8)),
    fora: pick(FORA),
    refeicoes: String(3 + Math.floor(r() * 4)),
    perfis: sub(PERFIS.map((x) => x[1]), 0.12).join(', '),
    bariTempo: pick(['', 'Menos de 3 meses', '3 a 12 meses', 'Mais de 1 ano']),
    gestFase: pick(['', ...GEST_FASES]),
    gosta: sub(PALAVRAS, 0.25).join(', '),
    naoGosta: sub(PALAVRAS, 0.1).join(', '),
    alergias: sub(ALERGIAS, 0.12).join(', '),
    acorda: pick(['', '05:30', '06:30', '07:00', '09:15']),
    dorme: pick(['', '22:00', '23:00', '00:30', '01:00']),
    horaTreino: pick(['', '06:00', '12:00', '18:00']),
    restricoes: pick(['', '', '', 'Vegetariano', 'Sem lactose', 'Sem glúten']),
    gordura: pick(['', '', '18', '25']),
    metodo: pick(['', 'Bioimpedância', 'Fita métrica', 'DEXA']),
  };
}

function rodarOriginal(cad: Cadastro, aj: any, reg: Record<string, Registro>, avals: any[], plano: Plano | null) {
  O.S.cad = clone(cad);
  O.S.aj = clone(aj);
  O.S.reg = clone(reg);
  O.S.avals = clone(avals);
  O.S.plano = plano ? clone(plano) : null;
  O.S.dias = {};
}

beforeAll(() => {
  O = carregarOriginal().__O;
  // os produtos do usuário não fazem parte deste teste: o catálogo original tem a mesma base
  expect(Object.keys(O.F).sort()).toEqual(Object.keys(F).sort());
});

describe('metas, situação e plano automático', () => {
  // o original não entendia plurais ("ovos"); a correção de 1º/1/2027 fica desligada na comparação
  beforeAll(() => { COMPAT.original = true; });
  afterAll(() => { COMPAT.original = false; });
  it('600 cadastros aleatórios dão o mesmo resultado do original', () => {
    const r = rng(20261209);
    let planos = 0;
    for (let n = 0; n < 600; n++) {
      const cad = cadastroAleatorio(r);
      const aj = r() < 0.2 ? { fator: String(1.3 + Math.round(r() * 5) / 10), def: String(Math.round(r() * 30) - 10), prot: r() < 0.5 ? String(100 + Math.floor(r() * 80)) : '' } : {};
      const avals = r() < 0.3 ? [{ data: '2026-12-01', metodo: 'Bioimpedância', gordura: String(10 + Math.floor(r() * 30)) }] : [];
      rodarOriginal(cad, aj, {}, avals, null);
      const mo = O.metas();
      const m = metas({ cad, aj, reg: {}, avals });
      expect(m, `metas #${n} ${JSON.stringify(cad)}`).toEqual(mo ? JSON.parse(JSON.stringify(mo)) : null);

      // situação: o tipo corresponde ao texto original
      const so = O.situacaoPeso(mo);
      const s = situacaoPeso(m, cad);
      expect(!!s, `situação #${n}`).toBe(!!so);
      if (s && so) {
        expect(!!s.bloq).toBe(!!so.bloq);
        const txt = so.bloq || so.aviso;
        const chave: Record<string, RegExp> = {
          idadeMinima: /a partir de 12 anos/, adolescenteBaixoPeso: /pediatra/, adolescente: /Você tem \d+ anos/, imcMuitoBaixo: /abaixo de 17/,
          gestante: /Gestante ou amamentando/, imcBaixo: /abaixo de 18,5/, eutrofiaEmagrecer: /eutrofia/,
        };
        expect(txt).toMatch(chave[s.tipo]!);
      }
      expect(bloqueioPlano(cad)).toBe(O.bloqueioPlano());

      if (m && !bloqueioPlano(cad) && !(s && s.bloq)) {
        const R = criarRestricoes(cad, F);
        const po = O.gerarPlano(mo);
        const p = gerarPlano({ F, R, cad, metas: m });
        expect(p, `plano #${n} ${JSON.stringify(cad)}`).toEqual(JSON.parse(JSON.stringify(po)));
        expect(tot(p)).toEqual(O.tot(po));
        expect(tagsTreino(cad.horaTreino, p)).toEqual(O.tagsTreino(po));
        planos++;
      }
      expect(perf(cad)).toEqual(O.perf());
    }
    // garante que a comparação cobriu muitos planos de verdade
    expect(planos).toBeGreaterThan(400);
  });
});

describe('alimentos: restrições, trocas e reconhecimento', () => {
  /* os bloqueios novos (soja e trigo em produtos prontos) ficam de fora da comparação */
  beforeAll(() => { COMPAT.original = true; });
  afterAll(() => { COMPAT.original = false; });
  it('bloqueios, sugestões, substitutos e equivalentes iguais ao original', () => {
    const r = rng(42);
    const chaves = Object.keys(F);
    for (let n = 0; n < 120; n++) {
      const cad = cadastroAleatorio(r);
      rodarOriginal(cad, {}, {}, [], null);
      const R = criarRestricoes(cad, F);
      for (const k of chaves) expect(R.bloqueado(k), `${k} ${JSON.stringify(cad)}`).toBe(O.bloqueado(k));
      for (let j = 0; j < 6; j++) {
        const k = chaves[Math.floor(r() * chaves.length)]!;
        const q = 20 + Math.floor(r() * 300);
        const it = mk(F, k, q);
        expect(it).toEqual(O.mk(k, q));
        const nome = ['Almoço', 'Café da manhã', 'Lanche da tarde', 'Jantar', 'Ceia', 'Outra'][j]!;
        // o original lê o momento pelo índice da refeição no plano atual
        O.S.plano = { refeicoes: [{ nome, itens: [] }] };
        const mom = momento(nome);
        expect(sugestoes(F, R, it, mom)).toEqual(JSON.parse(JSON.stringify(O.sugestoes(it, mom))));
        const k2 = chaves[Math.floor(r() * chaves.length)]!;
        expect(substituto(F, it, k2)).toEqual(O.substituto(it, k2));
        expect(equivalentes(F, k, q)).toEqual(JSON.parse(JSON.stringify(O.equivalentes(k, q))));
      }
    }
  });

  it('reconhece alimentos escritos à mão como o original', () => {
    const frases = ['2 ovos mexidos com pão francês', 'arroz integral, feijão e peito de frango', 'batata-doce com carne moída', 'Iogurte natural e banana', 'macarrão ao sugo', 'grão de bico e salada de folhas', 'leite sem lactose com aveia', 'nada conhecido aqui'];
    for (const t of frases) expect(acharAlimentos(F, t)).toEqual(Array.from(O.acharAlimentos(t)));
  });

  it('migra planos antigos (sem código do alimento) como o original', () => {
    const antigo: Plano = { refeicoes: [{ nome: 'Almoço', hora: '12:00', itens: [{ a: 'Arroz branco cozido', q: '150 g', qtd: 150, kcal: 192, p: 3.8, c: 42.2, g: 0.3 }, { a: 'Inventado', q: '1', qtd: 1, kcal: 50, p: 1, c: 1, g: 1 }] }] };
    const a = clone(antigo);
    const b = clone(antigo);
    expect(migrarPlano(F, a)).toBe(O.migrarPlano(b));
    expect(a).toEqual(JSON.parse(JSON.stringify(b)));
  });

  it('alterna alergias pelos botões como o original', () => {
    for (const ini of ['', 'Nenhuma', 'leite, kiwi', 'Ovo', 'camarão; morango']) {
      for (const a of ALERG) {
        O.S.cad = { alergias: ini };
        O.alergToggle(a.id);
        expect(alternarAlergia(ini, a.id)).toBe(O.S.cad.alergias);
      }
    }
  });
});

describe('acompanhamento do peso', () => {
  it('tendência, adesão e conselho iguais ao original', () => {
    const r = rng(7);
    const hoje = new Date();
    for (let n = 0; n < 150; n++) {
      const cad = cadastroAleatorio(r);
      cad.idade = String(20 + Math.floor(r() * 40));
      const reg: Record<string, Registro> = {};
      const dias = Math.floor(r() * 40);
      let p = Number(cad.peso);
      for (let d = dias; d >= 0; d--) {
        if (r() < 0.6) {
          const data = new Date(hoje.getTime() - d * 864e5);
          const iso = new Date(data.getTime() - data.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
          p += (r() - 0.55) * 0.4;
          reg[iso] = { data: iso, peso: Math.round(p * 10) / 10 };
        }
      }
      const plano: Plano = { refeicoes: [{ nome: 'A', hora: '08:00', itens: [] }, { nome: 'B', hora: '12:00', itens: [] }, { nome: 'C', hora: '19:00', itens: [] }] };
      const dd: Record<string, { ref: boolean[] }> = {};
      for (let d = 0; d < 7; d++) {
        if (r() < 0.7) {
          const data = new Date(hoje.getTime() - d * 864e5);
          dd[new Date(data.getTime() - data.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)] = { ref: [r() < 0.8, r() < 0.8, r() < 0.8] };
        }
      }
      rodarOriginal(cad, {}, reg, [], plano);
      O.S.dias = clone(dd);
      const m = metas({ cad, aj: {}, reg, avals: [] });
      const t = tendencia(reg);
      expect(t).toEqual(O.tendencia() ? JSON.parse(JSON.stringify(O.tendencia())) : null);
      const a = adesao(plano, dd);
      expect(a).toBe(O.adesao());
      COMPAT.original = true; // o texto novo não cita mais a aba Dieta
      const cs = conselho(m, t, a, 'kg');
      COMPAT.original = false;
      expect(cs).toEqual(O.conselho());
    }
  });
});
