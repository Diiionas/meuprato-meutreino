/**
 * Janela "Configurações" dos dois apps (dez/2026): abre pela engrenagem da barra do topo.
 * Reúne o que não precisa ficar sempre à vista: outras telas, aparência, idioma, plano, privacidade e sair.
 */
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { SeletorIdioma } from './SeletorIdioma';

const DESENHOS: Record<string, ReactNode> = {
  perfil: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  aerobio: <><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" /><path d="M5 12h3l2-3 3 6 2-3h4" /></>,
  alongamentos: <><circle cx="12" cy="4" r="2" /><path d="M4 10l8-3 8 3M12 7v7m0 0-6 7m6-7 6 7" /></>,
  avaliacao: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5" /></>,
  metas: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  aparencia: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
  idioma: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  privacidade: <><rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
  conta: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
  sair: <><path d="M10 5H5v14h5M12 12h9m-4-4 4 4-4 4" /></>,
  ajustes: <><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="3" /><circle cx="8" cy="17" r="3" /></>,
  mais: <path d="M12 5v14M5 12h14" />,
  fechar: <path d="m6 6 12 12M18 6 6 18" />,
  seta: <path d="m9 18 6-6-6-6" />,
};
export const IconeAjuste = ({ k }: { k: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{DESENHOS[k]}</svg>
);

export type Tema = 'auto' | 'light' | 'dark';
const TEMAS: [Tema, string][] = [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']];
/** Mesma preferência do cartão "Aparência" do Perfil. */
function aplicarTema(chave: string, v: Tema) {
  document.documentElement.dataset.theme = v;
  try { localStorage.setItem(chave, v); } catch { /* sem armazenamento */ }
}

export interface AcoesAjustes { abrir(): void; fechar(): void }
export interface PropsAjustes {
  ref?: Ref<AcoesAjustes>;
  /** tela aberta: a janela fecha quando ela muda */
  view: string;
  /** chave da preferência de tema no aparelho (tema_prato, tema_treino) */
  chaveTema: string;
  telas: { href: string; nome: string; icone: string }[];
  /** onde fica o cartão "Privacidade e dados" na tela Perfil */
  seletorDados: string;
  /** seção própria do app, depois de aparência e idioma */
  extra?: ReactNode;
  /** troca entre os dois apps */
  produto: ReactNode;
  /** 'perfil': avisa que a tela Perfil foi pedida (o MeuTreino mostra o Perfil mesmo sem o questionário respondido) */
  onAcao(acao: 'meu-plano' | 'novidades' | 'sair' | 'perfil'): void;
}

export function JanelaAjustes({ ref, view, chaveTema, telas, seletorDados, extra, produto, onAcao }: PropsAjustes) {
  const dlg = useRef<HTMLDialogElement>(null);
  const irDados = useRef(false);
  const [tema, setTema] = useState<string>('auto');
  const fechar = () => dlg.current?.close();
  useImperativeHandle(ref, () => ({
    abrir() {
      const d = dlg.current;
      if (!d || d.open) return;
      setTema(document.documentElement.dataset.theme || 'auto');
      if (typeof d.showModal === 'function') d.showModal();
      else location.hash = '#perfil';
    },
    fechar,
  }));

  const mostrarDados = () => {
    irDados.current = false;
    const alvo = document.querySelector<HTMLElement>(seletorDados);
    if (!alvo) return;
    (alvo.closest('.card') ?? alvo).scrollIntoView({ block: 'center' });
    alvo.focus({ preventScroll: true });
  };
  useEffect(() => {
    fechar();
    if (view !== 'perfil' || !irDados.current) return;
    const id = requestAnimationFrame(mostrarDados);
    return () => cancelAnimationFrame(id);
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  const acao = (a: Parameters<PropsAjustes['onAcao']>[0]) => { fechar(); onAcao(a); };
  const linha = (icone: string, nome: string, onClick: () => void) => (
    <button type="button" onClick={onClick}><IconeAjuste k={icone} /><span>{nome}</span><IconeAjuste k="seta" /></button>
  );
  return (
    <dialog id="mtAjustes" className="mt-native-settings" ref={dlg} aria-labelledby="mtAjustesTitulo" onClick={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <div className="mt-settings-content">
        <div className="mt-settings-heading">
          <h2 id="mtAjustesTitulo">Configurações</h2>
          <button type="button" className="mt-native-icon" onClick={fechar} aria-label="Fechar"><IconeAjuste k="fechar" /></button>
        </div>
        <div className="mt-settings-group">
          {telas.map((t) => <a key={t.href} href={t.href} onClick={fechar}><IconeAjuste k={t.icone} /><span>{t.nome}</span><IconeAjuste k="seta" /></a>)}
        </div>
        <div className="mt-settings-group">
          <div className="mt-settings-row mt-settings-tema">
            <IconeAjuste k="aparencia" /><span>Aparência</span>
            <div className="mt-settings-seg" role="group" aria-label="Tema">
              {TEMAS.map(([v, n]) => <button key={v} type="button" aria-pressed={tema === v} onClick={() => { aplicarTema(chaveTema, v); setTema(v); }}>{n}</button>)}
            </div>
          </div>
          <div className="mt-settings-row"><IconeAjuste k="idioma" /><span>Idioma</span><SeletorIdioma id="langSlot" as="span" /></div>
        </div>
        {extra}
        <div className="mt-settings-group">
          {linha('conta', 'Meu plano', () => acao('meu-plano'))}
          {linha('privacidade', 'Privacidade e dados', () => {
            irDados.current = true;
            fechar();
            // a tela pode mudar o que mostra antes de rolar até o cartão
            if (view === 'perfil') requestAnimationFrame(() => requestAnimationFrame(mostrarDados));
            else location.hash = '#perfil';
            onAcao('perfil');
          })}
          {linha('info', 'Novidades', () => acao('novidades'))}
          {linha('sair', 'Sair da conta', () => acao('sair'))}
        </div>
        {produto}
      </div>
    </dialog>
  );
}

/** Botões da barra do topo: registrar e configurações. */
export function BotoesTopo({ registrar, ajustes }: { registrar: ReactNode; ajustes: () => void }) {
  return (
    <div className="acts mt-native-actions">
      {registrar}
      <button type="button" className="mt-native-icon" onClick={ajustes} aria-haspopup="dialog" aria-controls="mtAjustes" aria-label="Configurações" title="Configurações"><IconeAjuste k="ajustes" /></button>
    </div>
  );
}
