import { createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, GoogleAuthProvider, onAuthStateChanged, reauthenticateWithCredential, reauthenticateWithPopup, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, type User } from 'firebase/auth';
import { clienteFirebase, limparCopiaLocal } from '../../services/firebase/cliente';
import { pendentes } from '../../services/dados/sincronia';

/** Mensagens de erro do Firebase Auth (mesmas do original). */
const ERR: Record<string, string> = {
  'auth/invalid-credential': 'E-mail e/ou senha incorretos. Confira e tente de novo.',
  'auth/invalid-login-credentials': 'E-mail e/ou senha incorretos. Confira e tente de novo.',
  'auth/wrong-password': 'Senha incorreta. Confira e tente de novo.',
  'auth/user-not-found': 'Não existe conta com este e-mail. Confira o e-mail ou crie uma conta.',
  'auth/missing-password': 'Digite sua senha.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/email-already-in-use': 'Já existe uma conta com este e-mail. Use "Entrar".',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/invalid-email': 'E-mail inválido.',
  'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos.',
  'auth/network-request-failed': 'Sem conexão com a internet.',
  // entrar com Google (dez/2026)
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente de novo.',
  'auth/operation-not-allowed': 'Entrar com Google ainda não está disponível. Use e-mail e senha.',
  'auth/unauthorized-domain': 'Entrar com Google não funciona neste endereço. Use e-mail e senha.',
  'auth/user-mismatch': 'Escolha a mesma conta do Google com que você entrou.',
};

/** Janela do Google fechada ou trocada pela pessoa: não é erro, não mostra mensagem. */
export const googleCancelado = (e: unknown): boolean => /popup-closed-by-user|cancelled-popup-request/.test(codigoErro(e));
const provedorGoogle = () => {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return p;
};

export const codigoErro = (e: unknown): string => (e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : '');
/** No MeuTreino, a conta já existente costuma ser a do MeuPrato (mesma conta para os dois apps). */
const ERR_TREINO: Record<string, string> = { 'auth/email-already-in-use': 'Já existe uma conta com este e-mail (talvez do MeuPrato). Use "Entrar".' };
export const mensagemErro = (e: unknown, app: 'prato' | 'treino' = 'prato'): string =>
  (app === 'treino' ? ERR_TREINO[codigoErro(e)] : undefined) || ERR[codigoErro(e)] || 'Não deu certo. Tente de novo.';
export const emailValido = (em: string): boolean => /^\S+@\S+\.\S+$/.test(em);

export interface UsuarioSessao {
  uid: string;
  email: string;
  nome: string;
}

export const paraUsuario = (u: User): UsuarioSessao => ({ uid: u.uid, email: u.email || '', nome: u.displayName || '' });

/** Serviço de conta: separa a interface do Firebase Auth. */
export const autenticacao = {
  observar(cb: (u: UsuarioSessao | null) => void): () => void {
    return onAuthStateChanged(clienteFirebase().auth, (u) => cb(u ? paraUsuario(u) : null));
  },
  async entrar(email: string, senha: string) {
    await signInWithEmailAndPassword(clienteFirebase().auth, email, senha);
  },
  /** Cria a conta e grava o nome (se houver). Retorna o nome gravado. */
  async criar(email: string, senha: string, nome: string): Promise<string> {
    const cr = await createUserWithEmailAndPassword(clienteFirebase().auth, email, senha);
    if (nome) {
      try {
        await updateProfile(cr.user, { displayName: nome });
        return nome;
      } catch {
        /* sem nome: segue */
      }
    }
    return '';
  },
  /** Entrar (ou criar a conta, na primeira vez) com a conta do Google, numa janela do Google (dez/2026). */
  async entrarGoogle() {
    await signInWithPopup(clienteFirebase().auth, provedorGoogle());
  },
  recuperarSenha: (email: string) => sendPasswordResetEmail(clienteFirebase().auth, email),
  /** Sai da conta e apaga a cópia local dos dados (segurança em aparelho compartilhado); recarrega a página. */
  async sair() {
    // sair apaga a cópia do aparelho: com alterações ainda não enviadas (sem internet), elas se perderiam
    if (pendentes() > 0 && !confirm('Há alterações que ainda não foram enviadas para a sua conta, porque está sem internet. Se sair agora, elas se perdem. Sair mesmo assim?')) return;
    await signOut(clienteFirebase().auth);
    await limparCopiaLocal();
    try { location.reload(); } catch { /* fora do navegador (testes) */ }
  },
};

/** A conta tem senha? Conta criada só com o Google não tem: aí a confirmação é pela janela do Google. */
export function contaTemSenha(): boolean {
  try {
    const u = clienteFirebase().auth.currentUser;
    if (!u) return true;
    return u.providerData.some((p) => p.providerId === 'password') || !u.providerData.some((p) => p.providerId === 'google.com');
  } catch {
    return true;
  }
}

/** Confirma quem é de novo (senha, ou a janela do Google para conta sem senha) antes de apagar o usuário do login. */
export async function reautenticar(senha: string): Promise<User> {
  const u = clienteFirebase().auth.currentUser;
  if (!u) throw Object.assign(new Error('sem usuário'), { code: 'sem-usuario' });
  if (!contaTemSenha()) await reauthenticateWithPopup(u, provedorGoogle());
  else await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email || '', senha));
  return u;
}
export const apagarUsuario = (u: User) => deleteUser(u);
