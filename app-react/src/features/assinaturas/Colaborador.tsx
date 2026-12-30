import { useEffect, useState } from 'react';
import { textosColab, type PainelColab } from '../../domain/assinaturas/colaborador';
import { gatewayMP } from '../../domain/assinaturas/regras';
import { chamarFn } from '../../services/pagamentos/funcoes';
import { useVendas } from './Vendas';

/** Busca o painel do colaborador no servidor (só leitura); usado pelos dois apps. */
export function useColaborador(): PainelColab | null {
  const vd = useVendas();
  const [p, setP] = useState<PainelColab | null>(null);
  const ligado = gatewayMP(vd.E) && !vd.fonte.demo;
  useEffect(() => {
    if (!ligado) return;
    let vivo = true;
    void chamarFn<PainelColab>('colaborador-painel', {}).then((j) => { if (vivo) setP(j); }).catch(() => { /* sem painel */ });
    return () => { vivo = false; };
  }, [ligado]);
  return p;
}

/**
 * Painel do colaborador no Perfil (dez/2026): só aparece para quem tem um cupom cadastrado pelo administrador.
 * Mostra o código e as somas; nenhum dado dos clientes (o servidor nem manda).
 */
export function CardColaborador() {
  const t = textosColab(useColaborador());
  if (!t) return null;
  return (
    <div className="card">
      <div className="chead"><h3>{t.titulo}</h3></div>
      {t.cupons.map((c) => <p key={c.codigo}><b className="pl2-cupom-cod">{c.codigo}</b>{c.txt}</p>)}
      <p>{t.resumo}</p>
      <p className="note">{t.nota}</p>
    </div>
  );
}
