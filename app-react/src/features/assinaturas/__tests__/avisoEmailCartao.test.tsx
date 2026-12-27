/** Cartão (dez/2026): antes de ir ao Mercado Pago, o app avisa para usar o mesmo e-mail da conta e sugere o Pix. */
import { readFileSync } from 'node:fs';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { DialogoProvider } from '../../../shared/ui/Dialogo';
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { criarBancoMemoria } from '../../../services/dados/memoria';
import { VendasCtxTeste, type CtxVendas } from '../Vendas';
import { useAcoes } from '../Planos';

/* eslint-disable @typescript-eslint/no-explicit-any */
beforeAll(() => { const D = HTMLDialogElement.prototype as any; D.showModal ??= function (this: any) { this.open = true; }; D.close ??= function (this: any) { this.open = false; }; });

function montar(pix: boolean) {
  const banco = criarBancoMemoria({ 'privado/u1': { cpf: '52998224725' } });
  const vd = {
    E: { vendas: { gateway: 'mercadopago', pix }, minhas: [], testeIni: null, admin: false, demo: false }, hj: '2026-12-26', app: 'prato',
    planoPub: () => Promise.resolve({ id: 'm1', nome: 'MeuPrato', preco: 39.9, meses: 1 }),
    fonte: { usuario: { uid: 'u1', email: 'a@b.c' }, demo: false, admin: false, banco },
  } as unknown as CtxVendas;
  function Teste() { const a = useAcoes(); return <button onClick={() => void a.assinarMP('m1', false)}>assinar</button>; }
  render(<ToastsProvider><VendasCtxTeste.Provider value={vd}><DialogoProvider><Teste /></DialogoProvider></VendasCtxTeste.Provider></ToastsProvider>);
}

describe('aviso do e-mail no cartão', () => {
  it.each([[true, '; nesse caso, prefira o Pix.'], [false, ' pode ser recusado.']])('Pix ligado = %s', async (pix, fim) => {
    montar(pix);
    await act(async () => { fireEvent.click(screen.getByText('assinar')); });
    await screen.findByText('Ir para o pagamento?');
    const nota = screen.getByText(/mesmo e-mail desta conta \(a@b\.c\)/);
    expect(nota.textContent!.endsWith(fim)).toBe(true);
    expect(nota.textContent!.includes('Pix')).toBe(pix);
  });
});

it.each(['public', 'public-treino'])('aviso em inglês (%s)', (pasta) => {
  localStorage.setItem('idioma', 'pt-BR');
  for (const a of ['core.js', 'i18n-ux.js']) new Function(readFileSync(`${pasta}/i18n/${a}`, 'utf8'))();
  document.body.innerHTML = '<p>No Mercado Pago, entre com o mesmo e-mail desta conta (a@b.c). Com outro e-mail, o pagamento no cartão pode ser recusado; nesse caso, prefira o Pix.</p>';
  (window as any).I18N.set('en');
  expect(document.querySelector('p')!.textContent).toBe('In Mercado Pago, sign in with the same email as this account (a@b.c). With a different email, the card payment may be declined; in that case, choose Pix.');
  (window as any).I18N.set('pt-BR');
});
