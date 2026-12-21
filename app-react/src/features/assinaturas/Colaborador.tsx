import { useEffect, useState } from 'react';
import { fmtRS, gatewayMP } from '../../domain/assinaturas/regras';
import { chamarFn } from '../../services/pagamentos/funcoes';
import { useVendas } from './Vendas';

interface Painel { colaborador: boolean; cupons?: { codigo: string; ativo: boolean; desconto: number; comissao: number }[]; vendas?: number; aReceber?: number; recebido?: number; estornadas?: number }

/**
 * Painel do colaborador no Perfil (dez/2026): só aparece para quem tem um cupom cadastrado pelo administrador.
 * Mostra o código e as somas; nenhum dado dos clientes (o servidor nem manda).
 */
export function CardColaborador() {
  const vd = useVendas();
  const [p, setP] = useState<Painel | null>(null);
  const ligado = gatewayMP(vd.E) && !vd.fonte.demo;
  useEffect(() => {
    if (!ligado) return;
    let vivo = true;
    void chamarFn<Painel>('colaborador-painel', {}).then((j) => { if (vivo) setP(j); }).catch(() => { /* sem painel */ });
    return () => { vivo = false; };
  }, [ligado]);
  if (!p || !p.colaborador || !p.cupons?.length) return null;
  return (
    <div className="card">
      <div className="chead"><h3>Seu cupom de colaborador</h3></div>
      {p.cupons.map((c) => (
        <p key={c.codigo}><b className="pl2-cupom-cod">{c.codigo}</b>{c.ativo ? ` · quem usar ganha ${c.desconto}% de desconto e você recebe ${c.comissao}% do valor pago na 1ª compra.` : ' · desativado'}</p>
      ))}
      <p>{`Vendas confirmadas: ${p.vendas || 0} · A receber: ${fmtRS(p.aReceber || 0)} · Já recebido: ${fmtRS(p.recebido || 0)}`}{p.estornadas ? ` · Canceladas por estorno: ${p.estornadas}` : ''}</p>
      <p className="note">A comissão entra quando o pagamento do cliente é confirmado pelo Mercado Pago e é paga por Pix. Por privacidade, você não vê quem comprou.</p>
    </div>
  );
}
