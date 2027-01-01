import { useRef, type ReactNode } from 'react';
import { enderecoApp } from '../../shared/lib/enderecos';
import { abrirRegistro } from '../../features/progresso/Cabecalho';
import { Ponto } from '../../features/metas/Revisoes';
import { Icone, Logo } from '../../shared/ui/Icone';
import { SeletorIdioma } from '../../shared/ui/SeletorIdioma';
import { Emo } from '../../shared/ui/Emo';
import { ASSIST, EXTRAS, resolverView, VIEWS, type View } from '../rotas';
import { useHashAgora } from '../../shared/ui/trocaTela';
import { useNavegacao } from '../../shared/ui/navegacao';
import { BotoesTopo, JanelaAjustes, type AcoesAjustes } from '../../shared/ui/JanelaAjustes';

/** Nome de cada tela na aba do navegador. */
const TITULOS: Record<string, string> = { inicio: 'Hoje', dieta: 'Plano', avaliacao: 'Avaliação', progresso: 'Progresso', metas: 'Metas', perfil: 'Perfil', assistente: 'Assistente', admin: 'Administração' };

const IconePrato = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14z" />
    <path d="M5 19l7-7" />
  </svg>
);
const IconeTreino = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />
  </svg>
);

/** Troca de produto (Prato / Treino). data-i18n-off: os nomes não são traduzidos. */
function TrocaProduto() {
  return (
    <nav className="prodsw" aria-label="Produto" data-i18n-off="">
      <a href="#inicio" aria-current="page" title="MeuPrato"><IconePrato />Prato</a>
      <a href={enderecoApp('treino')} title="MeuTreino"><IconeTreino />Treino</a>
    </nav>
  );
}

/** Barra de baixo (celular): acende a aba no toque, antes de a tela nova terminar de montar. */
function BarraBaixo({ admin, ponto }: { admin: boolean; ponto?: boolean }) {
  const view = resolverView(useHashAgora(), admin);
  const inferior: [View, string, boolean][] = [
    ['inicio', 'Hoje', view === 'inicio'],
    ['dieta', 'Plano', view === 'dieta'],
    ['progresso', 'Progresso', ['progresso', 'avaliacao', 'metas'].includes(view)],
    ['perfil', 'Perfil', view === 'perfil'],
  ];
  return (
    <nav className="bottom" id="navBottom" aria-label="Menu principal">
      {inferior.map(([k, n, ativo]) => (
        <a key={k} href={'#' + k} aria-current={ativo ? 'page' : undefined}><Icone nome={k as 'inicio'} /><span>{n}</span>{k === 'progresso' && ponto ? <Ponto /> : null}</a>
      ))}
    </nav>
  );
}

export interface PropsShell {
  view: View;
  admin: boolean;
  /** há sugestão em Metas: mostra um ponto na aba */
  ponto?: boolean;
  demo: boolean;
  nome: string;
  email: string;
  onAcao(acao: 'meu-plano' | 'novidades' | 'sair'): void;
  telas: Partial<Record<View, ReactNode>>;
  /** tela de bloqueio (sem acesso), primeiro filho do <main> como no original */
  bloqueio?: ReactNode;
  /** confere o plano antes de abrir o registro rápido; sem plano, mostra os planos e devolve false */
  podeRegistrar?(): boolean;
}

/** Moldura do app: menu lateral (computador), barra do topo e barra inferior (celular). */
export function Shell({ view, admin, ponto, demo, nome, email, onAcao, telas, bloqueio, podeRegistrar }: PropsShell) {
  const registrar = (origem: HTMLElement) => { if (!podeRegistrar || podeRegistrar()) abrirRegistro(origem); };
  const mainRef = useRef<HTMLElement>(null);
  // troca de tela: título da aba, foco, posição de cada tela, toque na aba aberta e barra do topo (dez/2026)
  useNavegacao(view, mainRef, 'MeuPrato', TITULOS);

  const ajustes = useRef<AcoesAjustes>(null);

  const lateral = [...VIEWS, ...EXTRAS.filter(([k]) => (k !== 'admin' || admin) && (k !== 'assistente' || ASSIST))];

  return (
    <div className="shell shell-redesign" id="app">
      <a className="skip" href="#main">Pular para o conteúdo</a>
      <aside className="side" aria-label="Menu principal">
        <a className="brand" href="#inicio"><Logo /><span>MeuPrato<small>nutrição baseada em evidências</small></span></a>
        <TrocaProduto />
        {/* registro rápido (dez/2026): um botão só, no menu lateral e no centro da barra de baixo */}
        <button type="button" className="btn navreg-side" aria-haspopup="dialog" onClick={(e) => registrar(e.currentTarget)}><Icone nome="mais" /><span>Registrar</span></button>
        <nav className="nav" id="navSide">
          {lateral.map(([k, n]) => (
            <a key={k} href={'#' + k} aria-current={view === k ? 'page' : undefined}><Icone nome={k} /><span>{n}</span>{k === 'metas' && ponto ? <Ponto /> : null}</a>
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
        <a className="brand" href="#inicio"><Logo />MeuPrato</a>
        <BotoesTopo ajustes={() => ajustes.current?.abrir()} registrar={<button type="button" className="mt-native-icon" aria-haspopup="dialog" aria-label="Registrar peso, refeição ou água" title="Registrar" onClick={(e) => registrar(e.currentTarget)}><Icone nome="mais" /></button>} />
      </header>
      <JanelaAjustes ref={ajustes} view={view} chaveTema="tema_prato" seletorDados="#cardPrivacidade" produto={<TrocaProduto />} onAcao={onAcao}
        telas={[{ href: '#perfil', nome: 'Perfil', icone: 'perfil' }, { href: '#avaliacao', nome: 'Avaliação', icone: 'avaliacao' }, { href: '#metas', nome: 'Metas', icone: 'metas' }]} />
      <main id="main" tabIndex={-1} ref={mainRef}>
        {bloqueio}
        <div id="demoBar" className="demobar" hidden={!demo}>
          <b>Demonstração</b>
          <span className="demobar-txt">Dados fictícios; nada fica salvo.</span>
          <button className="btn sec sm demobar-sair" onClick={() => onAcao('sair')}>Sair</button>
        </div>
        {[...VIEWS, ...EXTRAS].map(([k]) => (
          <section key={k} id={'v-' + k} aria-labelledby={'h-' + k} hidden={k !== view}>
            {k === view ? telas[k] : null}
          </section>
        ))}
      </main>
      <BarraBaixo admin={admin} ponto={ponto} />
      <a className="fab" id="fab" href="#assistente" hidden={!ASSIST || view === 'assistente'}>
        <Icone nome="assistente" />
        <span>Pergunte</span>
      </a>
    </div>
  );
}
