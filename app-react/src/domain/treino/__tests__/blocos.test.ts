// @vitest-environment node
/** MeuTreino: blocos de texto da tela Treino iguais ao original. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { addD, hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { REG } from '../dados/regras';
import { assimSugHtml, bannerRd, barraMontar, calHtml, dorRespHtml, dorVoltaHtml, subAbas, vhead, wodHtml } from '../blocos';
import type { CtxHist } from '../sessoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
beforeAll(() => { O = carregarOriginal().__O; });

describe('blocos da tela Treino', () => {
  it('cabeçalhos', () => {
    for (const v of ['treino', 'aerobio', 'exercicios', 'alongamentos', 'inicio', 'montar']) {
      expect(subAbas(v)).toBe(O.subAbas(v));
      expect(vhead(v, 'Título', r0(v))).toBe(O.vhead(v, 'Título', r0(v)));
    }
    function r0(v: string) { return v === 'treino' ? 'sub' : ''; }
  });
  it('blocos em 300 perfis', () => {
    const r = rng(5);
    const DB = semearDemoTreino() as Record<string, any>;
    const sess0 = Object.fromEntries(Object.entries(DB).filter(([k]) => k.includes('/sessoes/')).map(([k, v]) => [k.split('/').pop()!, clone(v)]));
    for (let i = 0; i < 300; i++) {
      const cfg: any = clone(DB['users/demo/treino/config']);
      cfg.nivel = ['Iniciante', 'Intermediário', 'Avançado'][Math.floor(r() * 3)];
      if (r() < 0.4) cfg.rdAj = { data: hoje(), ok: r() < 0.8, tipo: ['folga', 'reduzido', 'recup'][Math.floor(r() * 3)] };
      if (r() < 0.6) cfg.dores = Object.keys(REG).filter(() => r() < 0.3).map((reg) => ({ reg, lado: ['esq', 'dir', ''][Math.floor(r() * 3)], provoca: REG[reg]!.mov.map((m) => m[0]).filter(() => r() < 0.5), volta: r() < 0.3 ? [REG[reg]!.mov[0]![0]] : [], voltaDesde: r() < 0.4 ? addD(hoje(), -Math.floor(r() * 30)) : undefined, criado: addD(hoje(), -Math.floor(r() * 40)) }));
      if (r() < 0.3) cfg.dorRespH = [{ r: 'pior', em: addD(hoje(), -Math.floor(r() * 20)) }];
      if (r() < 0.2) cfg.dorResp = { ref: Object.values(sess0).map((s: any) => s.data).sort().pop() };
      if (r() < 0.3) cfg.assim = { tipo: 'forca', reg: ['pernas', 'bracos'][Math.floor(r() * 2)] };
      const sess: any = clone(sess0);
      const ultima = Object.keys(sess).sort().pop()!;
      if (r() < 0.5) sess[ultima].data = addD(hoje(), -Math.floor(r() * 4));
      if (r() < 0.4) for (const s of Object.values(sess) as any[]) if (r() < 0.5) s.wod = { fmt: ['AMRAP', 'EMOM', 'Por tempo'][Math.floor(r() * 3)], min: [12, 15][Math.floor(r() * 2)], v: Math.floor(r() * 600) };
      const avalT = r() < 0.5 ? [{ data: addD(hoje(), -3), coxa: 50 + r() * 6, coxa_o: 55, ladoMed: 'dir' }] : [];
      const plano: any = clone(DB['users/demo/treino/plano']);
      if (r() < 0.5) plano.criado = addD(hoje(), -Math.floor(r() * 120));
      const c: CtxHist = { cad: DB['users/demo'].cad, cfg: { ...cfg, estiloT: ['trad', 'cross', 'hib'][Math.floor(r() * 3)] }, plano, hoje: hoje(), sess, aero: {}, dias: {}, regT: {}, avalT, integra: {}, dieta: null };
      Object.assign(O.S, clone({ cad: c.cad, cfg: c.cfg, plano, sess, avalT, ativo: null }));
      expect(bannerRd(c)).toBe(O.bannerRd());
      expect(barraMontar(c)).toBe(O.barraMontar());
      expect(calHtml(c)).toBe(O.calHtml());
      // o original guarda as dores do S.cfg: usa as mesmas
      c.cfg.dores = O.S.cfg.dores;
      expect(dorRespHtml(c, false)).toBe(O.dorRespHtml());
      expect(dorVoltaHtml(c, false)).toBe(O.dorVoltaHtml());
      expect(assimSugHtml(c, false)).toBe(O.assimSugHtml());
      for (const fmt of ['AMRAP', 'EMOM', 'Por tempo']) for (const loc of ['academia', 'casa', 'viagem']) {
        const w = { fmt, min: [8, 12, 15, 20][Math.floor(r() * 4)]!, rot: Math.floor(r() * 5) };
        expect(wodHtml(c, w, loc, false)).toBe(O.wodHtml(clone(w), loc, 'A'));
      }
    }
  });
});

// comparação com o original (desde dez/2026 o "Registrar" saiu das sub-abas e foi para o centro da barra de baixo)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });
