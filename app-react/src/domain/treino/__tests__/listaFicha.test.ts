/** Ficha em lista (dez/2026): a linha compacta mantém a troca, a execução, o aquecimento e os avisos de segurança. */
import { describe, expect, it } from 'vitest';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { hoje } from '../../../shared/lib/format';
import { REG } from '../dados/regras';
import { dorExecHtml } from '../detalhes';
import { gerarPlano } from '../montagem';
import { exsDoDia, type DiaPlano } from '../nota';
import type { CtxHist } from '../sessoes';
import { treinoHtml } from '../telaTreino';

function montar(extra: Record<string, unknown> = {}) {
  const DB = semearDemoTreino() as Record<string, Record<string, unknown>>;
  const base = { cad: DB['users/demo']!.cad, cfg: { ...DB['users/demo/treino/config'], ...extra }, plano: null, hoje: hoje(), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null } as unknown as CtxHist;
  const c = { ...base, plano: gerarPlano(base) } as CtxHist;
  const r = treinoHtml(c, { u: 'kg' }), el = document.createElement('section');
  el.innerHTML = r.html;
  const dia = (c.plano!.dias as DiaPlano[]).find((d) => d.k === r.dia)!;
  return { c, dia, el, exs: exsDoDia(c, dia, r.local!) };
}

describe('ficha em lista', () => {
  it('uma linha por exercício, com nome, séries, troca e detalhes', () => {
    const { el, exs } = montar(), linhas = [...el.querySelectorAll('.exc.linha')];
    expect(linhas.length).toBe(exs.filter(Boolean).length);
    linhas.forEach((l, i) => {
      expect(l.querySelector('summary b')!.textContent).toContain(exs[i]!.n);
      expect(l.querySelector('summary .exl-m')!.textContent).toMatch(/\d+ × /);
      expect(l.querySelector(`:scope > [data-act=trocar][data-i="${i}"]`)).not.toBeNull();
      expect(l.querySelector('details .exvid')).not.toBeNull();
      expect(l.querySelector('details')!.textContent).toContain('Descanso: ');
    });
    expect(el.querySelector('.vhead a[href="#montar"]')).not.toBeNull();
  });
  it('orientação de dor fica fora dos detalhes, sempre visível', () => {
    const dores = Object.keys(REG).slice(0, 4).map((reg) => ({ reg, cond: '', provoca: [] }));
    const { c, dia, el, exs } = montar({ dores, lims: dores.map((d) => d.reg).join(' ') });
    let n = 0;
    el.querySelectorAll('.exc').forEach((l, i) => {
      const ex = exs[i];
      if (!ex) return;
      const h = dorExecHtml(c, ex, dia.slots[i]!);
      if (!h) return;
      n++;
      const t = document.createElement('div');
      t.innerHTML = h;
      const fora = l.cloneNode(true) as Element;
      fora.querySelector('details')!.remove();
      expect(fora.textContent).toContain(t.textContent!);
    });
    expect(n).toBeGreaterThan(0);
  });
});
