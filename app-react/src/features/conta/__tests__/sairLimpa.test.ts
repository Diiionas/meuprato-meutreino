/** Sair da conta apaga a cópia local dos dados (Firestore offline) antes de recarregar a página. */
import { describe, expect, it, vi } from 'vitest';

const ordem: string[] = [];
vi.mock('firebase/app', () => ({ initializeApp: () => ({}) }));
vi.mock('firebase/auth', () => ({
  getAuth: () => ({}),
  signOut: async () => { ordem.push('signOut'); },
  onAuthStateChanged: () => () => {},
  signInWithEmailAndPassword: async () => {}, createUserWithEmailAndPassword: async () => ({}), sendPasswordResetEmail: async () => {},
  updateProfile: async () => {}, reauthenticateWithCredential: async () => {}, deleteUser: async () => {},
  EmailAuthProvider: { credential: () => ({}) },
}));
vi.mock('firebase/firestore', () => ({
  initializeFirestore: () => ({ banco: 1 }), getFirestore: () => ({ banco: 1 }),
  persistentLocalCache: () => ({}), persistentMultipleTabManager: () => ({}),
  terminate: async () => { ordem.push('terminate'); },
  clearIndexedDbPersistence: async () => { ordem.push('clearIndexedDbPersistence'); },
}));

describe('sair da conta', () => {
  it('sai, fecha o banco, apaga a cópia local e recarrega', async () => {
    const { autenticacao } = await import('../autenticacao');
    const { clienteFirebase } = await import('../../../services/firebase/cliente');
    clienteFirebase(); // banco aberto, como no app
    const reload = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, reload }, writable: true });
    await autenticacao.sair();
    expect(ordem).toEqual(['signOut', 'terminate', 'clearIndexedDbPersistence']);
    expect(reload).toHaveBeenCalledOnce();
  });
});
