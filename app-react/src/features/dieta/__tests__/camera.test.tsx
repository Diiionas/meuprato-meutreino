import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CATALOGO_BASE } from '../../../domain/alimentos/catalogo';
import type { Restricoes } from '../../../domain/alimentos/restricoes';
import { AdicionarAlimento } from '../AdicionarAlimento';

const ler = vi.hoisted(() => vi.fn());
vi.mock('../leitorCodigo', () => ({ criarLeitor: async () => ler }));
vi.mock('../../../shared/ui/Dialogo', () => ({ useDialogo: () => ({ fechar: () => {} }) }));

const parou = vi.fn();
const camera = vi.fn();
const tela = () => render(<AdicionarAlimento F={CATALOGO_BASE} R={{ bloqueado: () => false } as unknown as Restricoes} nomeRef="" registro onAdicionar={() => {}} />);
const tocar = () => fireEvent.click(screen.getByRole('button', { name: /Ler com a câmera/ }));

beforeEach(() => {
  vi.clearAllMocks();
  ler.mockResolvedValue(null);
  camera.mockResolvedValue({ getTracks: () => [{ stop: parou }] });
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: camera } });
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ status: 1, product: { product_name: 'Biscoito', nutriments: { 'energy-kcal_100g': 450, proteins_100g: 7, carbohydrates_100g: 60, fat_100g: 20 } } }))));
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('sem o leitor do navegador (iPhone), abre a câmera, lê, busca o produto e desliga a câmera', async () => {
  ler.mockResolvedValueOnce(null).mockResolvedValueOnce('7891000100103');
  tela();
  tocar();
  expect(await screen.findByText('Biscoito', { selector: 'b' })).toBeTruthy();
  expect((screen.getByLabelText('Código de barras') as HTMLInputElement).value).toBe('7891000100103');
  expect(parou).toHaveBeenCalled();
  expect(document.querySelector('video')).toBeNull();
});

it('desliga a câmera ao fechar a janela, mesmo se a permissão vier depois', async () => {
  const a = tela();
  tocar();
  await waitFor(() => expect(document.querySelector('video')).toBeTruthy());
  a.unmount();
  expect(parou).toHaveBeenCalledTimes(1);

  let liberar!: (s: unknown) => void;
  camera.mockReturnValueOnce(new Promise((ok) => { liberar = ok; }));
  const b = tela();
  tocar();
  b.unmount();
  await act(async () => liberar({ getTracks: () => [{ stop: parou }] }));
  expect(parou).toHaveBeenCalledTimes(2);
});

it('explica quando a permissão foi negada', async () => {
  camera.mockRejectedValueOnce(Object.assign(new Error(), { name: 'NotAllowedError' }));
  tela();
  tocar();
  expect(await screen.findByText(/A câmera está bloqueada para este site/)).toBeTruthy();
});
