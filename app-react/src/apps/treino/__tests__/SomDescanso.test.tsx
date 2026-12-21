/** Seção "Som do descanso" das Configurações. */
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ cfg: {} as Record<string, unknown>, salvos: [] as Record<string, unknown>[], chamadas: [] as string[] }));
vi.mock('../sessao', () => ({
  useSessaoTreino: () => ({ estado: { dados: { cfg: h.cfg } }, mudar: (p: { cfg: Record<string, unknown> }) => { h.cfg = p.cfg; }, salvarCfg: (c: Record<string, unknown>) => { h.salvos.push(c); return Promise.resolve(true); } }),
}));
vi.mock('../descanso', async (original) => ({
  ...(await original<typeof import('../descanso')>()),
  apito: () => h.chamadas.push('apito'), somMudou: (v: boolean) => h.chamadas.push('som ' + v), bloqMudou: (v: boolean) => h.chamadas.push('bloq ' + v),
}));
const { SomDescanso } = await import('../SomDescanso');

describe('som do descanso nas Configurações', () => {
  beforeEach(() => { h.cfg = { unid: 'kg' }; h.salvos = []; h.chamadas = []; });
  const botao = (name: string) => screen.getByRole('button', { name });

  it('escolher o volume salva sem perder o resto e toca um exemplo', () => {
    const { rerender } = render(<SomDescanso />);
    expect(botao('Normal')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(botao('Alto'));
    expect(h.salvos).toEqual([{ unid: 'kg', som: true, somVol: 'alto' }]);
    expect(h.chamadas).toEqual(['apito']);
    rerender(<SomDescanso />);
    expect(botao('Alto')).toHaveAttribute('aria-pressed', 'true');
  });
  it('desligado bloqueia a opção da tela bloqueada', () => {
    const { rerender } = render(<SomDescanso />);
    fireEvent.click(screen.getByRole('switch'));
    expect(h.cfg.somBloq).toBe(true);
    rerender(<SomDescanso />);
    fireEvent.click(botao('Desligado'));
    rerender(<SomDescanso />);
    expect(h.cfg.som).toBe(false);
    expect(screen.getByRole('switch')).toBeDisabled();
    expect(h.chamadas).toEqual(['bloq true', 'som false']);
  });
});
