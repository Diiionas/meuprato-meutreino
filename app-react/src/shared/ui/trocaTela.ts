import { startTransition, useEffect, useState } from 'react';

/** O endereço da tela (#inicio, #dieta...) no instante em que muda. Usado pela barra de baixo, para a aba acender na hora do toque. */
export function useHashAgora(): string {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const f = () => setHash(location.hash);
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return hash;
}

/**
 * O endereço da tela que está desenhada. Quando a pessoa toca numa aba do menu, a tela nova é montada sem travar o aparelho
 * (transição do React). Nas mudanças feitas pelo próprio app (concluir treino, terminar o cadastro) a troca continua imediata,
 * porque o passo seguinte depende da tela já trocada.
 */
export function useHashTela(): string {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    let tocado = '', quando = 0;
    const clique = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('nav a[href^="#"]');
      if (a) { tocado = a.getAttribute('href') ?? ''; quando = Date.now(); }
    };
    const mudou = () => {
      const h = location.hash;
      if (h === tocado && Date.now() - quando < 1000) startTransition(() => setHash(h));
      else setHash(h);
      tocado = '';
    };
    document.addEventListener('click', clique, true);
    addEventListener('hashchange', mudou);
    return () => { document.removeEventListener('click', clique, true); removeEventListener('hashchange', mudou); };
  }, []);
  return hash;
}
