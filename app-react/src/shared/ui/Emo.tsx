import { EMO_I, LUC } from './icones-lucide';

const base = (s: string) => s.replace(/️|‍[♀♂]/g, '');

/**
 * Emoji desenhado como ícone de traço (o original trocava os emojis do texto por estes ícones depois de desenhar a tela).
 * O desenho vem de dados fixos gerados do original (LUC), nunca de texto do usuário.
 */
export function Emo({ e }: { e: string }) {
  const nome = EMO_I[base(e)];
  const svg = nome ? LUC[nome] : undefined;
  if (!svg) return <>{e}</>;
  return (
    <span className="emo">
      <svg className="li " viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
    </span>
  );
}
