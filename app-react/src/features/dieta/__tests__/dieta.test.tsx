import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useDobra } from '../../../shared/ui/Dobra';
import type { Plano } from '../../../domain/alimentos/tipos';
import { alergNoPlano } from '../TelaDieta';

const it0 = (a: string, f: string) => ({ a, f, q: '1', qtd: 1, kcal: 0, p: 0, c: 0, g: 0 });

describe('alergNoPlano', () => {
  it('lista cada alimento marcado uma vez, na ordem do plano', () => {
    const p = { refeicoes: [{ nome: 'A', itens: [it0('Ovo', 'ovo'), it0('Pão', 'pao')] }, { nome: 'B', itens: [it0('Ovo', 'ovo'), it0('Leite', 'leite')] }] } as unknown as Plano;
    expect(alergNoPlano(p, new Set(['ovo', 'leite']))).toEqual(['Ovo', 'Leite']);
    expect(alergNoPlano(p, new Set())).toEqual([]);
    expect(alergNoPlano(null, new Set(['ovo']))).toEqual([]);
  });
});

function Cartao({ ativo }: { ativo: boolean }) {
  const d = useDobra('Teste', ativo);
  return (
    <div {...d.card('card')} data-testid="c">
      <div className="chead" onClick={d.onClickTitulo}><h3>Teste</h3><button>Outro</button>{d.botao}</div>
      <p>conteúdo</p>
    </div>
  );
}

describe('useDobra', () => {
  it('abre e fecha pelo botão e pelo título, mas não por outros botões do título', () => {
    render(<Cartao ativo />);
    const c = screen.getByTestId('c');
    expect(c.hasAttribute('data-dobra')).toBe(true);
    expect(c.className).toBe('card');
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Teste' })));
    expect(c.className).toBe('card aberta');
    act(() => fireEvent.click(screen.getByText('Outro')));
    expect(c.className).toBe('card aberta');
    act(() => fireEvent.click(screen.getByText('Teste', { selector: 'h3' })));
    expect(c.className).toBe('card');
  });
  it('inativo: sem data-dobra e sem botão', () => {
    render(<Cartao ativo={false} />);
    const c = screen.getAllByTestId('c').at(-1)!;
    expect(c.hasAttribute('data-dobra')).toBe(false);
    expect(c.querySelector('.dobra-b')).toBeNull();
  });
});
