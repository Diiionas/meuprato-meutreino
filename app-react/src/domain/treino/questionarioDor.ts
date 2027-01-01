/**
 * Questionário de dor ou limitação do MeuTreino (abrirDor, dorEtapa, dorColeta, mapaCorpo e dorPorqueHtml do
 * original): 6 etapas com o mapa do corpo e o resumo do que muda no treino. Gera a mesma marcação (texto).
 */
import { esc } from '../../shared/lib/format';
import { dorTitulo, ladoTxt } from './blocos';
import { ALERTAS, REG } from './dados/regras';
import { cirRecente, exclDe, lombarDesce, provAuto, provEf } from './dor';
import { dorResumo } from './telaPerfil';
import type { Dor } from './tipos';

/** a dor sendo preenchida, com todos os campos do questionário */
export type DorQ = Dor & Record<string, unknown> & { tipo?: string; inicio?: string; padrao?: string; limMov?: string; quando?: string; semProb?: string[]; cotid?: string; diag?: string; fisio?: string; restr?: string; lesao?: string };
export const dorNova = (): DorQ => ({ reg: '', lado: '', ponto: '', tipo: '', inicio: '', padrao: '', int: 3, limMov: '', quando: '', provoca: [], semProb: [], cotid: '', carga: '', diag: '', fisio: '', restr: '', lesao: '', alertas: [] });

const DOR_COND = [['hernia', 'Sim, hérnia ou protrusão de disco'], ['nao', 'Não ou não sei']];
const CIR_OPC = [['nao', 'Não'], ['lca', 'Sim, ligamento (LCA)'], ['menisco', 'Sim, menisco'], ['outra', 'Sim, outra cirurgia']];
const CIR_T = [['6m', 'Menos de 6 meses'], ['12m', 'Entre 6 e 12 meses'], ['24m', 'Entre 1 e 2 anos'], ['mais', 'Mais de 2 anos']];
const HOT: [string, string, number, number][] = [['pescoco', '', 60, 40], ['ombro', 'dir', 38, 52], ['ombro', 'esq', 82, 52], ['cotovelo', 'dir', 28, 90], ['cotovelo', 'esq', 92, 90], ['punho', 'dir', 24, 124], ['punho', 'esq', 96, 124], ['quadril', 'dir', 46, 124], ['quadril', 'esq', 74, 124], ['joelho', 'dir', 47, 176], ['joelho', 'esq', 73, 176], ['tornozelo', 'dir', 48, 222], ['tornozelo', 'esq', 72, 222]];
const DET = ['Onde dói', 'Ponto e tipo', 'Como é', 'Movimentos', 'Histórico', 'Resumo'];

