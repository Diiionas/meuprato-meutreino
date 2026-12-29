/** Cardio junto ao treino: aparece no fim da ficha, cabe no tempo e respeita as travas de saúde. */
import { describe, expect, it } from 'vitest';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { cardioDoTreino } from '../cardioTreino';
import { gerarPlano } from '../montagem';
import type { DiaPlano } from '../nota';
import type { CtxHist } from '../sessoes';
import { treinoHtml, type TreinoAtivo } from '../telaTreino';

const HOJE = '2026-12-23', AGORA = Date.parse('2026-12-23T12:00:00Z');
const DB = semearDemoTreino() as Record<string, Record<string, unknown>>;
function ctx(cfg: Record<string, unknown> = {}, cad: Record<string, unknown> = {}, aero: Record<string, unknown> = {}): CtxHist {
  const b = { cad: { ...(DB['users/demo']!.cad as object), ...cad }, cfg: { ...DB['users/demo/treino/config'], dores: [], esp: [], ...cfg }, plano: null, hoje: HOJE, sess: {}, aero, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null } as unknown as CtxHist;
  return { ...b, plano: gerarPlano(b) } as CtxHist;
}
const dias = (c: CtxHist) => c.plano!.dias as DiaPlano[];
const tela = (c: CtxHist, extra: Partial<Parameters<typeof treinoHtml>[1]> = {}) => {
  const el = document.createElement('section');
  el.innerHTML = treinoHtml(c, { u: 'kg', cardioOff: 0, ...extra }).html;
  return el;
};
const OBJ = ['Emagrecimento', 'Recomposição corporal', 'Manutenção', 'Hipertrofia', 'Desempenho esportivo'];

describe('cardio junto ao treino', () => {
  it('as etapas somam o tempo prometido e nunca têm trecho forte, em todo objetivo, nível, local e cuidado', () => {
    let n = 0;
    for (const objetivo of OBJ) for (const nivel of ['Iniciante', 'Intermediário', 'Avançado']) for (const local of ['academia', 'casa', 'praca']) for (const esp of [[], ['g'], ['h']]) {
      const c = ctx({ nivel, esp, locais: [local] }, { objetivo, sexo: 'Feminino' });
      for (const d of dias(c)) for (let off = 0; off < 6; off++) {
        const x = cardioDoTreino(c, d, local, off, AGORA);
        if (!x) continue;
        n++;
        const rot = [objetivo, nivel, local, esp, d.k, x.id].join();
        expect(x.L.reduce((t, e) => t + e.min * e.rep, 0), rot).toBeCloseTo(x.min);
        expect(x.L.every((e) => e.min > 0 && (e.int === 'leve' || e.int === 'mod')), rot).toBe(true);
        if (d.fin) expect(x.min).toBe(d.fin.min);
        if (esp.includes('g')) expect(x.id).not.toBe('corrida');
      }
    }
    expect(n).toBeGreaterThan(500);
  });
  it('dia de pernas não tem corrida nem escada', () => {
    const c = ctx(), pernas = dias(c).filter((d) => d.slots.some((s) => ['ag', 'qd', 'un', 'gl', 'fl', 'ex'].includes(s.pd)));
    expect(pernas.length).toBeGreaterThan(0);
    for (const d of pernas) for (let off = 0; off < 8; off++) expect(['corrida', 'escada_erg']).not.toContain(cardioDoTreino(c, d, 'academia', off, AGORA)!.id);
  });
  it('sem liberação médica: só ritmo leve, até 20 min, com o aviso de parar', () => {
    const c = ctx({ parq: [true], parqLib: null });
    for (const d of dias(c)) {
      const x = cardioDoTreino(c, d, 'academia', 0, AGORA)!;
      expect(x.leve).toBe(true);
      expect(x.min).toBeLessThanOrEqual(20);
      expect(x.L.every((e) => e.int === 'leve')).toBe(true);
      expect(x.motivo).toContain('dor no peito');
    }
  });
  it('quem não quer cardio não recebe', () => {
    const c = ctx({ cardio: 'nao' });
    for (const d of dias(c)) expect(cardioDoTreino(c, d, 'academia', 0, AGORA)).toBeNull();
    expect(tela(c).querySelector('.cdt')).toBeNull();
  });
  it('é a última linha da ficha e substitui o antigo cartão "Final: cardio moderado"', () => {
    const c = ctx(), el = tela(c), L = el.querySelectorAll('.exl > *');
    expect(L[L.length - 1]!.classList.contains('cdt')).toBe(true);
    expect(el.textContent).not.toContain('de cardio moderado');
    expect(el.querySelector('.cdt [data-act="ae-reg"]')).toBeNull(); // registrar só com o treino em andamento
  });
  it('no treino em andamento dá para registrar; depois de registrado, aparece como feito', () => {
    const A = (c: CtxHist): TreinoAtivo => ({ dia: dias(c)[0]!.k, local: 'academia', ini: AGORA, data: HOJE, itens: [] });
    const c = ctx(), b = tela(c, { ativo: A(c) }).querySelector<HTMLElement>('.cdt [data-act="ae-reg"]')!;
    expect(Number(b.dataset.min)).toBeGreaterThan(0);
    const c2 = ctx({}, {}, { a1: { id: 'a1', data: HOJE, mod: 'bike', min: 20, pse: 5 } });
    expect(tela(c2, { ativo: A(c2) }).querySelector('.cdt.feito')!.textContent).toContain('20 min');
  });
});
