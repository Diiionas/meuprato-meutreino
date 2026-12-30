/**
 * Tela "Trocar ou criar treino" do MeuTreino (renderMontar, cardMontar, cardMontarIni, montInfo) e o caminho da troca:
 * aviso de troca cedo demais (guardaT, avalTroca), motivo (dlgNovo, nvExtra), candidato e prévia (candidato,
 * prevNovo). Geram a mesma marcação (texto) do original. O que o original guardava em S (montEst, montEq, montSel,
 * montEqAb) e em NV vem por parâmetro.
 */
import { addD, dt, esc } from '../../shared/lib/format';
import { vhead } from './blocos';
import { EQ_OPC, ESTILOS, ESTILOS_T } from './dados/regras';
import { LOCAIS } from './dados/biblioteca';
import { MOTIVOS } from './dados/perfil';
import { ico } from './icones';
import { divisao, divRecomendada, estiloAviso, gerarPlano, tempoDia } from './montagem';
import { estiloT, exsDoDia, type DiaPlano } from './nota';
import { nivelN } from './prescricao';
import { fmtR } from './progressao';
import { nomeEstiloT } from './blocos';
import { COMPAT } from './compat';
import { COMO_DIV, DIV_IGUAL, fichaEstilo, INDICADO_DIV, sugestaoEstilo } from './sugestao';
import { pronto, sessL, type CtxHist } from './sessoes';
import type { TreinoArq } from './telaPerfil';

export const CURTO: Record<string, string> = { auto: 'Recomendada', full: 'Corpo inteiro', ul: 'Superior / Inferior', ppl: 'Push / Pull / Legs', abc: 'ABC', abcd: 'ABCD', abcde: 'ABCDE', func: 'Funcional' };
type Plano = NonNullable<CtxHist['plano']> & { nome?: string; criado?: string; estiloT?: string; formato?: string; evitar?: string[] };

