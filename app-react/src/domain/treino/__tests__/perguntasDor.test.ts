/** Cartões da tela Treino sobre a dor e o lado mais fraco: a mesma mudança na configuração, a mesma mensagem e o
 *  mesmo aviso que o clique no original produz, em vários estados. */
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { hoje, addD } from '../../../shared/lib/format';
import { respostaDor } from '../perguntasDor';
import type { CtxHist } from '../sessoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
let W: any, O: any;
beforeAll(async () => { W = carregarOriginal(); O = W.__O; await new Promise((r) => setTimeout(r, 400)); });
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const espera = () => new Promise((r) => setTimeout(r, 5));

describe('respostas da dor e do lado mais fraco', () => {
  it('igual ao clique no original', async () => {
    try {
      const HJ = hoje();
      const doresL = [
        undefined,
        [{ reg: 'joelho', lado: 'dir', int: 4, provoca: ['agach'], volta: [], voltaDesde: '' }],
        [{ reg: 'ombro', lado: 'esq', int: 3, provoca: ['empurrar', 'acima'], volta: ['empurrar'], voltaDesde: addD(HJ, -10) }, { reg: 'lombar', int: 2, provoca: [], volta: ['dobrar'], voltaDesde: addD(HJ, -3) }],
      ];
      const avalL = [[], [{ data: addD(HJ, -20), coxa: 55, coxa_o: 57.5, braco: 33, braco_o: 33, ladoMed: 'dir' }], [{ data: addD(HJ, -5), braco: 31, braco_o: 33.2, ladoMed: 'esq' }]];
      const sessL = [{}, { s1: { id: 's1', data: addD(HJ, -2), dia: 'A', itens: [] }, s2: { id: 's2', data: addD(HJ, -6), dia: 'B', itens: [] } }];
      const hist = [undefined, Array.from({ length: 30 }, (_, k) => ({ ref: addD(HJ, -k - 40), r: 'igual', em: addD(HJ, -k - 40) }))];
      const botoes: [string, Record<string, string>][] = [['dor-resp', { v: 'pior' }], ['dor-resp', { v: 'melhor' }], ['dor-resp', { v: 'igual' }],
        ['dor-volta', { i: '0', k: 'agach' }], ['dor-volta', { i: '1', k: 'puxar' }], ['dor-volta', { i: '5', k: 'x' }], ['dor-volta-nao', { i: '0' }], ['dor-volta-nao', { i: '1' }],
        ['dor-desvolta', { i: '0' }], ['dor-desvolta', { i: '1' }], ['dor-desvolta-nao', { i: '0' }], ['dor-desvolta-nao', { i: '1' }], ['assim-on', {}], ['assim-nao', {}]];
      let n = 0, aplicados = 0, salvos = 0;
      for (const dores of doresL) for (const avalT of avalL) for (const sess of sessL) for (const dorRespH of hist) for (const [a, ds] of botoes) {
        const cfg: any = { diasSem: [1, 3, 5], locais: ['academia'], criado: addD(HJ, -60) };
        if (dores) cfg.dores = clone(dores);
        if (dorRespH) cfg.dorRespH = clone(dorRespH);
        // original: clica num botão com os mesmos data-*; salvarCfg/dorAplicar/toast/render só registram
        let salvou = false, aplicouMsg: string | null = null, aviso: string | null = null;
        Object.assign(O.S, { cfg: clone(cfg), sess: clone(sess), avalT: clone(avalT), wiz: null });
        O.refs = { ...(O.refs || {}), cfg: 'REF_CFG' };
        O.put = async (ref: unknown) => { if (ref === 'REF_CFG') salvou = true; return true; };
        O.dorAplicar = async (m: string) => { aplicouMsg = m; };
        O.toast = (t: string) => { aviso = t; };
        O.render = () => {};
        const b = W.document.createElement('button');
        b.dataset.act = a; for (const [k, v] of Object.entries(ds)) b.dataset[k] = v;
        W.document.body.appendChild(b); b.click(); await espera(); b.remove();
        const depois = clone(O.S.cfg);
        // React
        const c = { cad: {}, cfg: clone(cfg), plano: null, hoje: HJ, sess: clone(sess), aero: {}, dias: {}, regT: {}, avalT: clone(avalT), integra: {}, dieta: null } as unknown as CtxHist;
        const r = respostaDor(c, a, ds);
        const caso = JSON.stringify({ a, ds, dores: !!dores, aval: avalT.length, sess: Object.keys(sess).length, h: !!dorRespH });
        if (aplicouMsg) {
          aplicados++;
          expect(r && 'aplicar' in r ? r.msg : null, caso).toBe(aplicouMsg);
          expect(clone({ ...cfg, ...(r as any).aplicar }), caso).toEqual(depois);
        } else if (salvou) {
          salvos++;
          expect(r && 'salvar' in r ? clone(r.salvar) : null, caso).toEqual(depois);
          expect((r as any).toast ?? null, caso).toBe(aviso);
        } else {
          expect(r, caso).toBeNull();
          expect(depois, caso).toEqual(clone(cfg));
        }
        n++;
      }
      expect(n).toBe(3 * 3 * 2 * 2 * 14);
      expect(aplicados).toBeGreaterThan(20); expect(salvos).toBeGreaterThan(50);
    } catch (e) { throw new Error(String((e as Error).message).slice(0, 3000)); }
  });
});
