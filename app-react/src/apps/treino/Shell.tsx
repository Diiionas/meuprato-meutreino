import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { enderecoApp } from '../../shared/lib/enderecos';
import { LogoTreino } from '../../shared/ui/Icone';
import { SeletorIdioma } from '../../shared/ui/SeletorIdioma';
import { Emo } from '../../shared/ui/Emo';
import { SECOES_T, VIEWS_T, type ViewT } from './rotas';
import { useNavegacao } from '../../shared/ui/navegacao';
import { abasRedesignTreino } from './navegacaoRedesign';

/** Nome de cada tela na aba do navegador. */
const TITULOS_T: Record<string, string> = { inicio: 'Hoje', treino: 'Treino', aerobio: 'Cardio', exercicios: 'Exercícios', progresso: 'Progresso', perfil: 'Perfil', montar: 'Montar treino', alongamentos: 'Alongamentos' };

/** Ícones do menu do MeuTreino (mesmos desenhos do original). */
const ICO: Record<string, ReactNode> = {
  inicio: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  mais: <path d="M12 5v14M5 12h14" />,
  treino: <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />,
  exercicios: <><path d="M4 5h11M4 12h11M4 19h11" /><circle cx="19" cy="5" r="1.2" /><circle cx="19" cy="12" r="1.2" /><circle cx="19" cy="19" r="1.2" /></>,
  progresso: <path d="M3 20h18M5 16l4-5 4 3 6-8" />,
  aerobio: <><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" /><path d="M5 12h3l2-3 3 6 2-3h4" /></>,
  ajustes: <><path d="M9.5 3h5l.6 2.5 2 .9 2.3-.9 2.5 4.3-1.8 1.8v2l1.8 1.8-2.5 4.3-2.3-.9-2 .9-.6 2.3h-5l-.6-2.3-2-.9-2.3.9-2.5-4.3 1.8-1.8v-2L2.1 9.8l2.5-4.3 2.3.9 2-.9z" /><circle cx="12" cy="12" r="3" /></>,
  aparencia: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
  privacidade: <><rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
  montar: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5" /></>,
  alongamentos: <><circle cx="12" cy="4" r="2" /><path d="M4 10l8-3 8 3M12 7v7m0 0-6 7m6-7 6 7" /></>,
  fechar: <path d="m6 6 12 12M18 6 6 18" />,
  seta: <path d="m9 18 6-6-6-6" />,
  conta: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
  sair: <><path d="M10 5H5v14h5M12 12h9m-4-4 4 4-4 4" /></>,
  perfil: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
};
const Ico = ({ k }: { k: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="">{ICO[k]}</svg>
);

/** Troca de produto (Prato / Treino), com o Treino ativo. data-i18n-off: os nomes não são traduzidos. */
function TrocaProduto() {
  return (
    <nav className="prodsw" aria-label="Produto" data-i18n-off="">
      <a href={enderecoApp('prato')} title="MeuPrato">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14z" /><path d="M5 19l7-7" /></svg>Prato
      </a>
      <a href="#inicio" aria-current="page" title="MeuTreino">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" /></svg>Treino
      </a>
    </nav>
  );
}

/** Tela montada a partir de marcação em texto (como no original): HTML, o que fazer depois de desenhar e os eventos. */
export interface TelaHtml {
  html: string;
  depois?(el: HTMLElement): void;
  onClick?(e: Event): void;
  onChange?(e: Event): void;
  onInput?(e: Event): void;
}
/* Os eventos vão por ouvintes nativos: o React não entrega "change" de elementos que ele não desenhou. */
function SecaoHtml({ k, t }: { k: ViewT; t: TelaHtml }) {
  const ref = useRef<HTMLElement>(null);
  const atual = useRef(t);
  atual.current = t;
  useLayoutEffect(() => { if (ref.current) atual.current.depois?.(ref.current); }, [t.html]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const clique = (e: Event) => atual.current.onClick?.(e), muda = (e: Event) => atual.current.onChange?.(e), digita = (e: Event) => atual.current.onInput?.(e);
    el.addEventListener('click', clique);
    el.addEventListener('change', muda);
    el.addEventListener('input', digita);
    return () => { el.removeEventListener('click', clique); el.removeEventListener('change', muda); el.removeEventListener('input', digita); };
  }, []);
  return <section id={'v-' + k} aria-labelledby={'h-' + k} ref={ref} dangerouslySetInnerHTML={{ __html: t.html }} />;
}

