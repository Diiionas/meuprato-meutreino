import { render, screen } from '@testing-library/react';
import { jaEntrou, marcarEntrou, parte, telaEmParte } from '../Partes';

describe('carregamento em partes', () => {
  it('lembra se o aparelho já entrou na conta', () => {
    marcarEntrou(true);
    expect(jaEntrou()).toBe(true);
    marcarEntrou(false);
    expect(jaEntrou()).toBe(false);
  });

  it('usa um download só e tenta de novo depois de uma falha', async () => {
    let n = 0;
    const f = parte(() => { n++; return n === 1 ? Promise.reject(new Error('sem internet')) : Promise.resolve(n); });
    await expect(f()).rejects.toThrow('sem internet');
    expect(await f()).toBe(2);
    expect(await f()).toBe(2);
    expect(n).toBe(2);
  });

  it('mostra a tela quando a parte chega', async () => {
    const T = telaEmParte(() => Promise.resolve(({ nome }: { nome: string }) => <p>Olá, {nome}</p>));
    render(<T nome="Ana" />);
    expect(await screen.findByText('Olá, Ana')).toBeInTheDocument();
  });

  it('sem internet: aviso com "Tentar de novo" em vez do esqueleto sem fim', async () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const T = telaEmParte(() => Promise.reject(new Error('sem internet')));
    render(<T />);
    expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    erro.mockRestore();
  });
});
