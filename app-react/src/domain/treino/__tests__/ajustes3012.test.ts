// @vitest-environment node
/** Ajustes de 30/12/2026: cargas paradas só do treino atual, nada repetido no pós-treino, barra assistida e cartão do colaborador. */
import { describe, expect, it } from 'vitest';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { addD, hoje } from '../../../shared/lib/format';
import { colabHtml, textosColab } from '../../assinaturas/colaborador';
import { alDe } from '../alongamentos';
import { eventosPR } from '../conquistas';
import { EX } from '../dados/biblioteca';
import { dlgComoHtml } from '../dialogosExercicio';
import { exsDoDia, type DiaPlano, type Espaco } from '../nota';
import { ladosEx, sugestao } from '../progressao';
import { estagnados, exsDoPlano, type CtxHist } from '../sessoes';

const DB = semearDemoTreino() as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const base = (): CtxHist => structuredClone({ cad: DB['users/demo'].cad, cfg: DB['users/demo/treino/config'], plano: DB['users/demo/treino/plano'], hoje: hoje(), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null }) as CtxHist;
/** 4 treinos com a mesma carga: parado há 3 semanas */
const parado = (ids: string[], kg = 40) => Object.fromEntries([28, 21, 14, 7].map((d, i) => ['s' + i, { id: 's' + i, data: addD(hoje(), -d), dia: 'A', itens: ids.map((ex) => ({ ex, pd: EX[ex]!.pd, ser: [{ kg, r: 10, ok: true }] })) }]));

describe('ajustes de 30/12/2026', () => {
  it('cargas paradas: só exercícios do treino atual', () => {
    const c = base(), atuais = exsDoPlano(c);
    const dentro = [...atuais].find((id) => EX[id]!.pd === 'ph')!, fora = Object.values(EX).find((x) => x.pd === 'bi' && !atuais.has(x.id))!.id;
    c.sess = parado([dentro, fora, 'barra_maq']);
    expect(estagnados(c).map((x) => x.ex)).toEqual([dentro]);
    c.plano = null;
    expect(estagnados(c)).toEqual([]);
  });
  it('pós-treino não repete a prancha nem o que já está no treino do dia', () => {
    const c = base();
    c.cfg.dores = [{ reg: 'lombar', ponto: '', cond: '', provoca: [] }] as never;
    const locais = c.cfg.locais as string[];
    for (const d of c.plano!.dias as DiaPlano[]) {
      const treino = new Set(locais.flatMap((l) => exsDoDia(c, d, l).map((x) => x?.id))), { aq, pos } = alDe(c, d.k);
      expect(pos.length).toBeGreaterThan(0);
      expect(pos).not.toContain('prancha_lat');
      expect([...aq, ...pos].filter((id) => treino.has(id))).toEqual([]);
    }
    // lista salva: sai a prancha, ficam os alongamentos escolhidos
    const k = (c.plano!.dias as DiaPlano[])[0]!.k;
    (c.plano as unknown as Record<string, unknown>).along = { [k]: { pos: ['alonga_gluteo_4', 'prancha_lat', 'alonga_quad_pe'] } };
    expect(alDe(c, k).pos).toEqual(['alonga_gluteo_4', 'alonga_quad_pe']);
  });
  it('barra assistida: progredir é diminuir a ajuda, e não conta recorde', () => {
    const c = base(), sl = { pd: 'pv', lo: 8, hi: 10 } as Espaco, x = EX.barra_maq!;
    c.sess = parado(['barra_maq']);
    expect(sugestao(c, x, sl, 'kg')).toMatchObject({ kg: 38, txt: 'Você bateu o topo da faixa: diminua a ajuda da máquina para 38 kg.' });
    expect(sugestao(c, x, { ...sl, lo: 12, hi: 15 } as Espaco, 'kg')).toMatchObject({ kg: 42 });
    for (const s of Object.values(c.sess)) s.itens![0]!.dor = 8;
    expect(sugestao(c, x, sl, 'kg')).toMatchObject({ kg: 48 });
    c.sess.s3!.itens![0]!.ser[0]!.kg = 60;
    expect(eventosPR(c)).toEqual([]);
  });
  it('posição parada não manda subir e descer; prancha lateral avisa os dois lados', () => {
    expect(dlgComoHtml('alonga_quad_pe')).not.toMatch(/em repetição|para subir/);
    expect(dlgComoHtml('alonga_quad_pe')).toContain('Fique parado na posição');
    expect(dlgComoHtml('supino_b')).toContain('para subir');
    expect(ladosEx('prancha_lat')).toBe(true);
  });
  it('cartão do colaborador: vazio sem cupom, com somas e sem HTML do servidor', () => {
    expect(colabHtml(null)).toBe('');
    expect(textosColab({ colaborador: false })).toBeNull();
    const h = colabHtml({ colaborador: true, cupons: [{ codigo: '<b>X10', ativo: true, desconto: 10, comissao: 20 }], vendas: 2, aReceber: 14.36, recebido: 0 });
    expect(h).toContain('&lt;b&gt;X10');
    expect(h).toMatch(/Vendas confirmadas: 2 · A receber: R\$\s14,36/);
  });
});