export function porqueDiv(c: CtxHist): string {
  const n = ((c.cfg.diasSem as number[] | undefined) || []).length, nv = nivelN(c);
  // com o mesmo total de séries, treinar o músculo mais vezes não dá mais massa: a frase fala só do lado prático
  if (!COMPAT.original && n <= 3) return n === 3 && nv === 3 ? 'Com 3 dias e mais experiência, dividir em empurrar, puxar e pernas deixa mais tempo para cada músculo.' : `Com ${n} dias por semana, o corpo inteiro em cada treino reparte bem as séries${nv <= 1 ? ' e ajuda a aprender os movimentos' : ''}.`;
  return n <= 3 ? `Com ${n} dias por semana, treinar o corpo inteiro em cada sessão faz cada músculo trabalhar ${n >= 2 ? '2 a 3' : '1'} vezes por semana, o que traz mais resultado${nv <= 1 ? ' e ajuda a aprender os movimentos' : ''}.` : n === 4 ? 'Com 4 dias, alternar parte de cima e de baixo treina cada músculo 2 vezes por semana com tempo de recuperação.' : 'Com 5 ou 6 dias, dividir por grupos de movimento mantém cada músculo 2 vezes por semana sem treinos longos demais.';
}
/** divisão que o app escolhe para os dias da pessoa no Tradicional, o único estilo em que a divisão vale */
const divRec = (c: CtxHist): string => divisao({ ...c, cfg: { ...c.cfg, estilo: 'auto' } }, Math.min(6, Math.max(1, ((c.cfg.diasSem as number[] | undefined) || []).length || 3)))[0];
/** quadro da divisão: para quem é, como funciona e se combina com os dias */
function fichaDivisao(c: CtxHist, sel: string, n: number): string {
  if (sel === 'auto') return `<b class="mf-t">${esc(divRec(c))}</b><span class="mf-p">${esc(porqueDiv(c))}</span>`;
  const e = ESTILOS.find((x) => x[0] === sel) || ESTILOS[0]!, av = estiloAviso(sel, n);
  return `<b class="mf-t">${esc(e[1])}</b><span class="mf-p">${esc(INDICADO_DIV[sel] || '')}</span><span class="mf-n">${esc(COMO_DIV[sel] || '')}</span>${av ? `<span class="mf-s av"><span>${esc(av)}</span> <span>Para seus dias, o app sugere:</span> <b>${esc(divRec(c))}</b></span>` : '<span class="mf-s">Combina com seus dias: pode manter.</span>'}`;
}
/** nome da divisão no título da seção */
export const divNome = (c: CtxHist, sel: string): string => (sel === 'auto' ? divRec(c) + ' (recomendada)' : CURTO[sel] || sel);
/** para quem a divisão é prática (30/12/2026) */
const indDiv = (k: string): string => (!COMPAT.original && INDICADO_DIV[k] ? `<br>${esc(INDICADO_DIV[k])}` : '');
export function montInfo(c: CtxHist, sel: string, n: number): string {
  if (!COMPAT.original) return fichaDivisao(c, sel, n);
  if (sel === 'auto') return `<b>O app decide:</b> ${esc(divRecomendada(c))}. ${esc(porqueDiv(c))}`;
  const e = ESTILOS.find((x) => x[0] === sel) || ESTILOS[0]!, av = estiloAviso(sel, n);
  return `<b>${esc(e[1])}.</b> ${esc(e[2])}${av ? `<br><span class="mav">Recomendação do app: ${esc(divRecomendada(c))}. ${esc(av)}</span>` : '<br><span class="mok">Combina com seus dias: pode manter.</span>'}`;
}
export const estiloHelp = (k: string, n: number): string => { const e = ESTILOS.find((x) => x[0] === k) || ESTILOS[0]!, av = estiloAviso(k, n); return esc(e[2]) + indDiv(k) + (av ? ` <b>${esc(av)}</b>` : ''); };
export function cardMontar(c: CtxHist): string {
  const temCad = ['sexo', 'idade', 'peso', 'objetivo'].every((k) => (c.cad as Record<string, unknown>)[k]);
  return `<div class="card hero"><svg class="deco" viewBox="0 0 200 200" fill="none" stroke="#fff" stroke-width="10"><path d="M50 60v80M150 60v80M25 80v40M175 80v40M50 100h100"/></svg><h2>Vamos montar seu treino</h2><p>${temCad ? 'Já trouxemos seus dados do MeuPrato. Faltam só algumas perguntas sobre sua rotina de treino.' : 'Responda 3 etapas rápidas: você, sua rotina e sua saúde. Leva uns 2 minutos.'}</p><a class="btn" href="#perfil" data-act="ir-wiz" style="margin-top:10px">Começar agora</a></div>`;
}
export interface EstadoMontar { montEst: string | null; montEq: string | null; montSel: string | null; montEqAb: boolean }
export const ESTADO_MONTAR0: EstadoMontar = { montEst: null, montEq: null, montSel: null, montEqAb: false };
/** cartão da tela (30/12/2026): escolha o estilo, veja para quem é, e só abra equipamentos e divisão se quiser mudar */
function cardMontarNovo(c: CtxHist, M: EstadoMontar, n: number, sel: string, est: string, eq: string): string {
  const sg = sugestaoEstilo(c), atual = estiloT(c);
  return `<div class="card montini mnova"><div class="mn-top"><p>Atual: <b>${esc((c.plano as Plano).nome)}</b> · ${esc(nomeEstiloT(atual))} · ${n} ${n === 1 ? 'dia' : 'dias'}/semana</p><a href="#perfil">Dias e locais</a></div>
   <h3>Estilo de treinamento</h3><div class="mtipos" role="radiogroup" aria-label="Estilo de treinamento">${ESTILOS_T.map(([k, l]) => `<button type="button" role="radio" aria-checked="${k === est}" class="mtipo" data-act="mont-est" data-v="${k}"><span>${esc(l)}</span>${sg && sg[0] === k ? '<span class="mn-selo">sugerido para você</span>' : k === atual ? '<span class="mat">atual</span>' : ''}</button>`).join('')}</div>
   <div class="mficha" aria-live="polite">${fichaEstilo(c, est, true)}</div>
   <details class="mdiv"${M.montEqAb ? ' open' : ''}><summary><span>Equipamentos</span><b>${eq ? esc(EQ_OPC.filter(([cc]) => eq.includes(cc)).map((x) => x[1]).join(', ')) : 'o que cada local oferece'}</b></summary><div class="eqchips">${EQ_OPC.map(([cc, l]) => `<button type="button" class="eqc" aria-pressed="${eq.includes(cc)}" data-act="mont-eq" data-v="${cc}">${esc(l)}</button>`).join('')}</div><p class="note">O treino dá prioridade ao que você marcar e troca por alternativas equivalentes quando falta algo.</p></details>
   ${est === 'trad' ? `<details class="mdiv"${M.montSel ? ' open' : ''}><summary><span>Divisão</span><b id="montDivNome">${esc(divNome(c, sel))}</b></summary>
    <div class="mtipos" role="radiogroup" aria-label="Divisão">${ESTILOS.filter((x) => x[0] !== 'func').map(([k]) => `<button type="button" role="radio" aria-checked="${k === sel}" class="mtipo" data-act="mont-tipo" data-v="${k}">${esc(CURTO[k] || k)}</button>`).join('')}</div>
    <div class="mficha" id="montAviso" aria-live="polite">${montInfo(c, sel, n)}</div><p class="note">${esc(DIV_IGUAL)}</p></details>` : ''}
   <div class="mn-acoes"><button type="button" class="btn" data-act="mont-prev">${ico('play')}Ver prévia do treino</button><button type="button" class="btn sec" data-act="refazer">Outros motivos</button></div>
   <p class="note">Você vê os exercícios antes de trocar. O treino atual fica guardado em Perfil → Treinos anteriores.</p></div>`;
}
export function cardMontarIni(c: CtxHist, M: EstadoMontar): string {
  const g = c.cfg as Record<string, unknown>, n = ((g.diasSem as number[]) || []).length, at = (g.estilo as string) || 'auto', sel = M.montSel || (at === 'func' ? 'auto' : at), est = M.montEst || estiloT(c), eq = M.montEq != null ? M.montEq : ((g.eqPref as string) || ''), eInfo = ESTILOS_T.find((x) => x[0] === est) || ESTILOS_T[0]!;
  if (!COMPAT.original) return cardMontarNovo(c, M, n, sel, est, eq);
  return `<div class="card montini"><div class="chead"><h3>Trocar ou criar treino</h3><a class="btn ghost sm" href="#perfil">Dias e locais</a></div>
   <p class="note" style="margin-top:0">Atual: <b>${esc((c.plano as Plano).nome)}</b> · ${esc(nomeEstiloT(estiloT(c)))} · ${n} ${n === 1 ? 'dia' : 'dias'}/semana</p>
   <span class="lab">1. Estilo de treinamento</span><div class="mtipos" role="radiogroup" aria-label="Estilo de treinamento">${ESTILOS_T.map(([k, l]) => `<button type="button" role="radio" aria-checked="${k === est}" class="mtipo" data-act="mont-est" data-v="${k}">${esc(l)}${k === estiloT(c) ? '<span class="mat">atual</span>' : ''}</button>`).join('')}</div>
   <p class="note mtinfo">${esc(eInfo[2])}</p>
   <details class="mdiv"${M.montEqAb ? ' open' : ''}><summary><span class="lab" style="display:inline">2. Equipamentos:</span> <b>${eq ? esc(EQ_OPC.filter(([cc]) => eq.includes(cc)).map((x) => x[1]).join(', ')) : 'o que cada local oferece'}</b></summary><div class="eqchips">${EQ_OPC.map(([cc, l]) => `<button type="button" class="eqc" aria-pressed="${eq.includes(cc)}" data-act="mont-eq" data-v="${cc}">${esc(l)}</button>`).join('')}</div><p class="note" style="margin:6px 0 0">O treino dá prioridade ao que você marcar e troca por alternativas equivalentes quando falta algo.</p></details>
   <details class="mdiv"${sel !== 'auto' ? ' open' : ''}><summary><span class="lab" style="display:inline">3. Divisão:</span> <b>${sel === 'auto' ? esc(divRecomendada(c)) + ' (recomendada)' : esc(CURTO[sel] || sel)}</b></summary>
    <div class="mtipos" role="radiogroup" aria-label="Divisão">${ESTILOS.filter((x) => x[0] !== 'func').map(([k]) => `<button type="button" role="radio" aria-checked="${k === sel}" class="mtipo" data-act="mont-tipo" data-v="${k}">${esc(CURTO[k] || k)}</button>`).join('')}</div>
    <p class="note mtinfo" id="montAviso">${montInfo(c, sel, n)}</p></details>
   
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn" data-act="mont-prev">${ico('play')}Ver prévia do treino</button><button type="button" class="btn sec" data-act="refazer">Outros motivos</button></div>
   <p class="note" style="margin-bottom:0">Você vê os exercícios antes de trocar. O treino atual fica guardado em Perfil → Treinos anteriores.</p></div>`;
}
export function montarHtml(c: CtxHist, M: EstadoMontar): string {
  if (!pronto(c)) return vhead('montar', 'Trocar ou criar treino') + cardMontar(c);
  return vhead('montar', 'Trocar ou criar treino', 'Escolha o estilo, os equipamentos e veja a prévia antes de trocar.', `<a class="btn sec" href="#inicio">‹ Voltar</a>`) + `<div class="montpage">${cardMontarIni(c, M)}</div>`;
}

