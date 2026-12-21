import { act, render } from '@testing-library/react';
import { useRef } from 'react';
import { tituloPagina, useNavegacao } from '../navegacao';

function Moldura({ view }: { view: string }) {
  const main = useRef<HTMLElement>(null);
  useNavegacao(view, main, 'MeuPrato', { inicio: 'Hoje', dieta: 'Plano' });
  return (
    <>
      <a className="skip" href="#main">Pular para o conteúdo</a>
      <main id="main" ref={main} tabIndex={-1}>conteúdo</main>
      <nav className="bottom"><a href="#inicio">Hoje</a><a href="#dieta">Plano</a></nav>
    </>
  );
}

describe('navegação entre as telas', () => {
  beforeEach(() => { window.scrollTo = vi.fn() as unknown as typeof window.scrollTo; });

  it('monta o título da aba do navegador', () => {
    expect(tituloPagina('Plano', 'MeuPrato')).toBe('Plano · MeuPrato');
    expect(tituloPagina('', 'MeuTreino')).toBe('MeuTreino');
  });

  it('muda o título a cada tela e leva o foco ao conteúdo', () => {
    const { rerender, container } = render(<Moldura view="inicio" />);
    expect(document.title).toBe('Hoje · MeuPrato');
    rerender(<Moldura view="dieta" />);
    expect(document.title).toBe('Plano · MeuPrato');
    expect(document.activeElement).toBe(container.querySelector('main'));
  });

  it('tocar na aba que já está aberta leva ao topo, sem trocar de tela', () => {
    const { container } = render(<Moldura view="dieta" />);
    const aba = container.querySelector('a[href="#dieta"]') as HTMLAnchorElement;
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    act(() => { aba.dispatchEvent(ev); });
    expect(ev.defaultPrevented).toBe(true);
    expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });

  it('a outra aba continua navegando normalmente', () => {
    const { container } = render(<Moldura view="dieta" />);
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    act(() => { (container.querySelector('a[href="#inicio"]') as HTMLAnchorElement).dispatchEvent(ev); });
    expect(ev.defaultPrevented).toBe(false);
  });

  it('pula para o conteúdo sem alterar a rota do app', () => {
    const { container, getByRole } = render(<Moldura view="dieta" />);
    const link = getByRole('link', { name: 'Pular para o conteúdo' });
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    act(() => { link.dispatchEvent(ev); });
    expect(ev.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(container.querySelector('main'));
    expect(document.title).toBe('Plano · MeuPrato');
  });
});
