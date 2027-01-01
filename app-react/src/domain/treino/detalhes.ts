/**
 * Textos de cada exercício no treino: como fazer no par/bloco/circuito (metodoHtml), aquecimento específico
 * (aquecHtml) e cuidado com a dor (dorExecHtml). Geram a mesma marcação (texto) do original.
 */
import { COMPAT } from './compat';
import { esc } from '../../shared/lib/format';
import { paraTela, type UnidadePeso } from '../../shared/lib/unidades';
import { ISO } from './dados/biblioteca';
import { FICHA } from './dados/ficha';
import { ehCorpo, type DiaPlano, type Espaco } from './nota';
import { nivelN } from './prescricao';
import { diasEntre, dorPiorou, dorRegsEx, fmtDesc, kgf, type Sugestao } from './progressao';
import { cautela, type CtxHist } from './sessoes';
import type { Exercicio } from './tipos';

export const blocoLetra = (b: number): string => String.fromCharCode(65 + b);
const f1 = (n: number) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

export function metodoHtml(c: CtxHist, i: number, ex: Exercicio, sl: Espaco, dia: DiaPlano): string {
  const L: [string, string][] = [], prox = dia.slots[i + 1], ant = i > 0 ? dia.slots[i - 1] : null, circ = dia.circ || (c.plano && c.plano.formato === 'circuito');
  if (circ && sl.t !== 'R' && sl.cb != null && dia.circ && dia.circ.nb) {
    const C = dia.circ, bl = dia.slots.filter((x) => x.cb === sl.cb), m = bl.length, k = bl.indexOf(sl) + 1, ult = sl.cb === C.nb - 1;
    L.push(k === 1
      ? [`Bloco ${blocoLetra(sl.cb)}: como fazer`, `Faça 1 série de cada um dos ${m} exercícios deste bloco em sequência, ${C.work ? `por ${C.work} s, ` : ''}com uns ${C.trans || 15} s só para trocar. No fim do bloco, descanse ${fmtDesc(C.entreVoltas)} e repita: são ${C.voltas} voltas.${ult ? '' : ` Depois, descanse ${fmtDesc(C.entreBlocos)} e vá para o bloco ${blocoLetra(sl.cb + 1)}.`} Deixe os pesos do bloco separados antes de começar.`]
      : [`Bloco ${blocoLetra(sl.cb)} · exercício ${k} de ${m}`, k === m ? `Fim da volta: descanse ${fmtDesc(C.entreVoltas)} e volte ao 1º exercício do bloco.${ult ? '' : ` Depois da última volta, descanse ${fmtDesc(C.entreBlocos)} e siga para o bloco ${blocoLetra(sl.cb + 1)}.`}` : 'Logo depois, vá para o próximo exercício do bloco.']);
  } else if (circ && sl.t !== 'R') {
    const est = dia.slots.filter((x) => x.t !== 'R'), n = est.length, k = dia.slots.slice(0, i + 1).filter((x) => x.t !== 'R').length,
      v = (dia.circ && dia.circ.voltas) || 3, e = (dia.circ && (dia.circ as unknown as { entre?: number }).entre) || 90;
    L.push(k === 1 ? ['Circuito: como fazer', `Faça 1 série de cada estação em sequência, com 15 a 20 s só para trocar. No fim da volta, descanse ${e} s. São ${v} voltas. Deixe os pesos das estações separados antes de começar.`] : ['Estação ' + k + ' de ' + n, k === n ? `Fim da volta: descanse ${e} s e comece a próxima.` : 'Logo depois, vá para a próxima estação.']);
  } else {
    if (sl.bs && prox) L.push([sl.bs === 2 ? 'Bi-set com o próximo' : 'Conjugado com o próximo', sl.bs === 2 ? `Faça 1 série deste e, sem pausa, 1 série do próximo exercício (mesmo músculo). Descanse ${fmtDesc(prox.d)} depois do segundo.` : `Faça 1 série deste e, em até 30 s, 1 série do próximo exercício (músculo oposto). Descanse ${fmtDesc(prox.d)} depois do segundo.`]);
    if (ant && ant.bs) L.push([(ant.bs === 2 ? 'Bi-set' : 'Conjugado') + ': 2º exercício', `Depois desta série, descanse ${fmtDesc(sl.d)} e volte ao exercício anterior até completar as séries.`]);
  }
  /* a dica não vale quando o exercício do dia é outro: carregamento que virou prancha, salto trocado por agachamento */
  const foraDaDica = !COMPAT.original && ((/^Carregamento:/.test(sl.mod || '') && !/fazendeiro|carregamento|garcom/.test(ex.id)) || (/salte o mais/.test(sl.mod || '') && !ex.lim.includes('X')));
  if (!foraDaDica && (sl.skill || sl.pot || sl.mod)) L.push([sl.skill ? 'Habilidade' : sl.pot ? 'Potência' : sl.st === 'motor' ? 'Ritmo' : (sl.st === 'calis' || sl.st === 'cross') ? 'Dica do estilo' : 'Para a sua modalidade', sl.mod || '']);
  if (sl.t === 'R') L.push(['Reforço', 'Protege a região que você indicou em Dores e limitações. Faça devagar, sem dor.']);
  /* espectro de cargas: com séries perto da falha, cargas leves e pesadas dão ganho de massa parecido; a força máxima
     depende mais de carga alta (Schoenfeld et al., 2017). Útil quando falta carga em casa, na praça ou em viagem. */
  if (sl.t === 'P' && !sl.skill && !sl.pot && ehCorpo(ex) && !ISO.has(ex.id) && !['co', 'rf', 'eq', 'iso', 'ca'].includes(sl.pd)) L.push(['Sem carga extra?', 'Se ficar fácil na faixa indicada, faça mais repetições (até 20 a 30), parando a 1 ou 2 da falha. Para ganhar massa, o resultado é parecido com usar mais peso.']);
  if (sl.ond) L.push(['Dia moderado da semana', 'Neste treino as repetições deste exercício ficam entre 6 e 8; no outro dia em que ele aparece, a carga é mais pesada. Alternar assim aumenta mais a força em quem já treina há tempo.']);
  if (FICHA[ex.id]?.len && ['Hipertrofia', 'Recomposição corporal'].includes(c.cad.objetivo ?? '') && sl.t === 'A') L.push(['Foco na parte alongada', 'Desça devagar e use toda a amplitude embaixo, onde o músculo está alongado: é ali que este exercício mais estimula o ganho de massa.']);
  return L.filter((x) => x[1]).map(([t, x]) => `<div class="metodo"><b>${esc(t)}</b><span>${esc(x)}</span></div>`).join('');
}

