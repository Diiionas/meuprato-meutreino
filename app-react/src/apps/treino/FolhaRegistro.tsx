/**
 * Folha "O que você quer registrar?" do MeuTreino (abrirRegistro/fecharRegistro do original), aberta pelo botão
 * Registrar das sub-abas. A marcação vem de folhaRegistroHtml; cada opção chama a ação que o original chamava.
 */
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export interface AcoesFolhaT {
  comecar(k: string): void;
  irTreino(): void;
  aeReg(): void;
  dor(): void;
  /** salvarPesoT(id) do original: valida e, se o peso for válido, fecha a folha antes de gravar */
  salvarPeso(id: string, fecharFolha: () => void): void;
}

export function FolhaRegistroT({ html, fechar, acoes }: { html: string | null; fechar(): void; acoes: AcoesFolhaT }) {
  const sh = useRef<HTMLDivElement>(null);
  const volta = useRef<Element | null>(null);
  const fecharRef = useRef(fechar);
  fecharRef.current = fechar;
  useEffect(() => {
    if (html == null) return;
    // como o original: guarda quem tinha o foco, foca a primeira opção e devolve o foco ao fechar
    volta.current = document.activeElement;
    sh.current?.querySelector<HTMLElement>('button,a')?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') fecharRef.current(); };
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('keydown', esc);
      const v = volta.current as HTMLElement | null;
      volta.current = null;
      if (v && v.focus && document.contains(v)) v.focus();
    };
  }, [html]);
  if (html == null) return null;
  const onClick = (e: React.MouseEvent) => {
    const t = e.target as Element;
    const b = t.closest<HTMLElement>('[data-act]');
    const link = t.closest('a[href]');
    // a folha fecha depois da ação escolhida (menos Fechar, que já fecha, e Salvar o peso, que só fecha se o peso valer)
    if ((b && !['b-reg-fechar', 'pes-salvar'].includes(b.dataset.act!)) || (!b && link)) setTimeout(() => fecharRef.current(), 0);
    if (!b) return;
    e.preventDefault();
    const a = b.dataset.act;
    if (a === 'b-reg-fechar') fecharRef.current();
    else if (a === 'b-ir-treino') acoes.irTreino();
    else if (a === 'comecar') acoes.comecar(b.dataset.k!);
    else if (a === 'ae-reg') acoes.aeReg();
    else if (a === 'dor-add') acoes.dor();
    else if (a === 'pes-salvar') acoes.salvarPeso(b.dataset.in!, () => fecharRef.current());
  };
  return createPortal(
    <>
      <div className="rs-veu" id="rsVeu" onClick={() => fecharRef.current()} />
      <div className="rsheet" id="rsSheet" role="dialog" aria-modal="true" aria-labelledby="rsTit" ref={sh} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
    </>,
    document.body,
  );
}
