import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore';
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
