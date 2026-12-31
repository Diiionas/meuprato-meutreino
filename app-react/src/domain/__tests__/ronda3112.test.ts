// @vitest-environment node
/** Correções da ronda de 31/12/2026. */
import { describe, expect, it } from 'vitest';
import { ativosNoDia, biCalc, contratou, pct, type AssBI, type DadosBI } from '../admin/bi';
import { AL_DIN, AL_EST, alDose, alMin } from '../treino/alongamentos';
import { EX } from '../treino/dados/biblioteca';
import { exerciciosHtml, FILTROS_EX0 } from '../treino/telaExercicios';
import { semearDemoTreino } from '../../apps/treino/demo';
import { cardCardioDia, cardCorrida, cdEscolha, ESTADO_CARDIO0, nivelCorrida } from '../treino/cardio';
import { dorBloqueia, exclDor } from '../treino/dor';
import type { CtxHist } from '../treino/sessoes';
import { treinoVencido } from '../treino/treinoAtivo';

const HJ = '2026-12-31';
const ass = (id: string, x: Partial<AssBI>): AssBI => ({ id, uid: id, plano: 'p', status: 'ativa', inicio: '2026-12-20', gateway: 'mercadopago', ...x });
const B: DadosBI = {
  contas: ['ok', 'pix', 'rec', 'livre'].map((id) => ({ id, uid: id, criado: '2026-12-20T10:00:00', ultimo: '2026-12-30T10:00:00' })), eventos: [], pag: [], log: [], cfg: {}, em: '',
  planos: [{ id: 'p', nome: 'P', preco: 39.9, periodo: 'mensal', meses: 1 }],
  assin: [ass('ok', { vencimento: '2027-01-20' }), ass('pix', { status: 'pendente' }), ass('rec', { status: 'recusado' })],
};

describe('painel: tentativa de compra não é assinatura', () => {
  it('pendente e recusada ficam fora das ativas, da receita e da conversão', () => {
    expect(ativosNoDia(B, HJ).map((a) => a.id)).toEqual(['ok']);
    const C = biCalc(B, { dias: 30 }, HJ);
    expect(C.mrrReal).toBeCloseTo(39.9);
    expect(C.porPlano).toEqual({ p: 1 });
    expect(C.funil).toEqual([4, 0, 1]);
  });
  it('assinatura paga que depois foi recusada continua contando como contratada', () => {
    expect(contratou(ass('a', { status: 'recusado', vencimento: '2027-01-20' }))).toBe(true);
    expect(contratou(ass('b', { status: 'pendente', gateway: undefined }))).toBe(false);
    expect(contratou(ass('c', { gateway: undefined }))).toBe(true);
  });
  it('porcentagem com vírgula', () => { expect(pct(6, 11)).toBe('54,5%'); expect(pct(1, 2)).toBe('50%'); });
});

