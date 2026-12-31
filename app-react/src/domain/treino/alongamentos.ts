/**
 * Alongamentos e mobilidade do treino (aquecimento e pós-treino): plano do coach pela dor e situações especiais
 * (mobPlano), lista de cada dia (alDe, alSugestao), dose e tempo, e os blocos do treino (alTreinoHtml, mobNotasHtml).
 * Os blocos geram a mesma marcação (texto) do original.
 */
import { esc } from '../../shared/lib/format';
import { anSvg } from './animacao';
import { EX, EXL_IDS, ISO } from './dados/biblioteca';
import { FICHA } from './dados/ficha';
import { ANIMS, DEMOS, IMG } from './dados/midia';
import { AL_SUG, FLEX_COL, MOB_NOTA } from './dados/mobilidade';
import { thumbEx } from './demonstracao';
import { dores, provEf } from './dor';
import { exsDoDia, type DiaPlano } from './nota';
import { idoso, temEsp } from './perfil';
import { COMPAT } from './compat';
import { ladosEx } from './progressao';
import type { CtxHist } from './sessoes';
import type { Exercicio } from './tipos';

const ICO_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class=""><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>';
const ICO_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class=""><path d="M5 12l5 5L20 7"/></svg>';
const ICO_TROCA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class=""><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>';

export const AL_MO = (): Exercicio[] => EXL_IDS.map((x) => EX[x]!).filter((x) => x && x.pd === 'mo');
/** contados em tempo, embora a lista ISO do original não marque: [dose, segundos no total, fica parado na posição] */
const DOSE_X: Readonly<Record<string, readonly [string, number, boolean]>> = {
  pombo: ['20–40 s cada lado', 80, true], couch_stretch: ['20–40 s cada lado', 80, true], sapo: ['20–40 s', 40, true],
  respiracao_diafrag: ['1–2 min', 90, false], liberacao_adutor: ['1 min cada lado', 120, false], liberacao_pe: ['1 min cada lado', 120, false],
};
const doseX = (id: string) => (COMPAT.original ? undefined : DOSE_X[id]);
const parado = (id: string): boolean => ISO.has(id) || !!doseX(id)?.[2];
export const AL_DIN = (): Exercicio[] => AL_MO().filter((x) => !parado(x.id));
export const AL_EST = (): Exercicio[] => AL_MO().filter((x) => parado(x.id));
const AL_INF = ['ag', 'qd', 'un', 'gl', 'fl', 'ex', 'pa'], AL_SUP = ['eh', 'ev', 'ph', 'pv', 'el', 'po', 'cr', 'bi', 'tr'];

export interface PlanoMob { aq: string[]; pos: string[]; ev: Map<string, string>; notas: string[] }
/* Prioriza o que ajuda cada caso e tira o que costuma irritar (ex.: flexão da coluna com hérnia ou osteoporose,
   dobra profunda do joelho com dor no joelho, deitar de costas na gestação). */
