/** Os cartões e a lista de planos mostram o mesmo texto que o original, em várias situações. */
import { render } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo.mjs';
import { SessaoCtxTeste } from '../../../app/sessao';
import { diasDepois, type Assinatura, type EstadoVendas } from '../../../domain/assinaturas/regras';
import { hoje } from '../../../shared/lib/format';
import { DialogoProvider } from '../../../shared/ui/Dialogo';
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { CardSeuPlano, Planos } from '../Planos';
import { VendasCtxTeste, type CtxVendas, type PlanoPub } from '../Vendas';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
beforeAll(() => { O = carregarOriginal().__O; });
const texto = (h: string) => { const d = document.createElement('div'); d.innerHTML = h; return norm(d); };
const norm = (el: Element) => {
  // nós só de espaço entre blocos (quebras de linha do template do original) não aparecem na tela
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const vazios: Node[] = []; while (w.nextNode()) if (!w.currentNode.textContent!.trim()) vazios.push(w.currentNode); vazios.forEach((n) => n.parentNode!.removeChild(n));
  el.querySelectorAll('button[disabled]').forEach((b) => b.setAttribute('data-off', '1')); return el.textContent!.replace(/\s+/g, ' ').trim() + ' |off:' + el.querySelectorAll('[data-off]').length + ' |bt:' + [...el.querySelectorAll('button')].map((b) => b.getAttribute('data-act')).join(','); };

function montar(E: EstadoVendas, ui: React.ReactNode) {
  const vd: CtxVendas = { E, hj: hoje(), carregarPlanos: async () => [], planoPub: async () => null, temAcesso: () => true, mudarAss: () => {}, incluirAss: () => {}, consultar: async () => {}, definirVendas: () => {} };
  const sess = { estado: { modo: 'app', demo: E.demo, usuario: { uid: 'u1', email: 'a@b.c', nome: 'A' }, dados: { admin: E.admin } } } as any;
  return render(<ToastsProvider><SessaoCtxTeste.Provider value={sess}><VendasCtxTeste.Provider value={vd}><DialogoProvider><div data-testid="r">{ui}</div></DialogoProvider></VendasCtxTeste.Provider></SessaoCtxTeste.Provider></ToastsProvider>);
}

describe('assinaturas: mesmo texto do original', () => {
  it('lista de planos e cartão "Seu plano"', () => {
    const hj = hoje();
    const L: PlanoPub[] = [{ id: 'p1', nome: 'Mensal', preco: 19.9, periodo: 'mensal', recursos: 'Tudo liberado', apps: ['prato'] }, { id: 'p2', nome: 'Anual', preco: 159, periodo: 'anual' }];
    const casos: Partial<EstadoVendas>[] = [];
    const vendasL = [{ teste: true }, { gateway: 'mercadopago' }, { gateway: 'mercadopago', pix: false }, { bloquear: true, diasTeste: 7 }, {}, { teste: true, promo: { plano: 'p1', preco: 9.9, meses: 3, validade: 5 } }, { gateway: 'mercadopago', bloquear: true, promo: { plano: 'p2', preco: 99, meses: 1 } }];
    const assL: (Assinatura | null)[] = [null,
      { id: 'a1', plano: 'p1', planoNome: 'Mensal', status: 'ativa', vencimento: diasDepois(hj, 20), gateway: 'mercadopago', proximaCobranca: diasDepois(hj, 20), valor: 19.9, apps: ['prato'], periodo: 'mensal', criado: hj },
      { id: 'a2', plano: 'p1', planoNome: 'Mensal', status: 'pendente', tipo: 'pix', gateway: 'mercadopago', valor: 19.9, apps: ['prato', 'treino'], periodo: 'mensal', criado: hj, pixExpira: new Date(Date.now() + 36e5).toISOString() },
      { id: 'a3', plano: 'p2', planoNome: 'Anual', status: 'ativa', tipo: 'pix', vencimento: diasDepois(hj, 5), valor: 159, apps: ['prato'], periodo: 'anual', criado: hj },
      { id: 'a4', plano: 'p1', planoNome: 'Mensal', status: 'cancelada', vencimento: diasDepois(hj, 3), gateway: 'mercadopago', apps: ['prato'], criado: hj },
      { id: 'a5', plano: 'p1', planoNome: 'Mensal', status: 'recusado', gateway: 'mercadopago', apps: ['prato'], criado: hj, promo: true, promoAte: diasDepois(hj, 60) },
      { id: 'a6', plano: 'p1', planoNome: 'Mensal', status: 'ativa', simulada: true, gateway: 'simulado', valor: 0, vencimento: diasDepois(hj, 2), apps: ['prato'], criado: hj },
      { id: 'a7', plano: 'p1', planoNome: 'Mensal', status: 'pausada', gateway: 'mercadopago', vencimento: diasDepois(hj, 9), apps: ['prato'], criado: hj }];
    for (const v of vendasL) for (const a of assL) for (const admin of [false, true]) for (const ti of [null, diasDepois(hj, -3), diasDepois(hj, -30)]) casos.push({ vendas: v as any, minhas: a ? [a] : [], admin, testeIni: ti });
    for (const c of casos) {
      const E: EstadoVendas = { vendas: c.vendas!, minhas: c.minhas!, testeIni: c.testeIni!, admin: c.admin!, demo: false };
      Object.assign(O.S, JSON.parse(JSON.stringify({ vendas: E.vendas, minhas: E.minhas, testeIni: E.testeIni, admin: E.admin, demo: false })));
      const r1 = montar(E, <Planos L={L} app="prato" />);
      expect(norm(r1.getByTestId('r')), JSON.stringify(c)).toBe(texto(O.planosHtml(JSON.parse(JSON.stringify(L)), 'prato')));
      r1.unmount();
      const r2 = montar(E, <CardSeuPlano />);
      expect(norm(r2.getByTestId('r')), JSON.stringify(c)).toBe(texto(O.meuPlanoHtml()));
      r2.unmount();
    }
  });
});
