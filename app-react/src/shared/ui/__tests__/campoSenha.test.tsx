import { fireEvent, render, screen } from '@testing-library/react';
import { CampoSenha } from '../CampoSenha';

describe('campo de senha com o olho', () => {
  it('mostra e esconde a senha digitada', () => {
    render(<label>Senha<CampoSenha id="s" defaultValue="segredo1" /></label>);
    const campo = document.getElementById('s') as HTMLInputElement;
    expect(campo.type).toBe('password');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(campo.type).toBe('text');
    expect(campo.value).toBe('segredo1');
    const b = screen.getByRole('button', { name: 'Esconder senha' });
    expect(b.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(b);
    expect(campo.type).toBe('password');
  });
});
