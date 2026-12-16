// @vitest-environment node
/** Equivalência com o original: lembretes e arquivo .ics. */
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../tools/oraculo.mjs';
import { gerarICS, itensLembrete } from '../conta/lembretes';
import { CATALOGO_BASE } from '../alimentos/catalogo';
import { criarRestricoes } from '../alimentos/restricoes';
import { metas } from '../metas/calculo';
import { gerarPlano } from '../plano/gerar';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
beforeAll(() => { O = carregarOriginal().__O; });
const semHora = (s: string) => s.replace(/\d{8}T\d{6}Z/g, 'ST').replace(/DTSTART:\d{8}T/g, 'DTSTART:D');

describe('lembretes iguais ao original', () => {
  it('itens e .ics', () => {
    const cad = { idade: '30', sexo: 'Feminino', altura: '165', peso: '70', objetivo: 'Emagrecimento', treinos: '3', fora: 'Pouco ativo', refeicoes: '5' };
    const m = metas({ cad, aj: {}, reg: {}, avals: [] })!;
    const plano = gerarPlano({ F: CATALOGO_BASE, R: criarRestricoes(cad, CATALOGO_BASE), cad, metas: m });
    plano.refeicoes[1]!.hora = '';
    plano.refeicoes[0]!.nome = 'Café; da manhã, com vírgula\\ e barra longa demais para caber numa linha só do arquivo ics';
    O.S.plano = JSON.parse(JSON.stringify(plano));
    const I = itensLembrete(plano);
    expect(I).toEqual(O.itensLembrete());
    expect(semHora(gerarICS(I, 'MeuPrato', 'prato'))).toBe(semHora(O.gerarICS(O.itensLembrete(), 'MeuPrato')));
    O.S.plano = null;
    expect(itensLembrete(null)).toEqual(O.itensLembrete());
  });
});
