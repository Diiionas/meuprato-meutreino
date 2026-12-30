/**
 * Conquistas, medalhas e recordes do MeuTreino (eventosPR, evolucaoConsistente, semanasOMS, conquistas, medalha,
 * prUnicos e o resumo do treino concluído: resumoTreino e dlgResumoHtml). Recordes só contam com séries marcadas como
 * feitas, de 3 a 15 repetições (fora disso a estimativa de força erra muito). Recorde de carga: a maior carga subiu SEM
 * perder mais de 2 repetições em relação ao recorde anterior.
 */
import { addD, esc } from '../../shared/lib/format';
import { paraTela, type UnidadePeso } from '../../shared/lib/unidades';
import { EX, ISO } from './dados/biblioteca';
import { kgf } from './progressao';
import { aeroL, ehAjuda, rm1, segDe, seqSemanas, seriesSess, sessL, volSess, type Aerobio, type CtxHist, type Sessao } from './sessoes';

export interface EventoPR { t: 'forca' | 'carga' | 'reps'; ex: string; data: string; kg: number; r: number; e?: number; antes: number }
export function eventosPR(c: CtxHist): EventoPR[] {
  const L = sessL(c).slice().sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : (a.ini || 0) - (b.ini || 0))), best: Record<string, { e: number; kg: number; rKg: number }> = {}, ev: EventoPR[] = [];
  for (const s of L) for (const it of s.itens || []) {
    if (!it || !it.ex || ISO.has(it.ex) || ehAjuda(it.ex)) continue;
    const v = (it.ser || []).filter((z) => z && z.ok !== false && Number(z.kg) > 0 && Number(z.r) >= 3 && Number(z.r) <= 15);
    if (!v.length) continue;
    const top = v.reduce((a, z) => (rm1(Number(z.kg), Number(z.r)) > rm1(Number(a.kg), Number(a.r)) ? z : a)), e = rm1(Number(top.kg), Number(top.r)),
      maxKg = Math.max(...v.map((z) => Number(z.kg))), rMax = Math.max(...v.filter((z) => Number(z.kg) === maxKg).map((z) => Number(z.r))), b = best[it.ex];
    if (b) {
      if (e > b.e * 1.005) ev.push({ t: 'forca', ex: it.ex, data: s.data, kg: Number(top.kg), r: Number(top.r), e, antes: b.e });
      if (maxKg > b.kg && rMax >= Math.max(3, b.rKg - 2)) ev.push({ t: 'carga', ex: it.ex, data: s.data, kg: maxKg, r: rMax, antes: b.kg });
      else if (maxKg === b.kg && rMax > b.rKg) ev.push({ t: 'reps', ex: it.ex, data: s.data, kg: maxKg, r: rMax, antes: b.rKg });
    }
    best[it.ex] = b ? { e: Math.max(e, b.e), kg: Math.max(maxKg, b.kg), rKg: maxKg > b.kg ? rMax : maxKg === b.kg ? Math.max(rMax, b.rKg) : b.rKg } : { e, kg: maxKg, rKg: rMax };
  }
  return ev;
}
export function evolucaoConsistente(c: CtxHist): number {
  const lim = addD(c.hoje, -28), ant: Record<string, number> = {}, rec: Record<string, number> = {};
  for (const s of sessL(c)) for (const it of s.itens || []) {
    if (!it || ISO.has(it.ex) || ehAjuda(it.ex)) continue;
    for (const z of it.ser || []) {
      if (!z || z.ok === false || !(Number(z.kg) > 0) || !(Number(z.r) >= 3) || Number(z.r) > 15) continue;
      const e = rm1(Number(z.kg), Number(z.r)), o = s.data >= lim ? rec : ant;
      o[it.ex] = Math.max(o[it.ex] || 0, e);
    }
  }
  return Object.keys(rec).filter((k) => ant[k] && rec[k]! > ant[k]! * 1.02).length;
}
export const minEq = (x: Aerobio): number => (Number(x.pse) >= 7 ? 2 : 1) * (Number(x.min) || 0);
export function semanasOMS(c: CtxHist): number {
  const L = aeroL(c), si = segDe(c.hoje);
  let n = 0;
  for (let i = 0; i < 12; i++) { const ini = addD(si, -7 * i), fim = addD(ini, 6); if (L.filter((x) => x.data >= ini && x.data <= fim).reduce((s, x) => s + minEq(x), 0) >= 150) n++; }
  return n;
}
export const MED_COR = ['#c98a4b', '#aeb6bf', '#e3b51c', '#5cc8d8'], MED_NOME = ['Bronze', 'Prata', 'Ouro', 'Platina'];
export const MED_ICO: Record<string, string> = { Marcos: '🏁', Constância: '🔥', Recordes: '🏆', Evolução: '📈', Aeróbio: '🏃' };
export interface Medalha { id: string; cat: string; nv: number; t: string; d: string; ok: boolean; prog: number; meta: number }
export function conquistas(c: CtxHist): { lista: Medalha[]; ev: EventoPR[] } {
  const n = sessL(c).length, ev = eventosPR(c), sq = seqSemanas(c), na = aeroL(c).length, out: Medalha[] = [];
  const add = (id: string, cat: string, nv: number, t: string, d: string, v: number, meta: number) => out.push({ id, cat, nv, t, d, ok: v >= meta, prog: Math.min(v, meta), meta });
  add('primeiro', 'Marcos', 0, 'Primeiro treino', 'Concluiu o primeiro treino.', n, 1);
  ([[10, 0], [25, 1], [50, 2], [100, 3]] as const).forEach(([k, l]) => add('treinos' + k, 'Marcos', l, `${k} treinos`, `Concluiu ${k} treinos.`, n, k));
  ([[2, 0], [4, 1], [8, 2], [12, 3]] as const).forEach(([k, l]) => add('seq' + k, 'Constância', l, `${k} semanas no ritmo`, `Bateu a meta de treinos da semana ${k} semanas seguidas.`, sq, k));
  const nC = ev.filter((e) => e.t === 'carga').length, nR = ev.filter((e) => e.t === 'reps').length, nF = ev.filter((e) => e.t === 'forca').length;
  add('pr1', 'Recordes', 0, 'Primeiro recorde', 'Bateu o primeiro recorde pessoal.', nC + nR + nF, 1);
  ([[5, 0], [15, 1], [40, 2]] as const).forEach(([k, l]) => add('carga' + k, 'Recordes', l, `${k} recordes de carga`, `Aumentou a maior carga ${k} vezes sem perder repetições.`, nC, k));
  ([[5, 0], [15, 1]] as const).forEach(([k, l]) => add('reps' + k, 'Recordes', l, `${k} recordes de repetições`, `Fez mais repetições com a mesma carga ${k} vezes.`, nR, k));
  add('evol', 'Evolução', 2, 'Evolução consistente', 'A força estimada subiu em 3 ou mais exercícios nas últimas 4 semanas.', evolucaoConsistente(c), 3);
  ([[1, 0], [10, 1], [30, 2]] as const).forEach(([k, l]) => add('aero' + k, 'Aeróbio', l, k === 1 ? 'Primeiro aeróbio' : `${k} aeróbios`, `Registrou ${k} treino${k > 1 ? 's' : ''} aeróbio${k > 1 ? 's' : ''}.`, na, k));
  add('oms', 'Aeróbio', 1, 'Meta da OMS', 'Fez 150 minutos de aeróbio moderado numa semana.', semanasOMS(c), 1);
  return { lista: out, ev };
}
export const medalha = (m: Medalha, pq?: boolean): string => `<span class="med${m.ok ? '' : ' bloq'}${pq ? ' pq' : ''}" style="--mc:${MED_COR[m.nv]}" title="${esc(m.t)}: ${esc(m.d)}${m.ok ? '' : ` (${m.prog} de ${m.meta})`}"><i aria-hidden="true">${MED_ICO[m.cat] || '🏅'}</i></span>`;
export function prUnicos(ev: EventoPR[]): EventoPR[] {
  const o = new Map<string, EventoPR>(), pri = { carga: 3, reps: 2, forca: 1 };
  for (const e of ev) { const k = e.ex + '|' + e.data, a = o.get(k); if (!a || pri[e.t] > pri[a.t]) o.set(k, e); }
  return [...o.values()];
}
/** medalhas novas desde a última vez (checarMedalhas): a lista vista atualizada e as novas para avisar */
export function medalhasNovas(c: CtxHist): { vistas: string[]; novas: Medalha[] } | null {
  const C = conquistas(c).lista, L = C.filter((m) => m.ok).map((m) => m.id), vis = c.cfg.medVistas as string[] | undefined;
  if (!Array.isArray(vis)) return { vistas: L, novas: [] };
  const novas = L.filter((id) => !vis.includes(id));
  if (!novas.length) return null;
  return { vistas: [...vis, ...novas], novas: novas.map((id) => C.find((x) => x.id === id)!) };
}

