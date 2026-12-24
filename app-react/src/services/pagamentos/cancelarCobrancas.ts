import type { Banco } from '../dados/banco';
import { chamarFn } from './funcoes';

/** Antes de apagar a conta: cancela no Mercado Pago toda assinatura de cartão que ainda possa cobrar. Falha se alguma não for cancelada. */
export async function cancelarCobrancas(b: Banco, uid: string): Promise<number> {
  const L = await b.listar<{ gateway?: string; tipo?: string; mpId?: string; status?: string }>('assinaturas', { campo: 'uid', valor: uid });
  const abertas = L.filter(({ data: a }) => a.gateway === 'mercadopago' && a.tipo !== 'pix' && !!a.mpId && a.status !== 'cancelada');
  for (const a of abertas) await chamarFn('mp-cancelar', { id: a.id, motivo: 'Conta apagada' });
  return abertas.length;
}
