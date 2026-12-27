/** Vendas pausadas até a data de abertura (config/vendas.abreEm): sem botões de pagar antes do dia, com botões no dia. */
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { SessaoCtxTeste } from '../../../app/sessao';
import { vendasPausadas, type EstadoVendas } from '../../../domain/assinaturas/regras';
import { DialogoProvider } from '../../../shared/ui/Dialogo';
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { Bloqueio, Planos } from '../Planos';
import { VendasCtxTeste, type CtxVendas, type PlanoPub } from '../Vendas';

/* eslint-disable @typescript-eslint/no-explicit-any */
const L: PlanoPub[] = [{ id: 'combo', nome: 'Combo', preco: 59.9, periodo: 'mensal', meses: 1, apps: ['prato', 'treino'], ativo: true }];
const estado = (extra: Partial<EstadoVendas> = {}, vendas = {}): EstadoVendas => ({ vendas: { bloquear: true, gateway: 'mercadopago', abreEm: '2027-01-03', ...vendas }, minhas: [], testeIni: null, admin: false, demo: false, ...extra });
function tela(E: EstadoVendas, hj: string, ui = <Planos L={L} app="prato" />) {
  const vd = { E, hj, carregarPlanos: async () => L, planoPub: async () => null, temAcesso: () => false, app: 'prato', fonte: { usuario: { uid: 'u' }, demo: false, admin: false, banco: null } } as unknown as CtxVendas;
  window.scrollTo = (() => {}) as any;
  return render(<ToastsProvider><SessaoCtxTeste.Provider value={{ estado: { modo: 'app', dados: {} } } as any}><VendasCtxTeste.Provider value={vd}><DialogoProvider>{ui}</DialogoProvider></VendasCtxTeste.Provider></SessaoCtxTeste.Provider></ToastsProvider>).container;
}
const pagar = (c: Element) => c.querySelectorAll('[data-act="assinar-mp"],[data-act="pagar-pix"]').length;

it('a regra vale até a véspera e ignora data vazia ou inválida', () => {
  expect(vendasPausadas(estado(), '2027-01-02')).toBe(true);
  expect(vendasPausadas(estado(), '2027-01-03')).toBe(false);
  expect(vendasPausadas(estado({}, { abreEm: '' }), '2027-01-02')).toBe(false);
  expect(vendasPausadas(estado({}, { abreEm: 'amanhã' }), '2027-01-02')).toBe(false);
});
it('antes do dia mostra os preços e a data, sem botões de pagar nem cupom', () => {
  const c = tela(estado(), '2027-01-02');
  expect(pagar(c)).toBe(0);
  expect(c.textContent).toContain('Assinaturas a partir de 3 de janeiro.');
  expect(c.textContent).toContain('R$ 59,90');
  expect(c.querySelector('#cupomCod')).toBeNull();
});
it('no dia os botões aparecem sozinhos', () => {
  const c = tela(estado(), '2027-01-03');
  expect(pagar(c)).toBe(2);
  expect(c.querySelector('#cupomCod')).toBeTruthy();
});
it('quem já tem um Pix ativo continua podendo renovar', () => {
  const c = tela(estado({ minhas: [{ id: 'x', tipo: 'pix', plano: 'combo', status: 'ativa', vencimento: '2027-01-10', gateway: 'mercadopago', apps: ['prato', 'treino'] }] }), '2027-01-02');
  expect(c.querySelector('[data-act="pagar-pix"]')?.textContent).toBe('Renovar com Pix');
});
it('a tela de bloqueio diz quando as assinaturas abrem', () => {
  expect(tela(estado(), '2027-01-02', <Bloqueio view="inicio" />).querySelector('h2')?.textContent).toBe('As assinaturas abrem em 3 de janeiro');
  expect(tela(estado(), '2027-01-03', <Bloqueio view="inicio" />).querySelector('h2')?.textContent).toBe('Assine para continuar');
});
it('os dados de quem vende só aparecem depois de preenchidos', () => {
  expect(tela(estado(), '2027-01-03').querySelector('[data-vendedor]')).toBeNull();
  expect(tela(estado({}, { vendedor: { nome: 'Nome de Exemplo', doc: 'CPF 000.000.000-00' } }), '2027-01-03').querySelector('[data-vendedor]')?.textContent).toContain('Nome de Exemplo · CPF 000.000.000-00');
});
