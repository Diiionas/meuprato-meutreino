/**
 * Folha "O que você quer registrar?" do MeuTreino (abrirRegistro do original): a mesma marcação, para o botão
 * Registrar das sub-abas (Treino, Cardio, Exercícios e Alongamentos).
 */
import { esc } from '../../shared/lib/format';
import { ico } from './icones';
import { tempoDia } from './montagem';
import { integ, pronto, proximoDia } from './sessoes';
import type { CtxHist } from './sessoes';
import type { DiaPlano } from './nota';

/** `ativoDia`: o dia do treino em andamento (S.ativo.dia), ou null; `u`: a unidade de peso ('kg' ou 'lb') */
export function folhaRegistroHtml(c: CtxHist, ativoDia: string | null, u: string): string {
  const px = pronto(c) ? proximoDia(c) : null;
  const op = (act: string, ic: string, t: string, sub: string, extra = '') => `<button type="button" data-act="${act}" ${extra}><span class="rs-i">${ico(ic)}</span><span class="grow"><b>${t}</b><small>${sub}</small></span></button>`;
  return `<div class="pega"></div><h3 id="rsTit">O que você quer registrar?</h3><div class="rs-op">
   ${ativoDia != null ? op('b-ir-treino', 'play', 'Voltar ao treino em andamento', `Treino ${esc(ativoDia)}`) : px ? op('comecar', 'play', `Começar o Treino ${esc(px.k)}`, `${esc(px.nome)} · cerca de ${tempoDia(px as DiaPlano)} min`, `data-k="${esc(px.k)}"`) : `<a href="#montar"><span class="rs-i">${ico('treino')}</span><span class="grow"><b>Montar meu treino</b><small>Leva uns 2 minutos</small></span></a>`}
   ${op('ae-reg', 'aerobio', 'Cardio que você fez', 'Caminhada, corrida, bike, natação…')}
   ${integ(c, 'nutricao') ? `<div class="rs-pes"><span class="rs-i">${ico('balanca')}</span><label class="grow"><span class="sr">Peso de hoje em ${u}</span><input id="pesKgB" type="text" inputmode="decimal" placeholder="Peso de hoje (${u})"></label><button type="button" class="btn sm" data-act="pes-salvar" data-in="pesKgB">Salvar</button></div>` : ''}
   ${op('dor-add', 'dor', 'Dor ou desconforto', 'Ajusta os exercícios que incomodam')}
  </div><button type="button" class="btn sec rs-fim" data-act="b-reg-fechar">Fechar</button>`;
}
