/** Pix em destaque: vem antes do cartão e é o botão principal; sem Pix, o cartão continua como principal. */
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { SessaoCtxTeste } from '../../../app/sessao';
import type { EstadoVendas } from '../../../domain/assinaturas/regras';
import { DialogoProvider } from '../../../shared/ui/Dialogo';
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { Planos } from '../Planos';
import { VendasCtxTeste, type CtxVendas } from '../Vendas';

/* eslint-disable @typescript-eslint/no-explicit-any */
const L = [{ id: 't', nome: 'MeuTreino', preco: 39.9, meses: 1, apps: ['treino'], ativo: true }] as any;
function botoes(pix?: boolean) {
  const E = { vendas: { gateway: 'mercadopago', pix }, minhas: [], testeIni: '2026-12-01', admin: false, demo: false } as unknown as EstadoVendas;
  const vd = { E, hj: '2026-12-31', carregarPlanos: async () => L, planoPub: async () => null, temAcesso: () => false, app: 'treino', fonte: { usuario: { uid: 'u' }, demo: false, admin: false, banco: null } } as unknown as CtxVendas;
  const { container } = render(<ToastsProvider><SessaoCtxTeste.Provider value={{ estado: { modo: 'app', dados: {} } } as any}><VendasCtxTeste.Provider value={vd}><DialogoProvider><Planos L={L} app="treino" /></DialogoProvider></VendasCtxTeste.Provider></SessaoCtxTeste.Provider></ToastsProvider>);
  return [...container.querySelectorAll<HTMLElement>('.pagbts button')].map((b) => [b.dataset.act, b.classList.contains('sec')]);
}
it('com Pix ligado, ele vem primeiro e em destaque', () => {
  expect(botoes()).toEqual([['pagar-pix', false], ['assinar-mp', true]]);
});
it('com Pix desligado, o cartão é o único e o principal', () => {
  expect(botoes(false)).toEqual([['assinar-mp', false]]);
});
