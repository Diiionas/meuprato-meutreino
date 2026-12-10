import { useRef, useState, type FormEvent } from 'react';
import { Logo } from '../../shared/ui/Icone';
import { SeletorIdioma } from '../../shared/ui/SeletorIdioma';
import { codigoErro, emailValido, mensagemErro } from '../conta/autenticacao';

export interface AcoesLogin {
  entrar(email: string, senha: string): Promise<void>;
  criar(email: string, senha: string, nome: string): Promise<void>;
  recuperarSenha(email: string): Promise<void>;
  demonstracao(): void;
}

type Mensagem = { texto: string; tipo: 'erro' | 'ok' | 'bad' } | null;

const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

/** Tela de entrada: entrar, criar conta, recuperar senha e demonstração. Mesmo visual e mesmas regras do original. */
export function TelaLogin({ acoes }: { acoes: AcoesLogin }) {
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
      setMsg({ tipo: 'erro', texto: mensagemErro(x) + (/credential|wrong-password|user-not-found/.test(cd) && !criar ? ' Se esqueceu a senha, use "Esqueci minha senha".' : '') });
      requestAnimationFrame(() => msgRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      if (/credential|wrong-password|missing-password/.test(cd)) {
        setSenhaInvalida(true);
        requestAnimationFrame(() => senhaRef.current?.select());
      }
      if (/credential|user-not-found|invalid-email|email-already/.test(cd)) setEmailInvalido(true);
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
      setMsg({ tipo: 'bad', texto: mensagemErro(x) });
    }
  }

  const classeMsg = 'msgline lmsg' + (msg?.tipo === 'erro' ? ' lerro' : msg?.tipo === 'ok' ? ' lok' : msg?.tipo === 'bad' ? ' lbad' : '');

  return (
    <div className="login" id="login">
      <section className="art">
        <SeletorIdioma id="langSlotAuth" className="langauth" />
        <div>
          <a className="brand" href="#">
            <Logo />
            <span>
              MeuPrato<small>nutrição baseada em evidências</small>
            </span>
          </a>
          <h1>Seu plano alimentar, com ciência e sem complicação.</h1>
          <p>Responda um cadastro rápido e receba metas calculadas e um plano que você pode ajustar do seu jeito. Depois, acompanhe sua evolução semana a semana.</p>
          <ul>
            <li><Check />Cálculos com equações validadas e metodologia explicada</li>
            <li><Check />Plano editável: troque alimentos, porções e horários</li>
            <li><Check />Acompanhamento do peso com média semanal</li>
          </ul>
        </div>
        <svg className="plate" viewBox="0 0 200 200" fill="none" stroke="#fff" strokeWidth="6">
          <circle cx="100" cy="100" r="90" />
          <circle cx="100" cy="100" r="62" />
          <path d="M100 38v124M38 100h124" strokeWidth="3" />
        </svg>
      </section>
      <section className="formside">
        <form id="fLogin" noValidate onSubmit={enviar}>
          <h2 id="lTit">{criar ? 'Criar sua conta' : 'Entrar na sua conta'}</h2>
          <div className="seg" role="group" aria-label="Escolha entre entrar ou criar conta">
            <button type="button" id="segIn" aria-pressed={!criar} onClick={() => trocarModo(false)}>Entrar</button>
            <button type="button" id="segUp" aria-pressed={criar} onClick={() => trocarModo(true)}>Criar conta</button>
          </div>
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
            <input ref={senhaRef} type="password" id="lSenha" minLength={6} autoComplete={criar ? 'new-password' : 'current-password'} value={senha} aria-invalid={senhaInvalida || undefined} onChange={(e) => setSenha(e.target.value)} />
            <span className="help" id="lSenhaH" hidden={!criar}>Mínimo de 6 caracteres.</span>
            <span className="err" id="eSenha">{erroSenha}</span>
          </label>
          <p ref={msgRef} className={classeMsg} id="lMsg" role="alert">{msg?.texto ?? ''}</p>
          <button className="btn lcheio" type="submit" id="lBtn" disabled={aguarde}>{aguarde ? 'Aguarde…' : criar ? 'Criar conta' : 'Entrar'}</button>
          <p className="lcentro">
            <button type="button" className="btn ghost" id="lEsq" hidden={criar} onClick={esqueci}>Esqueci minha senha</button>
          </p>
          <p className="disc">O MeuPrato é uma ferramenta educativa: sugere planos alimentares a partir de equações e estudos científicos. Não é consulta nem prescrição e não substitui um nutricionista (CRN) ou médico. Seus dados ficam na sua conta, e só você tem acesso a eles.</p>
          <div className="ldemo">
            <p className="note">Quer conhecer antes de criar conta?</p>
            <button type="button" className="btn sec lcheio" id="bDemo" onClick={acoes.demonstracao}>Testar com um perfil de demonstração</button>
          </div>
          <p className="note" id="lCfg" />
        </form>
      </section>
    </div>
  );
}
