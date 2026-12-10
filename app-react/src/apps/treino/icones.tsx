/** Ícones de traço do MeuTreino (mesmos desenhos do original: ico(k, cls)). Gerado do objeto I do original. */
import { I } from '../../domain/treino/icones';

/** <svg> igual ao do original, inclusive o atributo class (vazio quando não há classe). */
export function IcoT({ k, cls = '' }: { k: string; cls?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cls} dangerouslySetInnerHTML={{ __html: I[k] || '' }} />;
}
