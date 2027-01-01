/**
 * Cardio junto ao treino (dez/2026): a última linha da ficha, depois dos exercícios de força.
 * Usa a mesma escolha da tela Cardio (preferências, dores, gestação, pressão alta), mas só com atividades de ritmo
 * constante e sem trechos fortes, porque a pessoa já vem da musculação. O tempo é o que o plano reservou no treino
 * (`fin`) ou, se não sobrou tempo, a duração de cardio da meta da semana.
 */
import { esc } from '../../shared/lib/format';
import { cdEscolha, cdPresc, cdTemMaquina, cuidadoCardio, ESTADO_CARDIO0, nivelAero, nivelCorrida, nomeMod, prescHtml, type EstadoCardio, type Etapa } from './cardio';
import { CD_ICO } from './dados/aerobio';
import { ico } from './icones';
import { cardioPlano, type CardioPlano } from './montagem';
import type { DiaPlano } from './nota';
import { rdAj } from './progressao';
import { aeroL, cautela, segDe, sessL, type CtxHist } from './sessoes';

const CONSTANTES = ['caminhada', 'corrida', 'bike', 'bike_h', 'eliptico', 'remo', 'escada_erg'];
const PERNAS = new Set(['ag', 'qd', 'un', 'gl', 'fl', 'ex']);

export interface CardioTreino {
  id: string; idReg: string; nome: string; min: number; leve: boolean; L: Etapa[]; motivo: string;
  /** o tempo não está na duração do treino (o plano não tinha espaço reservado) */
  extra: boolean;
  semana: { feitos: number; meta: number };
  /** cardio já registrado hoje */
  feito: { nome: string; min: number } | null;
}

/** etapas para caber em `min` minutos: começo leve, parte principal sem trechos fortes e volta à calma */
function encaixar(p: Etapa[], min: number, leve: boolean): Etapa[] {
  const ini = p[0]!, fim = p[p.length - 1]!, meio = min - 6;
  const E = (x: Etapa, m: number, rep = 1): Etapa => ({ ...x, min: m, rep });
  if (leve) return [{ ...ini, fase: 'Ritmo leve', min: min - 3, rep: 1 }, E(fim, 3)];
  const mod = p.filter((x) => x.int === 'mod' || x.fase === 'Pausa'), ciclo = mod.reduce((t, x) => t + x.min, 0);
  if (mod.some((x) => x.rep > 1)) {
    const rep = Math.max(1, Math.floor(meio / ciclo));
    return [E(ini, 3 + (meio - rep * ciclo)), ...mod.map((x) => E(x, x.min, rep)), E(fim, 3)];
  }
  return [E(ini, 3), E(mod[0]!, meio), E(fim, 3)];
}