/* aquecimento específico só onde precisa: primeiro exercício principal com carga de cada família de movimento
   (pernas, empurrar, puxar). Mais séries quando a carga é alta (poucas repetições) ou para avançados; menos com cansaço. */
const FAM_T: Record<string, string> = { ag: 'inf', qd: 'inf', un: 'inf', gl: 'inf', eh: 'emp', ev: 'emp', ph: 'pux', pv: 'pux' };
export function aquecHtml(c: CtxHist, i: number, ex: Exercicio, sl: Espaco, dia: DiaPlano, sg: Sugestao | null, AJ: string | null, u: UnidadePeso): string {
  if (sl.t !== 'P' || sl.skill) return '';
  if (sl.pot) return `<div class="aqesp"><b>Preparação</b><span>2 saltos leves, a cerca de metade do esforço, antes da 1ª série.</span></div>`;
  if (ISO.has(ex.id) || ehCorpo(ex)) return '';
  const f = FAM_T[sl.pd];
  for (let j = 0; j < i; j++) { const s = dia.slots[j]!; if (s.t === 'P' && !s.pot && !s.skill && FAM_T[s.pd] === f) return ''; }
  const nv = nivelN(c), pesado = (sl.lo ?? 0) <= 5;
  let L: [number, number][] = nv <= 1 ? [[50, 10]] : (pesado || nv >= 3) ? [[40, 8], [60, 5], [80, 2]] : [[50, 8], [70, 5]];
  if (AJ === 'reduzido' || AJ === 'recup' || cautela(c)) L = L.slice(0, Math.max(1, L.length - 1));
  const kg = sg && sg.kg ? Number(sg.kg) : null, barra = /b/.test(ex.eq || ''), maq = /^m/.test(ex.eq || ''), passo = barra ? 2.5 : maq ? 5 : 1, min = barra ? 20 : passo;
  const carga = (pc: number) => (kg
    ? (u === 'lb' ? (() => { const pl = barra ? 5 : maq ? 10 : 2.5; return `${f1(Math.max(barra ? 45 : pl, Math.round(paraTela(kg, u) * pc / 100 / pl) * pl))} lb`; })() : `${kgf(Math.max(min, Math.round(kg * pc / 100 / passo) * passo), u)} ${u}`)
    : `cerca de ${pc}% da carga do treino`);
  return `<div class="aqesp"><b>Aquecimento específico</b><ul>${L.map(([pc, n]) => `<li>1 × ${n} com ${carga(pc)}</li>`).join('')}</ul><small>Não conta como série do treino. Cerca de 1 min entre elas${nv <= 1 ? '; aproveite para treinar o movimento' : ''}.</small></div>`;
}

export function dorExecHtml(c: CtxHist, ex: Exercicio, sl: Espaco): string {
  if (sl.t === 'R' || sl.pot || ISO.has(ex.id)) return '';
  const L = dorRegsEx(c, ex);
  if (!L.length) return '';
  const her = L.some((d) => d.reg === 'lombar' && d.cond === 'hernia'), vol = L.some((d) => d.voltaDesde && diasEntre(String(d.voltaDesde), c.hoje) < 28);
  const P = ['3 s para descer e 3 s para subir, só na amplitude sem dor (até 3 de 10).'];
  if (her) P.push('Mantenha a lombar apoiada; se a dor descer pela perna, pare o exercício.');
  if (vol) P.push('Volta gradual: comece com amplitude menor e carga leve, e aumente a cada semana se a dor não piorar.');
  if (dorPiorou(c)) P.push('A dor piorou depois do último treino: use cerca de 20% menos carga hoje.');
  return `<p class="sug dorx"><b>Cuidado com a dor:</b> ${P.map((x) => `<span>${x}</span>`).join(' ')}</p>`;
}
