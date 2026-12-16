// @vitest-environment node
/** Equivalência com o original: avisos por perfil, classificação do IMC e prévia do ajuste manual. */
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../tools/oraculo.mjs';
import { PERFIS } from '../cadastro/questoes';
import { perf } from '../alimentos/restricoes';
import { metas } from '../metas/calculo';
import { ajPrevia, clsAdo } from '../metas/explicacao';
import { blocosPerfil } from '../metas/perfis';
import { n0, nf } from '../../shared/lib/format';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
beforeAll(() => { O = carregarOriginal().__O; });
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

describe('tela Metas igual ao original', () => {
  it('avisos por perfil e prévia do ajuste (400 cadastros)', () => {
    const r = rng(7);
    const pick = <T,>(L: readonly T[]) => L[Math.floor(r() * L.length)]!;
    for (let n = 0; n < 400; n++) {
      const cad: Record<string, string> = {
        idade: String(14 + Math.floor(r() * 70)), sexo: pick(['Masculino', 'Feminino']), altura: String(150 + Math.floor(r() * 45)), peso: String(40 + Math.floor(r() * 90)),
        objetivo: pick(['Emagrecimento', 'Hipertrofia', 'Manutenção', 'Recomposição corporal', 'Desempenho esportivo']), treinos: String(Math.floor(r() * 7)), fora: 'Pouco ativo', refeicoes: '4',
        perfis: PERFIS.filter(() => r() < 0.25).map((x) => x[1]).join('; '), restricoes: pick(['', 'Vegetariano', 'Sem lactose', 'Sem glúten']), bariTempo: pick(['', 'Mais de 1 ano', 'Menos de 1 ano']),
      };
      O.S.cad = JSON.parse(JSON.stringify(cad));
      O.S.reg = {}; O.S.avals = []; O.S.aj = {};
      const m = metas({ cad, aj: {}, reg: {}, avals: [] });
      const bo = O.blocosPerfil(m ? O.metas() : null);
      const bp = blocosPerfil(m, cad, perf(cad));
      expect(bp.a.map(([b, t]) => `<b>${b}</b> ${t}`)).toEqual(bo.a);
      expect(bp.refs).toEqual(bo.refs);
      if (!m) continue;
      expect(clsAdo(m.zimc)).toBe(O.clsAdo(m.zimc));
      for (const [fa, de, pr] of [[m.fator, m.def * 100, m.prot], ['1,4', '15', '120'], ['', '', ''], ['2', '-10', '200']] as const) {
        const html: string = O.ajPrevHtml(fa, de, pr);
        const p = ajPrevia(m, fa, de, pr);
        expect(html).toContain(`<b>${n0(p.meta)} kcal</b>`);
        expect(html).toContain(`ap-ritmo ${p.ok ? 'ok' : 'fora'}`);
        expect(html).toContain(`${nf(Math.abs((p.kg / m.peso) * 100), 2)}% do peso por semana`);
        expect(html).toContain(`<i style="left:${p.pos(p.perda)}%"></i>`);
      }
    }
  });
});
