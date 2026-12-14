// @vitest-environment node
/** MeuTreino: concluir o treino (sessão gravada, resumo, recordes) e conquistas iguais ao original. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { addD, hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { conquistas, dlgResumoHtml, eventosPR, medalha, medalhasNovas, prUnicos, resumoTreino } from '../conquistas';
import { exsDoDia } from '../nota';
import { montarSessao, type TreinoAtivo } from '../telaTreino';
import type { CtxHist } from '../sessoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any, dlgResumoOrig: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
beforeAll(() => { O = carregarOriginal().__O; dlgResumoOrig = O.dlgResumo; });

// comparação com o app original: regras novas de dez/2026 desligadas (ver compat.ts)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('concluir e conquistas', () => {
  it('sessão, resumo, recordes e medalhas iguais ao original em 80 treinos', async () => {
    const r = rng(17);
    const DB = semearDemoTreino() as Record<string, any>;
    for (let i = 0; i < 80; i++) {
      const sess: any = Object.fromEntries(Object.entries(DB).filter(([k]) => k.includes('/sessoes/')).map(([k, v]) => [k.split('/').pop()!, clone(v)]));
      for (const s of Object.values(sess) as any[]) for (const it of s.itens) for (const z of it.ser) { if (r() < 0.2) z.kg = Number(z.kg) + Math.round(r() * 10); if (r() < 0.2) z.r = Math.floor(r() * 18); if (r() < 0.1) z.ok = false; }
      const aero: any = Object.fromEntries(Object.entries(DB).filter(([k]) => k.includes('/aerobio/')).map(([k, v]) => [k.split('/').pop()!, { id: k.split('/').pop(), ...clone(v), data: addD(hoje(), -Math.floor(r() * 20)), min: 30 + Math.floor(r() * 60) }]));
      const cfg: any = clone(DB['users/demo/treino/config']);
      if (r() < 0.5) cfg.medVistas = ['primeiro', 'treinos10'].filter(() => r() < 0.7);
      const plano: any = DB['users/demo/treino/plano'];
      const c: CtxHist = { cad: DB['users/demo'].cad, cfg, plano, hoje: hoje(), sess, aero, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
      const dia = plano.dias[i % plano.dias.length], local = 'academia', exs = exsDoDia(c, dia, local);
      const A: TreinoAtivo = { dia: dia.k, local, ini: Date.now() - (20 + i) * 6e4, data: hoje(), itens: dia.slots.map((sl: any, j: number) => (exs[j] && r() < 0.8 ? { ser: Array.from({ length: sl.s }, () => ({ kg: r() < 0.8 ? String(40 + Math.round(r() * 80)) : '', r: r() < 0.9 ? String(5 + Math.floor(r() * 10)) : '', rir: r() < 0.5 ? String(Math.floor(r() * 4)) : '', ok: r() < 0.8 })), dor: r() < 0.2 ? 3 : undefined } : null)) };
      const u = r() < 0.3 ? 'lb' : 'kg', rpe = ['Leve', 'Na medida', 'Difícil'][i % 3]!;
      Object.assign(O.S, clone({ cad: c.cad, cfg, plano, sess, aero, unid: u, ativo: A, sessOk: true, aeroOk: true, demo: true }));
      expect(conquistas(c)).toEqual(clone(O.conquistas()));
      expect(prUnicos(eventosPR(c))).toEqual(clone(O.prUnicos(O.eventosPR())));
      for (const m of conquistas(c).lista) expect(medalha(m, i % 2 === 0)).toBe(O.medalha(m, i % 2 === 0));
      const nv = medalhasNovas(c);
      O.checarMedalhas();
      if (nv) expect(nv.vistas).toEqual(clone(O.S.cfg.medVistas)); else expect(cfg.medVistas).toEqual(clone(O.S.cfg.medVistas));
      // concluir no original, com a gravação e as telas desligadas
      let resumo: any = null;
      O.refs = { sess: 'sessoes', dias: 'dias' };
      O.put = async () => true; O.fechar = () => {}; O.render = () => {}; O.evento = () => {};
      O.dlgResumo = (s: any, rr: any) => { resumo = { s, rr }; };
      const antes = clone(c);
      try { await O.concluirTreino(rpe); } catch (e: any) { throw new Error('original: ' + String(e && e.message)); }
      const meu = montarSessao(antes, A, rpe, resumo.s.fim);
      expect(meu).toEqual(clone(resumo.s));
      const rr = resumoTreino(antes, meu as any);
      expect(rr).toEqual(clone(resumo.rr));
      O.S.unid = u;
      let html = '';
      O.abrir = (h: string) => { html = h; };
      dlgResumoOrig(resumo.s, resumo.rr);
      expect(dlgResumoHtml(meu as any, rr, u as 'kg' | 'lb')).toBe(html);
    }
  });
});
