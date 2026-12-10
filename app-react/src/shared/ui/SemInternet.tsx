import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useToast } from './Toasts';

/** Aviso de sem internet (o que for salvo fica no aparelho e é enviado quando a conexão voltar). */
export function SemInternet() {
  const toast = useToast();
  const [off, setOff] = useState(() => !navigator.onLine);
  const estava = useRef(off);
  useEffect(() => {
    const at = () => {
      const o = !navigator.onLine;
      if (!o && estava.current) toast('Conexão de volta. Suas alterações serão enviadas.');
      estava.current = o;
      setOff(o);
    };
    addEventListener('online', at);
    addEventListener('offline', at);
    return () => { removeEventListener('online', at); removeEventListener('offline', at); };
  }, [toast]);
  return off ? createPortal(<div className="offline" role="status">Sem internet. O que você salvar fica guardado neste aparelho e é enviado quando a conexão voltar.</div>, document.body) : null;
}
