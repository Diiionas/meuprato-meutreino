/** Correções da segunda opinião de 01/01/2027: alergias, duração do treino e dor nos exercícios por tempo. */
import { expect, it } from 'vitest';
import { alergNaoReconhecidas, alternarAlergia, criarRestricoes } from '../alimentos/restricoes';
import { CATALOGO_BASE as F } from '../alimentos/catalogo';
import { alergiasDe, aplicarComida, naoGostaDe, jeitoDe } from '../cadastro/questionario';
import { minTreino } from '../rotina/agua';

it('tirar uma alergia não apaga as outras', () => {
  expect(alternarAlergia('leite e ovo', 'leite')).toBe('ovo');
  expect(alternarAlergia('leite/ovo', 'leite')).toBe('ovo');
  expect(alternarAlergia('sou alérgico a leite e camarão', 'leite')).toBe('camarão');
  expect(alternarAlergia('leite ovo', 'leite')).toBe('Ovo');
  expect(alternarAlergia('Leite e derivados, kiwi', 'leite')).toBe('kiwi');
  expect(alternarAlergia('Glúten e trigo', 'gluten')).toBe('Nenhuma');
  expect(alternarAlergia('kiwi', 'ovo')).toBe('kiwi, Ovo');
});
it('o questionário não perde a alergia escrita junto de outra', () => {
  const c = { alergias: 'leite e kiwi' };
  const a = alergiasDe(c), n = naoGostaDe(c);
  expect(a).toEqual({ ids: ['leite'], outras: 'kiwi' });
  const d = aplicarComida(c, { jeito: jeitoDe(c), alergias: ['leite', 'ovo'], outras: a.outras, naoGosto: n.marcados, outros: n.outros });
  expect(d.alergias).toContain('kiwi');
});
it('plural e outros nomes do alérgeno também tiram o alimento', () => {
  const b = (campo: 'alergias' | 'naoGosta', t: string, k: string) => criarRestricoes({ [campo]: t }, F).bloqueado(k);
  for (const [t, k] of [['camarões', 'camarao'], ['amendoins', 'pastaamend'], ['caseína', 'queijo'], ['whey', 'leite'], ['albumina', 'clara'], ['cevada', 'pao'], ['shoyu', 'tofu'], ['lagosta', 'camarao'], ['tahine', 'gergelim'], ['morangos', 'morango'], ['castanhas-do-pará', 'castanha']] as const) expect([t, b('alergias', t, k)]).toEqual([t, true]);
  for (const [t, k] of [['ovos', 'ovo'], ['peixes', 'tilapia'], ['feijões', 'feijao'], ['pães', 'pao'], ['queijos', 'minas'], ['carnes', 'patinho']] as const) expect([t, b('naoGosta', t, k)]).toEqual([t, true]);
  expect(b('alergias', 'camarões', 'frango')).toBe(false);
  expect(b('naoGosta', 'ovos', 'frango')).toBe(false);
});
it('avisa quando não reconhece a alergia', () => {
  expect(alergNaoReconhecidas({ alergias: 'corante e leite, morangos' }, F)).toEqual(['corante']);
  for (const t of ['', 'Nenhuma', 'não tenho', 'nenhuma alergia', 'camarões', 'Castanhas e nozes']) expect(alergNaoReconhecidas({ alergias: t }, F)).toEqual([]);
});
it('a duração do treino soma horas e minutos', () => {
  const casos: [string, number][] = [['1h30min', 90], ['1h30', 90], ['1:30', 90], ['1 hora e 30 minutos', 90], ['2h15', 135], ['1h', 60], ['1,5h', 90], ['45 min', 45], ['60 a 90 min', 90], ['90', 90], ['', 60]];
  for (const [t, v] of casos) expect([t, minTreino(t)]).toEqual([t, v]);
});
