/** Chamada às funções de pagamento do Netlify (Mercado Pago). As chaves ficam só no Netlify; aqui vai o token do login. */
import { clienteFirebase } from '../firebase/cliente';

const FN_PAG = 'https://meuprato-app.netlify.app/.netlify/functions/';

export async function chamarFn<T = Record<string, unknown>>(nome: string, corpo: Record<string, unknown>, admin = false): Promise<T> {
  const u = clienteFirebase().auth.currentUser;
  if (!u) throw new Error('Entre na sua conta primeiro.');
  const r = await fetch(FN_PAG + nome, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...corpo, idToken: await u.getIdToken() }) });
  let j: Record<string, unknown> = {};
  try { j = await r.json(); } catch { /* resposta sem JSON */ }
  if (!r.ok) throw new Error(String(j.erro || 'Falha na conexão.') + (admin && j.detalhe ? ' [admin: ' + j.detalhe + ']' : ''));
  return j as T;
}
