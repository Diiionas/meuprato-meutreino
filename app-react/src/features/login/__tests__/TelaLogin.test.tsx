import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TelaLogin, type AcoesLogin } from '../TelaLogin';

const acoes = (o: Partial<AcoesLogin> = {}): AcoesLogin => ({
  entrar: vi.fn(async () => {}),
  criar: vi.fn(async () => {}),
  recuperarSenha: vi.fn(async () => {}),
  demonstracao: vi.fn(),
  ...o,
});

describe('TelaLogin', () => {
  it('valida e-mail e senha antes de enviar (mesmas mensagens do original)', async () => {
    const a = acoes();
    const { container } = render(<TelaLogin acoes={a} />);
    await userEvent.click(container.querySelector('#lBtn')!);
    expect(container.querySelector('#eEmail')!.textContent).toBe('Digite um e-mail válido.');
    expect(container.querySelector('#eSenha')!.textContent).toBe('A senha precisa ter pelo menos 6 caracteres.');
    expect(a.entrar).not.toHaveBeenCalled();
  });

  it('atalhos do topo (celular): Criar conta, demonstração e "Já tenho conta"', async () => {
    const a = acoes();
    const { container } = render(<TelaLogin acoes={a} />);
    const topo = container.querySelector('.lctas')!;
    await userEvent.click(topo.querySelector('.btn:not(.lclaro)')!);
    expect(container.querySelector('#lTit')!.textContent).toBe('Criar sua conta');
    await userEvent.click(topo.querySelector('.ljatem')!);
    expect(container.querySelector('#lTit')!.textContent).toBe('Entrar na sua conta');
    await userEvent.click(topo.querySelector('.lclaro')!);
    expect(a.demonstracao).toHaveBeenCalled();
  });
  it('alterna para criar conta: título, botão, nome e dica de senha', async () => {
    const { container } = render(<TelaLogin acoes={acoes()} />);
    await userEvent.click(container.querySelector('#segUp')!);
    expect(container.querySelector('#lTit')!.textContent).toBe('Criar sua conta');
    expect(container.querySelector('#lBtn')!.textContent).toBe('Criar conta');
    expect((container.querySelector('#lNomeL') as HTMLElement).hidden).toBe(false);
    expect((container.querySelector('#lSenhaH') as HTMLElement).hidden).toBe(false);
    expect((container.querySelector('#lEsq') as HTMLElement).hidden).toBe(true);
    expect(container.querySelector('#lSenha')!.getAttribute('autocomplete')).toBe('new-password');
  });

  it('mostra o erro do Firebase com a dica de recuperar a senha', async () => {
    const a = acoes({ entrar: vi.fn(async () => Promise.reject({ code: 'auth/invalid-credential' })) });
    const { container } = render(<TelaLogin acoes={a} />);
    await userEvent.type(container.querySelector('#lEmail')!, 'a@b.com');
    await userEvent.type(container.querySelector('#lSenha')!, '123456');
    await userEvent.click(container.querySelector('#lBtn')!);
    const msg = container.querySelector('#lMsg')!;
    expect(msg.textContent).toBe('E-mail e/ou senha incorretos. Confira e tente de novo. Se esqueceu a senha, use "Esqueci minha senha".');
    expect(msg.className).toContain('lerro');
    expect(container.querySelector('#lSenha')!.getAttribute('aria-invalid')).toBe('true');
    expect(container.querySelector('#lEmail')!.getAttribute('aria-invalid')).toBe('true');
  });

  it('esqueci a senha: pede o e-mail e confirma o envio', async () => {
    const a = acoes();
    const { container } = render(<TelaLogin acoes={a} />);
    await userEvent.click(container.querySelector('#lEsq')!);
    expect(container.querySelector('#eEmail')!.textContent).toBe('Digite seu e-mail acima e clique de novo.');
    await userEvent.type(container.querySelector('#lEmail')!, 'a@b.com');
    await userEvent.click(container.querySelector('#lEsq')!);
    expect(a.recuperarSenha).toHaveBeenCalledWith('a@b.com');
    expect(container.querySelector('#lMsg')!.textContent).toBe('Se o e-mail tiver conta, enviamos um link para criar uma nova senha.');
  });

  it('entra no modo demonstração', async () => {
    const a = acoes();
    render(<TelaLogin acoes={a} />);
    await userEvent.click(screen.getByRole('button', { name: 'Testar com um perfil de demonstração' }));
    expect(a.demonstracao).toHaveBeenCalled();
  });
});
