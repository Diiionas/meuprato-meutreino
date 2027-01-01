/**
 * Tela Progresso do MeuTreino (renderProgresso) e o que ela abre: visão integrada (painelDados, cardIntegrado),
 * prontidão (rdHistHtml), treinos por semana, séries por músculo (cardVolume), cargas paradas (cardEstag),
 * condicionamento (cardWod), recordes, histórico, o treino feito (dlgSess), conquistas (dlgConquistas) e o relatório
 * de 30 dias (relatorioHtml). Geram a mesma marcação (texto) do original.
 */
import { enx } from './compat';
import { addD, br, esc, n0, nf } from '../../shared/lib/format';
import { paraTela, type UnidadePeso } from '../../shared/lib/unidades';
import type { RespostaProntidao } from '../contexto';
import { rdAdd, rdClasse, rdDia, rdScore } from '../prontidao/prontidao';
import { mmss, vhead, wodHist, wodMelhor, wodTxt, type Wod } from './blocos';
import { conquistas, MED_ICO, MED_NOME, medalha, prUnicos, type EventoPR } from './conquistas';
import { EX, ISO, LOCAIS } from './dados/biblioteca';
import { ico } from './icones';
import { somaVol, volGrupos } from './montagem';
import type { DiaPlano } from './nota';
import { ciclo, nivelN } from './prescricao';
import { kgf } from './progressao';
import { aeroL, ehAjuda, estagnados, pronto, rm1, semanaSess, segDe, seqSemanas, seriesSess, sessL, volSess, integ, type CtxHist, type Estagnado } from './sessoes';

