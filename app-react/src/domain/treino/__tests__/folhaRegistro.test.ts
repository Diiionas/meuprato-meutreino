/** Folha "O que você quer registrar?": mesma marcação do abrirRegistro do original em vários perfis. */
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { hoje } from '../../../shared/lib/format';
import { gerarPlano } from '../montagem';
import type { CtxHist } from '../sessoes';
import { folhaRegistroHtml } from '../folhaRegistro';

/* eslint-disable @typescript-eslint/no-explicit-any */
let W: any, O: any;
beforeAll(() => { W = carregarOriginal(); O = W.__O; });
describe('folha Registrar do MeuTreino', () => {
  it('igual ao original com e sem plano, treino em andamento, integração e kg/lb', () => {
    try {
      const DB = semearDemoTreino() as Record<string, any>;
      const cfg = DB['users/demo/treino/config'], cad = DB['users/demo'].cad;
      const base: CtxHist = { cad, cfg, plano: null, hoje: hoje(), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
      const plano = gerarPlano(base);
      let n = 0;
      for (const temPlano of [true, false]) for (const ativo of [null, 'B']) for (const nutri of [true, false]) for (const lb of [false, true]) {
        O.S.plano = temPlano ? JSON.parse(JSON.stringify(plano)) : null;
        O.S.cfg = JSON.parse(JSON.stringify(cfg)); O.S.cad = JSON.parse(JSON.stringify(cad));
        O.S.ativo = ativo ? { dia: ativo, local: 'academia', ini: 1, data: '2026-12-13', itens: [] } : null;
        O.S.integra = nutri ? {} : { nutricao: false }; O.S.sess = {}; O.S.aero = {}; O.S.dias = {}; O.S.regT = {};
        W.localStorage.setItem('unid_peso', lb ? 'lb' : 'kg'); O.S.unid = lb ? 'lb' : 'kg'; O.S.cfg.unid = lb ? 'lb' : 'kg';
        O.abrirRegistro();
        const orig = W.document.getElementById('rsSheet').innerHTML;
        O.fecharRegistro();
        const c = { cad: O.S.cad, cfg: O.S.cfg, plano: O.S.plano, hoje: O.hoje(), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: O.S.integra, dieta: null } as any;
        const dv = W.document.createElement("div"); dv.innerHTML = folhaRegistroHtml(c, ativo, O.U()); const meu = dv.innerHTML;
        if (meu !== orig) { let k = 0; while (meu[k] === orig[k]) k++; throw new Error(JSON.stringify({ temPlano, ativo, nutri, lb }) + "\nR: " + meu.slice(k - 100, k + 150) + "\nO: " + orig.slice(k - 100, k + 150)); }
        n++;
      }
      expect(n).toBe(16);
    } catch (e) { throw new Error(String((e as Error).message).slice(0, 3000)); }
  });
});
