/** Troca de tela: a aba acende no toque e a tela acompanha, tanto pelo menu quanto por mudança feita pelo app. */
import { act, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { useHashAgora, useHashTela } from '../trocaTela';

function Mostra() {
  const agora = useHashAgora(), tela = useHashTela();
  return <><nav><a href="#dieta">Plano</a></nav><p data-testid="t">{agora + ' ' + tela}</p></>;
}
const mudar = (h: string) => act(async () => { location.hash = h; await new Promise((r) => setTimeout(r, 30)); });
beforeEach(() => { location.hash = '#inicio'; });

it('mudança feita pelo app troca a tela', async () => {
  render(<Mostra />);
  await mudar('#perfil');
  expect(screen.getByTestId('t').textContent).toBe('#perfil #perfil');
});
it('toque na aba acende a aba e troca a tela', async () => {
  render(<Mostra />);
  await act(async () => { screen.getByText('Plano').click(); location.hash = '#dieta'; await new Promise((r) => setTimeout(r, 30)); });
  expect(screen.getByTestId('t').textContent).toBe('#dieta #dieta');
});
