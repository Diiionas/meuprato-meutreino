import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { ComEmojis } from './ComEmojis';

interface Toast {
  id: number;
  msg: string;
  err: boolean;
}
type Mostrar = (msg: string, err?: boolean) => void;
const Ctx = createContext<Mostrar>(() => {});

/** Avisos rápidos no canto da tela (3,2 s; erros 5,2 s), como o toast() original. */
export function ToastsProvider({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<Toast[]>([]);
  const mostrar = useCallback<Mostrar>((msg, err = false) => {
    const id = Date.now() + Math.random();
    setLista((l) => [...l, { id, msg, err }]);
    setTimeout(() => setLista((l) => l.filter((t) => t.id !== id)), err ? 5200 : 3200);
  }, []);
  const valor = useMemo(() => mostrar, [mostrar]);
  return (
    <Ctx.Provider value={valor}>
      {children}
      <div id="toasts" aria-live="polite">
        {lista.map((t) => (
          <div key={t.id} className={'toast' + (t.err ? ' err' : '')}>
            <ComEmojis texto={t.msg} />
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
