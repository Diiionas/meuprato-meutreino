/** Questionário rápido do MeuPrato: ordem, alergias, saúde e bloqueios. */
import { describe, expect, it } from 'vitest';
import { CATALOGO_BASE as F } from '../../alimentos/catalogo';
import { ALERG, criarRestricoes, perf } from '../../alimentos/restricoes';
import { bloqueioPlano } from '../../metas/situacao';
import { ALERGIAS, alergiasDe, aplicarComida, aplicarSaude, jeitoDe, NAO_GOSTO, naoGostaDe, PASSOS, primeiroPasso, type Comida, type Saude } from '../questionario';
import { ESSENC, essOk, PERFIS, type Cadastro } from '../questoes';

const VOCE = { objetivo: 'Hipertrofia', sexo: 'Feminino', idade: '30', peso: '70', altura: '165' };
const COMIDA: Comida = { jeito: 'tudo', alergias: [], outras: '', naoGosto: [], outros: '' };
const SAUDE: Saude = { situacoes: [], bariTempo: '', gestFase: '', medicamentos: null, condicoes: null };
const bloq = (c: Cadastro) => { const R = criarRestricoes(c, F); return (k: string) => R.bloqueado(k); };

describe('questionário do MeuPrato', () => {
  it('pula o que já foi respondido, mas nunca alergias e saúde', () => {
    expect(primeiroPasso({})).toBe(0);
    expect(primeiroPasso({ ...VOCE, idade: '9' })).toBe(1);
    expect(primeiroPasso({ ...VOCE, treinos: '3' })).toBe(2);
    expect(PASSOS[primeiroPasso({ ...VOCE, treinos: '3', fora: 'Pouco ativo', refeicoes: '4' })]).toBe('comida');
  });
  it('o essencial só fica completo na última pergunta, depois da saúde', () => {
    expect(PASSOS.at(-1)).toBe('rotina');
    const antes = Object.fromEntries(ESSENC.filter((k) => k !== 'refeicoes').map((k) => [k, 'x']));
    expect(essOk(antes)).toBe(false);
    expect(essOk({ ...antes, refeicoes: '4' })).toBe(true);
  });
  it('cada alergia marcada tira todos os alimentos dela', () => {
    const daLista: Record<string, string> = { lac: 'lactose', cel: 'gluten' };
    for (const [id] of ALERGIAS) {
      const c = aplicarComida(VOCE, { ...COMIDA, alergias: [id] }), b = bloq(c);
      expect(ALERG.find((a) => a.id === (daLista[id] || id))!.alimentos.filter((k) => F[k] && !b(k)), id).toEqual([]);
      expect(alergiasDe(c).ids).toEqual([id]);
    }
  });
  it('soja e glúten também tiram os produtos prontos que costumam levar', () => {
    const soja = bloq({ alergias: 'Soja' }), gluten = bloq({ alergias: 'Glúten e trigo' }), celiaco = bloq({ restricoes: 'Sem glúten' }), livre = bloq({});
    for (const k of ['oleo', 'hamburguer', 'linguicafr', 'chocolate']) expect([k, soja(k), livre(k)]).toEqual([k, true, false]);
    expect([gluten('hamburguer'), celiaco('hamburguer'), celiaco('frango')]).toEqual([true, true, false]);
  });
  it('cada "não gosto" tira pelo menos um alimento e volta marcado', () => {
    const livre = bloq({});
    for (const x of NAO_GOSTO) {
      const c = aplicarComida(VOCE, { ...COMIDA, naoGosto: [x], outros: 'jiló' });
      expect(Object.keys(F).filter((k) => bloq(c)(k) && !livre(k)).length, x).toBeGreaterThan(0);
      expect(naoGostaDe(c)).toEqual({ marcados: [x], outros: 'jiló' });
    }
  });
  it('sem mexer, guarda o texto da pessoa; desmarcar tira também o campo antigo', () => {
    const c = { ...VOCE, alergias: 'alergia a camarão, kiwi', restricoes: 'Sem lactose', perfis: 'Pressão alta' };
    const a = alergiasDe(c);
    expect(a).toEqual({ ids: ['mar', 'lac'], outras: 'kiwi' });
    const igual = aplicarComida(c, { ...COMIDA, alergias: a.ids, outras: a.outras });
    expect(igual.alergias).toBe(c.alergias);
    expect(perf(igual)).toMatchObject({ lac: true, has: true });
    const sem = aplicarComida(c, { ...COMIDA, alergias: ['mar'], outras: 'kiwi' });
    expect(sem.alergias).toBe('Frutos do mar, kiwi');
    expect(perf(sem)).toMatchObject({ lac: false, has: true });
  });
  it('vegetariano e vegano', () => {
    for (const j of ['tudo', 'veg', 'vegano'] as const) expect(jeitoDe(aplicarComida({ ...VOCE, perfis: 'Vegano' }, { ...COMIDA, jeito: j }))).toBe(j);
  });
  it('saúde: exige o tempo da bariátrica e a fase, e mantém o bloqueio do 1º ano', () => {
    expect(typeof aplicarSaude(VOCE, { ...SAUDE, situacoes: ['bari'] })).toBe('string');
    expect(typeof aplicarSaude(VOCE, { ...SAUDE, situacoes: ['gest'] })).toBe('string');
    expect(bloqueioPlano(aplicarSaude(VOCE, { ...SAUDE, situacoes: ['bari'], bariTempo: '3 a 12 meses' }) as Cadastro)).toBeTruthy();
    expect(bloqueioPlano(aplicarSaude(VOCE, { ...SAUDE, situacoes: ['bari'], bariTempo: 'Mais de 1 ano' }) as Cadastro)).toBeNull();
  });
  it('saúde: não mexe no jeito de comer; remédio sem nome também vale', () => {
    const c = aplicarSaude({ ...VOCE, perfis: 'Vegano; Pressão alta' }, { ...SAUDE, situacoes: ['dm2'], medicamentos: '' }) as Cadastro;
    expect(PERFIS.filter(([k]) => perf(c)[k]).map(([k]) => k)).toEqual(['veg', 'vegano', 'dm2']);
    expect(c.medicamentos).toBe('Sim');
    expect(c.condicoes).toBe('');
  });
});
