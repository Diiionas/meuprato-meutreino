import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { clearIndexedDbPersistence, getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, terminate, type Firestore } from 'firebase/firestore';
import { firebaseConfig } from './config';

export interface ClienteFirebase {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
}

let cliente: ClienteFirebase | null = null;

/** Abre o Firebase uma vez, com cache local persistente em várias abas (como no original). */
export function clienteFirebase(): ClienteFirebase {
  if (cliente) return cliente;
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  let db: Firestore;
  try {
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch {
    db = getFirestore(app);
  }
  try {
    auth.languageCode = window.I18N?.lang === 'en' ? 'en' : 'pt-BR';
  } catch {
    /* sem idioma: o Firebase usa o padrão */
  }
  cliente = { app, auth, db };
  return cliente;
}

/**
 * Apaga a cópia dos dados que o Firestore guarda no navegador (para funcionar sem internet).
 * Usada ao sair da conta: num computador compartilhado, a próxima pessoa não encontra os dados de quem saiu.
 * Depois disso o banco fica fechado, então quem chama recarrega a página.
 */
export async function limparCopiaLocal(): Promise<void> {
  if (!cliente) return;
  const { db } = cliente;
  cliente = null;
  try {
    await terminate(db);
    await clearIndexedDbPersistence(db);
  } catch {
    /* outra aba ainda aberta com o app: a cópia é apagada quando ela também sair */
  }
}