/** cardio do dia da ficha; null quando a pessoa não quer cardio ou o treino já termina com condicionamento */
export function cardioDoTreino(c: CtxHist, dia: DiaPlano, local: string, off = 0, agora = Date.now(), emTreino = false): CardioTreino | null {
  if (c.cfg.cardio === 'nao') return null;
  const doPlano = (c.plano as { cardio?: CardioPlano | null } | null)?.cardio;
  const meta = doPlano === undefined ? cardioPlano(c) : doPlano, fin = dia.fin as { min: number; tipo: string } | undefined;
  if (!meta || dia.wod || dia.st === 'motor' || (fin && fin.tipo !== 'moderado')) return null;
  const st0: EstadoCardio = { ...ESTADO_CARDIO0, local, aeroOff: off }, maq = cdTemMaquina(c, st0), st = { ...st0, crEst: maq };
  const pernas = dia.slots.some((x) => PERNAS.has(x.pd) && x.t !== 'R'), aj = rdAj(c);
  const poupar = cautela(c) || aj === 'reduzido' || aj === 'recup';
  const serve = (id: string) => CONSTANTES.includes(id) && !((pernas || poupar) && ['corrida', 'escada_erg'].includes(id));
  const e = cdEscolha(c, st, agora, serve);
  if (!e) return null;
  const leve = poupar || e.int.k === 'leve', id = e.top.id === 'corrida' && leve ? 'caminhada' : e.top.id;
  const r = cdPresc(c, st, id, { k: 'continuo', mot: '' }, leve ? 0 : id === 'corrida' ? nivelCorrida(c) : nivelAero(c), agora);
  const min = leve ? Math.min(20, fin ? fin.min : meta.min) : fin ? fin.min : meta.min;
  const motivo = poupar ? 'Ritmo leve por segurança: pare se sentir dor no peito, falta de ar fora do normal ou tontura.'
    : e.int.k === 'leve' ? 'Você já passou dos 300 minutos de cardio na semana: hoje é opcional e bem leve.'
      : cuidadoCardio(c) ? 'Pelos cuidados de saúde do seu perfil, o cardio não tem trechos fortes. Pare se sentir tontura ou falta de ar fora do normal.'
        : pernas ? 'Hoje o treino é de pernas: o cardio fica sem impacto e em ritmo moderado.'
          : 'Depois da força, em ritmo moderado, para não tirar energia dos exercícios.';
  const A = aeroL(c), seg = segDe(c.hoje), hoje = A.filter((x) => x.data === c.hoje);
  // com o treino de hoje já concluído, a ficha mostrada é a próxima: o cardio de hoje não é dela
  const vale = hoje.length > 0 && (emTreino || !sessL(c).some((x) => x.data === c.hoje));
  return {
    id, idReg: r.idReg, nome: nomeMod(r.idReg), min, leve, L: encaixar(r.p.L, min, leve), motivo, extra: !fin,
    semana: { feitos: A.filter((x) => x.data >= seg && x.data <= c.hoje).length, meta: meta.vezes },
    feito: vale ? { nome: nomeMod(hoje[0]!.mod), min: hoje.reduce((t, x) => t + (Number(x.min) || 0), 0) } : null,
  };
}

/** última linha da ficha; com o treino em andamento ganha o botão de registrar e abre quando as séries acabam */
export function cardioTreinoHtml(x: CardioTreino, emTreino: boolean, seriesFeitas: boolean): string {
  const icone = `<span class="cdt-i" aria-hidden="true">${CD_ICO[x.id] || '❤️'}</span>`;
  if (x.feito) return `<div class="card exc linha cdt feito"><div class="cdt-ok">${icone}<span class="exl-t"><b>${esc(x.feito.nome)}</b><span class="exl-m"><span>${x.feito.min} min</span><span>Cardio de hoje feito</span></span></span>${ico('ok')}</div></div>`;
  const cumpriu = x.semana.feitos >= x.semana.meta;
  return `<div class="card exc linha cdt"><details class="exmais exd"${emTreino && seriesFeitas ? ' open' : ''}><summary>${icone}<span class="exl-t"><b>${esc(x.nome)}</b><span class="exl-m"><span>${x.min} min</span><span>${x.leve ? 'Cardio leve' : 'Cardio moderado'}</span></span></span></summary>
   <div class="exl-d"><p class="note">${esc(x.motivo)}</p>${prescHtml({ L: x.L, tot: x.min, km: 0, obs: '' })}
   <p class="note">${cumpriu ? `Meta de cardio da semana cumprida (${x.semana.feitos} de ${x.semana.meta}): hoje é opcional.` : `Cardio da semana: ${x.semana.feitos} de ${x.semana.meta}. Sem tempo hoje? Faça em outro dia.`}</p>
   <button type="button" class="btn ghost sm" data-act="ae-pref">Preferências</button></div></details>
   <button type="button" class="btn ghost sm exl-x" data-act="cdt-outra" aria-label="Trocar o cardio">${ico('troca')}</button>${emTreino ? `<button type="button" class="btn sec sm cdt-reg" data-act="ae-reg" data-mod="${x.idReg}" data-met="continuo" data-min="${x.min}">${ico('ok')}Registrar cardio</button>` : ''}</div>`;
}
