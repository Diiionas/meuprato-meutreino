import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

interface Api {
  /** Abre o diálogo com um conteúdo; o primeiro campo/botão (ou [autofocus]) recebe o foco.
   *  `aoFechar` roda quando o diálogo fecha (Esc, toque fora, Cancelar ou fechar()). */
  abrir(conteudo: ReactNode, aoFechar?: () => void, opcoes?: { forcar?: boolean }): void;
  /** Trava o diálogo (consentimento pendente): não fecha por Esc nem toque fora e não aceita outro conteúdo. */
  travar(v: boolean): void;
  fechar(): void;
  /** Pergunta de confirmação (Cancelar / OK). */
  confirmar(titulo: string, texto: string, ok?: string, perigo?: boolean): Promise<boolean>;
}
const Ctx = createContext<Api | null>(null);

/** Diálogo modal único do app (o <dialog id="dlg"> do original). */
export function DialogoProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const [conteudo, setConteudo] = useState<ReactNode>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const aoFecharRef = useRef<(() => void) | null>(null);
  const travado = useRef(false);

  const fechar = useCallback((v = false) => {
    if (ref.current?.open) ref.current.close();
    const r = resolver.current;
    resolver.current = null;
    r?.(v);
    const f = aoFecharRef.current;
    aoFecharRef.current = null;
    f?.();
  }, []);

  const abrir = useCallback((c: ReactNode, aoFechar?: () => void, opcoes?: { forcar?: boolean }) => {
    if (travado.current && !opcoes?.forcar) return;
    // abrir outro conteúdo por cima conta como fechar o anterior (como no original)
    const f = aoFecharRef.current;
    aoFecharRef.current = aoFechar ?? null;
    if (f && f !== aoFechar) f();
    setConteudo(c);
    requestAnimationFrame(() => {
      const d = ref.current;
      // como no HTML original: o atributo autofocus de verdade, para o showModal() focar (e rolar até) o elemento
      corpo.current?.querySelectorAll('[data-autofocus]').forEach((e) => e.setAttribute('autofocus', ''));
      if (d && !d.open) d.showModal();
      const f = corpo.current?.querySelector<HTMLElement>('[autofocus],input,select,button');
      f?.focus({ preventScroll: true });
    });
  }, []);

  const api = useMemo<Api>(
    () => ({
      abrir,
      fechar: () => fechar(false),
      travar: (v) => { travado.current = v; },
      confirmar: (titulo, texto, ok = 'Confirmar', perigo = false) =>
        new Promise<boolean>((r) => {
          resolver.current = r;
          abrir(
            <>
              <h3 id="dlgTit">{titulo}</h3>
              <p>{texto}</p>
              <div className="dlgbtns">
                <button className="btn sec" onClick={() => fechar(false)}>Cancelar</button>
                <button className={'btn' + (perigo ? ' danger' : '')} data-autofocus="" onClick={() => fechar(true)}>{ok}</button>
              </div>
            </>,
          );
        }),
    }),
    [abrir, fechar],
  );

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const cancelar = (e: Event) => {
      e.preventDefault();
      if (travado.current) return;
      fechar(false);
    };
    const fora = (e: MouseEvent) => {
      if (e.target === d && !travado.current) fechar(false);
    };
    d.addEventListener('cancel', cancelar);
    d.addEventListener('click', fora);
    return () => {
      d.removeEventListener('cancel', cancelar);
      d.removeEventListener('click', fora);
    };
  }, [fechar]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <dialog id="dlg" aria-labelledby="dlgTit" ref={ref}>
        <div className="dlg" id="dlgBody" ref={corpo}>
          {conteudo}
        </div>
      </dialog>
    </Ctx.Provider>
  );
}

export function useDialogo(): Api {
  const c = useContext(Ctx);
  if (!c) throw new Error('useDialogo fora do DialogoProvider');
  return c;
}
