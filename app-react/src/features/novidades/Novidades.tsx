import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSessao } from '../../app/sessao';
import { hoje } from '../../shared/lib/format';
import { ComEmojis } from '../../shared/ui/ComEmojis';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import type { Banco } from '../../services/dados/banco';
import { NOV_KEY, NOVIDADES, VERSAO } from './dados';
import { NOV_KEY_T, NOVIDADES_T, VERSAO_T } from './dadosTreino';

/** De que app são as novidades e de onde vêm a conta e o banco (MeuPrato ou MeuTreino). */
export interface FonteNovidades {
  app: 'prato' | 'treino';
  usuario: { uid: string; nome?: string; email?: string } | null;
  demo: boolean;
  banco: Banco | null;
  /** já tem dados de uso (MeuPrato: peso no cadastro; MeuTreino: treino montado): só então mostra as novidades */
  temDados(): boolean;
}
const TXT = {
  prato: { nome: 'MeuPrato', versao: VERSAO, chave: NOV_KEY, lista: NOVIDADES },
  treino: { nome: 'MeuTreino', versao: VERSAO_T, chave: NOV_KEY_T, lista: NOVIDADES_T },
} as const;

/* pedido de instalação do navegador (beforeinstallprompt), guardado para o botão "Instalar o app" */
type PedidoInstalar = Event & { prompt(): void; userChoice: Promise<{ outcome?: string }> };
let pedidoInstalar: PedidoInstalar | null = null;
if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedidoInstalar = e as PedidoInstalar; });
  addEventListener('appinstalled', () => { pedidoInstalar = null; });
}
export const instalado = () => (!!window.matchMedia && matchMedia('(display-mode: standalone)').matches) || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function DicaInstalar({ nome }: { nome: string }) {
  const dlg = useDialogo();
  const toast = useToast();
  if (instalado()) return <p className="note"><ComEmojis texto={`✅ Você já está usando o ${nome} como app.`} /></p>;
  if (pedidoInstalar) {
    return (
      <>
        <p className="note">Fica na tela inicial e abre em tela cheia.</p>
        <button className="btn sm nv-inst" data-act="instalar" onClick={async () => {
          const p = pedidoInstalar;
          if (!p) return;
          p.prompt();
          const r = await p.userChoice.catch(() => ({ outcome: undefined }));
          pedidoInstalar = null;
          if (r.outcome === 'accepted') { dlg.fechar(); toast(`Pronto! O ${nome} está na sua tela inicial.`); }
        }}>Instalar o app</button>
      </>
    );
  }
  if (ehIOS()) return <p className="note">No iPhone: abra o site no Safari, toque em Compartilhar (o quadrado com a seta para cima) e depois em <b>Adicionar à Tela de Início</b>.</p>;
  return <p className="note">No Android: abra o site no Chrome, toque nos três pontos (⋮) e depois em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</p>;
}

function Novidades({ app }: { app: 'prato' | 'treino' }) {
  const T = TXT[app];
  const dlg = useDialogo();
  useEffect(() => { requestAnimationFrame(() => { const b = document.getElementById('dlgBody'); if (b) b.scrollTop = 0; }); }, []);
  return (
    <>
      <h3 id="dlgTit">{`Novidades do ${T.nome}`}</h3>
      <p className="note">Atualização de janeiro de 2027</p>
      <ol className="novs">{T.lista.map(([e, t, x], i) => <li key={t}><span aria-hidden="true"><ComEmojis texto={e} /></span><div><b>{`${i + 1}. ${t}`}</b><p><ComEmojis texto={x} /></p></div></li>)}</ol>
      <div className="dlgbtns novbtns"><button className="btn" data-act="dlg-no" data-autofocus="" onClick={() => dlg.fechar()}>Entendi</button></div>
    </>
  );
}