type Pront = Record<string, RespostaProntidao>;
const APP = 'treino';
const uC = (n: number, u: UnidadePeso) => paraTela(n, u);
const rdHistT = (c: CtxHist, pront: Pront, dias: number, ate?: string) => {
  const o: { d: string; r: RespostaProntidao | null; s: number | null }[] = [];
  for (let i = dias - 1; i >= 0; i--) { const d = rdAdd(ate || c.hoje, -i), r = rdDia({ integra: c.integra, pront }, d, APP), s = rdScore(r); o.push({ d, r, s: s && s.score }); }
  return o;
};
const treinouApp = (c: CtxHist, d: string) => sessL(c).some((s) => s.data === d) || aeroL(c).some((x) => x.data === d);
export function cargaAppT(c: CtxHist): { d7: number; d28: number } {
  const A = aeroL(c), L = sessL(c), n = (i: string) => L.filter((s) => s.data >= i && s.data <= c.hoje).length + A.filter((x) => x.data >= i && x.data <= c.hoje).length;
  return { d7: n(addD(c.hoje, -6)), d28: n(addD(c.hoje, -27)) };
}
function rdMedias7(c: CtxHist, pront: Pront) {
  const L = rdHistT(c, pront, 7), m = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  return { rd7: m(L.filter((x) => x.s != null).map((x) => x.s!)), sono7: m(L.filter((x) => x.r && x.r.sh).map((x) => +x.r!.sh!)), est7: m(L.filter((x) => x.r && x.r.es).map((x) => +x.r!.es!)) };
}
export interface PainelT { peso: { atual: number; var30: number | null } | null; adesao: number | null; t7: number; t30: number; min7: number; vol: number; rd7: number | null; sono7: number | null; est7: number | null }
export function painelDadosT(c: CtxHist, pront: Pront): PainelT | null {
  if (!integ(c, 'nutricao')) return null;
  const R = (Object.values(c.regT || {}) as { data: string; peso?: number | string }[]).filter((r) => r && r.data && r.peso).sort((a, b) => (a.data < b.data ? -1 : 1));
  const dieta = c.dieta as { refeicoes?: unknown[] } | null;
  if (!R.length && !dieta) return null;
  let peso: PainelT['peso'] = null;
  if (R.length) { const u = R.at(-1)!, i30 = R.find((r) => r.data >= addD(c.hoje, -30)); peso = { atual: +u.peso!, var30: i30 && i30 !== u ? +u.peso! - +i30.peso! : null }; }
  let adesao: number | null = null;
  const nr = dieta && Array.isArray(dieta.refeicoes) ? dieta.refeicoes.length : 0;
  if (nr) { let ok = 0, tt = 0; for (let i = 0; i < 7; i++) { const r = (c.dias as Record<string, { ref?: unknown[] }>)[addD(c.hoje, -i)]; if (r && Array.isArray(r.ref)) { tt += nr; ok += r.ref.slice(0, nr).filter(Boolean).length; } } adesao = tt ? ok / tt : null; }
  const A = aeroL(c), i7 = addD(c.hoje, -6), k = cargaAppT(c), min7 = sessL(c).filter((s) => s.data >= i7).reduce((t, s) => t + (+(s.min ?? 0) || 0), 0) + A.filter((x) => x.data >= i7).reduce((t, x) => t + (+(x.min ?? 0) || 0), 0);
  const vol = semanaSess(c, segDe(c.hoje)).reduce((t, s) => t + volSess(s), 0);
  return { peso, adesao, t7: k.d7, t30: sessL(c).filter((s) => s.data >= addD(c.hoje, -29)).length + A.filter((x) => x.data >= addD(c.hoje, -29)).length, min7, vol, ...rdMedias7(c, pront) };
}
export function cardIntegrado(D: PainelT | null, u: UnidadePeso): string {
  if (!D) return '';
  const k = (v: string | number, l: string, s: string) => `<div class="card kpi"><div class="lab">${l}</div><div class="val">${v}</div>${s ? `<div class="sub">${s}</div>` : ''}</div>`;
  return `<div class="card integ"><div class="chead"><h3>Visão integrada</h3><span class="pill">MeuPrato + MeuTreino</span></div><div class="grid g4 ig">
   ${k(D.peso ? nf(uC(D.peso.atual, u)) + ' ' + u : '–', 'Peso', D.peso && D.peso.var30 != null ? `${D.peso.var30 > 0 ? '+' : ''}${nf(uC(D.peso.var30, u))} ${u} em 30 dias` : 'registre no MeuPrato')}
   ${k(D.adesao != null ? Math.round(D.adesao * 100) + '%' : '–', 'Plano alimentar', 'refeições seguidas, 7 dias')}
   ${k(D.t7 != null ? D.t7 : '–', 'Treinos', D.t30 != null ? `nos últimos 7 dias · ${D.t30} em 30 dias` : '')}
   ${k(D.min7 != null ? n0(D.min7) + ' min' : '–', 'Tempo treinando', 'últimos 7 dias')}
   ${k(D.rd7 != null ? Math.round(D.rd7) : '–', 'Prontidão média', 'últimos 7 dias')}
   ${k(D.sono7 != null ? nf(D.sono7, 1) + ' h' : '–', 'Sono médio', 'últimos 7 dias')}
   ${k(D.est7 != null ? nf(D.est7, 1) : '–', 'Estresse médio', '1 (baixo) a 5 (alto)')}
   ${k(D.vol != null ? n0(D.vol) : '–', 'Volume na semana', 'kg × repetições')}</div>
   <p class="note" style="margin-bottom:0">Junta o que você registra nos dois apps. Desligue o compartilhamento no Perfil quando quiser.</p></div>`;
}
export function rdHistHtml(c: CtxHist, pront: Pront, rdPer: number): string {
  const n = rdPer || 7, L = rdHistT(c, pront, n), ok = L.filter((x) => x.s != null);
  if (!Object.keys(pront || {}).length) return '';
  const W = n === 7 ? 280 : 600, bw = W / n, H = 110, mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null), ms = mean(ok.map((x) => x.s!)), prev = rdHistT(c, pront, n, rdAdd(c.hoje, -n)).filter((x) => x.s != null), mp = mean(prev.map((x) => x.s!));
  const av = (k: keyof RespostaProntidao) => mean(L.filter((x) => x.r && x.r[k] != null).map((x) => +(x.r![k] as number)));
  const hs = av('sh'), es = av('es'), rm = av('rm');
  const bars = L.map((x, i) => { const h = x.s != null ? Math.max(3, x.s / 100 * H) : 0, ck = rdClasse(x.s)[1], t = treinouApp(c, x.d); return `${x.s != null ? `<rect x="${i * bw + bw * 0.15}" y="${H - h}" width="${bw * 0.7}" height="${h}" rx="2" class="rdb ${ck}"><title>${br(x.d)}: ${x.s}</title></rect>` : ''}${t ? `<circle cx="${i * bw + bw / 2}" cy="${H + 8}" r="3" class="rdt"><title>${br(x.d)}: treino</title></circle>` : ''}`; }).join('');
  return `<div class="card"><div class="chead"><h3>Prontidão</h3><div class="segf" role="group" aria-label="Período"><button aria-pressed="${n === 7}" data-act="rd-per" data-n="7">7 dias</button><button aria-pressed="${n === 30}" data-act="rd-per" data-n="30">30 dias</button></div></div>
   <svg viewBox="0 0 ${W} ${H + 16}" class="rdchart" role="img" aria-label="Prontidão diária nos últimos ${n} dias"><line x1="0" x2="${W}" y1="${H - 75 / 100 * H}" y2="${H - 75 / 100 * H}" class="rdg"/><line x1="0" x2="${W}" y1="${H - 40 / 100 * H}" y2="${H - 40 / 100 * H}" class="rdg"/>${bars}</svg>
   <div class="rdkpi"><div><b>${ms != null ? Math.round(ms) : '–'}</b><span>média${mp != null && ms != null ? ` (${ms - mp >= 0 ? '+' : ''}${Math.round(ms - mp)} vs. período anterior)` : ''}</span></div><div><b>${hs != null ? nf(hs, 1) + ' h' : '–'}</b><span>sono médio</span></div><div><b>${es != null ? nf(es, 1) : '–'}</b><span>estresse (1 a 5)</span></div><div><b>${rm != null ? nf(rm, 1) : '–'}</b><span>recuperação (1 a 5)</span></div></div>
   <p class="note" style="margin-bottom:0">${ok.length} de ${n} dias respondidos. Linhas: 75 (boa) e 40 (baixa). Pontos embaixo: dias com treino.${enx(' Ver duas coisas mudando juntas não quer dizer que uma causou a outra.', '')}</p></div>`;
}
export function barrasSemanas(c: CtxHist): string {
  const seg0 = segDe(c.hoje), alvo = Math.max(1, ((c.cfg.diasSem as number[] | undefined) || []).length), W = 8, L = Array.from({ length: W }, (_, i) => { const s = addD(seg0, -(W - 1 - i) * 7); return [s, semanaSess(c, s).length] as [string, number]; }), mx = Math.max(alvo, ...L.map((x) => x[1]), 1);
  return `<svg viewBox="0 0 ${W * 44} 150" class="bars" role="img" aria-label="Treinos por semana nas últimas 8 semanas">${L.map(([s, n], i) => { const hh = n / mx * 110; return `<rect x="${i * 44 + 8}" y="${120 - hh}" width="28" height="${Math.max(hh, 2)}" rx="6" class="${n >= alvo ? 'okb' : 'b'}"/><text x="${i * 44 + 22}" y="${114 - hh}" text-anchor="middle" class="bv">${n || ''}</text><text x="${i * 44 + 22}" y="140" text-anchor="middle" class="bl">${br(s).slice(0, 5)}</text>`; }).join('')}<line x1="0" x2="${W * 44}" y1="${120 - alvo / mx * 110}" y2="${120 - alvo / mx * 110}" class="meta"/></svg>`;
}

