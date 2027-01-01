/** Correções do diagnóstico de 01/01/2027. */
import { expect, it } from 'vitest';
import { mesesPlano, textoPeriodo } from '../assinaturas/regras';
import { alturaCm } from '../../shared/lib/format';

it('assinatura trimestral e semestral mostra o período certo, mesmo sem o campo meses', () => {
  // a assinatura só recebe o período do plano ('trimestral'), não o número de meses
  expect(mesesPlano({ periodo: 'trimestral' })).toBe(3);
  expect(mesesPlano({ periodo: 'semestral' })).toBe(6);
  expect(textoPeriodo({ periodo: 'trimestral' }, true, false)).toBe(' por 3 meses');
  expect(textoPeriodo({ periodo: 'semestral' }, false, false)).toBe('/6 meses');
  expect(textoPeriodo({ periodo: 'mensal' }, false, false)).toBe('/mês');
  expect(textoPeriodo({ periodo: 'anual' }, true, true)).toBe(' for 1 year');
});
it('altura em metros vira centímetros', () => {
  expect(alturaCm('1,65')).toBe(165);
  expect(alturaCm('1.8')).toBe(180);
  expect(alturaCm('178')).toBe(178);
  expect(alturaCm('')).toBeNull();
  expect(alturaCm('16')).toBe(16);
});
