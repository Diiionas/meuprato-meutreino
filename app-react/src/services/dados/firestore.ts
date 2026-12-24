import { collection, deleteDoc, doc, getDoc, getDocFromCache, getDocs, onSnapshot, query, setDoc, waitForPendingWrites, where, type Firestore } from 'firebase/firestore';
import { acompanhar, semTravar } from './sincronia';
import type { Banco, Filtro, Instantaneo } from './banco';

const partes = (c: string) => c.split('/') as [string, ...string[]];

/** Banco real (Firestore). Leituras e gravações nos mesmos caminhos do app original. */
export function criarBancoFirestore(db: Firestore): Banco {
  // gravações que ficaram no aparelho na última vez (sem internet) entram no aviso até o servidor confirmar
  try { void acompanhar(waitForPendingWrites(db)).catch(() => {}); } catch { /* banco indisponível */ }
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
    async lerLocal<T>(c: string) {
      try { const s = await getDocFromCache(ref(c)); return s.exists() ? (s.data() as T) : null; } catch { return null; }
    },
    // gravações: ficam no aparelho na hora e são enviadas quando houver internet (ver sincronia.ts)
    async gravar(c, o, op) {
      const p = op?.mergeFields ? setDoc(ref(c), o, { mergeFields: op.mergeFields }) : op?.merge ? setDoc(ref(c), o, { merge: true }) : setDoc(ref(c), o);
      await semTravar(acompanhar(p));
    },
    async adicionar(c, o) {
      // o id é criado no aparelho, então a tela não precisa esperar o servidor para saber qual é
      const r = doc(collection(db, ...partes(c)));
      await semTravar(acompanhar(setDoc(r, o)));
      return r.id;
    },
    async apagar(c) {
      await semTravar(acompanhar(deleteDoc(ref(c))));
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
