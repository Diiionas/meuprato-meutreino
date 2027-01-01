import { useRef, useState, type FormEvent } from 'react';
import { CampoSenha } from '../../shared/ui/CampoSenha';
import { Logo, LogoTreino } from '../../shared/ui/Icone';
import { SeletorIdioma } from '../../shared/ui/SeletorIdioma';
import { codigoErro, emailValido, googleCancelado, mensagemErro } from '../conta/autenticacao';

export interface AcoesLogin {
  entrar(email: string, senha: string): Promise<void>;
  criar(email: string, senha: string, nome: string): Promise<void>;
  recuperarSenha(email: string): Promise<void>;
  demonstracao(): void;
  /** entrar ou criar conta com o Google (dez/2026); sem ela, o botão não aparece */
  entrarGoogle?(): Promise<void>;
}

type Mensagem = { texto: string; tipo: 'erro' | 'ok' | 'bad' } | null;

/** "G" colorido do Google, como pedem as regras de marca do botão "Continuar com Google". */
const LogoGoogle = () => (
  <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

/** Textos e desenhos de cada app na tela de entrada (o resto é igual nos dois originais). */
const MARCA = {
  prato: {
    logo: <Logo />,
    nome: 'MeuPrato',
    sub: 'nutrição baseada em evidências',
    h1: 'Seu plano alimentar, com ciência e sem complicação.',
    p: 'Responda um cadastro rápido e receba metas calculadas e um plano que você pode ajustar do seu jeito. Depois, acompanhe sua evolução semana a semana.',
    itens: ['Cálculos com equações validadas e metodologia explicada', 'Plano editável: troque alimentos, porções e horários', 'Acompanhamento do peso com média semanal'],
    prato: (
      <svg className="plate" viewBox="0 0 200 200" fill="none" stroke="#fff" strokeWidth="6">
        <circle cx="100" cy="100" r="90" />
        <circle cx="100" cy="100" r="62" />
        <path d="M100 38v124M38 100h124" strokeWidth="3" />
      </svg>
    ),
    nota: null,
    disc: 'O MeuPrato é uma ferramenta educativa: sugere planos alimentares a partir de equações e estudos científicos. Não é consulta nem prescrição e não substitui um nutricionista (CRN) ou médico. Só você vê sua dieta, seus treinos, sua saúde e suas fotos. O administrador vê nome, e-mail, uso do app, assinatura e comentários.',
  },
  treino: {
    logo: <LogoTreino />,
    nome: 'MeuTreino',
    sub: 'treino baseado em evidências',
    h1: 'Seu treino montado com ciência, em qualquer lugar.',
    p: 'Academia, casa, praça ou quarto de hotel: diga onde vai treinar e o treino se adapta ao que tem lá. Registre cargas e veja sua evolução.',
    itens: ['Séries, repetições e descanso pelas diretrizes do ACSM', 'Biblioteca de exercícios, com troca por equivalentes', 'Mesma conta do MeuPrato: treino e dieta conversam'],
    prato: (
      <svg className="plate" viewBox="0 0 200 200" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round">
        <path d="M50 55v90M150 55v90M22 80v40M178 80v40M50 100h100" />
      </svg>
    ),
    nota: 'Já usa o MeuPrato? Entre com o mesmo e-mail e senha.',
    disc: 'O MeuTreino é uma ferramenta educativa: sugere treinos a partir de diretrizes e estudos científicos. Não é avaliação nem prescrição e não substitui um profissional de Educação Física (CREF) ou médico. Só você vê sua dieta, seus treinos, sua saúde e suas fotos. O administrador vê nome, e-mail, uso do app, assinatura e comentários.',
  },
} as const;

/** Tela de entrada: entrar, criar conta, recuperar senha e demonstração. Mesmo visual e mesmas regras do original. */
export function TelaLogin({ acoes, app = 'prato' }: { acoes: AcoesLogin; app?: 'prato' | 'treino' }) {
  const M = MARCA[app];
  const [criar, setCriar] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erroEmail, setErroEmail] = useState('');
  const [erroSenha, setErroSenha] = useState('');
  const [emailInvalido, setEmailInvalido] = useState(false);
  const [senhaInvalida, setSenhaInvalida] = useState(false);
  const [msg, setMsg] = useState<Mensagem>(null);
  const [aguarde, setAguarde] = useState(false);
  const msgRef = useRef<HTMLParagraphElement>(null);
  const senhaRef = useRef<HTMLInputElement>(null);

  const trocarModo = (c: boolean) => {
    setCriar(c);
    setMsg(null);
    setEmailInvalido(false);
    setSenhaInvalida(false);
  };
  /** atalhos do topo no celular (dez/2026): vão ao formulário em "Criar conta" ou em "Entrar" */
  const irForm = (criarConta: boolean) => {
    trocarModo(criarConta);
    requestAnimationFrame(() => { document.getElementById('fLogin')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); document.getElementById(criarConta ? 'lNome' : 'lEmail')?.focus({ preventScroll: true }); });
  };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const em = email.trim();
    setErroEmail('');
    setErroSenha('');
    setMsg(null);
    let bad = false;
    if (!emailValido(em)) {
      setErroEmail('Digite um e-mail válido.');
      bad = true;
    }
    if (senha.length < 6) {
      setErroSenha('A senha precisa ter pelo menos 6 caracteres.');
      bad = true;
    }
    if (bad) return;
    setAguarde(true);
    try {
      if (criar) await acoes.criar(em, senha, nome.trim());
      else await acoes.entrar(em, senha);
      setSenha('');
    } catch (x) {
      const cd = codigoErro(x);
      setMsg({ tipo: 'erro', texto: mensagemErro(x, app) + (/credential|wrong-password|user-not-found/.test(cd) && !criar ? ' Se esqueceu a senha, use "Esqueci minha senha".' : '') });
      // só o MeuPrato rola até a mensagem (o MeuTreino original não rola)
      if (app === 'prato') requestAnimationFrame(() => msgRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      if (/credential|wrong-password|missing-password/.test(cd)) {
        setSenhaInvalida(true);
        requestAnimationFrame(() => senhaRef.current?.select());
      }
      if (/credential|user-not-found|invalid-email|email-already/.test(cd)) setEmailInvalido(true);
    }
    setAguarde(false);
  }

  async function google() {
    if (!acoes.entrarGoogle) return;
    setMsg(null);
    setAguarde(true);
    try {
      await acoes.entrarGoogle();
    } catch (x) {
      if (!googleCancelado(x)) setMsg({ tipo: 'erro', texto: mensagemErro(x, app) });
    }
    setAguarde(false);
  }

  async function esqueci() {
    const em = email.trim();
    if (!emailValido(em)) {
      setErroEmail('Digite seu e-mail acima e clique de novo.');
      return;
    }
    try {
      await acoes.recuperarSenha(em);
      setMsg({ tipo: 'ok', texto: 'Se o e-mail tiver conta, enviamos um link para criar uma nova senha.' });
    } catch (x) {
      setMsg({ tipo: 'bad', texto: mensagemErro(x, app) });
    }
  }

  const classeMsg = 'msgline lmsg' + (msg?.tipo === 'erro' ? ' lerro' : msg?.tipo === 'ok' ? ' lok' : msg?.tipo === 'bad' ? ' lbad' : '');

  return (
    <div className="login" id="login">
      <section className="art">
        <SeletorIdioma id="langSlotAuth" className="langauth" />
        <div>
          <a className="brand" href="#">
            {M.logo}
            <span>
              {M.nome}<small>{M.sub}</small>
            </span>
          </a>
          <h1>{M.h1}</h1>
          <p>{M.p}</p>
          <ul>
            {M.itens.map((t) => <li key={t}><Check />{t}</li>)}
          </ul>
          {/* no celular, o formulário e a demonstração ficavam abaixo da primeira tela: atalhos já no topo */}
          <div className="lctas">
            <button type="button" className="btn" onClick={() => irForm(true)}>Criar conta</button>
            <button type="button" className="btn lclaro" onClick={acoes.demonstracao}>Ver a demonstração</button>
            <button type="button" className="ljatem" onClick={() => irForm(false)}>Já tenho conta: entrar</button>
          </div>
        </div>
        {M.prato}
      </section>
      <section className="formside">
        <form id="fLogin" noValidate onSubmit={enviar}>
          <h2 id="lTit">{criar ? 'Criar sua conta' : 'Entrar na sua conta'}</h2>
          <div className="seg" role="group" aria-label="Escolha entre entrar ou criar conta">
            <button type="button" id="segIn" aria-pressed={!criar} onClick={() => trocarModo(false)}>Entrar</button>
            <button type="button" id="segUp" aria-pressed={criar} onClick={() => trocarModo(true)}>Criar conta</button>
          </div>
          {acoes.entrarGoogle && (
            <>
              <button type="button" className="btn lgoogle lcheio" id="lGoogle" disabled={aguarde} onClick={() => void google()}><LogoGoogle />Continuar com Google</button>
              <p className="lou" aria-hidden="true"><span>ou com e-mail</span></p>
            </>
          )}
          {M.nota && <p className="note lnota">{M.nota}</p>}
          <label className="f" id="lNomeL" hidden={!criar}>
            Seu nome
            <input type="text" id="lNome" maxLength={60} autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />
          </label>
          <label className="f">
            E-mail
            <input type="email" id="lEmail" required autoComplete="email" inputMode="email" value={email} aria-invalid={emailInvalido || undefined} onChange={(e) => setEmail(e.target.value)} />
            <span className="err" id="eEmail">{erroEmail}</span>
          </label>
          <label className="f">
            Senha
            <CampoSenha ref={senhaRef} id="lSenha" minLength={6} autoComplete={criar ? 'new-password' : 'current-password'} value={senha} aria-invalid={senhaInvalida || undefined} onChange={(e) => setSenha(e.target.value)} />
            <span className="help" id="lSenhaH" hidden={!criar}>Mínimo de 6 caracteres.</span>
            <span className="err" id="eSenha">{erroSenha}</span>
          </label>
          <p ref={msgRef} className={classeMsg} id="lMsg" role="alert">{msg?.texto ?? ''}</p>
          <button className="btn lcheio" type="submit" id="lBtn" disabled={aguarde}>{aguarde ? 'Aguarde…' : criar ? 'Criar conta' : 'Entrar'}</button>
          <p className="lcentro">
            <button type="button" className="btn ghost" id="lEsq" hidden={criar} onClick={esqueci}>Esqueci minha senha</button>
          </p>
          <p className="disc">{M.disc}</p>
          <div className="ldemo">
            <p className="note">Quer conhecer antes de criar conta?</p>
            <button type="button" className="btn sec lcheio" id="bDemo" onClick={acoes.demonstracao}>Testar com um perfil de demonstração</button>
          </div>
          {app === 'prato' && <p className="note" id="lCfg" />}
        </form>
      </section>
    </div>
  );
}
