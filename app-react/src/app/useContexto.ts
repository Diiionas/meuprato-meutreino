import { useMemo } from 'react';
import type { Contexto } from '../domain/contexto';
import { resolverUnidade } from '../shared/lib/unidades';
import { useSessao } from './sessao';

/** Dados da sessão no formato que as regras de negócio usam (domain/contexto). */
export function useContexto(): Contexto {
  const { dados } = useSessao().estado;
  return useMemo(
    () => ({
      cad: dados.cad, aj: dados.aj, reg: dados.reg, dias: dados.dias, avals: dados.avals, plano: dados.plano, hist: dados.hist, livres: dados.livres,
      integra: dados.integra, pront: dados.pront, sessT: dados.sessT, aeroT: dados.aeroT, unid: resolverUnidade(dados.unid), agora: Date.now(),
    }),
    [dados],
  );
}
