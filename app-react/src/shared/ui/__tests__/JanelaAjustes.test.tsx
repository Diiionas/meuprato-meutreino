import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JanelaAjustes, type AcoesAjustes } from '../JanelaAjustes';

describe('janela de configurações', () => {
  beforeEach(() => {
    localStorage.clear();
    HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    HTMLDialogElement.prototype.close = function () { this.open = false; };
  });
  const montar = (onAcao = vi.fn()) => {
    const ref = createRef<AcoesAjustes>();
    render(<JanelaAjustes ref={ref} view="inicio" chaveTema="tema_prato" telas={[{ href: '#metas', nome: 'Metas', icone: 'metas' }]} seletorDados="#x" produto={null} onAcao={onAcao} />);
    act(() => ref.current!.abrir());
    return onAcao;
  };
  it('troca o tema na hora e guarda a escolha do aparelho', () => {
    montar();
    fireEvent.click(screen.getByRole('button', { name: 'Escuro' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('tema_prato')).toBe('dark');
    expect(screen.getByRole('button', { name: 'Escuro' }).getAttribute('aria-pressed')).toBe('true');
  });
  it('fecha e executa a ação escolhida', () => {
    const onAcao = montar();
    fireEvent.click(screen.getByRole('button', { name: 'Meu plano' }));
    expect(onAcao).toHaveBeenCalledWith('meu-plano');
    expect(document.querySelector('dialog')!.open).toBe(false);
  });
});