export interface PropsShellTreino {
  view: ViewT;
  demo: boolean;
  nome: string;
  email: string;
  onAcao(acao: 'meu-plano' | 'novidades' | 'sair'): void;
  telas: Partial<Record<ViewT, ReactNode>>;
  /** telas montadas a partir de marcação em texto */
  telasHtml?: Partial<Record<ViewT, TelaHtml>>;
  /** tela de bloqueio (sem acesso), primeiro filho do <main> como no original */
  bloqueio?: ReactNode;
  /** aviso do plano no topo das telas em texto (avisoPlano do original, inserido no começo da tela) */
  avisoHtml?(view: ViewT): string;
}

/** Moldura do MeuTreino: menu lateral (computador), barra do topo e barra inferior (celular). */
export function ShellTreino({ view, demo, nome, email, onAcao, telas, telasHtml = {}, bloqueio, avisoHtml }: PropsShellTreino) {
  const mainRef = useRef<HTMLElement>(null);
  // troca de tela: título da aba, foco, posição de cada tela, toque na aba aberta e barra do topo (dez/2026).
  // A tela de treino cuida da própria rolagem (vai ao exercício da vez), então não volta à posição antiga.
  useNavegacao(view, mainRef, 'MeuTreino', TITULOS_T, ['treino', 'montar']);

  const inferior = abasRedesignTreino(view);
  const ajustesRef = useRef<HTMLDialogElement>(null);
  const destinoAjustes = useRef<'tema' | 'exportar-dados' | null>(null);
  const irAoAjuste = () => {
    if (!destinoAjustes.current) return;
    const alvo = document.querySelector<HTMLElement>('#v-perfil [data-act="' + destinoAjustes.current + '"]');
    if (!alvo) return;
    destinoAjustes.current = null;
    alvo.focus({ preventScroll: true });
    alvo.closest('.card')?.scrollIntoView({ block: 'center' });
  };
  const abrirAjusteDireto = (destino: 'tema' | 'exportar-dados') => {
    destinoAjustes.current = destino;
    ajustesRef.current?.close();
    if (view === 'perfil') irAoAjuste();
    else location.hash = '#perfil';
  };
  useEffect(() => {
    if (view !== 'perfil') return;
    const id = requestAnimationFrame(() => { irAoAjuste(); destinoAjustes.current = null; });
    return () => cancelAnimationFrame(id);
  }, [view]);
  const abrirAjustes = () => {
    const dlg = ajustesRef.current;
    if (dlg && !dlg.open) {
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else location.hash = '#perfil';
    }
  };
  const fecharAjustes = () => ajustesRef.current?.close();
  useEffect(() => { ajustesRef.current?.close(); }, [view]);
  const acaoAjustes = (acao: Parameters<PropsShellTreino['onAcao']>[0]) => {
    fecharAjustes();
    onAcao(acao);
  };

  return (
    <div className="shell shell-redesign" id="app">
      <a className="skip" href="#main">Pular para o conteúdo</a>
      <aside className="side" aria-label="Menu principal">
        <a className="brand" href="#inicio"><LogoTreino /><span>MeuTreino<small>treino baseado em evidências</small></span></a>
        <TrocaProduto />
        {/* registro rápido (dez/2026): um botão só, no menu lateral e no centro da barra de baixo */}
        <button type="button" className="btn navreg-side" data-act="b-reg" aria-haspopup="dialog"><Ico k="mais" /><span>Registrar</span></button>
        <nav className="nav" id="navSide">
          {VIEWS_T.map(([k, n]) => (
            <a key={k} href={'#' + k} aria-current={view === k ? 'page' : undefined}><Ico k={k} /><span>{n}</span></a>
          ))}
        </nav>
        <SeletorIdioma id="langSlotSide" className="langside" />
        <div className="me">
          <b id="meNome">{nome || 'Minha conta'}</b>
          <span id="meEmail">{email}</span>
          <button className="btn ghost sm me-acao me-primeira" onClick={() => onAcao('meu-plano')}><span aria-hidden="true"><Emo e="💳" /></span> Meu plano</button>
          <button className="btn ghost sm me-acao" onClick={() => onAcao('novidades')}><Emo e="✨" /> Novidades</button>
          <button className="btn ghost sm me-acao" onClick={() => onAcao('sair')}>Sair da conta</button>
        </div>
      </aside>
      <header className="topbar mt-native-top">
        <a className="brand" href="#inicio"><LogoTreino />MeuTreino</a>
        <div className="acts mt-native-actions">
          <button type="button" className="mt-native-icon" data-act="b-reg" aria-haspopup="dialog" aria-label="Registrar" title="Registrar"><Ico k="mais" /></button>
          <button type="button" className="mt-native-icon" onClick={abrirAjustes} aria-haspopup="dialog" aria-controls="mtAjustes" aria-label="Configurações" title="Configurações"><Ico k="ajustes" /></button>
          <SeletorIdioma id="langSlot" as="span" />
        </div>
      </header>
      <dialog id="mtAjustes" className="mt-native-settings" ref={ajustesRef} aria-labelledby="mtAjustesTitulo" onClick={(e) => { if (e.target === e.currentTarget) fecharAjustes(); }}>
        <div className="mt-settings-content">
          <div className="mt-settings-heading">
            <h2 id="mtAjustesTitulo">Configurações</h2>
            <button type="button" className="mt-native-icon" onClick={fecharAjustes} aria-label="Fechar"><Ico k="fechar" /></button>
          </div>
          <div className="mt-settings-group">
            <a href="#perfil" onClick={fecharAjustes}><Ico k="perfil" /><span>Perfil</span><Ico k="seta" /></a>
            <button type="button" onClick={() => abrirAjusteDireto('tema')}><Ico k="aparencia" /><span>Aparência</span><Ico k="seta" /></button>
            <button type="button" onClick={() => abrirAjusteDireto('exportar-dados')}><Ico k="privacidade" /><span>Privacidade e dados</span><Ico k="seta" /></button>
            <button type="button" onClick={() => acaoAjustes('meu-plano')}><Ico k="conta" /><span>Meu plano</span><Ico k="seta" /></button>
          </div>
          <div className="mt-settings-group">
            <h3>Outras telas</h3>
            <a href="#aerobio" onClick={fecharAjustes}><Ico k="aerobio" /><span>Cardio</span><Ico k="seta" /></a>
            <a href="#alongamentos" onClick={fecharAjustes}><Ico k="alongamentos" /><span>Alongamentos</span><Ico k="seta" /></a>
          </div>
          <div className="mt-settings-group">
            <h3>Aplicativo</h3>
            <button type="button" onClick={() => acaoAjustes('novidades')}><Ico k="info" /><span>Novidades</span><Ico k="seta" /></button>
            <TrocaProduto />
            <button type="button" onClick={() => acaoAjustes('sair')}><Ico k="sair" /><span>Sair da conta</span><Ico k="seta" /></button>
          </div>
        </div>
      </dialog>
      <main id="main" tabIndex={-1} ref={mainRef}>
        {bloqueio}
        <div id="demoBar" className="demobar" hidden={!demo}>
          <b>Demonstração</b>
          <span className="demobar-txt">Dados fictícios; nada fica salvo.</span>
          <button className="btn sec sm demobar-sair" onClick={() => onAcao('sair')}>Sair</button>
        </div>
        {(view === 'treino' || view === 'aerobio') && (
          <nav className="mt14-training-nav" aria-label="Tipo de atividade">
            <a href="#treino" aria-current={view === 'treino' ? 'page' : undefined}><Ico k="treino" />Fichas</a>
            <a href="#aerobio" aria-current={view === 'aerobio' ? 'page' : undefined}><Ico k="aerobio" />Cardio</a>
          </nav>
        )}
        {SECOES_T.map((k) => (k === view && telasHtml[k] ? <SecaoHtml key={k} k={k} t={avisoHtml ? { ...telasHtml[k], html: avisoHtml(k) + telasHtml[k].html } : telasHtml[k]} /> : (
          <section key={k} id={'v-' + k} aria-labelledby={'h-' + k} hidden={k !== view}>
            {k === view ? telas[k] : null}
          </section>
        )))}
      </main>
      <nav className="bottom" id="navBottom" aria-label="Menu principal">
        {inferior.map(({ k, nome: n, ativo }) => (
          <a key={k} href={'#' + k} aria-current={ativo ? 'page' : undefined}><Ico k={k} /><span>{n}</span></a>
        ))}
      </nav>
    </div>
  );
}
