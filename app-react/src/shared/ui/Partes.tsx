import { Component, Suspense, lazy, type ComponentType, type ReactNode } from 'react';
import { Carregando } from './Carregando';

/**
 * Carregamento em partes (dez/2026). A tela de entrada e o esqueleto de carregamento ficam no arquivo principal; as telas
 * do app ficam num arquivo à parte, baixado:
 *  - logo na abertura, em paralelo, para quem já entrou neste aparelho (o index.html avisa o navegador com modulepreload);
 * *  - para visitantes, logo depois que a tela de entrada aparece (quando o navegador fica livre). Assim "Entrar" e
 *    "Testar com um perfil de demonstração" não esperam, e o service worker guarda a parte para usar sem internet.
 */
const CHAVE = 'conta_entrou';

/** já entrou na conta neste aparelho (só serve para adiantar o download das telas) */
export function jaEntrou(): boolean {
  try { return localStorage.getItem(CHAVE) === '1'; } catch { return false; }
}
export function marcarEntrou(sim: boolean): void {
  try { if (sim) localStorage.setItem(CHAVE, '1'); else localStorage.removeItem(CHAVE); } catch { /* armazenamento indisponível */ }
}

/** roda f quando o navegador estiver livre (depois de ms) */
export function quandoLivre(f: () => void, ms = 1200): () => void {
  let cancelado = false;
  const t = setTimeout(() => {
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const g = () => { if (!cancelado) f(); };
    if (ric) ric(g, { timeout: 3000 }); else g();
  }, ms);
  return () => { cancelado = true; clearTimeout(t); };
}

/** import() guardado: todas as chamadas usam o mesmo download; se falhar (sem internet), a próxima tenta de novo */
export function parte<T>(f: () => Promise<T>): () => Promise<T> {
  let p: Promise<T> | null = null;
  return () => (p ??= f().catch((e: unknown) => { p = null; throw e; }));
}

/** componente de uma parte, com o esqueleto de carregamento enquanto ela chega */
export function telaEmParte<P extends object>(carregar: () => Promise<ComponentType<P>>): ComponentType<P> {
  const L = lazy(() => carregar().then((C) => ({ default: C })));
  return function TelaEmParte(props: P) {
    return (
      <FalhaParte>
        <Suspense fallback={<Carregando />}>
          <L {...props} />
        </Suspense>
      </FalhaParte>
    );
  };
}

/** se a parte não chegar (sem internet antes de ter sido guardada), mostra um aviso com "Tentar de novo" em vez do esqueleto sem fim */
class FalhaParte extends Component<{ children: ReactNode }, { erro: boolean }> {
  override state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  override render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div className="loading" role="alert">
        <div className="partefalha">
          <p><b>Não foi possível carregar o app.</b></p>
          <p>Verifique a internet e tente de novo.</p>
          <button type="button" className="btn" onClick={() => location.reload()}>Tentar de novo</button>
        </div>
      </div>
    );
  }
}
