import { useEffect, useRef, type RefObject } from 'react';

/**
 * Navegação entre as telas principais (dez/2026), seguindo as diretrizes de barra de abas (Apple HIG, Material) e de
 * aplicativos de página única acessíveis:
 * - cada tela tem o seu título na aba do navegador ("Plano · MeuPrato"), que o leitor de tela anuncia;
 * - ao voltar para uma aba, a página volta para onde a pessoa estava nela (estado preservado por aba);
 * - tocar na aba que já está aberta leva ao topo da tela;
 * - no celular, a barra do topo se recolhe ao rolar para baixo e volta ao rolar para cima (mais espaço para o conteúdo).
 * O foco continua indo para o conteúdo principal a cada troca de tela, como antes.
 */

const posicoes = new Map<string, number>();

export const tituloPagina = (tela: string, app: string): string => (tela ? `${tela} · ${app}` : app);

/** Usa o dicionário do idioma escolhido (I18N), quando houver, para o título da aba do navegador. */
function traduzir(s: string): string {
  try {
    const I = (window as unknown as { I18N?: { t?(x: string): string } }).I18N;
    return (I && typeof I.t === 'function' && I.t(s)) || s;
  } catch {
    return s;
  }
}

const reduzMovimento = () => {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; }
};

/** Leva ao topo da tela (ao tocar na aba já aberta). */
export function irAoTopo(main?: HTMLElement | null) {
  window.scrollTo({ top: 0, behavior: reduzMovimento() ? 'auto' : 'smooth' });
  main?.focus({ preventScroll: true });
}

/** Volta à posição guardada da tela, esperando o conteúdo crescer (partes carregadas depois) por até ~0,6 s. */
function restaurar(y: number) {
  let tentativas = 0;
  const passo = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max >= y || tentativas++ > 36) { window.scrollTo(0, Math.max(0, Math.min(y, max))); return; }
    requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

export function useNavegacao(view: string, mainRef: RefObject<HTMLElement | null>, app: string, titulos: Record<string, string>, semRestaurar: string[] = []) {
  const anterior = useRef<string | null>(null);
  const atual = useRef(view);
  atual.current = view;

  // guarda a posição da tela que está saindo: o hashchange chega antes de a tela nova ser desenhada
  useEffect(() => {
    const guardar = () => { posicoes.set(atual.current, window.scrollY); };
    addEventListener('hashchange', guardar, true);
    return () => removeEventListener('hashchange', guardar, true);
  }, []);

  useEffect(() => {
    if (anterior.current !== null && anterior.current !== view) {
      document.documentElement.classList.remove('topo-recolhido');
      window.scrollTo(0, 0);
      mainRef.current?.focus({ preventScroll: true });
      const y = semRestaurar.includes(view) || document.body.classList.contains('travado') ? 0 : posicoes.get(view) || 0;
      if (y > 0) restaurar(y);
    }
    anterior.current = view;
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  // O idioma pode mudar sem troca de rota: atualiza somente o título,
  // sem reiniciar o scroll, mover o foco ou reabrir a tela.
  useEffect(() => {
    const I = (window as unknown as { I18N?: { onChange?: (() => void)[] } }).I18N;
    const atualizarTitulo = () => {
      document.title = tituloPagina(traduzir(titulos[view] || ''), app);
    };
    atualizarTitulo();
    I?.onChange?.push(atualizarTitulo);
    return () => {
      const callbacks = I?.onChange;
      const idx = callbacks?.indexOf(atualizarTitulo) ?? -1;
      if (callbacks && idx >= 0) callbacks.splice(idx, 1);
    };
  }, [view, app, titulos]);

  // Preserva o hash da rota ao pular para o conteúdo ou tocar na aba aberta.
  useEffect(() => {
    const clique = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a.skip[href="#main"], nav.bottom a[href^="#"], nav.nav a[href^="#"]') as HTMLAnchorElement | null;
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const destino = a.getAttribute('href')!.slice(1);
      if (a.classList.contains('skip') || destino === atual.current) { e.preventDefault(); irAoTopo(mainRef.current); }
    };
    document.addEventListener('click', clique);
    return () => document.removeEventListener('click', clique);
  }, [mainRef]);

  // barra do topo que se recolhe ao rolar para baixo (só no celular)
  useEffect(() => {
    let ultimo = window.scrollY;
    let pedido = 0;
    const raiz = document.documentElement;
    const medir = () => {
      pedido = 0;
      const y = window.scrollY, d = y - ultimo;
      const celular = innerWidth < 900;
      if (!celular || y < 80 || document.querySelector('dialog[open]')) raiz.classList.remove('topo-recolhido');
      else if (d > 8) raiz.classList.add('topo-recolhido');
      else if (d < -8) raiz.classList.remove('topo-recolhido');
      if (Math.abs(d) > 8 || y < 80) ultimo = y;
    };
    const rolar = () => { if (!pedido) pedido = requestAnimationFrame(medir); };
    // altura real da barra do topo, para as sub-abas fixas ficarem logo abaixo dela
    const topo = document.querySelector('header.topbar') as HTMLElement | null;
    // e da barra de baixo, para o que fica preso acima dela (busca do MeuPrato, botão Começar do MeuTreino)
    const baixo = document.querySelector('nav.bottom') as HTMLElement | null;
    const altura = () => {
      if (topo && topo.offsetHeight) raiz.style.setProperty('--topo-h', topo.offsetHeight + 'px');
      if (baixo) raiz.style.setProperty('--nav-h', (baixo.offsetHeight && getComputedStyle(baixo).display !== 'none' ? baixo.offsetHeight : 0) + 'px');
    };
    altura();
    const ro = typeof ResizeObserver === 'function' && topo ? new ResizeObserver(altura) : null;
    if (ro && topo) ro.observe(topo);
    if (ro && baixo) ro.observe(baixo);
    addEventListener('scroll', rolar, { passive: true });
    return () => { removeEventListener('scroll', rolar); ro?.disconnect(); if (pedido) cancelAnimationFrame(pedido); raiz.classList.remove('topo-recolhido'); };
  }, []);
}
