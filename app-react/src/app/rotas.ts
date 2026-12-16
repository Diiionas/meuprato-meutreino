import { useEffect, useState } from 'react';

export const VIEWS = [['inicio', 'Início'], ['dieta', 'Dieta'], ['avaliacao', 'Avaliação'], ['progresso', 'Progresso'], ['metas', 'Metas'], ['perfil', 'Perfil']] as const;
export const EXTRAS = [['assistente', 'Assistente'], ['admin', 'Admin']] as const;
/** Assistente desativado por enquanto (igual ao original): mude para true para reativar. */
export const ASSIST = false;

export type View = (typeof VIEWS)[number][0] | (typeof EXTRAS)[number][0];

/** Tela pelo endereço (#inicio, #dieta...), com as mesmas regras de acesso do original. */
export function resolverView(hash: string, admin: boolean): View {
  const v = hash.replace(/^#/, '');
  if (VIEWS.some((x) => x[0] === v)) return v as View;
  if (v === 'assistente' && ASSIST) return 'assistente';
  if (v === 'admin' && admin) return 'admin';
  return 'inicio';
}

export function useView(admin: boolean): View {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const f = () => setHash(location.hash);
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return resolverView(hash, admin);
}
