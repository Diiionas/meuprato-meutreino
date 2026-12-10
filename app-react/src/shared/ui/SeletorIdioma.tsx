import { useEffect, useRef } from 'react';

interface I18NBotao {
  botao?: () => string;
  onChange?: (() => void)[];
}

/**
 * Lugar do botão de idioma. O botão é desenhado pelo núcleo de idiomas (public/i18n/core.js),
 * compartilhado com o MeuTreino; aqui só o colocamos e atualizamos quando o idioma muda.
 */
export function SeletorIdioma({ id, as: Tag = 'div', className }: { id: string; as?: 'div' | 'span'; className?: string }) {
  const ref = useRef<HTMLDivElement & HTMLSpanElement>(null);
  useEffect(() => {
    const I = window.I18N as (typeof window.I18N & I18NBotao) | undefined;
    const pintar = () => {
      if (ref.current) ref.current.innerHTML = I?.botao ? I.botao() : '';
    };
    pintar();
    I?.onChange?.push(pintar);
    return () => {
      const L = I?.onChange;
      const i = L ? L.indexOf(pintar) : -1;
      if (L && i >= 0) L.splice(i, 1);
    };
  }, []);
  return <Tag ref={ref} id={id} className={className} />;
}
