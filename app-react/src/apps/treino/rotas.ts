import { useEffect, useState } from 'react';

/** Telas do MeuTreino (mesma ordem e nomes do original). */
export const VIEWS_T = [['inicio', 'Início'], ['treino', 'Treino'], ['aerobio', 'Cardio'], ['exercicios', 'Exercícios'], ['progresso', 'Progresso'], ['perfil', 'Perfil']] as const;
/** Telas sem item no menu, abertas por botões. */
export const VIEWS_EXTRA_T = ['montar', 'alongamentos'] as const;
export type ViewT = (typeof VIEWS_T)[number][0] | (typeof VIEWS_EXTRA_T)[number];
/** Ordem das seções dentro do <main> no original. */
export const SECOES_T: readonly ViewT[] = ['inicio', 'treino', 'exercicios', 'aerobio', 'progresso', 'perfil', 'montar', 'alongamentos'];

export function resolverViewT(hash: string): ViewT {
  const v = hash.replace(/^#/, '');
  if (VIEWS_T.some((x) => x[0] === v) || (VIEWS_EXTRA_T as readonly string[]).includes(v)) return v as ViewT;
  return 'inicio';
}

export function useViewT(): ViewT {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const f = () => setHash(location.hash);
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return resolverViewT(hash);
}
