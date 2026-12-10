/**
 * Cartões recolhíveis (o original fazia isso depois de desenhar a tela, com dobrarAuto/cortarAuto e DOBRA_REGRAS).
 * Fechado, o cartão mostra só o título; o estado aberto vale enquanto o app estiver aberto (por título).
 */
import { useReducer, type MouseEvent } from 'react';

const abertas = new Set<string>();

export function useDobra(titulo: string, ativo = true) {
  const [, atualizar] = useReducer((x: number) => x + 1, 0);
  const aberta = ativo && abertas.has(titulo);
  const alternar = () => {
    if (abertas.has(titulo)) abertas.delete(titulo);
    else abertas.add(titulo);
    atualizar();
  };
  return {
    /** atributos do cartão: classe "aberta" e data-dobra */
    card: (cls: string) => ({ className: cls + (aberta ? ' aberta' : ''), 'data-dobra': ativo ? '' : undefined }),
    /** clique no título abre/fecha (menos em botões, links e campos) */
    onClickTitulo: (e: MouseEvent) => {
      if (!ativo || (e.target as Element).closest('button,a,input,select,label')) return;
      alternar();
    },
    botao: ativo ? (
      <button type="button" className="btn ghost sm dobra-b" aria-expanded={aberta} aria-label={titulo} onClick={alternar}>
        <svg className="li" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
    ) : null,
  };
}