export function mobPlano(c: CtxHist): PlanoMob {
  const aq: string[] = [], pos: string[] = [], ev = new Map<string, string>(), N: string[] = [];
  const add = (L: string[], ids: string[]) => ids.forEach((i) => { if (EX[i] && !L.includes(i)) L.push(i); }),
    evitar = (ids: readonly string[], why: string) => ids.forEach((i) => { if (EX[i] && !ev.has(i)) ev.set(i, why); }),
    nota = (k: string) => { if (!N.includes(k)) N.push(k); };
  for (const d of dores(c)) {
    const prov = provEf(d), desce = /Desce/.test(d.ponto || ''), her = d.reg === 'lombar' && d.cond === 'hernia';
    if (d.reg === 'lombar') {
      if (her || desce || prov.includes('dobrar')) evitar(FLEX_COL, 'dobra a coluna para a frente');
      if (prov.includes('girar')) evitar(['torcao_sentado', 'rot_toracica_4ap', 'livro_aberto'], 'gira o tronco');
      if (desce) evitar(['alonga_isquio_deitado'], 'estica o nervo da perna');
      add(aq, ['gato_vaca', ...(her || desce ? ['cobra'] : ['livro_aberto']), ...(desce ? ['nervo_ciatico'] : []), 'bird_dog']);
      add(pos, ['alonga_flexor_quadril', 'alonga_gluteo_4', ...(COMPAT.original ? ['prancha_lat'] : [])]); // prancha é força, não alongamento: fica no treino
      if (her || desce) nota('centr');
      nota('lomb');
    }
    if (d.reg === 'joelho') { evitar(['agacha_profundo', 'quadril_9090', 'pombo', 'couch_stretch', 'sapo', 'crianca', 'alonga_quad_pe', 'groiner'], 'dobra muito o joelho com o peso do corpo'); add(aq, ['extensora_iso', 'mob_tornozelo', 'circulo_quadril']); add(pos, ['alonga_quad_deitado', 'alonga_flexor_quadril', 'alonga_panturrilha_parede']); nota('joelho'); }
    if (d.reg === 'pescoco') { if (desce) evitar(['alonga_pescoco'], 'estica os nervos do pescoço e do braço'); add(aq, ['pescoco_frente', 'circulo_ombros', 'livro_aberto']); add(pos, ['ext_toracica_rolo', ...(desce ? [] : ['alonga_pescoco']), 'respiracao_diafrag']); if (desce) nota('centr'); nota('pescoco'); }
    if (d.reg === 'ombro') {
      evitar(['alonga_peito', 'desloc_bastao'], 'força o ombro numa posição que costuma irritar');
      if (prov.includes('acima')) evitar(['alonga_dorsal', 'alonga_triceps'], 'leva o braço acima da cabeça');
      if (prov.includes('atras')) evitar(['alonga_biceps'], 'leva o braço para trás');
      add(aq, ['circulo_ombros', 'rot_ext_el', 'livro_aberto']); add(pos, ['alonga_ombro', 'ext_toracica_rolo']); nota('ombro');
    }
    if (d.reg === 'cotovelo') { add(aq, ['circulo_punhos', 'punho_el']); add(pos, ['alonga_antebraco', 'alonga_biceps']); nota('cotovelo'); }
    if (d.reg === 'punho') { evitar(['alonga_antebraco', 'inchworm', 'rot_toracica_4ap', 'preparo_punho'], 'apoia o peso nas mãos'); add(aq, ['circulo_punhos', 'punho_flex_h']); nota('punho'); }
    if (d.reg === 'quadril') {
      const vir = /virilha/.test(d.ponto || '') || prov.includes('agachar');
      if (vir) evitar(['pombo', 'sapo', 'agacha_profundo', 'joelhos_peito', 'groiner', 'crianca', 'quadril_9090'], 'dobra muito o quadril');
      add(aq, ['circulo_quadril', 'ponte', 'balanco_perna_lado']); add(pos, ['alonga_flexor_quadril', 'liberacao_gluteo', ...(vir ? [] : ['alonga_gluteo_4'])]); nota('quadril');
    }
    if (d.reg === 'tornozelo') { add(aq, ['circulo_tornozelo', 'mob_tornozelo', 'tibial']); add(pos, ['alonga_panturrilha_parede', 'alonga_soleo']); nota('tornozelo'); }
  }
  if (temEsp(c, 'g')) {
    evitar(['cobra', 'joelhos_peito', 'alonga_gluteo_4', 'alonga_isquio_deitado', 'ext_toracica_rolo', 'liberacao_dorsal', 'mcgill', 'dead_bug'], 'pede deitar de barriga para cima ou para baixo');
    evitar(['torcao_sentado', 'pombo', 'sapo'], 'força a amplitude ou gira o tronco');
    add(aq, ['gato_vaca', 'circulo_quadril', 'respiracao_diafrag']); add(pos, ['alonga_piriforme_sent', 'alonga_adutor', 'alonga_panturrilha_parede', 'alonga_lateral']); nota('gest');
  }
  if (temEsp(c, 'o') || temEsp(c, 'fv')) {
    evitar(FLEX_COL, 'dobra a coluna para a frente'); evitar(['torcao_sentado', 'rot_toracica_4ap'], 'gira o tronco com força'); evitar(['gato_vaca'], 'arredonda a coluna');
    if (temEsp(c, 'fv')) evitar(['liberacao_dorsal', 'ext_toracica_rolo', 'livro_aberto'], 'pressiona ou gira a coluna');
    add(aq, ['tandem_parado', 'ponta_pes_parado', 'circulo_tornozelo']); add(pos, ['alonga_peito', 'alonga_flexor_quadril', 'alonga_panturrilha_parede']); nota('osteo');
  }
  if (idoso(c)) { add(aq, ['tandem_parado', 'ponta_pes_parado', 'circulo_quadril', 'circulo_tornozelo']); add(pos, ['alonga_panturrilha_parede', 'alonga_peito', 'alonga_flexor_quadril']); nota('idoso'); }
  if (temEsp(c, 'h')) { add(pos, ['respiracao_diafrag']); nota('hip'); }
  if (temEsp(c, 'd')) nota('diab');
  const ok = (id: string) => !ev.has(id);
  return { aq: aq.filter(ok), pos: pos.filter(ok), ev, notas: N };
}
export function mobNotasHtml(c: CtxHist): string {
  const M = mobPlano(c);
  if (!M.notas.length) return '';
  return `<div class="card esp"><div class="chead"><h3>Mobilidade para você</h3></div><p class="note" style="margin-top:0">A sugestão pronta já segue estes cuidados e coloca primeiro o que ajuda no seu caso.</p><ul>${M.notas.map((k) => `<li>${MOB_NOTA[k]}</li>`).join('')}</ul></div>`;
}