function Promo({ app }: { app: 'prato' | 'treino' }) {
  const nome = TXT[app].nome;
  const dlg = useDialogo();
  const L: [string, string][] = [['⚡', 'Abre direto, em tela cheia, como um app'], ['📶', 'Funciona mesmo sem internet'], ['🏠', 'Ícone próprio na tela inicial, sem abrir o navegador'], ['🔄', 'Atualiza sozinho, sempre na última versão']];
  return (
    <>
      <div className="instpop">
        <div className="promoico" aria-hidden="true"><ComEmojis texto="📱" /></div>
        <h3 id="dlgTit">{`Tenha o ${nome} na tela inicial`}</h3>
        <p className="note">Instale grátis em poucos segundos. Não precisa de loja de aplicativos e quase não ocupa espaço.</p>
        <ul className="promoli">{L.map(([e, t]) => <li key={t}><span aria-hidden="true"><ComEmojis texto={e} /></span>{t}</li>)}</ul>
        <div className="instbox"><DicaInstalar nome={nome} /></div>
      </div>
      <div className="dlgbtns novbtns"><button className="btn sec" data-act="dlg-no" data-autofocus="" onClick={() => dlg.fechar()}>Agora não</button></div>
    </>
  );
}

const PROMO_DIAS = 14;
const FB_DIAS = 21, FB_INI = 5, FB_TIPOS = ['Sugestão', 'Problema', 'Elogio', 'Dúvida'];
const diasEntre = (a: string, b: string) => Math.round((new Date(b + 'T12:00').getTime() - new Date(a + 'T12:00').getTime()) / 864e5);
type InfoFb = { ini?: string; ult?: string; env?: string; de?: string };

/** "Envie um comentário" (feedback periódico, igual nos dois apps). */
function Feedback({ manual, info, salvarInfo, fonte }: { manual: boolean; info(): Promise<InfoFb | null>; salvarInfo(o: InfoFb): Promise<void>; fonte: FonteNovidades }) {
  const nome = TXT[fonte.app].nome;
  const dlg = useDialogo();
  const toast = useToast();
  const [tipo, setTipo] = useState(FB_TIPOS[0]!);
  const [erro, setErro] = useState('');
  const txt = useRef<HTMLTextAreaElement>(null);
  async function enviar(e: FormEvent) {
    e.preventDefault();
    const t = (txt.current?.value || '').trim();
    if (!t) { setErro('Escreva o comentário antes de enviar.'); return; }
    if (fonte.demo) { dlg.fechar(); toast('Na demonstração o comentário não é enviado.'); return; }
    const u = fonte.usuario!;
    const id = 'c' + Date.now() + Math.random().toString(36).slice(2, 7);
    const base = { uid: u.uid, nome: String(u.nome || '').slice(0, 60), email: String(u.email || ''), tipo, texto: t.slice(0, 1000), criado: new Date().toISOString(), lido: false, resposta: '' };
    let ok = false;
    try { await fonte.banco!.gravar(`comentarios/${id}`, { ...base, app: fonte.app }); ok = true; } catch {
      // enquanto a regra nova do Firestore não estiver publicada, envia sem o campo app e marca a origem no tipo
      try { await fonte.banco!.gravar(`comentarios/${id}`, { ...base, tipo: nome + ' · ' + tipo }); ok = true; } catch { /* sem envio */ }
    }
    if (!ok) { setErro('Não consegui enviar. Verifique a internet e tente de novo.'); return; }
    const f = (await info()) || {};
    await salvarInfo({ ...f, env: hoje(), de: fonte.app });
    dlg.fechar();
    toast('Comentário enviado. Obrigado!');
  }
  return (
    <form id="fFb" noValidate onSubmit={(e) => void enviar(e)}>
      <h3 id="dlgTit">Envie um comentário</h3>
      <p className="note nv-n4">{`Sugestões, críticas ou um problema que encontrou no ${nome}. Lemos tudo e usamos para melhorar o app.`}</p>
      <div className="segf nv-seg" role="group" aria-label="Tipo de comentário">{FB_TIPOS.map((t) => <button key={t} type="button" data-act="fb-tipo" data-v={t} aria-pressed={tipo === t} onClick={() => setTipo(t)}>{t}</button>)}</div>
      <label className="f" htmlFor="fbTxt">Seu comentário</label>
      <textarea id="fbTxt" ref={txt} maxLength={1000} rows={4} placeholder="Escreva aqui…" required />
      <p className="err" id="fbErr" role="alert">{erro}</p>
      <div className="dlgbtns">
        <button type="button" className="btn sec" onClick={() => { dlg.fechar(); if (!manual) toast('Tudo bem. Se quiser, envie quando preferir pelo Perfil.'); }}>{manual ? 'Cancelar' : 'Agora não'}</button>
        <button type="submit" className="btn">Enviar</button>
      </div>
    </form>
  );
}

