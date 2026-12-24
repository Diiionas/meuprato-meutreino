/** Tela de bloqueio: abre no topo, marca a página como travada, leva ao Perfil e some no Perfil e com plano ativo. */
import { render } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { SessaoCtxTeste } from '../../../app/sessao';
import { diasDepois, temAcesso as regra, type EstadoVendas } from '../../../domain/assinaturas/regras';
import { hoje } from '../../../shared/lib/format';
import { DialogoProvider } from '../../../shared/ui/Dialogo';
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { Bloqueio } from '../Planos';
import { VendasCtxTeste, type CtxVendas } from '../Vendas';

/* eslint-disable @typescript-eslint/no-explicit-any */
function ui(view: string, pago = false) {
  const hj = hoje();
  const E: EstadoVendas = { vendas: { bloquear: true, gateway: 'mercadopago' }, minhas: pago ? [{ id: 'a', status: 'ativa', vencimento: diasDepois(hj, 9), gateway: 'mercadopago', apps: ['treino'] }] : [], testeIni: hj, admin: false, demo: false };
  const vd = { E, hj, carregarPlanos: async () => [], planoPub: async () => null, temAcesso: (ap = 'treino') => regra(E, ap as 'treino', hj), app: 'treino', fonte: { usuario: { uid: 'u' }, demo: false, admin: false, banco: null } } as unknown as CtxVendas;
  return <ToastsProvider><SessaoCtxTeste.Provider value={{ estado: { modo: 'app', dados: {} } } as any}><VendasCtxTeste.Provider value={vd}><DialogoProvider><Bloqueio view={view} /></DialogoProvider></VendasCtxTeste.Provider></SessaoCtxTeste.Provider></ToastsProvider>;
}
const rolar = vi.fn();
beforeEach(() => { rolar.mockClear(); window.scrollTo = rolar as any; document.body.className = ''; });

it('sem plano: trava, volta ao topo a cada tela e tem o caminho do Perfil', () => {
  const r = render(ui('treino'));
  expect(document.body.classList.contains('travado')).toBe(true);
  expect(rolar).toHaveBeenCalledWith(0, 0);
  expect(document.querySelector('#bloqOv a[href="#perfil"]')).toBeTruthy();
  rolar.mockClear();
  r.rerender(ui('exercicios'));
  expect(rolar).toHaveBeenCalledWith(0, 0);
  r.rerender(ui('perfil'));
  expect(document.body.classList.contains('travado')).toBe(false);
  expect(document.querySelector('#bloqOv')).toBeNull();
});
it('ao sair da conta a página deixa de ficar travada', () => {
  render(ui('treino')).unmount();
  expect(document.body.classList.contains('travado')).toBe(false);
});
it('com plano ativo não bloqueia', () => {
  render(ui('treino', true));
  expect(document.querySelector('#bloqOv')).toBeNull();
  expect(rolar).not.toHaveBeenCalled();
});
