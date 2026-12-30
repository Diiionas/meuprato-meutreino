/** Campo de cupom de colaborador na tela de planos (dez/2026): o preço com desconto vem do servidor. */
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useState } from 'react';
const chamarFn = vi.fn();
vi.mock('../../../services/pagamentos/funcoes', () => ({ chamarFn: (...a: unknown[]) => chamarFn(...a) }));
vi.mock('../../../services/uso', () => ({ registrarEvento: vi.fn() }));
import { CampoCupom, type CupomAp } from '../Planos';

function Caixa() {
  const [c, setC] = useState<CupomAp | null>(null);
  return <><CampoCupom planos={['combo_mensal']} cupom={c} setCupom={setC} /><span data-testid="preco">{c ? c.precos.combo_mensal : '-'}</span></>;
}

describe('cupom de colaborador', () => {
  it('aplica o código (em maiúsculas), mostra o desconto e permite remover', async () => {
    chamarFn.mockResolvedValueOnce({ ok: true, codigo: 'ANA10', desconto: 10, precos: { combo_mensal: 53.91 } });
    render(<Caixa />);
    fireEvent.change(screen.getByLabelText('Tem um cupom?'), { target: { value: ' ana10 ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    await waitFor(() => expect(screen.getByTestId('preco').textContent).toBe('53.91'));
    expect(chamarFn).toHaveBeenCalledWith('cupom-validar', { cupom: 'ANA10', planos: ['combo_mensal'] });
    expect(screen.getByRole('status').textContent).toMatch(/Cupom aplicado.*ANA10: 10% de desconto no 1º período/);
    fireEvent.click(screen.getByRole('button', { name: 'Remover' }));
    expect(screen.getByTestId('preco').textContent).toBe('-');
  });
  it('mostra o motivo quando o servidor recusa', async () => {
    chamarFn.mockResolvedValueOnce({ ok: false, erro: 'O cupom vale só para a primeira compra.' });
    render(<Caixa />);
    fireEvent.change(screen.getByLabelText('Tem um cupom?'), { target: { value: 'ANA10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('O cupom vale só para a primeira compra.'));
    expect(screen.getByRole('alert').textContent).toContain('Cupom recusado');
    fireEvent.change(screen.getByLabelText('Tem um cupom?'), { target: { value: 'ANA1' } });
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('sem internet, não diz que o cupom foi recusado', async () => {
    chamarFn.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    render(<Caixa />);
    fireEvent.change(screen.getByLabelText('Tem um cupom?'), { target: { value: 'ANA10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Cupom não conferidoFalha na conexão.'));
    expect(screen.getByRole('alert').textContent).not.toContain('recusado');
  });
});
