import { act, render, screen } from '@testing-library/react';
import { SemInternet } from '../SemInternet';
import { ToastsProvider } from '../Toasts';
import { acompanhar } from '../../../services/dados/sincronia';

const online = (v: boolean) => Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => v });

describe('aviso de internet e envio para a conta', () => {
  afterEach(() => online(true));
  it('sem internet: conta as alterações guardadas no aparelho; ao voltar e enviar, "Tudo salvo"', async () => {
    online(false);
    let ok!: () => void;
    render(<ToastsProvider><SemInternet /></ToastsProvider>);
    expect(screen.getByRole('status').textContent).toMatch(/O que você salvar fica guardado/);
    await act(async () => { void acompanhar(new Promise<void>((r) => { ok = r; })); });
    expect(screen.getByRole('status').textContent).toBe('Sem internet. 1 alteração está guardada neste aparelho e será enviada quando a conexão voltar.');
    await act(async () => { online(true); dispatchEvent(new Event('online')); });
    await act(async () => { ok(); await Promise.resolve(); });
    expect(await screen.findByText('Tudo salvo na sua conta.')).toBeInTheDocument();
  });
  it('com internet e envio rápido: nada aparece', async () => {
    vi.useFakeTimers();
    render(<ToastsProvider><SemInternet /></ToastsProvider>);
    let ok!: () => void;
    await act(async () => { void acompanhar(new Promise<void>((r) => { ok = r; })); });
    await act(async () => { vi.advanceTimersByTime(1000); ok(); await Promise.resolve(); });
    await act(async () => { vi.advanceTimersByTime(3000); });
    expect(screen.queryByText('Enviando alterações…')).toBeNull();
    expect(screen.queryByText('Tudo salvo na sua conta.')).toBeNull();
    vi.useRealTimers();
  });
});