/* ----- séries por músculo ----- */
const RECUP_H: Record<string, number> = { 'Peito': 60, 'Costas': 60, 'Ombros': 48, 'Bíceps': 48, 'Tríceps': 48, 'Quadríceps': 72, 'Posterior de coxa': 72, 'Glúteos': 60, 'Panturrilha': 48, 'Abdômen e core': 36 };
const gruposVol = () => Object.keys(RECUP_H);
const faixaVol = (c: CtxHist): [number, number] => ([[4, 10], [10, 16], [10, 20]] as [number, number][])[nivelN(c) - 1]!;
function volSemanaReal(c: CtxHist, seg: string): Record<string, number> {
  const v: Record<string, number> = {}, o: Record<string, number> = {}, G = gruposVol();
  for (const s of semanaSess(c, seg)) for (const it of s.itens || []) somaVol(v, (it.pd || EX[it.ex]?.pd) as string, (it.ser || []).filter((z) => !z.x).length);
  for (const g of G) if (v[g]) o[g] = Math.round(v[g]);
  return o;
}
function volSemanaPlan(c: CtxHist): Record<string, number> {
  if (!c.plano) return {};
  const P = c.plano as { dias: DiaPlano[] }, v = volGrupos(P), k = Math.max(1, ((c.cfg.diasSem as number[] | undefined) || []).length) / Math.max(1, P.dias.length), o: Record<string, number> = {};
  for (const g of gruposVol()) if (v[g]) o[g] = Math.round(v[g] * k);
  return o;
}
export function cardVolume(c: CtxHist, volOff: number): string {
  if (!pronto(c)) return '';
  const off = volOff || 0, seg = addD(segDe(c.hoje), -7 * off), R = volSemanaReal(c, seg), P = volSemanaPlan(c), [lo, hi] = faixaVol(c), G = gruposVol().filter((g) => P[g] || R[g]);
  if (!G.length) return '';
  const mx = Math.max(hi, ...G.map((g) => Math.max(R[g] || 0, P[g] || 0))), pc = (v: number) => Math.min(100, v / mx * 100);
  return `<div class="card"><div class="chead"><h3>Séries por músculo</h3><button class="btn ghost sm" data-act="vol-info" aria-label="Como as séries são contadas">${ico('info')}</button></div><div class="segf" role="group" aria-label="Semana" style="margin-bottom:10px"><button aria-pressed="${!off}" data-act="vol-sem" data-o="0">Esta semana</button><button aria-pressed="${off === 1}" data-act="vol-sem" data-o="1">Semana passada</button></div>
   <ul class="volg">${G.map((g) => { const r = R[g] || 0, p = P[g] || 0, st = r >= lo ? 'ok' : off === 0 ? 'cur' : r >= Math.min(lo, p) * 0.5 ? 'meio' : 'baixo'; return `<li><span class="vg-n">${esc(g)}</span><span class="vg-b" role="img" aria-label="${r} de ${p} séries planejadas"><span class="vg-f ${st}" style="width:${pc(r)}%"></span>${p ? `<span class="vg-p" style="left:${pc(p)}%"></span>` : ''}<span class="vg-z" style="left:${pc(lo)}%;width:${pc(hi) - pc(lo)}%"></span></span><span class="vg-v"><b>${r}</b>/${p || '–'}</span></li>`; }).join('')}</ul>
   <p class="note" style="margin-bottom:0">Barra: séries feitas · traço: planejadas na semana · faixa clara: ${lo} a ${hi} séries, o recomendado para o seu nível.</p></div>`;
}
export const VOL_INFO = `<h3 id="dlgTit">Como as séries são contadas</h3><p>Cada série concluída conta 1 para o músculo principal do exercício e meia série para os músculos que ajudam. Um supino, por exemplo, conta 1 para o peito e 0,5 para ombros e tríceps (Pelland et al., 2024).</p><p>A faixa clara é o volume semanal recomendado para o seu nível. As pesquisas mostram que mais séries por semana trazem mais ganho de massa muscular até cerca de 10 a 20 séries por músculo, com retorno cada vez menor depois disso.</p><p class="note">Iniciantes ganham bem com menos séries. Se estiver muito cansado ou com dores, priorize a recuperação.</p><div class="dlgbtns"><button class="btn" data-act="dlg-no" autofocus>Fechar</button></div>`;
/** lista dos exercícios com a carga parada e o que fazer (cartão do Progresso e janela "Ver dicas" da tela Hoje) */
const estagCorpo = (L: Estagnado[]): string => `<ul class="estag">${L.map((x) => `<li><b>${esc(EX[x.ex]!.n)}</b><span>sem melhora há ${x.sem} semana${x.sem > 1 ? 's' : ''} (${x.n} treinos)</span></li>`).join('')}</ul>
   <p class="note">Estagnar faz parte. O que costuma destravar:</p><ul class="refs"><li>Trocar por uma variação do mesmo movimento (botão Trocar no treino).</li><li>Mudar a faixa de repetições por algumas semanas.</li><li>Fazer uma semana leve se o cansaço estiver alto.</li><li>Dormir 7 horas ou mais e conferir se a proteína do dia está na meta.</li></ul>`;
