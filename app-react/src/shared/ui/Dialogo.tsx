import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { trocarEmojis } from '../lib/emojisDom';

interface Api {
  /** Abre o diálogo com um conteúdo; o primeiro campo/botão (ou [autofocus]) recebe o foco.
   *  `aoFechar` roda quando o diálogo fecha (Esc, toque fora, Cancelar ou fechar()). */
  abrir(conteudo: ReactNode, aoFechar?: () => void, opcoes?: { forcar?: boolean }): void;
  /** Trava o diálogo (consentimento pendente): não fecha por Esc nem toque fora e não aceita outro conteúdo. */
  travar(v: boolean): void;
  fechar(): void;
  /** Abre o diálogo com marcação em texto (telas do MeuTreino geradas como no original). Os cliques dentro dele
   *  chegam a `aoClicar` (o botão com data-act="dlg-no" fecha sozinho). */
  abrirHtml(html: string, aoClicar?: (e: MouseEvent) => void, aoFechar?: () => void): void;
  /** Roda depois que o último conteúdo aberto está na página e com o foco (a ordem do abrir() do original:
   *  mostrar, focar e só então o que vem depois, como voltar a rolagem ao topo ou ligar os campos). */
  aposAbrir(f: () => void): void;
  /** Conteúdo que terminou de carregar (ex.: "Carregando planos…" → lista): foca de novo o primeiro campo/botão,
   *  como o segundo abrir() do original fazia ao trocar o "Carregando…" pelo conteúdo. */
  refocar(): void;
  /** Pergunta de confirmação (Cancelar / OK). `nota`: aviso extra, num parágrafo próprio. */
  confirmar(titulo: string, texto: string, ok?: string, perigo?: boolean, nota?: string): Promise<boolean>;
}
const Ctx = createContext<Api | null>(null);

/** Diálogo modal único do app (o <dialog id="dlg"> do original). */
export function DialogoProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const corpo = useRef<HTMLDivElement>(null);
  // abrir() conta as aberturas; o efeito marca qual delas já está na página (o foco espera por ela)
  const versao = useRef(0);
  const versaoNaPagina = useRef(0);
  const versaoFocada = useRef(0);
  const depois = useRef<(() => void)[]>([]);
  const [conteudo, setConteudo] = useState<ReactNode | { html: string }>(null);
  const cliqueHtml = useRef<((e: MouseEvent) => void) | null>(null);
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
    setConteudo(c as ReactNode);
    cliqueHtml.current = null;
    const v = ++versao.current;
    const focar = () => {
      // o conteúdo novo ainda não entrou na página (por exemplo, aberto logo depois de fechar outro): espera mais um quadro
      if (versaoNaPagina.current < v) { if (v === versao.current) requestAnimationFrame(focar); return; }
      const d = ref.current;
      // como no HTML original: o atributo autofocus de verdade, para o showModal() focar (e rolar até) o elemento
      corpo.current?.querySelectorAll('[data-autofocus]').forEach((e) => e.setAttribute('autofocus', ''));
      if (d && !d.open) d.showModal();
      const f = corpo.current?.querySelector<HTMLElement>('[autofocus],input,select,button');
      f?.focus({ preventScroll: true });
      versaoFocada.current = v;
      const fila = depois.current; depois.current = [];
      fila.forEach((g) => g());
    };
    requestAnimationFrame(focar);
  }, []);

  const api = useMemo<Api>(
    () => ({
      abrir,
      abrirHtml: (html, aoClicar, aoFechar) => {
        abrir(null, aoFechar);
        setConteudo({ html });
        cliqueHtml.current = aoClicar ?? null;
      },
      fechar: () => fechar(false),
      aposAbrir: (f) => { if (versaoFocada.current >= versao.current) requestAnimationFrame(f); else depois.current.push(f); },
      travar: (v) => { travado.current = v; },
      refocar: () => {
        // ainda não focou a abertura atual: o foco inicial (focar) já vai achar o conteúdo novo
        const d = ref.current;
        if (!d || !d.open || versaoFocada.current < versao.current) return;
        corpo.current?.querySelectorAll('[data-autofocus]').forEach((e) => e.setAttribute('autofocus', ''));
        corpo.current?.querySelector<HTMLElement>('[autofocus],input,select,button')?.focus({ preventScroll: true });
      },
      confirmar: (titulo, texto, ok = 'Confirmar', perigo = false, nota) =>
        new Promise<boolean>((r) => {
          resolver.current = r;
          abrir(
            <>
              <h3 id="dlgTit">{titulo}</h3>
              <p>{texto}</p>
              {nota ? <p className="note">{nota}</p> : null}
              <div className="dlgbtns">
                <button className="btn sec" data-act="dlg-no" onClick={() => fechar(false)}>Cancelar</button>
                <button className={'btn' + (perigo ? ' danger' : '')} data-act="dlg-ok" data-autofocus="" onClick={() => fechar(true)}>{ok}</button>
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

  // conteúdo já na página: libera o foco pedido em abrir()
  useLayoutEffect(() => { versaoNaPagina.current = versao.current; }, [conteudo]);
  // marcação em texto: troca os emojis por ícones, como a varredura do original fazia depois de desenhar
  useLayoutEffect(() => { if (conteudo && typeof conteudo === 'object' && 'html' in conteudo) trocarEmojis(corpo.current); }, [conteudo]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <dialog id="dlg" aria-labelledby="dlgTit" ref={ref}>
        {conteudo && typeof conteudo === 'object' && 'html' in conteudo ? (
          <div
            className="dlg"
            id="dlgBody"
            ref={corpo}
            dangerouslySetInnerHTML={{ __html: conteudo.html }}
            onClick={(e) => {
              const b = (e.target as Element).closest<HTMLElement>('[data-act]');
              if (b?.dataset.act === 'dlg-no') { fechar(false); return; }
              cliqueHtml.current?.(e.nativeEvent);
            }}
          />
        ) : (
          <div className="dlg" id="dlgBody" ref={corpo}>
            {conteudo as ReactNode}
          </div>
        )}
      </dialog>
    </Ctx.Provider>
  );
}

export function useDialogo(): Api {
  const c = useContext(Ctx);
  if (!c) throw new Error('useDialogo fora do DialogoProvider');
  return c;
}
