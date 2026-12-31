/** Sugestões em Metas: linha curta, dispensar por 2 semanas e ponto na aba (o peso não conta para o ponto). */
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { SessaoCtxTeste } from '../../../app/sessao';
import type { Contexto } from '../../../domain/contexto';
import { iso } from '../../../shared/lib/format';
import { DialogoProvider } from '../../../shared/ui/Dialogo';
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { CAD_DEMO } from '../../demo/semente';
import { LinhasRevisao, temPonto } from '../Revisoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
const dia = (k: number) => iso(new Date(Date.now() - k * 864e5));
const dados = (treinos: string, diasPeso: number) => ({
  cad: { ...CAD_DEMO, treinos }, aj: {}, dias: {}, avals: [], plano: null, hist: [], livres: [], integra: {}, pront: {}, aeroT: [],
  reg: { [dia(diasPeso)]: { data: dia(diasPeso), peso: 86 } },
  sessT: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [String(i), { data: dia(Math.floor(i * 2.4)), min: 60 }])),
}) as any;
const ctx = (d: any) => ({ ...d, unid: 'kg', agora: Date.now() }) as Contexto;
const tela = (d: any) => {
  const no = () => <ToastsProvider><SessaoCtxTeste.Provider value={{ estado: { modo: 'app', dados: d }, mudar } as any}><DialogoProvider><LinhasRevisao /></DialogoProvider></SessaoCtxTeste.Provider></ToastsProvider>;
  const mudar = vi.fn();
  return { ...render(no()), no, mudar };
};
beforeEach(() => localStorage.clear());

it('mostra a sugestão em uma linha e dispensa por 2 semanas', () => {
  const d = dados('5', 1);
  expect(temPonto(ctx(d))).toBe(true);
  const { rerender, no, mudar } = tela(d);
  screen.getByText('Você treina 3x por semana; o perfil diz 5x.');
  fireEvent.click(screen.getByRole('button', { name: 'Dispensar por 2 semanas' }));
  expect(mudar).toHaveBeenCalled();
  rerender(no());
  expect(screen.queryByRole('list')).toBeNull();
  expect(temPonto(ctx(d))).toBe(false);
  localStorage.setItem('rev_ate', JSON.stringify({ atualizarTreinos: dia(1) }));
  expect(temPonto(ctx(d))).toBe(true);
});
it('peso antigo aparece em Metas, sem ponto na aba', () => {
  const d = dados('3', 20);
  tela(d);
  screen.getByRole('button', { name: 'Registrar' });
  expect(temPonto(ctx(d))).toBe(false);
});
it('sem nada a sugerir, não ocupa espaço', () => {
  expect(tela(dados('3', 1)).container.querySelector('.rev-linhas')).toBeNull();
});
