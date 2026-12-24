import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Banco } from '../../dados/banco';

const chamar = vi.hoisted(() => vi.fn());
vi.mock('../funcoes', () => ({ chamarFn: chamar }));
import { cancelarCobrancas } from '../cancelarCobrancas';

const banco = (L: Record<string, unknown>[]) => ({ listar: async () => L.map((data, i) => ({ id: 'a' + i, data })) }) as unknown as Banco;
beforeEach(() => { chamar.mockReset(); chamar.mockResolvedValue({ ok: true }); });

describe('apagar a conta para a cobrança do cartão', () => {
  it('cancela só as assinaturas de cartão que ainda podem cobrar', async () => {
    const mp = { gateway: 'mercadopago', mpId: 'x' };
    const n = await cancelarCobrancas(banco([{ ...mp, status: 'ativa' }, { ...mp, status: 'cancelada' }, { gateway: 'mercadopago', tipo: 'pix', status: 'ativa' }, { gateway: 'simulado', status: 'ativa' }, { ...mp, status: 'recusado' }]), 'u');
    expect(n).toBe(2);
    expect(chamar.mock.calls.map((c) => [c[0], c[1].id])).toEqual([['mp-cancelar', 'a0'], ['mp-cancelar', 'a4']]);
  });
  it('se o cancelamento falhar, o erro sobe (a conta não é apagada)', async () => {
    chamar.mockRejectedValue(new Error('fora do ar'));
    await expect(cancelarCobrancas(banco([{ gateway: 'mercadopago', mpId: 'x', status: 'ativa' }]), 'u')).rejects.toThrow('fora do ar');
  });
});
