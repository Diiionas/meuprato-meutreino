import { describe, expect, it } from 'vitest';
import { abasRedesignTreino } from './navegacaoRedesign';
import { SECOES_T } from './rotas';

describe('moldura mobile MeuTreino', () => {
  it('mantém quatro destinos diretos e os mesmos hashes', () => {
    expect(abasRedesignTreino('inicio').map(a => a.k)).toEqual(['inicio','treino','exercicios','progresso']);
  });
  it('seleciona apenas uma aba incluindo rotas secundárias, exceto perfil', () => {
    for (const view of SECOES_T) {
      const active = abasRedesignTreino(view).filter(a => a.ativo);
      expect(active.length).toBe(view === 'perfil' ? 0 : 1);
    }
  });
  it('agrupa cardio e alongamentos sem misturar a biblioteca', () => {
    for (const view of ['aerobio','alongamentos','montar'] as const)
      expect(abasRedesignTreino(view).find(a => a.ativo)?.k).toBe('treino');
    expect(abasRedesignTreino('exercicios').find(a => a.ativo)?.k).toBe('exercicios');
  });
});
