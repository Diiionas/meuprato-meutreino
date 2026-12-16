import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TelaLogin, type AcoesLogin } from '../TelaLogin';

const base = (): AcoesLogin => ({ entrar: vi.fn(), criar: vi.fn(), recuperarSenha: vi.fn(), demonstracao: vi.fn() });

describe('Continuar com Google na tela de entrar', () => {
  it('só aparece quando o app oferece', () => {
    render(<TelaLogin acoes={base()} />);
    expect(screen.queryByRole('button', { name: /Continuar com Google/ })).toBeNull();
  });
  it('chama o Google e não mostra erro quando a pessoa fecha a janela', async () => {
    const entrarGoogle = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { code: 'auth/popup-closed-by-user' }));
    render(<TelaLogin acoes={{ ...base(), entrarGoogle }} app="treino" />);
    fireEvent.click(screen.getByRole('button', { name: /Continuar com Google/ }));
    await waitFor(() => expect(entrarGoogle).toHaveBeenCalled());
    expect(document.getElementById('lMsg')?.textContent).toBe('');
  });
  it('explica quando o navegador bloqueia a janela', async () => {
    const entrarGoogle = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { code: 'auth/popup-blocked' }));
    render(<TelaLogin acoes={{ ...base(), entrarGoogle }} />);
    fireEvent.click(screen.getByRole('button', { name: /Continuar com Google/ }));
    await waitFor(() => expect(document.getElementById('lMsg')?.textContent).toMatch(/bloqueou a janela do Google/));
  });
});
