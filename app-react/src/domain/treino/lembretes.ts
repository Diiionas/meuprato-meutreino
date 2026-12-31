/** Lembretes no calendário do MeuTreino (itensLembrete e dlgLembretes do original; o arquivo .ics é o mesmo do MeuPrato). */
import { enx } from './compat';
import { esc } from '../../shared/lib/format';
import type { ItemLembrete } from '../conta/lembretes';
import type { CtxHist } from './sessoes';

export const LEMB_KEY_T = 'lemb_treino';
export function itensLembreteT(c: CtxHist): ItemLembrete[] {
  const d = [...((c.cfg.diasSem as number[] | undefined) || [])].sort(), L: ItemLembrete[] = [];
  if (!d.length) return L;
  L.push({ id: 'treino', t: 'Hora do treino', h: '18:00', dias: d, desc: 'Seu treino de hoje está no MeuTreino.' });
  const livres = [0, 1, 2, 3, 4, 5, 6].filter((x) => !d.includes(x));
  if (c.plano && (c.plano as { cardio?: unknown }).cardio && livres.length) L.push({ id: 'cardio', t: 'Cardio do dia', h: '07:00', dias: livres, desc: 'Dia livre de musculação: que tal o aeróbio sugerido no MeuTreino?' });
  return L;
}
export function dlgLembretesHtml(I: ItemLembrete[], cfg: Record<string, { on?: boolean; h?: string }>): string {
  return `<h3 id="dlgTit">Lembretes no celular</h3><p class="note">${enx('Escolha os lembretes e baixe o arquivo. Ao abrir, o celular oferece adicionar os eventos ao calendário, com alarme no horário, mesmo com o app fechado.', 'Escolha, baixe o arquivo e abra para pôr no calendário.')}</p><form id="fLemb" novalidate><div class="lembl">${I.map((x) => { const o = cfg[x.id] || {}; return `<label class="chk lemb"><input type="checkbox" name="lb" value="${esc(x.id)}" ${o.on === false ? '' : 'checked'}><span><b>${esc(x.t)}</b><small>${x.dias && x.dias.length < 7 ? x.dias.map((d) => ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d]).join(', ') : 'todos os dias'}</small></span><input type="time" data-lb="${esc(x.id)}" value="${esc(o.h || x.h)}" aria-label="Horário de ${esc(x.t)}"></label>`; }).join('')}</div><span class="err" id="lbErr"></span>
   <div class="dlgbtns"><button type="button" class="btn sec" data-act="dlg-no">Fechar</button><button class="btn" type="submit">Baixar para o calendário</button></div></form>
   <p class="note" style="margin-top:12px">No iPhone, toque em "Adicionar todos". No Android, abra o arquivo baixado com o Google Agenda. Para mudar depois, apague os eventos "MeuTreino" no calendário e baixe de novo.</p>`;
}
