/** Aviso de exercício em branco ao concluir o treino. */
import { describe, expect, it } from 'vitest';
import { hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { EX } from '../dados/biblioteca';
import { dlgEmBrancoHtml, exerciciosEmBranco, pedeCarga } from '../exerciciosEmBranco';
import { exsDoDia, type DiaPlano } from '../nota';
import type { CtxHist } from '../sessoes';
import type { TreinoAtivo } from '../telaTreino';

/* eslint-disable @typescript-eslint/no-explicit-any */
const DB = semearDemoTreino() as Record<string, any>;
const c = { cad: DB['users/demo'].cad, cfg: DB['users/demo/treino/config'], plano: DB['users/demo/treino/plano'], hoje: hoje(), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null } as unknown as CtxHist;
const dia = (c.plano!.dias as DiaPlano[])[0]!, exs = exsDoDia(c, dia, 'academia');
const treino = (): TreinoAtivo => ({ dia: dia.k, local: 'academia', ini: 0, data: hoje(), itens: exs.map(() => ({ ser: [{ kg: '20', r: '10', ok: true }] })) });
const comCarga = exs.findIndex((e) => !!e && pedeCarga(e));

describe('exercícios em branco', () => {
  it('tudo registrado: não avisa, mesmo faltando séries', () => {
    expect(exerciciosEmBranco(c, treino())).toEqual([]);
  });
  it('avisa os exercícios sem nenhuma série, na ordem da ficha', () => {
    const A = treino();
    A.itens[1] = null; A.itens.length = 3;
    const l = exerciciosEmBranco(c, A);
    expect(l.map((x) => x.i)).toEqual([1, ...exs.map((_, i) => i).filter((i) => i >= 3 && !!exs[i])]);
    expect(l[0]).toMatchObject({ nome: exs[1]!.n, motivo: 'Nenhuma série feita' });
  });
  it('avisa quando os números foram digitados e a série não foi marcada', () => {
    const A = treino();
    A.itens[0]!.ser!.push({ kg: '22', r: '8' });
    expect(exerciciosEmBranco(c, A)).toMatchObject([{ i: 0, motivo: 'Preenchido, mas falta marcar como feito' }]);
  });
  it('campos apagados contam como em branco', () => {
    const A = treino();
    A.itens[0] = { ser: [{ kg: '', r: '' }] };
    expect(exerciciosEmBranco(c, A)).toMatchObject([{ i: 0, motivo: 'Nenhuma série feita' }]);
  });
  it('avisa carga em branco, mas aceita zero', () => {
    const A = treino();
    A.itens[comCarga] = { ser: [{ kg: '', r: '10', ok: true }] };
    expect(exerciciosEmBranco(c, A)).toMatchObject([{ i: comCarga, motivo: 'Sem a carga anotada' }]);
    A.itens[comCarga] = { ser: [{ kg: '0', r: '10', ok: true }] };
    expect(exerciciosEmBranco(c, A)).toEqual([]);
  });
  it('só pede carga onde ela existe', () => {
    for (const id of ['supino_b', 'supino_h', 'leg_press']) expect(pedeCarga(EX[id]!), id).toBe(true);
    expect(pedeCarga(EX.hiper!)).toBe(false);
    for (const e of Object.values(EX).filter((x) => !x.eq || x.eq.includes('e'))) expect(pedeCarga(e), e.id).toBe(false);
  });
  it('a janela lista os nomes e dá as duas saídas', () => {
    const h = dlgEmBrancoHtml([{ i: 0, nome: 'A <b>', motivo: 'Nenhuma série feita' }]);
    expect(h).toContain('A &lt;b&gt;');
    expect(h).toContain('data-act="branco-voltar"');
    expect(h).toContain('data-act="branco-seguir"');
  });
});
