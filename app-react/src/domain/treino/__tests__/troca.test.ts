// @vitest-environment node
/** Troca de exercício: mais parecidos primeiro e faixa de repetições só quando precisa (01/01/2027). */
import { describe, expect, it } from 'vitest';
import { EX } from '../dados/biblioteca';
import { dlgTrocar, swLista } from '../dialogosExercicio';
import { pdfHtml } from '../fichaPdf';
import { gerarPlano } from '../montagem';
import type { DiaPlano, Espaco } from '../nota';
import type { CtxHist } from '../sessoes';
import { treinoHtml } from '../telaTreino';
import { diaNoLocal, espacoEx, faixaTroca, trocarNoEspaco } from '../troca';

const ctx = (nivel = 'Intermediário', cfg: object = {}, idade = 30): CtxHist => {
  const b = { cad: { objetivo: 'Hipertrofia', idade, sexo: 'm' }, cfg: { criado: '2026-12-01', nivel, diasSem: [1, 3, 5], locais: ['academia', 'casa'], casaEq: 'h', duracao: 60, ...cfg }, plano: null, hoje: '2027-01-01', sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null } as unknown as CtxHist;
  return { ...b, plano: gerarPlano(b) as never };
};
const sl = (pd: string, lo: number, hi: number, m: Partial<Espaco> = {}): Espaco => ({ pd, t: 'P', s: 3, d: 90, lo, hi, ...m });
const dia = (...slots: Espaco[]): DiaPlano => ({ k: 'A', nome: 'Teste', slots });
const fixo = (id: string, lo = 8, hi = 10) => sl(EX[id]!.pd, lo, hi, { esc: { academia: id } });
const ordem = (c: CtxHist, d: DiaPlano) => dlgTrocar(c, d, 0, 'academia').SW;

describe('ordem das opções', () => {
  it('o atual vem primeiro e, logo depois, o mesmo movimento', () => {
    const c = ctx();
    for (const [id, re] of [['supino_b', /^supino/], ['puxada', /^(puxada|remada_alta|barra_maq)/], ['leg_press', /^(leg_press|hack|agacha)/], ['encolhimento_h', /^encolhimento/], ['cadeira_flex', /flex/]] as const) {
      const L = ordem(c, dia(fixo(id))).L.map((x) => x.id);
      expect(L[0]).toBe(id);
      for (const x of L.slice(1, 6)) expect(x, id).toMatch(re);
    }
    expect(ordem(c, dia(fixo('rosca_martelo'))).L.slice(1, 5).map((x) => x.id).join()).toMatch(/martelo/);
    /* músculos opostos na mesma lista */
    expect(ordem(c, dia(fixo('abdutora'))).L.slice(0, 7).some((x) => x.id.startsWith('adutora'))).toBe(false);
  });
  it('nada some da lista; o que já está no treino desce e aparece marcado', () => {
    const c = ctx(), so = ordem(c, dia(fixo('supino_b'))), d = dia(fixo('supino_b'), fixo('supino_h')), t = dlgTrocar(c, d, 0, 'academia');
    expect(new Set(t.SW.L.map((x) => x.id))).toEqual(new Set(so.L.map((x) => x.id)));
    expect(t.SW.L.findIndex((x) => x.id === 'supino_h')).toBeGreaterThan(t.SW.perto!);
    expect(t.html).toContain('já está neste treino');
    expect(t.html).toContain('Mais parecidos');
    expect(swLista(c, { ...t.SW, q: 'crucifixo' })).not.toContain('Mais parecidos');
  });
  it('o que pede cuidado pela limitação fica no fim, com aviso', () => {
    const c = ctx('Intermediário', { lims: 'O' }), S = ordem(c, dia(fixo('supino_maq'))), i = S.L.findIndex((x) => x.lim.includes('O'));
    expect(i).toBeGreaterThan(S.perto!);
    expect(S.L.slice(i).every((x) => x.lim.includes('O'))).toBe(true);
  });
});

describe('faixa de repetições', () => {
  const f = (c: CtxHist, lo: number, hi: number, id: string, m?: Partial<Espaco>) => faixaTroca(c, sl('eh', lo, hi, m), EX[id]!);
  it('troca por exercício do mesmo tipo mantém a faixa', () => {
    for (const c of ['Iniciante', 'Intermediário', 'Avançado'].map((n) => ctx(n))) for (const [lo, hi] of [[3, 5], [6, 8], [8, 10], [10, 12]] as const)
      for (const id of ['supino_h', 'supino_maq', 'leg_press', 'remada_b', 'puxada']) expect(f(c, lo, hi, id)).toBeNull();
  });
  it('isolado sobe só quando a faixa era pesada', () => {
    const c = ctx('Avançado');
    expect(f(c, 6, 8, 'crucifixo_h')).toEqual([10, 12]);
    expect(f(c, 8, 10, 'crucifixo_h')).toBeNull();
    expect(f(c, 6, 8, 'supino_fechado')).toBeNull();
  });
  it('peso do corpo: fácil sobe, difícil demais para o nível desce', () => {
    expect(f(ctx('Avançado'), 6, 8, 'flexao')).toEqual([12, 20]);
    expect(f(ctx('Intermediário'), 8, 10, 'agacha_livre')).toEqual([10, 15]);
    expect(f(ctx('Iniciante'), 10, 12, 'barra')).toEqual([4, 8]);
    expect(f(ctx('Intermediário'), 8, 10, 'barra_neg')).toEqual([4, 6]);
  });
  it('explosivo usa poucas repetições; tempo, circuito, reforço e potência ficam como estão', () => {
    const c = ctx();
    expect(f(c, 8, 10, 'power_clean')).toEqual([4, 6]);
    expect(f(c, 8, 10, 'prancha')).toBeNull();
    for (const m of [{ cb: 0 }, { t: 'R' }, { pot: 1 }, { seg: '40 m' }]) expect(f(c, 3, 5, 'crucifixo_h', m)).toBeNull();
  });
  it('menor de 18 nunca recebe isolado com menos de 8 repetições', () => {
    const c = ctx('Avançado', {}, 15);
    for (const x of Object.values(EX)) { const r = faixaTroca(c, sl(x.pd, 3, 5), x); if (r && x.pd === 'bi') expect(r[0]).toBeGreaterThanOrEqual(8); }
  });
});

describe('troca guardada', () => {
  it('vale só no local da troca, chega à tela e ao PDF, e voltar devolve a faixa', () => {
    const c = ctx('Avançado'), D = (c.plano!.dias as DiaPlano[])[0]!, i = D.slots.findIndex((x) => x.pd === 'eh');
    Object.assign(D.slots[i]!, { lo: 6, hi: 8, esc: { academia: 'supino_b', casa: 'supino_chao_h' } });
    expect(diaNoLocal(c, D, 'academia')).toBe(D); // sem troca, o mesmo objeto
    expect(trocarNoEspaco(c, D.slots[i]!, EX.crucifixo_h!, 'academia', EX.supino_b)).toEqual({ de: '6–8', para: '10–12' });
    expect(D.slots[i]).toMatchObject({ lo: 6, hi: 8 });
    expect(diaNoLocal(c, D, 'academia').slots[i]).toMatchObject({ lo: 10, hi: 12 });
    expect(diaNoLocal(c, D, 'casa')).toBe(D);
    const linha = (h: string) => h.slice(h.indexOf(EX.crucifixo_h!.n)).slice(0, 400);
    expect(linha(treinoHtml(c, { dia: D.k, local: 'academia', u: 'kg', ativo: null } as never).html)).toContain('10–12');
    expect(linha(pdfHtml(c, 'academia', '', ''))).toContain('10–12');
    expect(trocarNoEspaco(c, D.slots[i]!, EX.supino_b!, 'academia', EX.crucifixo_h)).toEqual({ de: '10–12', para: '6–8' });
    expect(trocarNoEspaco(c, D.slots[i]!, EX.supino_h!, 'academia', EX.supino_b)).toBeNull();
    /* se o app puser outro exercício no lugar, a faixa da troca não vale */
    expect(espacoEx(c, D.slots[i]!, EX.crucifixo_h, 'academia')).toBe(D.slots[i]);
  });
});
