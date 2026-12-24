/** Abertura rápida: a cópia do aparelho aparece antes de o servidor responder, e o servidor corrige em seguida. */
import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

type D = Record<string, unknown> | null;
const f = vi.hoisted(() => ({ local: {} as Record<string, unknown>, servidor: {} as Record<string, unknown>, soltar: [] as (() => void)[], falhar: false, avisar: (_: unknown) => {} }));
vi.mock('../../../features/conta/autenticacao', () => ({ autenticacao: { observar: (cb: (u: unknown) => void) => { f.avisar = cb; cb({ uid: 'u1', email: 'a@b.c', nome: 'A' }); return () => {}; } } }));
vi.mock('../../../services/firebase/cliente', () => ({ clienteFirebase: () => ({ db: {}, auth: {} }) }));
vi.mock('../../../services/uso', () => ({ configurarUso: () => {}, registrarConta: async () => {}, registrarEvento: async () => {} }));
vi.mock('../../../services/dados/firestore', () => ({ criarBancoFirestore: () => ({
  lerLocal: async (c: string) => (f.local[c] as D) ?? null,
  ler: (c: string) => new Promise((ok, erro) => f.soltar.push(() => (f.falhar ? erro(new Error('sem internet')) : ok((f.servidor[c] as D) ?? null)))),
  gravar: async () => {}, observar: () => () => {}, observarDoc: () => () => {}, listar: async () => [], apagar: async () => {}, adicionar: async () => 'x',
}) }));
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { SessaoTreinoProvider, useSessaoTreino } from '../sessao';

function Mostra() {
  const { estado: e } = useSessaoTreino();
  return <p data-testid="e">{e.modo + ':' + String((e.dados.cad as Record<string, unknown>).nome ?? '-')}</p>;
}
const ver = () => screen.getByTestId('e').textContent;
const abrir = () => render(<ToastsProvider><SessaoTreinoProvider><Mostra /></SessaoTreinoProvider></ToastsProvider>);
const responder = () => act(async () => { for (let i = 0; i < 5; i++) { f.soltar.splice(0).forEach((s) => s()); await new Promise((r) => setTimeout(r, 5)); } });
const conta = (nome: string) => ({ 'users/u1': { consent: { v: 1 }, cad: { nome } }, 'users/u1/treino/config': { dias: 3 }, 'users/u1/treino/plano': { dias: [] } });
beforeEach(() => { f.local = {}; f.servidor = {}; f.soltar = []; f.falhar = false; });

it('com cópia no aparelho, a tela abre antes do servidor e depois mostra o dado novo', async () => {
  f.local = conta('antigo'); f.servidor = conta('novo');
  abrir();
  await waitFor(() => expect(ver()).toBe('app:antigo'), { timeout: 20000 });
  expect(f.soltar.length).toBeGreaterThan(0); // o servidor ainda não respondeu
  await responder();
  await waitFor(() => expect(ver()).toBe('app:novo'));
});
it('sem cópia no aparelho, espera o servidor como antes', async () => {
  f.servidor = conta('novo');
  abrir();
  await act(async () => { await new Promise((r) => setTimeout(r, 60)); });
  expect(ver()).toBe('carregando:-');
  await responder();
  await waitFor(() => expect(ver()).toBe('app:novo'));
});
it('se o servidor falhar, continua com a cópia do aparelho', async () => {
  f.local = conta('antigo'); f.falhar = true;
  abrir();
  await waitFor(() => expect(ver()).toBe('app:antigo'));
  await responder();
  expect(ver()).toBe('app:antigo');
});
it('se a pessoa sair enquanto carrega, a resposta atrasada não reabre a conta', async () => {
  f.local = conta('antigo'); f.servidor = conta('novo');
  abrir();
  await waitFor(() => expect(ver()).toBe('app:antigo'));
  await act(async () => { f.avisar(null); });
  await responder();
  expect(ver()).toBe('fora:-');
});
