/** CPF obrigatório para pagar (dez/2026): sem CPF válido, o app pede antes de seguir para o Pix ou o cartão. */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { DialogoProvider } from '../../../shared/ui/Dialogo';
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { criarBancoMemoria } from '../../../services/dados/memoria';
import { VendasCtxTeste, type CtxVendas } from '../Vendas';
import { useGarantirCpf } from '../Cpf';

/* eslint-disable @typescript-eslint/no-explicit-any */
beforeAll(() => { const D = HTMLDialogElement.prototype as any; D.showModal ??= function (this: any) { this.open = true; }; D.close ??= function (this: any) { this.open = false; }; });

function montar(inicial: Record<string, any>, aoResultado: (ok: boolean) => void, demo = false) {
  const banco = criarBancoMemoria(inicial);
  const vd = { E: { vendas: null, minhas: [], testeIni: null, admin: false, demo }, hj: '2026-12-14', fonte: { usuario: { uid: 'u1', email: 'a@b.c' }, demo, admin: false, banco } } as unknown as CtxVendas;
  function Teste() { const g = useGarantirCpf(); useEffect(() => { void g().then(aoResultado); }, []); return null; } // eslint-disable-line react-hooks/exhaustive-deps
  render(<ToastsProvider><VendasCtxTeste.Provider value={vd}><DialogoProvider><Teste /></DialogoProvider></VendasCtxTeste.Provider></ToastsProvider>);
  return banco;
}

describe('CPF para pagar', () => {
  it('com CPF válido salvo: segue direto, sem perguntar', async () => {
    const r: boolean[] = [];
    montar({ 'privado/u1': { cpf: '52998224725' } }, (ok) => r.push(ok));
    await waitFor(() => expect(r).toEqual([true]));
    expect(screen.queryByText('Informe seu CPF para pagar')).toBeNull();
  });
  it('sem CPF: pede, recusa CPF inválido, salva o válido em privado/{uid} e segue', async () => {
    const r: boolean[] = [];
    const b = montar({}, (ok) => r.push(ok));
    expect(await screen.findByText('Informe seu CPF para pagar')).toBeInTheDocument();
    const inp = screen.getByLabelText('CPF') as HTMLInputElement;
    fireEvent.change(inp, { target: { value: '52998224700' } });
    await act(async () => { fireEvent.submit(inp.form!); });
    expect(screen.getByRole('alert').textContent).toBe('CPF inválido. Confira os números.');
    expect(r).toEqual([]);
    fireEvent.change(inp, { target: { value: '52998224725' } });
    expect(inp.value).toBe('529.982.247-25');
    await act(async () => { fireEvent.submit(inp.form!); });
    await waitFor(() => expect(r).toEqual([true]));
    expect((b.dump()['privado/u1'] as any).cpf).toBe('52998224725');
  });
  it('sem CPF e Cancelar: não segue para o pagamento', async () => {
    const r: boolean[] = [];
    montar({}, (ok) => r.push(ok));
    await screen.findByText('Informe seu CPF para pagar');
    await act(async () => { fireEvent.click(screen.getByText('Cancelar')); });
    await waitFor(() => expect(r).toEqual([false]));
  });
  it('demonstração: não pede CPF', async () => {
    const r: boolean[] = [];
    montar({}, (ok) => r.push(ok), true);
    await waitFor(() => expect(r).toEqual([true]));
  });
});