describe('MeuTreino', () => {
  it('treino esquecido só vence em outro dia e depois de 12 horas', () => {
    const agora = new Date(HJ + 'T10:00:00').getTime(), h = 36e5;
    expect(treinoVencido({ ini: agora - 171 * h, data: '2026-12-23' }, HJ, agora)).toBe(true);
    expect(treinoVencido({ ini: agora - 11 * h, data: '2026-12-30' }, HJ, agora)).toBe(false);
    expect(treinoVencido({ ini: agora - 13 * h, data: HJ }, HJ, agora)).toBe(false);
  });
  it('posições paradas e respiração em tempo, não em repetições', () => {
    expect(alDose(EX.pombo!)).toBe('20–40 s cada lado');
    expect(alDose(EX.respiracao_diafrag!)).toBe('1–2 min');
    expect(alDose(EX.gato_vaca!)).toContain('repetições');
    expect(alMin(['pombo', 'sapo'])).toBe(2);
    expect(AL_EST().map((e) => e.id)).toEqual(expect.arrayContaining(['pombo', 'couch_stretch', 'sapo']));
    expect(AL_DIN().map((e) => e.id)).not.toContain('pombo');
  });
  it('biblioteca começa pelos exercícios de iniciante, com o nível por extenso', () => {
    const h = exerciciosHtml({ cfg: {}, cad: {}, sess: [], aer: [] } as never, 'lib', { ...FILTROS_EX0 }, 'kg');
    const nv = [...h.matchAll(/sw-nv">([^<]+)</g)].map((m) => m[1]);
    expect(nv).toHaveLength(24);
    expect(new Set(nv)).toEqual(new Set(['Iniciante']));
  });
});

describe('cardio: nível da corrida e dor que desce para a perna', () => {
  const DB = semearDemoTreino() as Record<string, Record<string, unknown>>, AG = Date.parse('2026-12-31T12:00:00Z');
  const ctx = (cfg: object, n = 0, min = 40) => ({ cad: DB['users/demo']!.cad, cfg: { ...DB['users/demo/treino/config'], nivel: 'Avançado', esp: [], dores: [], corrida: undefined, ...cfg }, plano: null, hoje: HJ, sess: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null,
    aero: Object.fromEntries([...Array(n)].map((_, i) => ['c' + i, { id: 'c' + i, data: `2026-12-${String(i + 10).padStart(2, '0')}`, mod: 'corrida', min, pse: 4 }])) }) as unknown as CtxHist;
  const lombar = (ponto: string) => ({ dores: [{ reg: 'lombar', ponto, int: 3, provoca: [] }] });
  it('avançado na musculação sem corridas começa como iniciante e sobe com as corridas registradas', () => {
    expect([ctx({}), ctx({}, 5), ctx({}, 6, 20), ctx({}, 12, 20), ctx({}, 12)].map(nivelCorrida)).toEqual([0, 0, 1, 1, 2]);
    expect(nivelCorrida(ctx({ corrida: { meta: '5k', nivel: 2, dias: 3, ini: HJ } }))).toBe(1);
    expect(nivelCorrida(ctx({ nivel: 'Iniciante' }, 12))).toBe(0);
  });
  it('o cartão mostra corrida com caminhada e explica o nível', () => {
    const evita = ['caminhada', 'ciclismo', 'natacao', 'corda', 'danca', 'boxe', 'circuito', 'escadas', 'trilha', 'esportes', 'aula', 'hidro', 'capoeira', 'bike', 'eliptico', 'remo', 'escada_erg', 'bike_h'];
    const h = cardCardioDia(ctx({ aero: { gosta: ['corrida'], evita } }), ESTADO_CARDIO0, AG);
    expect(h).toContain('<b>Corrida</b>');
    expect(h).toContain('O nível da corrida vem das corridas que você registrou.');
    expect(+h.match(/· (\d+) min ·/)![1]!).toBeLessThan(45);
  });
  it('dor lombar que desce tira corrida e saltos, mesmo sem marcar "Correr ou saltar"', () => {
    const c = ctx({ ...lombar('Desce para o glúteo ou a perna'), mods: ['corrida'], aero: { gosta: ['corrida', 'corda'], locais: ['corda'] }, corrida: { meta: '5k', nivel: 1, dias: 3, ini: HJ } });
    expect(exclDor(c).tag).toContain('X');
    expect(dorBloqueia(c, EX.agacha_salto!)).toBe(true);
    for (let i = 0; i < 14; i++) for (let off = 0; off < 12; off++) {
      const e = cdEscolha(c, { ...ESTADO_CARDIO0, aeroOff: off }, AG + i * 864e5)!;
      for (const x of [e.top, ...e.alt]) expect(['corrida', 'corda', 'circuito', 'danca', 'escadas']).not.toContain(x.id);
    }
    expect(cardCorrida(c)).toContain('Converse com um profissional antes de seguir este plano');
  });
  it('dor lombar que não desce continua como antes', () => {
    const c = ctx({ ...lombar('No centro'), corrida: { meta: '5k', nivel: 1, dias: 3, ini: HJ } });
    expect(exclDor(c).tag).not.toContain('X');
    expect(cardCorrida(c)).not.toContain('Converse com um profissional antes');
  });
});
