import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, setDoc, where, type Firestore } from 'firebase/firestore';
import type { Banco, Filtro, Instantaneo } from './banco';

const partes = (c: string) => c.split('/') as [string, ...string[]];

/** Banco real (Firestore). Leituras e gravações nos mesmos caminhos do app original. */
export function criarBancoFirestore(db: Firestore): Banco {
  const ref = (c: string) => doc(db, ...partes(c));
  const col = (c: string, f?: Filtro) => {
    const base = collection(db, ...partes(c));
    return f ? query(base, where(f.campo, f.op || '==', f.valor)) : base;
  };
  return {
    async ler<T>(c: string) {
      const s = await getDoc(ref(c));
      return s.exists() ? (s.data() as T) : null;
    },
    async gravar(c, o, op) {
      if (op?.mergeFields) await setDoc(ref(c), o, { mergeFields: op.mergeFields });
      else if (op?.merge) await setDoc(ref(c), o, { merge: true });
      else await setDoc(ref(c), o);
    },
    async adicionar(c, o) {
      return (await addDoc(collection(db, ...partes(c)), o)).id;
    },
    async apagar(c) {
      await deleteDoc(ref(c));
    },
    async listar<T>(c: string, f?: Filtro) {
      const s = await getDocs(col(c, f));
      return s.docs.map((d) => ({ id: d.id, data: d.data() as T }));
    },
    observar<T>(c: string, cb: (d: Instantaneo<T>[]) => void, f?: Filtro) {
      return onSnapshot(
        col(c, f),
        (s) => cb(s.docs.map((d) => ({ id: d.id, data: d.data() as T }))),
        () => {},
      );
    },
    observarDoc<T>(c: string, cb: (d: T | null) => void) {
      return onSnapshot(ref(c), (s) => cb(s.exists() ? (s.data() as T) : null), () => {});
    },
  };
}