export function mapaCorpo(sel: DorQ | null): string {
  const corpo = '<circle cx="60" cy="20" r="12"/><path d="M54 31h12v10H54z"/><path d="M34 46c8-4 18-5 26-5s18 1 26 5c3 12 1 26-4 38 0 8 3 14 4 24 3 12 3 22 0 30l-7 2-6 84h-11l-2-74-2 74H47l-6-84-7-2c-3-8-3-18 0-30 1-10 4-16 4-24-5-12-7-26-4-38z"/><path d="M34 48c-6 6-9 18-10 34-1 14-4 32-2 46l7 1c1-14 3-30 6-46z"/><path d="M86 48c6 6 9 18 10 34 1 14 4 32 2 46l-7 1c-1-14-3-30-6-46z"/>';
  const hot = (r: string, l: string, x: number, y: number) => { const on = sel && sel.reg === r && (!REG[r]!.lado || sel.lado === l || sel.lado === 'ambos'); return `<g class="hot${on ? ' on' : ''}" data-act="dor-reg" data-r="${r}" data-l="${l}" role="button" tabindex="0" aria-label="${REG[r]!.n}${l ? ' ' + (l === 'esq' ? 'esquerdo' : 'direito') : ''}"><circle cx="${x}" cy="${y}" r="9"/></g>`; };
  const lomb = sel && sel.reg === 'lombar';
  return `<div class="mapa"><figure><svg viewBox="0 0 120 240" aria-hidden="false"><g class="cp">${corpo}</g>${HOT.map((h) => hot(...h)).join('')}</svg><figcaption>Frente<br><small>seu lado direito fica à esquerda da figura</small></figcaption></figure>
   <figure><svg viewBox="0 0 120 240"><g class="cp">${corpo}</g><g class="hot${lomb ? ' on' : ''}" data-act="dor-reg" data-r="lombar" data-l="" role="button" tabindex="0" aria-label="Lombar"><rect x="46" y="96" width="28" height="20" rx="8"/></g></svg><figcaption>Costas<br><small>toque na lombar</small></figcaption></figure></div>`;
}
const radios = (nome: string, ops: readonly (readonly string[])[], val: unknown) => `<div class="chks">${ops.map(([v, l]) => `<label class="chk"><input type="radio" name="${nome}" value="${v}" ${val === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
const checks = (nome: string, ops: readonly (readonly string[])[], vals: unknown) => `<div class="chks">${ops.map(([v, l]) => `<label class="chk"><input type="checkbox" name="${nome}" value="${esc(v)}" ${((vals as string[]) || []).includes(v!) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;

export function dorPorqueHtml(d: DorQ): string {
  const L: string[] = [], e = exclDe(d), au = provAuto(d);
  if (e.pd.size || e.id.size || e.tag) L.push('<b>Por que sai:</b> são os movimentos que mais carregam a região que dói. Tirar por um tempo deixa a dor acalmar sem parar de treinar o resto.');
  if (e.ok.size && !cirRecente(d)) L.push('<b>O que fica:</b> leg press e cadeira extensora, que deixam controlar a amplitude e mantêm as costas apoiadas.');
  if (d.reg === 'lombar' && d.cond === 'hernia') L.push('<b>Hérnia de disco:</b> saem carga nas costas, inclinar o tronco com peso e abdominais que dobram a coluna, porque comprimem e dobram o disco. As pernas treinam em máquinas com as costas apoiadas.');
  if (lombarDesce(d)) L.push('<b>Dor que desce para a perna:</b> corrida e saltos ficam de fora. Procure uma avaliação antes de voltar ao impacto.');
  if (d.reg === 'joelho' && d.cir && d.cir !== 'nao') L.push(({ '6m': '<b>Cirurgia há menos de 6 meses:</b> siga o protocolo do seu fisioterapeuta. Até a liberação, o treino evita agachar, escadas e impacto.', '12m': '<b>Cirurgia entre 6 e 12 meses:</b> impacto e saltos ficam de fora; o resto entra na amplitude sem dor.', '24m': '<b>Cirurgia há mais de 1 ano:</b> a cirurgia em si não limita mais o treino; vale a dor que você sente hoje.', mais: '<b>Cirurgia há mais de 1 ano:</b> a cirurgia em si não limita mais o treino; vale a dor que você sente hoje.' } as Record<string, string>)[d.cirTempo || ''] || '');
  if (REG[d.reg]?.letra) L.push('<b>Reforço:</b> um exercício leve da região no início do treino fortalece sem irritar.' + (d.reg === 'joelho' ? ' Segurar parado (isometria) costuma aliviar a dor no joelho.' : ''));
  L.push('<b>Como executar:</b> nos exercícios que ainda usam a região, 3 s para descer e 3 s para subir, só na amplitude sem dor (até 3 de 10).');
  L.push('<b>No dia seguinte:</b> o app pergunta como está a dor. Se piorou, a carga dos exercícios da região cai cerca de 20% no próximo treino.');
  if (provEf(d).some((k) => !au.includes(k))) L.push('<b>Volta gradual:</b> depois de 2 semanas sem piora, o app sugere trazer de volta um movimento por vez.');
  return `<h4>Por que essas mudanças</h4><ul>${L.filter(Boolean).map((x) => `<li>${x}</li>`).join('')}</ul>`;
}

/** uma etapa do questionário (o conteúdo do diálogo) */
export function dorEtapaHtml(d: DorQ, et: number, editando: boolean): string {
  const R = REG[d.reg];
  let h = '';
  if (et === 0) h = `<p class="note">Toque na região do desconforto no desenho ou escolha na lista.</p>${mapaCorpo(d)}
    <label class="f">Região<select id="dq_reg"><option value="">Escolha</option>${Object.entries(REG).map(([k, r]) => `<option value="${k}" ${d.reg === k ? 'selected' : ''}>${r.n}</option>`).join('')}</select></label>
    <fieldset class="chkset" id="dq_ladoBox" ${R && R.lado ? '' : 'hidden'}><legend>Qual lado?</legend>${radios('dq_lado', [['esq', 'Esquerdo'], ['dir', 'Direito'], ['ambos', 'Os dois']], d.lado)}</fieldset>`;
  if (et === 1) h = `<fieldset class="chkset"><legend>${esc(R!.n)}${R!.lado ? ' ' + ladoTxt(d) : ''}: onde exatamente?</legend>${radios('dq_ponto', R!.pontos.map((p) => [p, p]), d.ponto)}</fieldset>
    <fieldset class="chkset"><legend>O desconforto parece estar</legend>${radios('dq_tipo', [['art', 'Na articulação (dentro, "no osso")'], ['mus', 'No músculo'], ['ns', 'Não sei dizer']], d.tipo)}</fieldset>`;
  if (et === 2) h = `<fieldset class="chkset"><legend>Quando começou?</legend>${radios('dq_inicio', [['agudo', 'Há menos de 6 semanas'], ['sub', 'Entre 6 semanas e 3 meses'], ['cron', 'Há mais de 3 meses']], d.inicio)}</fieldset>
    <fieldset class="chkset"><legend>Como ele aparece?</legend>${radios('dq_padrao', [['const', 'Está quase sempre presente'], ['mov', 'Só em alguns movimentos'], ['apos', 'Só depois do treino ou de esforço']], d.padrao)}</fieldset>
    <label class="f">Intensidade quando aparece: <b id="dq_intv">${d.int}</b> de 10<input type="range" id="dq_int" min="0" max="10" step="1" value="${d.int}"><span class="help">0 = nenhuma dor · 5 = incomoda mas dá para treinar · 10 = a pior dor possível</span></label>
    <fieldset class="chkset"><legend>Limita o movimento da região?</legend>${radios('dq_limMov', [['sim', 'Sim, não consigo mexer totalmente'], ['nao', 'Não']], d.limMov)}</fieldset>
    <fieldset class="chkset"><legend>Durante o exercício, aparece</legend>${radios('dq_quando', [['durante', 'Durante'], ['depois', 'Depois'], ['ambos', 'Durante e depois'], ['ns', 'Ainda não treinei']], d.quando)}</fieldset>`;
  if (et === 3) h = `<fieldset class="chkset"><legend>Quais movimentos provocam o desconforto?</legend>${checks('dq_prov', R!.mov.map((m) => [m[0], m[1]]), d.provoca)}</fieldset>
    <fieldset class="chkset"><legend>E quais você faz sem problema?</legend>${checks('dq_sem', R!.mov.map((m) => [m[0], m[1]]), d.semProb)}</fieldset>
    <fieldset class="chkset"><legend>Incomoda no dia a dia (trabalho, casa, dormir)?</legend>${radios('dq_cotid', [['sim', 'Sim'], ['nao', 'Não']], d.cotid)}</fieldset>
    <fieldset class="chkset"><legend>Com e sem carga</legend>${radios('dq_carga', [['carga', 'Só dói quando há peso ou carga'], ['sempre', 'Dói mesmo sem peso'], ['ns', 'Não sei']], d.carga)}</fieldset>`;
  if (et === 4) h = `<label class="f">Algum profissional já deu um diagnóstico? (opcional)<input type="text" id="dq_diag" maxlength="120" value="${esc(d.diag)}" placeholder="Ex.: tendinopatia do supraespinhal"></label>
    <fieldset class="chkset"><legend>Já fez fisioterapia ou tratamento para isso?</legend>${radios('dq_fisio', [['fazendo', 'Sim, estou fazendo'], ['fez', 'Sim, já terminei'], ['nao', 'Não']], d.fisio)}</fieldset>
    <label class="f">Algum profissional deu orientação ou restrição? (opcional)<input type="text" id="dq_restr" maxlength="160" value="${esc(d.restr)}" placeholder="Ex.: evitar carga acima da cabeça por 2 meses"></label>
    <fieldset class="chkset"><legend>Já teve alguma lesão nessa região?</legend>${radios('dq_lesao', [['sim', 'Sim'], ['nao', 'Não']], d.lesao)}</fieldset>
    ${d.reg === 'lombar' ? `<fieldset class="chkset"><legend>Algum profissional já disse que é hérnia ou protrusão de disco?</legend>${radios('dq_cond', DOR_COND, d.cond || '')}</fieldset>` : ''}${d.reg === 'joelho' ? `<fieldset class="chkset"><legend>Já operou esse joelho?</legend>${radios('dq_cir', CIR_OPC, d.cir || '')}</fieldset><fieldset class="chkset"><legend>Se operou, há quanto tempo?</legend>${radios('dq_cirT', CIR_T, d.cirTempo || '')}</fieldset>` : ''}<fieldset class="chkset"><legend>Sente algum destes sinais? (sinais de alerta)</legend>${checks('dq_al', ALERTAS.map((a) => [a, a]), d.alertas)}</fieldset>`;
  if (et === 5) {
    const r = dorResumo(d), conf = (d.provoca || []).filter((k) => (d.semProb || []).includes(k));
    h = `<div class="card" style="box-shadow:none;border:1px solid var(--line)"><h4 style="margin:0 0 6px">${esc(dorTitulo(d))}${d.ponto ? ` · ${esc(d.ponto.toLowerCase())}` : ''}</h4><p class="note" style="margin:0">Intensidade ${d.int}/10 · ${({ agudo: 'há menos de 6 semanas', sub: 'entre 6 semanas e 3 meses', cron: 'há mais de 3 meses' } as Record<string, string>)[d.inicio || ''] || 'início não informado'}${d.diag ? ` · diagnóstico informado: ${esc(d.diag)}` : ''}</p></div>
     ${r.alerta ? `<div class="warn alertabox"><b>Recomendamos uma avaliação profissional</b> (médico ou fisioterapeuta) antes de treinar essa região${(d.alertas || []).length ? `, porque você marcou: ${esc(d.alertas!.join(', ').toLowerCase())}` : (d.int ?? 0) >= 8 ? ', porque a dor é forte' : cirRecente(d) ? ', porque a cirurgia foi há menos de 6 meses' : ', porque a dor irradia'}. Enquanto isso, o treino evita a região.</div>` : ''}
     <h4>O que muda no seu treino</h4><ul>${r.tira.length ? r.tira.map((t) => `<li>Sai: ${esc(t)}</li>`).join('') : '<li>Nenhum exercício precisa sair pelos movimentos que você marcou.</li>'}${r.reforco ? '<li>Entra um exercício de reforço da região, leve e no início do treino.</li>' : ''}${d.carga === 'carga' && (d.int ?? 0) < 7 && !exclDe(d).ok.size && !provAuto(d).length ? '<li>Como só dói com carga, mantivemos alguns exercícios com cargas leves. Use a regra da dor: até 5 de 10 é aceitável.</li>' : ''}${d.restr ? `<li>Siga a orientação do seu profissional: “${esc(d.restr)}”. Se ela pedir para evitar algo que ainda está no treino, troque o exercício.</li>` : ''}</ul>${dorPorqueHtml(d)}
     ${conf.length ? `<p class="note">Você marcou alguns movimentos como "provocam" e "sem problema" ao mesmo tempo. Consideramos que provocam, por segurança.</p>` : ''}
     <p class="note">O MeuTreino não faz diagnóstico. Ele só adapta o treino ao que você relatou.</p>`;
  }
  return `<h3 id="dlgTit">${editando ? 'Editar dor ou limitação' : 'Dor ou limitação'}</h3><div class="prog avprog">${DET.map((e, i) => `<div class="${i <= et ? 'on' : ''}${i === et ? ' cur' : ''}"><div class="bar"></div><span>${e}</span></div>`).join('')}</div>
   <form id="fDor" novalidate>${h}<span class="err" id="dqErr"></span><div class="dlgbtns"><button type="button" class="btn sec" data-act="dq-volta">${et ? 'Voltar' : 'Cancelar'}</button>${et < 5 ? '<button type="button" class="btn" data-act="dq-prox">Próximo</button>' : '<button type="button" class="btn" data-act="dq-salvar">Salvar</button>'}</div></form>`;
}

/** lê a etapa do formulário para a dor (muda d no lugar, como o original); devolve o erro ou '' */
export interface LeitorDor { val(id: string): string; rv(nome: string): string; cv(nome: string): string[] }
export function dorColeta(d: DorQ, et: number, f: LeitorDor): string {
  if (et === 0) { d.reg = f.val('dq_reg'); d.lado = REG[d.reg]?.lado ? f.rv('dq_lado') : ''; if (!d.reg) return 'Escolha a região.'; if (REG[d.reg]!.lado && !d.lado) return 'Escolha o lado.'; }
  if (et === 1) { d.ponto = f.rv('dq_ponto'); d.tipo = f.rv('dq_tipo'); if (!d.ponto) return 'Escolha onde exatamente.'; }
  if (et === 2) { d.inicio = f.rv('dq_inicio'); d.padrao = f.rv('dq_padrao'); d.int = +f.val('dq_int'); d.limMov = f.rv('dq_limMov'); d.quando = f.rv('dq_quando'); if (!d.inicio || !d.padrao) return 'Responda quando começou e como aparece.'; }
  if (et === 3) { d.provoca = f.cv('dq_prov'); d.semProb = f.cv('dq_sem'); d.cotid = f.rv('dq_cotid'); d.carga = f.rv('dq_carga'); if (!d.carga) return 'Diga se dói com ou sem carga.'; }
  if (et === 4) {
    d.diag = f.val('dq_diag').trim(); d.fisio = f.rv('dq_fisio'); d.restr = f.val('dq_restr').trim(); d.lesao = f.rv('dq_lesao'); d.alertas = f.cv('dq_al');
    if (d.reg === 'lombar') d.cond = f.rv('dq_cond');
    if (d.reg === 'joelho') { d.cir = f.rv('dq_cir'); d.cirTempo = d.cir && d.cir !== 'nao' ? f.rv('dq_cirT') : ''; if (d.cir && d.cir !== 'nao' && !d.cirTempo) return 'Diga há quanto tempo foi a cirurgia.'; }
  }
  return '';
}