/* ----- aviso de troca cedo demais ----- */
export const DIAS_MIN_T = 28;
const MOT_T = [['facil', 'O treino está muito fácil'], ['dificil', 'O treino está muito difícil'], ['naogosto', 'Não estou gostando dos exercícios'], ['desconforto', 'Estou sentindo desconforto'], ['objetivo', 'Quero mudar meu objetivo'], ['equip', 'Não tenho mais acesso aos equipamentos'], ['outro', 'Outro motivo']];
export const diasPlanoT = (c: CtxHist): number | null => { const P = c.plano as Plano | null; return P && P.criado ? Math.max(0, Math.floor((dt(c.hoje).getTime() - dt(P.criado).getTime()) / 864e5)) : null; };
export const trocasRecentesT = (c: CtxHist, treinos: TreinoArq[]): number => { const lim = addD(c.hoje, -30); return (treinos || []).filter((t) => (t.ate || '') >= lim).length; };
/** HTML do aviso, ou null quando a troca pode seguir direto */
export function guardaHtml(c: CtxHist, treinos: TreinoArq[], acao: string): string | null {
  if (!c.plano) return null;
  const d = diasPlanoT(c), n = trocasRecentesT(c, treinos), sess = sessL(c).filter((s) => s.data >= ((c.plano as Plano).criado || '')).length;
  if (d != null && d >= DIAS_MIN_T && n < 2) return null;
  const status = [d != null ? `Seu treino atual tem <b>${d} ${d === 1 ? 'dia' : 'dias'}</b> e ${sess} ${sess === 1 ? 'sessão feita' : 'sessões feitas'}. O recomendado é manter pelo menos 4 semanas (um mesociclo) antes de trocar.` : '', n ? `Você já trocou de treino <b>${n} ${n > 1 ? 'vezes' : 'vez'}</b> nos últimos 30 dias.` : ''].filter(Boolean);
  return `<h3 id="dlgTit">Antes de ${esc(acao)}: ainda não chegou o momento recomendado</h3>${status.map((x) => `<p style="margin:6px 0">${x}</p>`).join('')}
    <h4 style="margin-top:14px">Por que esperar</h4>
    <div class="arg"><span class="n">1</span><span><b>A progressão precisa de repetição.</b>A força cresce quando os mesmos exercícios são repetidos e a carga sobe aos poucos. Trocar a cada poucas semanas reinicia a fase de aprendizado, em que o ganho vem mais da técnica que do músculo.</span></div>
    <div class="arg"><span class="n">2</span><span><b>Trocar não acelera o resultado.</b>Num estudo em que os exercícios eram sorteados a cada sessão, os ganhos de força e de massa muscular foram parecidos com os de manter um programa fixo (Baz-Valle et al., PLoS One 2019). Variar ajuda na motivação: para isso, troque exercícios pontuais sem recomeçar o treino todo.</span></div>
    <div class="arg"><span class="n">3</span><span><b>Seu plano já se ajusta.</b>As cargas sobem quando você bate o topo da faixa de repetições, e há semana leve quando o cansaço acumula.</span></div>
    <fieldset class="chkset" style="margin-top:12px"><legend>Qual é o motivo da troca?</legend><div class="chks one">${MOT_T.map(([k, l]) => `<label class="chk"><input type="radio" name="gt_m" value="${k}" data-ch="gt-m"><span>${l}</span></label>`).join('')}</div></fieldset>
    <div id="gtAval"></div>
    <div class="dlgbtns"><button class="btn ghost" data-act="dlg-ok" id="gtOk" disabled>Trocar mesmo assim</button><button class="btn" data-act="dlg-no" autofocus>Manter meu treino</button></div>`;
}
/** o que aparece ao escolher o motivo (avalTroca): conteúdo de #gtAval, texto do botão e se ele fica desligado */
export function avalTroca(m: string): { html: string; ok: string; desligado: boolean } {
  const A = ({ facil: ['Antes de trocar, suba a carga', 'Se o treino está fácil, a melhor resposta é aumentar a carga ou as repetições: o plano já faz isso quando você bate o topo da faixa. Também posso diminuir a folga das séries (treinar mais perto do limite).', `<button type="button" class="btn sec sm" data-act="gt-facil">Deixar mais intenso sem trocar</button>`],
    dificil: ['Dá para aliviar sem trocar', 'Ative uma semana leve (uma série a menos em cada exercício) ou use mais folga nas séries. Se continuar pesado depois disso, aí vale trocar.', `<button type="button" class="btn sec sm" data-act="leve-on">Ativar semana leve</button>`],
    naogosto: ['Troque só o que incomoda', 'Use o botão Trocar no exercício para escolher um equivalente: os músculos trabalhados continuam os mesmos e a progressão não recomeça. Se quiser um treino todo novo, pode seguir.', ''],
    desconforto: ['Troca justificada', 'Desconforto é motivo para mudar. O melhor caminho é registrar onde dói: o treino tira só o que incomoda e inclui reforço da região.', `<button type="button" class="btn sec sm" data-act="dor-add">Registrar dor ou limitação</button>`],
    objetivo: ['Troca justificada', 'Com um objetivo novo, faz sentido montar outro treino. Ajuste o objetivo no questionário para a sugestão mudar junto.', `<button type="button" class="btn sec sm" data-act="refazer-ok">Refazer o questionário</button>`],
    equip: ['Troca justificada', 'Sem os equipamentos, o treino precisa mudar. Atualize seus locais e equipamentos e veja a prévia.', ''],
    outro: ['Conte o motivo', 'Descreva em poucas palavras para registrar no histórico.', ''] } as Record<string, string[]>)[m]!;
  const jus = ['desconforto', 'objetivo', 'equip'].includes(m);
  return { html: `<div class="alertabox ${jus ? 'ok' : ''}"><b>${esc(A[0])}</b><p style="margin:4px 0 8px">${esc(A[1])}</p>${A[2]}${m === 'outro' ? '<label class="f">Motivo<input type="text" id="gt_txt" maxlength="140" data-ch="gt-txt"></label>' : ''}</div>`, ok: jus ? 'Trocar o treino' : 'Trocar mesmo assim', desligado: m === 'outro' };
}

