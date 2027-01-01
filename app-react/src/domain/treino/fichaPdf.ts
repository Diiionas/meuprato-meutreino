/** Ficha de treino para PDF (pdfHtml do original). A data vem pronta (dd/mm/aaaa) para o teste ser estável. */
import { esc } from '../../shared/lib/format';
import { LOCAIS } from './dados/biblioteca';
import { COMPAT } from './compat';
import { tempoDia } from './montagem';
import { exsDoDia } from './nota';
import { diaNoLocal } from './troca';
import { fmtR, grupoEx } from './progressao';
import type { CtxHist } from './sessoes';

export const H2P = 'https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.2/dist/html2pdf.bundle.min.js';

export function pdfHtml(c: CtxHist, loc: string, nome: string, data: string): string {
  const P = c.plano!;
  const css = `<style>.pdf,.pdf *{color:#18263a;box-sizing:border-box}.pdf{font-family:Plus Jakarta Sans,Arial,sans-serif;width:718px;background:#fff;line-height:1.35}.pdf .p-top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #c8102e;padding-bottom:10px;margin-bottom:12px}.pdf h1{font:700 25px Plus Jakarta Sans,Arial,sans-serif;margin:0;color:#111111}.pdf .p-sub{font-size:12px;color:#5a6780;margin-top:2px}.pdf .p-marca{font:700 16px Plus Jakarta Sans,Arial,sans-serif;color:#c8102e}.pdf .p-dia{border:1px solid #dbe3ee;border-radius:12px;margin:0 0 12px;overflow:hidden;page-break-inside:avoid}.pdf .p-dh{background:#fbe9eb;padding:8px 12px;font-weight:700;font-size:14px;display:flex;justify-content:space-between}.pdf .p-dh small{font-weight:500;color:#5a6780}.pdf table{width:100%;border-collapse:collapse;font-size:12px}.pdf th{font-size:10.5px;text-transform:uppercase;letter-spacing:.03em;color:#5a6780;text-align:left;padding:5px 8px;border-top:1px solid #eef2f7}.pdf td{padding:6px 8px;border-top:1px solid #eef2f7;vertical-align:top}.pdf td.c{text-align:center;white-space:nowrap}.pdf td.w{width:52px;border-left:1px solid #eef2f7}.pdf .p-nota{background:#f3f6fb;border-radius:10px;padding:8px 12px;font-size:11.5px;margin:8px 0}.pdf .p-rod{margin-top:12px;font-size:10px;color:#7a869a;border-top:1px solid #e3e9f1;padding-top:8px}.pdf td small{color:#5a6780}</style>`;
  const top = `<div class="p-top"><div><h1>Minha ficha de treino</h1><div class="p-sub">${esc(nome || '')}${nome ? ' · ' : ''}${esc(P.nome)} · ${esc(LOCAIS[loc]![0])} · ${data}</div></div><div class="p-marca">MeuTreino</div></div>`;
  const dias = (P.dias || []).map((d0) => {
    const exs = exsDoDia(c, d0, loc), d = diaNoLocal(c, d0, loc, exs);
    return `<div class="p-dia"><div class="p-dh"><span>Treino ${d.k} · ${esc(d.nome)}</span><small>cerca de ${tempoDia(d)} min</small></div><table><thead><tr><th>Exercício</th><th>Séries × reps</th><th>Descanso</th><th>Sem 1</th><th>Sem 2</th><th>Sem 3</th><th>Sem 4</th></tr></thead><tbody>${d.slots.map((sl, i) => { const ex = exs[i]; return ex ? `<tr><td><b>${esc(ex.n)}</b><br><small>${esc(grupoEx(ex))}</small></td><td class="c">${sl.s} × ${fmtR(ex, sl)}</td><td class="c">${sl.d >= 120 ? sl.d / 60 + ' min' : sl.d + ' s'}</td><td class="w"></td><td class="w"></td><td class="w"></td><td class="w"></td></tr>` : ''; }).join('')}${d.fin ? `<tr><td colspan="7"><small>+ ${d.fin.min} min de ${COMPAT.original || d.fin.tipo === 'moderado' ? 'cardio moderado' : d.fin.tipo === 'wod' ? 'condicionamento' : 'circuito'} no final</small></td></tr>` : ''}</tbody></table></div>`;
  }).join('');
  const cd = (P as { cardio?: { vezes: number; min: number } }).cardio;
  const notas = `<div class="p-nota"><b>Como progredir:</b> anote a carga usada em cada semana. Quando fizer o topo da faixa de repetições em todas as séries, suba a carga de 2,5% a 5%. Termine cada série com ${P.dias![0]!.slots[0]!.rir} repetições de folga.${cd ? ` <b>Cardio:</b> ${cd.vezes}× de ${cd.min} min por semana, ritmo moderado.` : ''}</div>`;
  return css + `<div class="pdf">${top}${notas}${dias}<div class="p-rod">Ficha gerada pelo MeuTreino com base nas recomendações do ACSM e da OMS. Não substitui a orientação de um profissional de Educação Física (CREF).</div></div>`;
}
