/** Painel do colaborador (dez/2026): os mesmos dados e textos no Perfil do MeuPrato (React) e do MeuTreino (HTML). */
import { esc } from '../../shared/lib/format';
import { fmtRS } from './regras';

export interface PainelColab { colaborador: boolean; cupons?: { codigo: string; ativo: boolean; desconto: number; comissao: number }[]; vendas?: number; aReceber?: number; recebido?: number; estornadas?: number }
export interface TextosColab { titulo: string; cupons: { codigo: string; txt: string }[]; resumo: string; nota: string }

/** null para quem não tem cupom */
export function textosColab(p: PainelColab | null): TextosColab | null {
  if (!p || !p.colaborador || !p.cupons?.length) return null;
  return {
    titulo: 'Seu cupom de colaborador',
    cupons: p.cupons.map((c) => ({ codigo: c.codigo, txt: c.ativo ? ` · quem usar ganha ${c.desconto}% de desconto e você recebe ${c.comissao}% do valor pago na 1ª compra.` : ' · desativado' })),
    resumo: `Vendas confirmadas: ${p.vendas || 0} · A receber: ${fmtRS(p.aReceber || 0)} · Já recebido: ${fmtRS(p.recebido || 0)}${p.estornadas ? ` · Canceladas por estorno: ${p.estornadas}` : ''}`,
    nota: 'A comissão entra quando o pagamento do cliente é confirmado pelo Mercado Pago e é paga por Pix. Por privacidade, você não vê quem comprou.',
  };
}
export function colabHtml(p: PainelColab | null): string {
  const t = textosColab(p);
  return t ? `<div class="card"><div class="chead"><h3>${t.titulo}</h3></div>${t.cupons.map((c) => `<p><b class="pl2-cupom-cod">${esc(c.codigo)}</b>${esc(c.txt)}</p>`).join('')}<p>${t.resumo}</p><p class="note">${t.nota}</p></div>` : '';
}