export function alSugestao(c: CtxHist, dia: DiaPlano, t: 'aq' | 'pos'): string[] {
  const pds = dia.slots.map((s) => s.pd), inf = pds.some((p) => AL_INF.includes(p)), sup = pds.some((p) => AL_SUP.includes(p)), G = AL_SUG[t]!;
  const L = inf && sup ? [...G.inf!.slice(0, 3), ...G.sup!.slice(0, 3)] : inf ? [...G.inf!] : sup ? [...G.sup!] : [...G.inf!.slice(0, 2), ...G.sup!.slice(0, 2)];
  const M = mobPlano(c), pri = M[t], R: string[] = [];
  for (const id of [...pri, ...L]) if (EX[id] && !M.ev.has(id) && !R.includes(id)) R.push(id);
  return R.slice(0, pri.length ? Math.min(8, Math.max(6, pri.length)) : L.length);
}
/** aquecimento e pós-treino do dia: a lista escolhida, ou a sugestão do coach quando há cuidados */
export function alDe(c: CtxHist, k: string): { aq: string[]; pos: string[] } {
  const P = c.plano as (CtxHist['plano'] & { along?: Record<string, { aq?: unknown; pos?: unknown }> }) | null;
  const d = ((P && P.along) || {})[k] || {}, dia = P && P.dias ? P.dias.find((x) => x.k === k) : null;
  const M = dia && !Array.isArray(d.aq) && !Array.isArray(d.pos) ? mobPlano(c) : null;
  // 30/12/2026: o que já está no treino do dia não se repete no aquecimento nem no pós-treino. Numa lista salva, só saem
  // os exercícios de força (vieram da sugestão antiga); os alongamentos que a pessoa escolheu ficam
  let doDia: Set<string> | null = null;
  const noTreino = (id: string) => { if (!dia || COMPAT.original) return false; doDia ??= new Set(((c.cfg.locais as string[] | undefined) || ['academia']).flatMap((l) => exsDoDia(c, dia, l).map((x) => x?.id ?? ''))); return doDia.has(id); };
  const f0 = (t: 'aq' | 'pos') => (Array.isArray(d[t]) ? (d[t] as string[]).filter((id) => EX[id]) : (dia && M && (M[t] || []).length ? alSugestao(c, dia, t) : []));
  const f = (t: 'aq' | 'pos') => f0(t).filter((id) => !(noTreino(id) && !(Array.isArray(d[t]) && EX[id]!.pd === 'mo')) && !(!COMPAT.original && t === 'pos' && id === 'prancha_lat'));
  return { aq: f('aq'), pos: f('pos') };
}
export const alDose = (x: Exercicio): string => { const u = ladosEx(x.id), dx = doseX(x.id); return dx ? dx[0] : ISO.has(x.id) ? (u ? '20–40 s cada lado' : '20–40 s') : (u ? '8–10 repetições cada lado' : '8–10 repetições'); };
export const alMin = (L: string[]): number => Math.max(1, Math.round(L.reduce((t, id) => t + (doseX(id)?.[1] ?? (ISO.has(id) ? 40 : 45) * ((FICHA[id] || {}).uni ? 2 : 1)), 0) / 60));
export const alThumb = (x: Exercicio): string => (ANIMS[x.id] && !DEMOS[x.id] ? `<span class="exth fg anfig" aria-hidden="true">${anSvg(ANIMS[x.id]!, false)}</span>` : IMG.has(x.id) ? `<img class="exth" src="ex/${thumbEx(x.id)}" alt="" loading="lazy" width="64" height="43">` : '<span class="exth vazio" aria-hidden="true"></span>');

/** bloco de aquecimento ('aq') ou pós-treino ('pos') no treino; `ativo`: treino em andamento; `feitos`: marcados */
export function alTreinoHtml(c: CtxHist, dia: DiaPlano, t: 'aq' | 'pos', ativo: boolean, feitos: Record<string, boolean> = {}): string {
  const L = alDe(c, dia.k)[t];
  if (!L.length) return t === 'aq' && !ativo ? `<p class="note alvazio">${ICO_INFO}<span>Quer alongar antes ou depois? <a href="#alongamentos" data-act="al-ir" data-k="${dia.k}">Adicione aquecimento e pós-treino</a>.</span></p>` : '';
  const fe = feitos;
  return `<div class="card albloco" style="margin-bottom:12px"><div class="chead"><h3>${t === 'aq' ? 'Aquecimento' : 'Pós-treino'} <small class="al-q">${L.length} ${L.length === 1 ? 'exercício' : 'exercícios'} · ${alMin(L)} min</small></h3></div><ul class="alul">${L.map((id) => { const x = EX[id]!; return `<li class="${fe[id] ? 'on' : ''}">${ativo ? `<button class="tk" data-act="al-ok" data-k="${dia.k}" data-t="${t}" data-id="${id}" aria-pressed="${!!fe[id]}" aria-label="Concluir ${esc(x.n)}">${ICO_OK}</button>` : ''}<button class="alcomo" data-act="como" data-id="${id}">${alThumb(x)}<span><b>${esc(x.n)}</b><small>${alDose(x)}</small></span></button></li>`; }).join('')}</ul>${ativo ? '' : `<a class="btn ghost sm" href="#alongamentos" data-act="al-ir" data-k="${dia.k}" style="margin-top:8px">${ICO_TROCA}Editar</a>`}</div>`;
}
