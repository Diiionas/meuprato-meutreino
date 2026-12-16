/**
 * Estado de tela compartilhado entre telas (o que o original guardava em S.mealAb, S.troca, S.wiz...).
 * Pequeno armazenamento externo, lido com useSyncExternalStore.
 */
import { useSyncExternalStore } from 'react';

export interface EstadoTela {
  /** refeições abertas na Dieta */
  mealAb: Set<number> | null;
  /** item em troca na Dieta: "refeição_item" */
  troca: string | null;
  /** etapa do cadastro em edição no Perfil (null = fora do assistente) */
  wiz: number | null;
  /** folha "O que você quer registrar?" aberta */
  registro: boolean;
  /** período do gráfico de prontidão (7 ou 30 dias) */
  rdPer: number;
  /** comparação de fotos na Avaliação */
  cmp: { a: string | null; b: string | null; pose: 'frente' | 'lado' | 'costas' };
}

let estado: EstadoTela = { mealAb: null, troca: null, wiz: null, registro: false, rdPer: 7, cmp: { a: null, b: null, pose: 'frente' } };
const ouvintes = new Set<() => void>();

export const lerTela = (): EstadoTela => estado;
export function mudarTela(p: Partial<EstadoTela>): void {
  estado = { ...estado, ...p };
  ouvintes.forEach((f) => f());
}
export function useTela(): EstadoTela {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    lerTela,
    lerTela,
  );
}
