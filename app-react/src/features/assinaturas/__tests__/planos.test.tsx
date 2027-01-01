/** Os cartões e a lista de planos mostram o mesmo texto que o original, em várias situações. */
import { render } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { COMPAT } from '../../../domain/treino/compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo.mjs';
import { SessaoCtxTeste } from '../../../app/sessao';
import { diasDepois, temAcesso as temAcessoR, type Assinatura, type EstadoVendas } from '../../../domain/assinaturas/regras';
import { hoje } from '../../../shared/lib/format';
import { DialogoProvider } from '../../../shared/ui/Dialogo';
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { CardSeuPlano, Planos, useAcoes } from '../Planos';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal as carregarTreino } from '../../../../tools/oraculo-treino.mjs';
import { useEffect } from 'react';
import { waitFor } from '@testing-library/react';
import { VendasCtxTeste, type CtxVendas, type PlanoPub } from '../Vendas';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
beforeAll(() => { O = carregarOriginal().__O; const D = HTMLDialogElement.prototype as any; D.showModal ??= function (this: any) { this.open = true; }; D.close ??= function (this: any) { this.open = false; }; });
// texto mudado de propósito (01/01/2027): sem data fixa, que fica velha
const texto = (h: string) => { const d = document.createElement('div'); d.innerHTML = h.replaceAll('Assinatura disponível em breve.', 'As assinaturas não estão disponíveis agora. Tente de novo mais tarde.'); return norm(d); };
const norm = (el: Element) => {
  // nós só de espaço entre blocos (quebras de linha do template do original) não aparecem na tela
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const vazios: Node[] = []; while (w.nextNode()) if (!w.currentNode.textContent!.trim()) vazios.push(w.currentNode); vazios.forEach((n) => n.parentNode!.removeChild(n));
  el.querySelectorAll('button[disabled]').forEach((b) => b.setAttribute('data-off', '1')); return el.textContent!.replace(/\s+/g, ' ').trim() + ' |off:' + el.querySelectorAll('[data-off]').length + ' |bt:' + [...el.querySelectorAll('button')].map((b) => b.getAttribute('data-act')).join(','); };

function montar(E: EstadoVendas, ui: React.ReactNode, app: 'prato' | 'treino' = 'prato', L: PlanoPub[] = []) {
  const vd: CtxVendas = { E, hj: hoje(), carregarPlanos: async () => L, planoPub: async () => null, temAcesso: (ap = app) => temAcessoR(E, ap, hoje()), mudarAss: () => {}, incluirAss: () => {}, consultar: async () => {}, definirVendas: () => {}, app, fonte: { usuario: { uid: 'u1', email: 'a@b.c' }, demo: E.demo, admin: E.admin, banco: null } };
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

  it('MeuTreino: lista de planos, "Seu plano" e o recurso pago (exigir) com o texto do original do MeuTreino', async () => {
    const T = carregarTreino().__O;
    const hj = hoje();
    const L: PlanoPub[] = [{ id: 'p1', nome: 'Treino mensal', preco: 14.9, periodo: 'mensal', recursos: 'Treino completo', apps: ['treino'] }, { id: 'p2', nome: 'Combo anual', preco: 199, periodo: 'anual' }];
    const vendasL = [{ teste: true }, { gateway: 'mercadopago' }, { bloquear: true, diasTeste: 7 }, { teste: true, bloquear: true, promo: { plano: 'p1', preco: 9.9, meses: 3, validade: 5 } }];
    const assL: (Assinatura | null)[] = [null,
      { id: 'a1', plano: 'p1', planoNome: 'Treino mensal', status: 'ativa', vencimento: diasDepois(hj, 20), gateway: 'mercadopago', proximaCobranca: diasDepois(hj, 20), valor: 14.9, apps: ['treino'], periodo: 'mensal', criado: hj },
      { id: 'a2', plano: 'p2', planoNome: 'Combo anual', status: 'ativa', tipo: 'pix', vencimento: diasDepois(hj, 5), valor: 199, apps: ['prato'], periodo: 'anual', criado: hj }];
    let n = 0;
    for (const v of vendasL) for (const a of assL) for (const ti of [null, diasDepois(hj, -30)]) {
      const E: EstadoVendas = { vendas: v as any, minhas: a ? [a] : [], testeIni: ti, admin: false, demo: false };
      Object.assign(T.S, JSON.parse(JSON.stringify({ vendas: E.vendas, minhas: E.minhas, testeIni: E.testeIni, admin: false, demo: false })));
      const r1 = montar(E, <Planos L={L} app="treino" />, 'treino');
      expect(norm(r1.getByTestId('r')), JSON.stringify([v, a, ti])).toBe(texto(T.planosHtml(JSON.parse(JSON.stringify(L)), 'treino')));
      r1.unmount();
      const r2 = montar(E, <CardSeuPlano />, 'treino');
      expect(norm(r2.getByTestId('r')), 'seu plano ' + JSON.stringify([v, a, ti])).toBe(texto(T.meuPlanoHtml()));
      r2.unmount();
      // exigir: com acesso segue; sem acesso abre "Recurso do plano pago" com os planos do MeuTreino
      let ok: boolean | null = null;
      function Pede() { const ac = useAcoes(); useEffect(() => { ok = ac.exigir('Baixar a ficha em PDF', 'treino'); }, []); return null; }
      const r3 = montar(E, <Pede />, 'treino', L);
      await waitFor(() => expect(ok).not.toBe(null));
      expect(ok, 'acesso ' + JSON.stringify([v, a, ti])).toBe(!!T.temAcesso('treino'));
      if (!ok) {
        await waitFor(() => expect(document.querySelector('#dlgBody .dlgbtns')).toBeTruthy());
        const html = `<h3 id="dlgTit">Recurso do plano pago</h3><p><b>Baixar a ficha em PDF</b> faz parte dos planos pagos do MeuTreino.</p>${T.planosHtml(JSON.parse(JSON.stringify(L.filter((p) => !p.apps || !p.apps.length || p.apps.includes('treino')))), 'treino')}<div class="dlgbtns"><button class="btn sec" data-act="dlg-no">Fechar</button></div>`;
        expect(norm(document.querySelector('#dlgBody')!), 'recurso ' + JSON.stringify([v, a, ti])).toBe(texto(html));
        n++;
      }
      r3.unmount();
    }
    expect(n).toBeGreaterThan(3);
  });
});

// comparação com o original, que tinha 7 dias de teste grátis por padrão (desde dez/2026 o padrão é sem teste)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });
