/** Regras de 30/12/2026 nos estilos: calistenia só com o corpo, par extra e circuito variado no funcional, e bloqueios
 *  de saúde valendo também para os exercícios fixos do modelo. Não valem para treinos já salvos (bib < 3). */
import { describe, expect, it } from 'vitest';
import { EX, ISO } from '../dados/biblioteca';
import { limExcl, limLetras, regrasNovas } from '../escolha';
import { circuitoEx, gerarPlano, tempoDia, type PlanoGerado } from '../montagem';
import { exsDoDia, soCorpo } from '../nota';
import { fmtR } from '../progressao';
import type { CtxTreino } from '../tipos';

const NIVEIS = ['Iniciante', 'Intermediário', 'Avançado'];
const porNome = Object.fromEntries(Object.values(EX).map((x) => [x.n, x]));
const ctx = (cfg: Record<string, unknown>): CtxTreino => ({
  cad: { objetivo: 'Hipertrofia', idade: '35' }, plano: null, hoje: '2026-12-30',
  cfg: { locais: ['academia'], estilo: 'auto', diasSem: [1, 3, 5], duracao: 60, nivel: 'Intermediário', ...cfg },
}) as unknown as CtxTreino;
function monta(cfg: Record<string, unknown>) {
  const c = ctx(cfg), p = gerarPlano(c), cp = { ...c, plano: p } as unknown as CtxTreino;
  return { c: cp, p, loc: ((cfg.locais as string[]) || ['academia'])[0]! };
}
const treinos = ({ c, p, loc }: { c: CtxTreino; p: PlanoGerado; loc: string }) => p.dias.map((d) => d.slots.map((sl, i) => ({ sl, ex: exsDoDia(c, d, loc)[i] })));

describe('calistenia', () => {
  it('na academia não usa máquina, polia, barra com anilhas nem halter', () => {
    for (const nivel of NIVEIS) for (const n of [2, 3, 4]) {
      const m = monta({ estiloT: 'calis', nivel, diasSem: [1, 2, 3, 4].slice(0, n), foco: 'sup', mods: ['coletivos'] });
      for (const d of treinos(m)) for (const { sl, ex } of d) if (sl.t !== 'R') expect(ex && soCorpo(ex), `${nivel} ${ex?.id}`).toBe(true);
    }
  });
  it('iniciante com barra começa pela remada invertida e pela barra negativa; idoso não', () => {
    const ids = (x: ReturnType<typeof ctx>, p: PlanoGerado) => p.dias.flatMap((d) => exsDoDia({ ...x, plano: p } as unknown as CtxTreino, d, 'academia').map((e) => e?.id));
    const c = ctx({ estiloT: 'calis', nivel: 'Iniciante' }), i = { ...c, cad: { ...c.cad, idade: '70' } } as CtxTreino;
    expect(ids(c, gerarPlano(c))).toEqual(expect.arrayContaining(['remada_inv', 'barra_neg']));
    expect(ids(i, gerarPlano(i))).not.toContain('barra_neg');
  });
  it('pernas: mais repetições no intermediário e pistola ou shrimp no avançado', () => {
    const pernas = (nivel: string, extra = {}) => treinos(monta({ estiloT: 'calis', nivel, ...extra })).flat().filter(({ sl }) => ['un', 'ag'].includes(sl.pd) && !sl.pot);
    for (const { sl } of pernas('Intermediário')) expect(sl.lo).toBeGreaterThanOrEqual(10);
    expect(pernas('Avançado').every(({ ex }) => ['pistol', 'shrimp'].includes(ex!.id))).toBe(true);
    expect(pernas('Avançado', { lims: 'J' }).some(({ ex }) => ['pistol', 'shrimp'].includes(ex!.id))).toBe(false);
  });
});

describe('funcional', () => {
  it('cada treino de 60 min tem dois empurrar/puxar a mais que o par único e trabalho de glúteo ou posterior', () => {
    for (const nivel of NIVEIS) for (const dur of [45, 60]) {
      const { p } = monta({ estiloT: 'func', nivel, duracao: dur });
      for (const d of p.dias) expect(tempoDia(d)).toBeLessThanOrEqual(dur + 1);
      if (dur < 60) continue;
      for (const d of p.dias) {
        expect(d.slots.filter((x) => ['eh', 'ev', 'ph', 'pv'].includes(x.pd)).length, d.nome).toBeGreaterThanOrEqual(3);
        expect(d.slots.some((x) => x.pd === 'gl' || x.pd === 'fl'), d.nome).toBe(true);
      }
    }
  });
  it('circuito final muda de um dia para o outro e não tem salto para iniciantes', () => {
    const { c, loc } = monta({ estiloT: 'func', nivel: 'Iniciante' }), L = [0, 1, 2].map((i) => circuitoEx(c, loc, i));
    expect(new Set(L.map((x) => x.join())).size).toBe(3);
    for (const x of L.flat()) expect(porNome[x]!.lim.includes('X'), x).toBe(false);
  });
});

describe('bloqueios de saúde', () => {
  it('exercícios fixos do modelo e circuito final respeitam gestação, fragilidade e limitações', () => {
    for (const estiloT of ['func', 'cross', 'calis', 'hib', 'circ']) for (const nivel of NIVEIS) for (const loc of ['academia', 'viagem']) for (const extra of [{ esp: ['g'] }, { esp: ['fv'] }, { lims: 'J' }, { lims: 'L' }, { lims: 'P' }]) {
      const m = monta({ estiloT, nivel, locais: [loc], mods: ['coletivos'], ...extra }), fora = [...limExcl(m.c, true), ...(estiloT === 'cross' ? '' : limLetras(m.c))];
      for (const d of treinos(m)) for (const { sl, ex } of d) if (sl.t !== 'R') {
        expect(ex, `${estiloT} ${sl.pd} vazio`).toBeTruthy();
        expect(fora.some((ch) => (sl.pot || sl.skill || 'SXF'.includes(ch)) && ex!.lim.includes(ch)), `${estiloT} ${nivel} ${loc} ${JSON.stringify(extra)} ${ex!.id}`).toBe(false);
      }
      if (estiloT === 'func') for (const i of [0, 1, 2]) for (const n of circuitoEx(m.c, loc, i)) expect(fora.some((ch) => porNome[n]!.lim.includes(ch)), n).toBe(false);
    }
  });
  it('treino já salvo perde o salto do espaço de potência quando a pessoa passa a ter um bloqueio, e só isso', () => {
    const m = monta({ estiloT: 'func' }), salvo = { ...m.p, bib: 2 }, antes = { ...m.c, plano: salvo } as unknown as CtxTreino,
      depois = { ...antes, cfg: { ...antes.cfg, esp: ['g'] } } as unknown as CtxTreino, d = salvo.dias[0]!;
    expect(exsDoDia(antes, d, 'academia')[0]!.lim).toContain('X');
    expect(exsDoDia(depois, d, 'academia')[0]!.lim).not.toContain('X');
  });
});

describe('textos e escolhas do local', () => {
  it('carregamento que vira prancha aparece em segundos; exercício com repetições não fica em metros', () => {
    const sl = { pd: 'co', t: 'A', s: 3, lo: 10, hi: 12, d: 60, seg: '30–40 m' };
    expect(fmtR(EX.fazendeiro!, sl)).toBe('30–40 m');
    expect(fmtR(EX.prancha!, sl)).toBe('20–40 s');
    expect(fmtR(EX.dead_bug!, sl)).toBe('10–12');
    expect(fmtR(EX.hollow!, { ...sl, seg: undefined })).toBe('20–40 s');
  });
  it('cardio na academia é em aparelho ou no lugar, nunca corrida na rua', () => {
    for (const estiloT of ['circ', 'hib']) for (const nivel of NIVEIS) for (const d of treinos(monta({ estiloT, nivel, diasSem: [1, 2, 3, 4, 5] }))) for (const { sl, ex } of d)
      if (sl.pd === 'ca') expect(['corrida', 'trilha', 'tiros', 'natacao', 'hidroginastica', 'ciclismo_rua']).not.toContain(ex!.id);
  });
  it('sem peso, o levantamento do Cross não pede 3 a 5 repetições', () => {
    for (const nivel of NIVEIS) for (const d of treinos(monta({ estiloT: 'cross', nivel, locais: ['viagem'] }))) for (const { sl, ex } of d)
      if (['ag', 'un', 'qd', 'eh', 'ph'].includes(sl.pd) && ex && !ex.eq && ex.lv <= 2 && !ISO.has(ex.id) && !sl.pot) expect(sl.lo, ex.id).toBeGreaterThanOrEqual(10);
  });
  it('barra e mergulho negativos ficam em poucas repetições em qualquer estilo', () => {
    for (const estiloT of ['func', 'calis', 'hib', 'trad']) for (const nivel of NIVEIS) for (const d of treinos(monta({ estiloT, nivel }))) for (const { sl, ex } of d)
      if (['barra_neg', 'mergulho_neg'].includes(ex?.id ?? '')) expect(sl.hi, `${estiloT} ${nivel}`).toBeLessThanOrEqual(6);
  });
  it('planos salvos antes (bib 2) seguem as regras antigas', () => {
    const m = monta({ estiloT: 'calis' });
    expect(m.p.bib).toBe(3);
    expect(regrasNovas({ ...m.c, plano: { ...m.p, bib: 2 } } as unknown as CtxTreino)).toBe(false);
  });
});