/** Abre Novidades, Instalar app e Comentário; e decide se mostra algum sozinho ao entrar (talvezNovidades). */
export function useNovidades() {
  const s = useSessao();
  return useNovidadesBase({ app: 'prato', usuario: s.estado.usuario, demo: s.estado.demo, banco: s.banco, temDados: () => !!(s.dadosAtuais().cad && s.dadosAtuais().cad.peso) });
}
/** Novidades, instalar app e comentários de qualquer um dos apps. */
export function useNovidadesBase(fonte: FonteNovidades) {
  const dlg = useDialogo();
  const T = TXT[fonte.app];
  const uid = fonte.usuario?.uid;
  const info = async (): Promise<InfoFb | null> => { try { const d = await fonte.banco!.ler<{ feedback?: InfoFb }>(`users/${uid}`); return (d && d.feedback) || {}; } catch { return null; } };
  const salvarInfo = async (o: InfoFb) => { try { await fonte.banco!.gravar(`users/${uid}`, { feedback: o }, { merge: true }); } catch { /* sem registro */ } };
  const aberto = () => !!document.querySelector('dialog[open],#rsSheet');
  const mostraNovidades = () => { dlg.abrir(<Novidades app={fonte.app} />); try { localStorage.setItem(T.chave, T.versao); } catch { /* armazenamento indisponível */ } };
  const mostraPromo = () => dlg.abrir(<Promo app={fonte.app} />);
  const feedback = (manual: boolean) => dlg.abrir(<Feedback manual={manual} info={info} salvarInfo={salvarInfo} fonte={fonte} />);

  async function talvezFeedback(): Promise<boolean> {
    if (fonte.demo || !uid || aberto() || document.hidden) return false;
    const h = hoje();
    try { if (localStorage.getItem('fb_visto') === h) return false; } catch { /* armazenamento indisponível */ }
    const f = await info();
    if (!f) return false;
    if (!f.ini) { await salvarInfo({ ...f, ini: h }); return false; }
    if (diasEntre(f.ini, h) < FB_INI) return false;
    const ult = [f.ult, f.env].filter(Boolean).sort().pop();
    if (ult && diasEntre(ult, h) < FB_DIAS) return false;
    if (aberto()) return false;
    await salvarInfo({ ...f, ult: h, de: fonte.app });
    try { localStorage.setItem('fb_visto', h); } catch { /* armazenamento indisponível */ }
    feedback(false);
    return true;
  }
  // o convite para instalar volta só depois de PROMO_DIAS, não a cada abertura do app
  const talvezPromo = () => setTimeout(async () => {
    if (aberto() || fonte.demo) return;
    if (await talvezFeedback()) return;
    if (instalado() || aberto()) return;
    const k = 'inst_' + fonte.app;
    try { const ult = localStorage.getItem(k); if (ult && diasEntre(ult, hoje()) < PROMO_DIAS) return; localStorage.setItem(k, hoje()); } catch { /* armazenamento indisponível */ }
    mostraPromo();
  }, 1200);
  function talvezNovidades() {
    let v: string | null = null;
    try { v = localStorage.getItem(T.chave); } catch { /* armazenamento indisponível */ }
    if (v === T.versao) { talvezPromo(); return; }
    if (!fonte.temDados()) { try { localStorage.setItem(T.chave, T.versao); } catch { /* armazenamento indisponível */ } talvezPromo(); return; }
    setTimeout(() => { if (!aberto() && !fonte.demo) mostraNovidades(); }, 1200);
  }
  return { mostraNovidades, mostraPromo, feedback, talvezNovidades };
}