export function cardEstag(c: CtxHist): string {
  if (ciclo(c).leve) return '';
  const L = estagnados(c);
  if (!L.length) return '';
  return `<div class="card"><div class="chead"><h3>Cargas paradas</h3></div>${estagCorpo(L.slice(0, 6))}</div>`;
}
/** janela "Ver dicas" da tela Hoje: mostra todos os exercícios contados no aviso */
export const dlgEstagHtml = (L: Estagnado[]): string => `<h3 id="dlgTit">Cargas paradas</h3>${estagCorpo(L)}<div class="dlgbtns"><button class="btn" data-act="dlg-no" autofocus>Fechar</button></div>`;

/* ----- condicionamento ----- */
function wodGraf(c: CtxHist, fmt: string): string {
  const L = wodHist(c, fmt).slice(0, 10).reverse();
  if (L.length < 2) return `<p class="note">Registre mais ${2 - L.length} vez${L.length === 1 ? '' : 'es'} para ver o gráfico.</p>`;
  const vs = L.map((s) => s.wod.v!), mn = Math.min(...vs), mx = Math.max(...vs), W = 320, H = 120, px = (i: number) => 16 + i * (W - 32) / (L.length - 1), inv = fmt === 'Por tempo', py = (v: number) => { const t = mx === mn ? 0.5 : (v - mn) / (mx - mn); return 18 + (inv ? t : 1 - t) * (H - 44); };
  const pts = L.map((s, i) => `${px(i).toFixed(1)},${py(s.wod.v!).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="wodg" role="img" aria-label="Evolução no ${fmt}"><polyline points="${pts}" class="wl"/>${L.map((s, i) => `<circle cx="${px(i).toFixed(1)}" cy="${py(s.wod.v!).toFixed(1)}" r="4" class="wp"/><text x="${px(i).toFixed(1)}" y="${(py(s.wod.v!) - 8).toFixed(1)}" text-anchor="middle" class="bv">${fmt === 'Por tempo' ? mmss(s.wod.v!) : s.wod.v}</text><text x="${px(i).toFixed(1)}" y="${H - 4}" text-anchor="middle" class="bl">${br(s.data).slice(0, 5)}</text>`).join('')}</svg>`;
}
export function cardWod(c: CtxHist): string {
  const F = ['AMRAP', 'EMOM', 'Por tempo'].filter((f) => wodHist(c, f).length);
  if (!F.length) return '';
  return `<div class="card"><div class="chead"><h3>Condicionamento (WOD)</h3></div>${F.map((f) => { const m = wodMelhor(c, f)!, u = wodHist(c, f)[0]!; return `<div class="wodbl"><div class="wodtop"><b>${f}</b><span class="note">última: ${wodTxt(u.wod)} · melhor: ${wodTxt(m.wod)}</span></div>${wodGraf(c, f)}</div>`; }).join('')}<p class="note" style="margin-bottom:0">${F.includes('Por tempo') ? 'No "Por tempo", quanto menor, melhor: a linha sobe quando você fica mais rápido. ' : ''}Compare só treinos com o mesmo tempo total.</p></div>`;
}

/* ----- tela ----- */
export interface OpcoesProgresso { pront: Pront; rdPer: number; volOff: number; u: UnidadePeso }
export function progressoHtml(c: CtxHist, o: OpcoesProgresso): string {
  const L = sessL(c), u = o.u;
  let h = vhead('progresso', 'Progresso', '', `<div class="pg-acts"><button class="btn sec sm" data-act="conq-ver">${ico('fogo')}Conquistas</button><button class="btn ghost sm" data-act="relat">${ico('pdf')}Relatório</button></div>`);
  if (!L.length) return h + `<div class="empty">Seu histórico aparece aqui depois do primeiro treino.<br>${pronto(c) ? '<a class="btn" href="#treino">Ir para o treino</a>' : '<a class="btn" href="#perfil" data-act="ir-wiz">Montar meu treino</a>'}</div>`;
  const mes = c.hoje.slice(0, 7), noMes = L.filter((s) => s.data.startsWith(mes)), seg = segDe(c.hoje), va = semanaSess(c, seg).reduce((t, s) => t + volSess(s), 0), vb = semanaSess(c, addD(seg, -7)).reduce((t, s) => t + volSess(s), 0);
  const rec: Record<string, { e: number; kg: number; r: number; data: string }> = {};
  for (const s of L) for (const it of s.itens || []) for (const x of it.ser) { const kg = +(x.kg ?? 0) || 0, r = +(x.r ?? 0) || 0; if (!kg || !r || ISO.has(it.ex) || ehAjuda(it.ex)) continue; const e = rm1(kg, r); if (!rec[it.ex] || e > rec[it.ex]!.e) rec[it.ex] = { e, kg, r, data: s.data }; }
  const R = Object.entries(rec).filter(([k]) => EX[k]).sort((a, b) => b[1].e - a[1].e).slice(0, 10);
  h += cardIntegrado(painelDadosT(c, o.pront), u);
  h += `<div class="grid g4" style="margin-bottom:18px"><div class="card kpi"><div class="lab">Treinos no mês</div><div class="val">${noMes.length}</div><div class="sub">${L.length} no total</div></div><div class="card kpi"><div class="lab">Sequência</div><div class="val">${seqSemanas(c)}</div><div class="sub">semanas no ritmo</div></div>
   <div class="card kpi"><div class="lab">Volume da semana</div><div class="val">${va ? n0(uC(va, u)) : '—'}</div><div class="sub">${u} × repetições${vb ? ` · semana passada: ${n0(vb)}` : ''}</div></div><div class="card kpi"><div class="lab">Tempo médio</div><div class="val">${Math.round(L.reduce((t, s) => t + (+(s.min ?? 0) || 0), 0) / L.length)} min</div><div class="sub">por treino</div></div></div>
   <div class="grid gmain"><div class="grid" style="align-content:start"><div class="card"><div class="chead"><h3>Treinos por semana</h3><span class="note">linha = sua meta</span></div><div class="fig">${barrasSemanas(c)}</div></div>
   <div class="card"><div class="chead"><h3>Histórico</h3></div><div class="hist"><ul>${L.slice(0, 30).map((s) => `<li><div class="grow"><b>Treino ${esc(s.dia)} · ${esc(s.nome || '')}</b><div class="when">${br(s.data)} · ${s.min || 0} min · ${seriesSess(s)} séries${volSess(s) ? ' · ' + n0(uC(volSess(s), u)) + ' ' + u : ''} · ${esc(LOCAIS[s.local as string]?.[0] || '')}</div></div><button class="btn ghost sm" data-act="ver-sess" data-id="${s.id}">Ver</button></li>`).join('')}</ul></div></div></div>
   <div class="grid" style="align-content:start">${rdHistHtml(c, o.pront, o.rdPer)}${cardWod(c)}${cardVolume(c, o.volOff)}${cardEstag(c)}<div class="card"><div class="chead"><h3>Recordes</h3><button class="btn ghost sm" data-act="rm-info" aria-label="O que é a força estimada">${ico('info')}</button></div>${R.length ? `<table><thead><tr><th>Exercício</th><th class="n">Melhor série</th><th class="n">1RM est.</th></tr></thead><tbody>${R.map(([k, v]) => `<tr><td>${esc(EX[k]!.n)}</td><td class="n">${kgf(v.kg, u)} ${u} × ${v.r}</td><td class="n"><b>${kgf(Math.round(v.e), u)} ${u}</b></td></tr>`).join('')}</tbody></table>` : '<p class="note">Registre as cargas nas séries para ver seus recordes.</p>'}</div></div></div>`;
  return h;
}

/* ----- diálogos ----- */
export function dlgSessHtml(c: CtxHist, id: string, u: UnidadePeso): string | null {
  const s = Object.values(c.sess).find((x) => x.id === id);
  if (!s) return null;
  return `<h3 id="dlgTit">Treino ${esc(s.dia)} · ${br(s.data)}</h3><p class="note">${esc(s.nome || '')} · ${s.min || 0} min · ${esc(LOCAIS[s.local as string]?.[0] || '')}${s.rpe ? ' · esforço: ' + esc(s.rpe) : ''}</p><ul class="sessl">${(s.itens || []).map((it) => `<li><b>${esc(EX[it.ex]?.n || it.ex)}</b><span>${it.ser.map((x) => `${x.kg ? kgf(+x.kg, u) + ' ' + u + ' × ' : ''}${x.r || '–'}${ISO.has(it.ex) ? ' s' : ''}`).join(' · ')}</span></li>`).join('')}${s.wod ? `<li><b>Condicionamento: ${esc((s.wod as Wod).fmt)} ${(s.wod as Wod).min} min</b><span>${wodTxt(s.wod as Wod)}</span></li>` : ''}</ul><div class="dlgbtns"><button class="btn danger sec" data-act="del-sess" data-id="${esc(id)}">${ico('lixo')}Apagar</button><button class="btn" data-act="dlg-no">Fechar</button></div>`;
}
const prTxt = (p: EventoPR, u: UnidadePeso) => (p.t === 'carga' ? `maior carga: ${kgf(p.kg, u)} ${u} × ${p.r} (antes ${kgf(p.antes, u)} ${u})` : p.t === 'reps' ? `${p.r} repetições com ${kgf(p.kg, u)} ${u} (antes ${p.antes})` : `força estimada ${kgf(Math.round(p.e!), u)} ${u} (${kgf(p.kg, u)} ${u} × ${p.r})`);
export function dlgConquistasHtml(c: CtxHist, u: UnidadePeso): string {
  const { lista, ev } = conquistas(c), cats = [...new Set(lista.map((m) => m.cat))], porEx: Record<string, EventoPR[]> = {};
  prUnicos(ev).forEach((e) => { (porEx[e.ex] = porEx[e.ex] || []).push(e); });
  return `<h3 id="dlgTit">Conquistas e recordes</h3><p class="note">Medalhas por constância, marcos e recordes válidos. Bronze, prata, ouro e platina indicam a dificuldade.</p>
   ${cats.map((k) => `<h4>${MED_ICO[k] || ''} ${esc(k)}</h4><div class="medgrid">${lista.filter((m) => m.cat === k).map((m) => `<div class="medit${m.ok ? '' : ' bloq'}">${medalha(m)}<div><b>${esc(m.t)}</b><small>${esc(m.d)}</small>${m.ok ? `<span class="pill ok">${MED_NOME[m.nv]}</span>` : `<div class="track" aria-hidden="true"><i style="width:${Math.round(m.prog / m.meta * 100)}%"></i></div><small>${m.prog} de ${m.meta}</small>`}</div></div>`).join('')}</div>`).join('')}
   <h4>Histórico de recordes por exercício</h4>${Object.keys(porEx).length ? `<div class="prex">${Object.entries(porEx).sort((a, b) => b[1].length - a[1].length).map(([k, L]) => `<details><summary><b>${esc(EX[k]?.n || k)}</b><small>${L.length} recorde${L.length > 1 ? 's' : ''}</small></summary><ul class="prs mini">${L.slice().reverse().map((p) => `<li><span>${br(p.data)}</span><span>${prTxt(p, u)}</span></li>`).join('')}</ul></details>`).join('')}</div>` : '<p class="note">Ainda sem recordes. Eles aparecem quando você supera uma marca anterior com carga e repetições registradas.</p>'}
   <p class="note">Força estimada pela fórmula de Epley, só com séries de 3 a 15 repetições. Carga maior com muito menos repetições não conta como recorde de carga.</p>
   <div class="dlgbtns"><button class="btn" data-act="dlg-no">Fechar</button></div>`;
}
export function relatorioHtml(c: CtxHist, pront: Pront, nome: string, u: UnidadePeso): string {
  const D = painelDadosT(c, pront) || ({} as Partial<PainelT>), k = cargaAppT(c), L = sessL(c).filter((s) => s.data >= addD(c.hoje, -29)), r = rdHistT(c, pront, 30).filter((x) => x.s != null), est = estagnados(c);
  return `<div class="relat"><h3 id="dlgTit">Relatório dos últimos 30 dias</h3><p class="note">${esc(nome)} · gerado em ${br(c.hoje)} · MeuTreino${integ(c, 'nutricao') && D.peso ? ' + MeuPrato' : ''}</p>
   <table><tbody><tr><td>Treinos de força</td><td class="n">${L.length}</td></tr><tr><td>Sessões na última semana (força e aeróbio)</td><td class="n">${k.d7}</td></tr><tr><td>Séries feitas</td><td class="n">${L.reduce((t, s) => t + seriesSess(s), 0)}</td></tr><tr><td>Volume (${u} × repetições)</td><td class="n">${n0(L.reduce((t, s) => t + volSess(s), 0))}</td></tr>
   <tr><td>Prontidão média</td><td class="n">${r.length ? Math.round(r.reduce((a, x) => a + x.s!, 0) / r.length) + ` (${r.length} dias)` : '–'}</td></tr>${D.peso ? `<tr><td>Peso</td><td class="n">${nf(uC(D.peso.atual, u))} ${u}${D.peso.var30 != null ? ` (${D.peso.var30 > 0 ? '+' : ''}${nf(uC(D.peso.var30, u))})` : ''}</td></tr>` : ''}${D.adesao != null ? `<tr><td>Refeições do plano seguidas (7 dias)</td><td class="n">${Math.round(D.adesao * 100)}%</td></tr>` : ''}</tbody></table>
   ${est.length ? `<p><b>Cargas paradas:</b> ${est.map((x) => esc(EX[x.ex]!.n)).join(', ')}.</p>` : ''}<p class="note">Relatório educativo. Leve a um profissional de Educação Física ou de saúde se quiser discutir os números.</p></div>
   <div class="dlgbtns noprint"><button class="btn sec" data-act="dlg-no">Fechar</button><button class="btn" data-act="relat-imprimir">Imprimir ou salvar PDF</button></div>`;
}