/* ----- treino concluído ----- */
export interface PR { ex: string; kg: number; r: number; e: number; antes: number; carga: boolean }
export interface Resumo { prs: PR[]; vol: number; volAnt: number | null; series: number }
export function resumoTreino(c: CtxHist, s: Sessao): Resumo {
  const ant = sessL(c).filter((x) => x.id !== s.id && (x.data < s.data || (x.data === s.data && (x.ini || 0) < (s.ini || 0)))), prs: PR[] = [];
  for (const it of s.itens || []) {
    if (ISO.has(it.ex) || ehAjuda(it.ex)) continue;
    let melhor: number | null = null, cargaMax = 0;
    for (const x of ant) for (const i2 of x.itens || []) if (i2.ex === it.ex) for (const z of i2.ser || []) { const kg = Number(z.kg) || 0, r = Number(z.r) || 0; if (kg && r) { const e = rm1(kg, r); if (!melhor || e > melhor) melhor = e; if (kg > cargaMax) cargaMax = kg; } }
    if (melhor == null) continue;
    let top: { kg: number; r: number } | null = null;
    for (const z of it.ser) { const kg = Number(z.kg) || 0, r = Number(z.r) || 0; if (kg && r && (!top || rm1(kg, r) > rm1(top.kg, top.r))) top = { kg, r }; }
    if (top) { const e = rm1(top.kg, top.r); if (e > melhor + 0.25) prs.push({ ex: it.ex, kg: top.kg, r: top.r, e, antes: melhor, carga: top.kg > cargaMax }); }
  }
  const ult = ant.filter((x) => x.dia === s.dia).sort((a, b) => (a.data < b.data ? 1 : -1))[0];
  return { prs, vol: volSess(s), volAnt: ult ? volSess(ult) : null, series: seriesSess(s) };
}
const f1 = (n: number) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
/** conteúdo do diálogo "Treino concluído" */
export function dlgResumoHtml(s: Sessao, r: Resumo, u: UnidadePeso): string {
  const dv = r.volAnt ? Math.round((r.vol - r.volAnt) / r.volAnt * 100) : null;
  return `<h3 id="dlgTit">Treino concluído${r.prs.length ? ' 🏆' : ''}</h3><p class="note">Treino ${esc(String(s.dia))} · ${esc(s.nome || '')}</p>
   <div class="resumo"><div><b>${s.min}</b><span>minutos</span></div><div><b>${r.series}</b><span>séries</span></div><div><b>${r.vol ? f1(Math.round(paraTela(r.vol, u))) : '–'}</b><span>${u} levantados${dv != null && r.vol ? `<br><small class="${dv >= 0 ? 'up' : 'down'}">${dv >= 0 ? '+' : ''}${dv}% vs. último ${esc(String(s.dia))}</small>` : ''}</span></div></div>
   ${r.prs.length ? `<h4>Novos recordes</h4><ul class="prs">${r.prs.map((p) => `<li><b>${esc(EX[p.ex]?.n || p.ex)}</b><span>${kgf(p.kg, u)} ${u} × ${p.r}${p.carga ? ' · maior carga até hoje' : ''} · 1RM estimado ${kgf(Math.round(p.e), u)} ${u} (antes ${kgf(Math.round(p.antes), u)})</span></li>`).join('')}</ul><p class="note">O 1RM estimado é a carga que você levantaria uma vez, calculada a partir das repetições (fórmula de Epley). Serve para comparar, não é para testar.</p>` : `<p class="note">${r.vol ? 'Nenhum recorde novo hoje, e tudo bem: a constância é o que traz resultado.' : 'Registre a carga das séries para acompanhar seus recordes.'}</p>`}
   <div class="dlgbtns"><button class="btn" data-act="dlg-no" autofocus>Fechar</button></div>`;
}
