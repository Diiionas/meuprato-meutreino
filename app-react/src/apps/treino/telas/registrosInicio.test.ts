import { describe, expect, it } from 'vitest';
import { formatarUltimoRegistro, indexarUltimosRegistros } from './registrosInicio';
import type { Sessao } from '../../../domain/treino/sessoes';

describe('últimos registros da tela Hoje', () => {
  it('encontra a data mais recente independentemente da ordem', () => {
    const sessoes: Sessao[] = [
      { data: '2026-12-03', itens: [{ ex: 'a', ser: [{ r: '6' }] }] },
      { data: '2026-12-18', itens: [{ ex: 'a', ser: [{ r: '7' }] }, { ex: 'b', ser: [{ r: '4' }] }] },
      { data: '2026-12-10', itens: [{ ex: 'a', ser: [{ r: '5' }] }] },
    ];
    expect([...indexarUltimosRegistros(sessoes)]).toEqual([['a','2026-12-18'], ['b','2026-12-18']]);
  });
  it('ignora itens vazios, omitidos e datas inválidas', () => {
    expect(indexarUltimosRegistros([
      { data: '2026-12-18', itens: [{ ex: 'a', ser: [{ r: '' }] }, { ex: 'b', ser: [{ r: 5, x: true }] }] },
      { data: '2026-02-31', itens: [{ ex: 'c', ser: [{ r: 8 }] }] },
      { data: '2026-12-10' },
    ]).size).toBe(0);
  });
  it('formata a data no idioma da interface e mostra ausência de registro', () => {
    expect(formatarUltimoRegistro('2026-12-18','pt-BR')).toBe('18/12');
    expect(formatarUltimoRegistro(undefined,'pt-BR')).toBe('—');
  });
});
