// @vitest-environment node
/** MeuTreino: a sugestão de cardio do dia muda com o nível (perfil ou abas do cartão), sem perder as travas de segurança. */
import { describe, expect, it } from 'vitest';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { METODOS } from '../dados/aerobio';
import { cardCardioDia, cdEscolha, crSemana, dlgCardioHtml, ESTADO_CARDIO0, prescrever, type EstadoCardio } from '../cardio';
import type { CtxHist } from '../sessoes';

/* eslint-disable @typescript-eslint/no-explicit-any */
const NIVEIS = ['Iniciante', 'Intermediário', 'Avançado'];
const MAQ = ['bike', 'bike_h', 'eliptico', 'remo', 'escada_erg', 'ciclismo'];
const TODAS = ['caminhada', 'corrida', 'ciclismo', 'natacao', 'corda', 'danca', 'boxe', 'circuito', 'escadas', 'trilha', 'esportes', 'aula', 'hidro', 'capoeira', 'bike', 'eliptico', 'remo', 'escada_erg', 'bike_h'];
const HOJE = '2026-12-23', AGORA = Date.parse('2026-12-23T12:00:00Z');
const DB = semearDemoTreino() as Record<string, any>;
const reg = (data: string, min: number, pse: number) => ({ a1: { id: 'a1', data, mod: 'outro', min, pse } });
/** situações da semana que levam a cada tipo de dia */
const DIAS: Record<string, any> = {
  continuo: reg('2026-12-22', 30, 8), // treino intenso ontem
  longo: {}, // usado num domingo: faltam os 150 min
  leve: reg('2026-12-22', 320, 4), // mais de 300 min na semana
};
/** 13 corridas de 40 min antes desta semana: na corrida, o nível do perfil só vale para quem já corre */
const CORRIDAS = Object.fromEntries([...Array(13)].map((_, i) => ['c' + i, { id: 'c' + i, data: `2026-12-${String(i + 7).padStart(2, '0')}`, mod: 'corrida', min: 40, pse: 4 }]));
function ctx(id: string, nivel: string, tipo: string, esp: string[] = []): CtxHist {
  const cfg = { ...DB['users/demo/treino/config'], nivel, esp, dores: [], locais: ['academia'], aero: { gosta: [id], evita: TODAS.filter((x) => x !== id), locais: ['piscina', 'aula', 'bicicleta', 'corda'] } };
  return { cad: DB['users/demo'].cad, cfg, plano: null, hoje: tipo === 'longo' ? '2026-12-27' : HOJE, sess: {}, aero: id === 'corrida' ? { ...CORRIDAS, ...DIAS[tipo] } : DIAS[tipo], dias: {}, regT: {}, avalT: [], integra: {}, dieta: null } as unknown as CtxHist;
}
const treino = (h: string) => h.match(/<ol class="presc">.*?<\/ol>/s)![0];
const minutos = (h: string) => +h.match(/· (\d+) min ·/)![1]!;
const cartoes = (id: string, tipo: string, esp?: string[]) => NIVEIS.map((n) => {
  const c = ctx(id, n, tipo, esp), e = cdEscolha(c, ESTADO_CARDIO0, AGORA)!;
  expect(e.top.id).toBe(id);
  expect(e.int.k).toBe(tipo);
  return cardCardioDia(c, ESTADO_CARDIO0, AGORA);
});

describe('Sugestão de cardio do dia por nível', () => {
  for (const tipo of ['continuo', 'longo']) it(`dia ${tipo}: cada nível recebe um treino diferente e mais longo, em todas as atividades`, () => {
    for (const id of TODAS) {
      const h = cartoes(id, tipo);
      expect(new Set(h.map(treino)).size, id).toBe(3);
      const m = h.map(minutos);
      expect(m[0]! < m[1]! && m[1]! < m[2]!, `${id} ${m.join()}`).toBe(true);
    }
  });
  it('dia moderado nas máquinas não ganha trechos fortes em nenhum nível', () => {
    for (const tipo of ['continuo', 'longo']) for (const id of MAQ) for (const h of cartoes(id, tipo)) expect(treino(h), id).not.toMatch(/class="int (forte|max)"/);
  });
  it('as abas de nível do cartão trocam o treino', () => {
    const c = ctx('bike', 'Iniciante', 'continuo');
    const L = [0, 1, 2].map((v) => treino(cardCardioDia(c, { ...ESTADO_CARDIO0, aeNv: { cd_bike: v } } as EstadoCardio, AGORA)));
    expect(new Set(L).size).toBe(3);
  });
  it('dia de recuperação: treino leve igual para todos, com o motivo no cartão', () => {
    for (const id of TODAS) {
      const h = cartoes(id, 'leve');
      expect(new Set(h.map(treino)).size, id).toBe(1);
      for (const x of h) expect(x).toContain('Hoje é dia de recuperação');
    }
  });
  it('gestante e pressão alta: nenhum trecho forte, em nenhuma atividade, nível ou tipo de dia', () => {
    const FORTE = /class="int (forte|max)"/;
    for (const esp of ['g', 'h']) for (const nivel of NIVEIS) for (const tipo of ['continuo', 'longo', 'leve']) for (const id of TODAS) {
      const c = ctx(id, nivel, tipo, [esp]), onde = `${esp} ${nivel} ${tipo} ${id}`;
      const e = cdEscolha(c, ESTADO_CARDIO0, AGORA);
      if (e) { const h = cardCardioDia(c, ESTADO_CARDIO0, AGORA); expect(h, onde).not.toMatch(FORTE); if (tipo !== 'leve') expect(h, onde).toContain('Pelos cuidados de saúde do seu perfil'); }
      expect(dlgCardioHtml(c, ESTADO_CARDIO0, id), onde).not.toMatch(FORTE);
      for (const met of Object.keys(METODOS)) for (const x of ['corrida', 'esteira']) expect(prescrever(c, x, 2, met).L.some((y) => ['forte', 'max'].includes(y.int)), `${onde} ${met}`).toBe(false);
    }
  });
  it('pressão alta: corda e escadas não são sugeridas, e o plano de corrida não tem treino forte', () => {
    for (const id of ['corda', 'escadas']) expect(cdEscolha(ctx(id, 'Iniciante', 'continuo', ['h']), ESTADO_CARDIO0, AGORA)?.top.id).not.toBe(id);
    for (const nivel of [1, 2]) for (const dias of [3, 4, 5]) for (let w = 1; w <= 10; w++) {
      const cr = { meta: '10k', nivel, dias, ini: HOJE } as never;
      expect(crSemana(cr, w, true).S.some((x) => /fortes/.test(x.txt) || x.t === 'Intervalado')).toBe(false);
    }
    expect(crSemana({ meta: '10k', nivel: 2, dias: 5, ini: HOJE } as never, 1).S.some((x) => x.t === 'Intervalado')).toBe(true);
  });
});
