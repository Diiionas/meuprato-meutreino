/**
 * Calculadora de anilhas e aquecimento dos exercícios com barra (porLado, anilhasTxt, arr25, anilhasHtml e o
 * conteúdo de dlgAnilhas do original). Trabalha na unidade da tela (kg ou lb).
 */
import { esc } from '../../shared/lib/format';
import { paraTela, type UnidadePeso } from '../../shared/lib/unidades';
import { EX } from './dados/biblioteca';

const ANILHAS = [25, 20, 15, 10, 5, 2.5, 1.25], ANILHAS_LB = [45, 35, 25, 10, 5, 2.5];
const f1 = (n: number) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export function porLado(total: number, barra: number, u: UnidadePeso): { L: number[]; sobra: number } {
  let r = Math.max(0, (total - barra) / 2);
  const L: number[] = [];
  for (const a of u === 'lb' ? ANILHAS_LB : ANILHAS) { while (r >= a - 1e-9) { L.push(a); r -= a; } }
  return { L, sobra: Math.round(r * 2 * 100) / 100 };
}
export function anilhasTxt(total: number, barra: number, u: UnidadePeso): string {
  if (total <= barra) return 'só a barra';
  const { L, sobra } = porLado(total, barra, u);
  return (L.length ? L.map(f1).join(' + ') + ' ' + u + ' de cada lado' : 'só a barra') + (sobra > 0 ? ` (faltam ${f1(sobra)} ${u} para fechar)` : '');
}
export const arr25 = (x: number, u: UnidadePeso): number => { const p = u === 'lb' ? 5 : 2.5; return Math.round(x / p) * p; };

export function anilhasHtml(kg: number | null, barra: number, u: UnidadePeso): string {
  if (!(kg != null && kg > 0)) return '<p class="note">Digite a carga de trabalho para ver as anilhas.</p>';
  const aq = ([[barra, 10, 'barra vazia'], [arr25(kg * 0.4, u), 8, '40%'], [arr25(kg * 0.6, u), 5, '60%'], [arr25(kg * 0.8, u), 3, '80%']] as [number, number, string][])
    .filter((x, i) => i === 0 || (x[0] > barra && x[0] < kg));
  return `<div class="anl"><b>${f1(kg)} ${u}</b><span>${anilhasTxt(kg, barra, u)}</span></div><h4>Aquecimento sugerido</h4><ol class="aql">${aq.map(([c, r, t]) => `<li><b>${f1(c)} ${u} × ${r}</b> <small>${t} · ${anilhasTxt(c, barra, u)}</small></li>`).join('')}</ol><p class="note">Descanse cerca de 1 minuto entre as séries de aquecimento. Elas não contam como séries de trabalho.</p>`;
}

/** barras oferecidas, na unidade da tela */
export const barrasAnilhas = (u: UnidadePeso): [number, string][] =>
  u === 'lb' ? [[45, 'Olímpica (45 lb)'], [35, 'Feminina (35 lb)'], [25, 'Curta ou W (25 lb)']] : [[20, 'Olímpica (20 kg)'], [15, 'Feminina (15 kg)'], [10, 'Curta ou W (10 kg)']];

/** diálogo "Anilhas e aquecimento": kg é a carga sugerida, em kg (0 ou null se não houver) */
export function dlgAnilhasHtml(id: string, kg: number | null, u: UnidadePeso): string {
  const ex = EX[id]!, v = kg ? Math.round(paraTela(kg, u) * 10) / 10 : 0, B = barrasAnilhas(u);
  return `<h3 id="dlgTit">Anilhas e aquecimento</h3><p class="note">${esc(ex.n)}</p><div class="grid2f"><label class="f">Carga de trabalho (${u})<input type="text" id="anKg" inputmode="decimal" value="${v ? f1(v) : ''}"></label><label class="f">Barra<select id="anBar">${B.map(([x, l]) => `<option value="${x}">${l}</option>`).join('')}</select></label></div><div id="anOut">${anilhasHtml(v, B[0]![0], u)}</div><div class="dlgbtns"><button class="btn" data-act="dlg-no">Fechar</button></div>`;
}