/* ----- motivo e prévia ----- */
export const dlgNovoHtml = (): string => `<h3 id="dlgTit">Criar um novo treino</h3><p class="note">Seu treino atual não muda até você confirmar, e fica guardado no histórico.</p>
   <form id="fNovo" novalidate><fieldset class="chkset"><legend>Por qual motivo deseja criar um novo treino?</legend><div class="chks one">${MOTIVOS.map(([k, l]) => `<label class="chk"><input type="radio" name="nv_m" value="${k}" data-ch="nv-m"><span>${l}</span></label>`).join('')}</div></fieldset>
   <div id="nvExtra"></div><span class="err" id="nvErr"></span>
   <div class="dlgbtns"><button type="button" class="btn sec" data-act="dlg-no">Cancelar</button><button type="button" class="btn" data-act="novo-cont">Continuar</button></div></form>`;
export function nvExtra(c: CtxHist, m: string): string {
  const g = c.cfg as Record<string, unknown>, n = ((g.diasSem as number[]) || []).length;
  return m === 'estilo' ? `<label class="f">Qual tipo de treino você prefere?<select id="nv_estilo" data-ch="nv-estilo">${ESTILOS.filter((x) => x[0] !== 'func').map(([k, l]) => `<option value="${k}" ${((g.estilo === 'func' ? 'auto' : g.estilo) || 'auto') === k ? 'selected' : ''}>${l}</option>`).join('')}</select><span class="help" id="nvEstHelp">${estiloHelp((g.estilo as string) || 'auto', n)}</span></label><p class="note">Seus dias, tempo e objetivo continuam iguais. Você vê a prévia antes de confirmar.</p>`
    : m === 'grupos' ? `<label class="f">Que grupos quer priorizar?<select id="nv_foco">${[['', 'Equilibrado'], ['inf', 'Mais pernas e glúteos'], ['sup', 'Mais parte de cima']].map(([v, l]) => `<option value="${v}" ${((g.foco as string) || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`
      : m === 'outro' ? `<label class="f">Conte em poucas palavras (opcional)<input type="text" id="nv_txt" maxlength="120"></label>`
        : m === 'freq' || m === 'horario' ? '<p class="note">Vamos abrir a etapa de dias, tempo e locais. Ao terminar, o treino é refeito para a nova rotina.</p>'
          : m === 'objetivo' ? '<p class="note">Vamos abrir o questionário desde o começo para você escolher o novo objetivo.</p>'
            : m === 'desconforto' ? '<p class="note">Vamos perguntar onde dói e quais movimentos incomodam, e então tirar esses exercícios do treino.</p>'
              : '<p class="note">Vamos sugerir outros exercícios para os mesmos músculos, mantendo seus dias, tempo e objetivo. Você vê a prévia antes de confirmar.</p>';
}
/** NV do original: o que a troca muda e de onde parte */
export interface NovoTreino { m: string; off: number; atuais: string[]; evitar: string[]; estilo: string | null; estiloT?: string | null; eqPref?: string | null; conj?: string | null; foco: string | null; txt: string; cand?: Plano }
const CHAVES = ['foco', 'estilo', 'estiloT', 'eqPref', 'conj'] as const;
export const comNV = (c: CtxHist, NV: NovoTreino): CtxHist => { const cfg = { ...c.cfg } as Record<string, unknown>; for (const k of CHAVES) if (NV[k] != null) cfg[k] = NV[k]; return { ...c, cfg: cfg as CtxHist['cfg'] }; };
export function idsAtuais(c: CtxHist): string[] { if (!c.plano) return []; const locs = [...((c.cfg.locais as string[]) || []), 'viagem'], o = new Set<string>(); for (const d of c.plano.dias as DiaPlano[]) for (const l of locs) for (const x of exsDoDia(c, d, l)) if (x) o.add(x.id); return [...o]; }
export function idsLocal(c: CtxHist): string[] { if (!c.plano) return []; const loc = ((c.cfg.locais as string[]) || ['academia'])[0]!, o = new Set<string>(); for (const d of c.plano.dias as DiaPlano[]) for (const x of exsDoDia(c, d, loc)) if (x) o.add(x.id); return [...o]; }
export function candidato(c: CtxHist, NV: NovoTreino): Plano {
  const p = gerarPlano(comNV(c, NV)) as unknown as Plano;
  p.evitar = NV.evitar;
  (p.dias as DiaPlano[]).forEach((d) => d.slots.forEach((s) => { s.rot = (s.rot || 0) + NV.off; }));
  return p;
}
/** monta a prévia e guarda o candidato em NV.cand */
export function prevNovoHtml(c: CtxHist, NV: NovoTreino): string {
  const cand = candidato(c, NV), loc = ((c.cfg.locais as string[]) || ['academia'])[0]!, cc = comNV({ ...c, plano: cand as never }, NV), L = (cand.dias as DiaPlano[]).map((d) => [d, exsDoDia(cc, d, loc)] as const);
  NV.cand = cand;
  const atuais = new Set(NV.atuais || NV.evitar), todos = L.flatMap(([, xs]) => xs), novos = todos.filter((x) => x && !atuais.has(x.id)).length, tot = todos.filter(Boolean).length;
  return `<h3 id="dlgTit">Prévia do novo treino</h3><p class="note">${esc(nomeEstiloT(cand.estiloT || 'trad'))} · ${esc(cand.nome)}${cand.formato === 'circuito' ? ' em circuito' : ''} · ${esc(LOCAIS[loc]![0])} · ${novos} de ${tot} exercícios diferentes do treino atual (marcados com ●).</p>
   ${L.map(([d, xs]) => `<div class="prevdia"><b>Treino ${d.k} · ${esc(d.nome)}</b> <small class="note">≈ ${tempoDia(d)} min</small><ol>${xs.map((x, i) => (x ? `<li>${atuais.has(x.id) ? '' : '<span class="novo" aria-label="novo">●</span> '}${esc(x.n)} <small>${d.slots[i]!.s}×${fmtR(x, d.slots[i]!)}${d.slots[i]!.bs === 1 && !d.circ ? ' · conjugado com o próximo' : ''}</small></li>` : '')).join('')}</ol></div>`).join('')}
   <div class="dlgbtns"><button type="button" class="btn sec" data-act="dlg-no">Manter o atual</button><button type="button" class="btn sec" data-act="novo-outra">Outra opção</button><button type="button" class="btn" data-act="novo-usar">Usar este treino</button></div>`;
}
