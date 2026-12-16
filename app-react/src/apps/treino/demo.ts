/**
 * Perfil de demonstração do MeuTreino (semearDemo do original): conta, configuração, plano gerado pelas mesmas regras,
 * resumo da dieta do MeuPrato e um mês de treinos com cargas subindo. Nada é gravado de verdade.
 */
import { dt, iso } from '../../shared/lib/format';
import { ISO } from '../../domain/treino/dados/biblioteca';
import { PARQ } from '../../domain/treino/dados/regras';
import { gerarPlano } from '../../domain/treino/montagem';
import { exsDoDia } from '../../domain/treino/nota';
import type { CtxTreino } from '../../domain/treino/tipos';

export { UID_DEMO_TREINO } from './demo-id';
type Dados = Record<string, unknown>;

/** cargas iniciais da demonstração (kg), por exercício */
const K: Record<string, number> = { supino_b: 52, supino_incl_b: 44, desenv_b: 32, terra: 90, agacha_front: 50, remada_k: 16, rosca_martelo: 12, triceps_testa: 20, supino_chao_h: 18, crucifixo_h: 12, cadeira_abdutora: 40, abdutora: 40, supino_h: 20, supino_incl_h: 18, supino_maq: 45, remada_b: 50, remada_unil_h: 24, remada_baixa: 50, remada_maq: 45, desenv_h: 16, desenv_maq: 35, puxada: 50, leg_press: 160, agacha_b: 70, hack: 80, goblet: 24, terra_romeno: 70, stiff_h: 24, elev_quadril_b: 80, gluteo_maq: 60, mesa_flex: 35, cadeira_flex: 35, extensora: 45, elev_lat_h: 8, elev_lat_polia: 7, rosca_alt: 12, rosca_b: 25, rosca_polia: 20, triceps_corda: 22, triceps_frances: 14, crossover: 15, voador: 45, face_pull: 20, crucifixo_inv: 8, pant_maq: 60, afundo_h: 14, bulgaro_h: 12, abd_polia: 30 };

export function semearDemoTreino(agora = Date.now()): Record<string, Dados> {
  const DB: Record<string, Dados> = {};
  const dia = (k: number) => iso(new Date(agora - k * 864e5)), base = 'users/demo';
  const cad = { idade: '29', sexo: 'Masculino', altura: '178', peso: '86', objetivo: 'Recomposição corporal', treinos: '4', duracao: '60 min' };
  const cfg = { nivel: 'Intermediário', diasSem: [1, 2, 4, 5], duracao: 60, locais: ['academia', 'casa'], casaEq: 'he', mods: ['musc', 'corrida'], lims: '', parq: PARQ.map(() => false), foco: '', cardio: 'auto', criado: dia(31) };
  const c: CtxTreino = { cad, cfg, plano: null, hoje: dia(0) };
  const plano = gerarPlano(c);
  plano.criado = dia(31);
  const cP: CtxTreino = { ...c, plano };
  DB[base] = { cad };
  DB[base + '/treino/config'] = cfg;
  DB[base + '/treino/plano'] = plano;
  /* plano alimentar resumido do MeuPrato, para mostrar a integração */
  DB[base + '/dados/plano'] = { refeicoes: [{ nome: 'Café da manhã', itens: [{ kcal: 480 }] }, { nome: 'Almoço', itens: [{ kcal: 720 }] }, { nome: 'Lanche', itens: [{ kcal: 350 }] }, { nome: 'Jantar', itens: [{ kcal: 540 }] }] };
  DB[base + '/dias/' + dia(0)] = { data: dia(0), ref: [true, true, false, false], agua: 1250 };
  /* histórico: treinos nos dias planejados das últimas semanas, com cargas subindo */
  let k = 0;
  for (let d = 30; d >= 1; d--) {
    const x = dt(dia(d));
    if (!cfg.diasSem.includes(x.getDay())) continue;
    if (d === 10) continue;
    const di = plano.dias[k % plano.dias.length]!, exs = exsDoDia(cP, di, 'academia'), sem = Math.floor((30 - d) / 7), data = dia(d);
    const itens = di.slots.map((sl, i) => {
      const ex = exs[i];
      if (!ex) return null;
      const kg = K[ex.id] ? Math.round(K[ex.id]! * (1 + sem * 0.04) * 2) / 2 : 0;
      return { ex: ex.id, pd: sl.pd, ser: Array.from({ length: sl.s }, (_, j) => ({ kg, r: ISO.has(ex.id) ? 35 : Math.max(sl.lo ?? 0, (sl.hi ?? 0) - j - (sem < 2 ? 1 : 0)) })) };
    }).filter(Boolean);
    if (d % 3 === 1) DB[base + '/aerobio/a' + d] = { data, mod: ['caminhada', 'bike', 'corrida', 'danca'][d % 4], met: d % 2 ? 'continuo' : 'intervalado', min: 25 + (d % 4) * 5, pse: d % 2 ? 5 : 7, ...(d % 4 === 2 ? { km: 4.5 } : {}) };
    const id = data + '_' + di.k + '_d';
    DB[base + '/sessoes/' + id] = { data, dia: di.k, nome: di.nome, local: 'academia', ini: x.getTime(), fim: x.getTime() + 55 * 6e4, min: 52 + (d % 7), rpe: 'Na medida', itens };
    DB[base + '/dias/' + data] = { ...(DB[base + '/dias/' + data] || {}), data, treino: true, treinoMin: 55, treinoNome: 'Treino ' + di.k };
    k++;
  }
  return DB;
}
