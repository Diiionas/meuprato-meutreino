import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useToast } from './Toasts';
import { ouvirErroSincronia, ouvirSincronia, pendentes } from '../../services/dados/sincronia';

/**
 * Aviso de sem internet (o que for salvo fica no aparelho e é enviado quando a conexão voltar) e, desde dez/2026,
 * do envio para a conta: quantas alterações estão guardadas só no aparelho, "Enviando alterações…" quando o envio
 * demora e "Tudo salvo na sua conta." quando a fila esvazia depois de ter ficado pendente.
 */
export function SemInternet() {
  const toast = useToast();
  const [off, setOff] = useState(() => !navigator.onLine);
  const [pend, setPend] = useState(pendentes);
  const [demorou, setDemorou] = useState(false);
  const estava = useRef(off);
  const avisarTudoSalvo = useRef(false);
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
  useEffect(() => ouvirSincronia(setPend), []);
  useEffect(() => ouvirErroSincronia(() => toast('Uma alteração não foi aceita pela sua conta. Confira e tente de novo.', true)), [toast]);
  // "Enviando…" só quando o envio passa de 2 s (gravações normais terminam antes e não mostram nada)
  useEffect(() => {
    if (!pend) { setDemorou(false); return; }
    const t = setTimeout(() => setDemorou(true), 2000);
    return () => clearTimeout(t);
  }, [pend]);
  useEffect(() => {
    if (pend && (off || demorou)) avisarTudoSalvo.current = true;
    if (!pend && avisarTudoSalvo.current && !off) { avisarTudoSalvo.current = false; toast('Tudo salvo na sua conta.'); }
  }, [pend, off, demorou, toast]);
  if (off) {
    const txt = pend === 1
      ? 'Sem internet. 1 alteração está guardada neste aparelho e será enviada quando a conexão voltar.'
      : pend > 1
        ? `Sem internet. ${pend} alterações estão guardadas neste aparelho e serão enviadas quando a conexão voltar.`
        : 'Sem internet. O que você salvar fica guardado neste aparelho e é enviado quando a conexão voltar.';
    return createPortal(<div className="offline" role="status">{txt}</div>, document.body);
  }
  if (pend && demorou) return createPortal(<div className="offline sinc" role="status">Enviando alterações…</div>, document.body);
  return null;
}
