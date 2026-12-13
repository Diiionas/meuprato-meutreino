/** Planos que demoram a carregar: quando chegam, o foco vai para o primeiro botão (como o segundo abrir() do original),
 *  e não fica no próprio diálogo. */
import { render, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { describe, expect, it } from 'vitest';
import { SessaoCtxTeste } from '../../../app/sessao';
import { temAcesso as temAcessoR, type EstadoVendas } from '../../../domain/assinaturas/regras';
import { hoje } from '../../../shared/lib/format';
import { DialogoProvider } from '../../../shared/ui/Dialogo';
import { ToastsProvider } from '../../../shared/ui/Toasts';
import { useAcoes } from '../Planos';
import { VendasCtxTeste, type CtxVendas, type PlanoPub } from '../Vendas';

/* eslint-disable @typescript-eslint/no-explicit-any */
const D = HTMLDialogElement.prototype as any;
D.showModal ??= function (this: any) { this.open = true; };
D.close ??= function (this: any) { this.open = false; };

function Abre({ qual }: { qual: 'meu' | 'planos' }) {
  const ac = useAcoes();
  useEffect(() => { if (qual === 'meu') ac.abrirMeuPlano(); else ac.abrirPlanos(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
describe('foco depois de carregar os planos', () => {
  for (const app of ['prato', 'treino'] as const) for (const qual of ['meu', 'planos'] as const) {
    it(`${app}: ${qual}`, async () => {
      const E: EstadoVendas = { vendas: { teste: true } as any, minhas: [], testeIni: null, admin: false, demo: false };
      const L: PlanoPub[] = [];
      const vd: CtxVendas = { E, hj: hoje(), carregarPlanos: () => new Promise((r) => setTimeout(() => r(L), 100)), planoPub: async () => null, temAcesso: (ap = app) => temAcessoR(E, ap, hoje()), mudarAss: () => {}, incluirAss: () => {}, consultar: async () => {}, definirVendas: () => {}, app, fonte: { usuario: { uid: 'u1' }, demo: false, admin: false, banco: null } } as any;
      const sess = { estado: { modo: 'app', demo: false, usuario: { uid: 'u1', email: 'a@b.c', nome: 'A' }, dados: { admin: false } } } as any;
      const r = render(<ToastsProvider><SessaoCtxTeste.Provider value={sess}><VendasCtxTeste.Provider value={vd}><DialogoProvider><Abre qual={qual} /></DialogoProvider></VendasCtxTeste.Provider></SessaoCtxTeste.Provider></ToastsProvider>);
      // enquanto carrega, não há botão: o diálogo abre sem foco num botão
      await waitFor(() => expect((document.querySelector('dialog') as any).open).toBe(true));
      expect(document.querySelector('dialog button')).toBeNull();
      await waitFor(() => expect(document.querySelector('dialog .dlgbtns button')).toBeTruthy(), { timeout: 2000 });
      await waitFor(() => expect(document.activeElement?.textContent).toBe('Fechar'));
      r.unmount();
    });
  }
});
