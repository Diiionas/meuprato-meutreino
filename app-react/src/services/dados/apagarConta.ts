/** Apaga do banco tudo o que é da pessoa. Se algo falhar, o erro sobe e o login não é apagado, para ela poder tentar de novo. */
import type { Banco } from './banco';

export const PRIV_COLS = ['registros', 'dias', 'dietas', 'avaliacoes', 'fotos', 'sessoes', 'treinos', 'aerobio', 'prontidao'];
export const PRIV_DOCS = [['dados', 'plano'], ['treino', 'config'], ['treino', 'plano']] as const;

/** Devolve false se os comentários enviados não puderam ser apagados (regras antigas do banco não deixam). */
export async function apagarDados(b: Banco, uid: string): Promise<boolean> {
  let comentarios = true;
  try {
    for (const d of await b.listar('comentarios', { campo: 'uid', valor: uid })) await b.apagar(`comentarios/${d.id}`);
  } catch (e) {
    if (!/permission-denied/.test(String((e as { code?: string })?.code))) throw e;
    comentarios = false;
  }
  for (const c of PRIV_COLS) for (const d of await b.listar(`users/${uid}/${c}`)) await b.apagar(`users/${uid}/${c}/${d.id}`);
  for (const [a, c] of PRIV_DOCS) await b.apagar(`users/${uid}/${a}/${c}`);
  await b.apagar(`contas/${uid}`);
  await b.apagar(`privado/${uid}`);
  await b.apagar(`users/${uid}`);
  return comentarios;
}
