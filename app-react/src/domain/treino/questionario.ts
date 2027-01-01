/**
 * Questionário do MeuTreino (31/12/2026): uma pergunta por tela, escolha única avança no toque, e um resumo no fim com
 * o treino pronto. Quem já tem treino entra direto no resumo e muda só o que quiser.
 * As telas são texto (HTML) como o resto do Perfil; coletaPasso lê o formulário e diz o que muda em cad e cfg.
 */
import { alturaCm, esc, num } from '../../shared/lib/format';
import { OBJ_NOME } from '../cadastro/questoes';
import { LB, paraTela, type UnidadePeso } from '../../shared/lib/unidades';
import { dorTitulo, nomeEstiloT, vhead } from './blocos';
import { EQ, LOCAIS } from './dados/biblioteca';
import { ASSIM_R, ASSIM_T, CONJ_OPC } from './dados/perfil';
import { EQ_OPC, ESP, ESTILOS_T, NIVEIS, OBJ, PARQ, REG } from './dados/regras';
import { dores } from './dor';
import { estiloT } from './nota';
import { idoso } from './perfil';
import { pronto, type CtxHist } from './sessoes';
import { INDICADO, sugestaoEstilo } from './sugestao';
import { dorListaHtml, migrarLims } from './telaPerfil';

export const PASSO = { objetivo: 0, voce: 1, nivel: 2, quando: 3, onde: 4, saude: 5, seguranca: 6, resumo: 7 } as const;
const N = PASSO.resumo;
const TITULO = ['Qual é o seu objetivo?', 'Sobre você', 'Você já treina?', 'Quando você treina?', 'Onde você treina?', 'Alguma dessas situações?', 'Alguma resposta é sim?'];
const DSEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const CASA = ['h', 'k', 'e', 'f', 'n', 's', 'q', 'c', 'w', 'o', 'r', 'a', 't', 'g'];

type G = Record<string, unknown>;
type Cad = Record<string, string | undefined>;
const lista = (x: unknown): string[] => (Array.isArray(x) ? (x as string[]) : []);

/** dados básicos completos e dentro dos limites (podem ter vindo do MeuPrato) */
const erroVoce = (idade: number | null, peso: number | null, alt: number | null, sexo: string, u: UnidadePeso): string =>
  !sexo || !idade || !peso || !alt ? 'Preencha todos os campos.'
    : idade < 12 || idade > 100 ? 'Idade entre 12 e 100 anos.'
      : peso < 30 || peso > 300 ? (u === 'lb' ? 'Peso entre 66 e 661 lb.' : 'Peso entre 30 e 300 kg.')
        : alt < 120 || alt > 230 ? 'Altura entre 120 e 230 cm.' : '';
/** primeira pergunta para quem ainda não tem treino: pula o que a pessoa já respondeu no MeuPrato */
export function primeiroPasso(c: CtxHist): number {
  const k = c.cad as Cad;
  if (!OBJ.includes(k.objetivo || '')) return PASSO.objetivo;
  return erroVoce(num(k.idade), num(k.peso), num(k.altura), k.sexo || '', 'kg') ? PASSO.voce : PASSO.nivel;
}
/** estilo escolhido; sem escolha, quem está começando recebe o sugerido */
export const estiloDe = (c: CtxHist): string => (!c.cfg.estiloT && !pronto(c) && sugestaoEstilo(c)) || estiloT(c);
/** o que grava junto com o estilo: a divisão volta a ser a do app quando se sai do Funcional */
export const cfgEstilo = (c: CtxHist, st: string): G => ({ estiloT: st, estilo: st === 'func' ? 'func' : c.cfg.estilo === 'func' ? 'auto' : c.cfg.estilo || 'auto' });

/** situações marcadas aqui; na primeira vez, as que a pessoa já marcou no MeuPrato */
export function situacoes(c: CtxHist): string[] {
  if (Array.isArray(c.cfg.esp)) return c.cfg.esp as string[];
  const p = String(c.cad.perfis || ''), o: string[] = [];
  if (/Gestante/.test(p)) o.push('g');
  if (/Pressão alta/.test(p)) o.push('h');
  if (/Diabetes/.test(p)) o.push('d');
  if (/Mounjaro/.test(p)) o.push('m');
  return o;
}

const escolha = (v: string, t: string, sub: string, on: boolean): string => `<button type="button" class="q-op" data-act="q-esc" data-v="${esc(v)}" aria-pressed="${on}"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
const ficha = (tipo: 'checkbox' | 'radio', nome: string, v: string, t: string, on: boolean, extra = ''): string => `<label class="q-ch"><input type="${tipo}" name="${nome}" value="${esc(v)}" ${on ? 'checked' : ''}${extra}><span>${t}</span></label>`;
const grupo = (t: string, h: string, extra = ''): string => `<fieldset class="q-gr"${extra}><legend>${t}</legend><div class="q-chs">${h}</div></fieldset>`;
const campo = (id: string, t: string, v: string, modo: string, un: string): string => `<label class="q-cp"><span>${t}</span><input id="${id}" inputmode="${modo}" value="${esc(v)}" autocomplete="off"><i>${un}</i></label>`;
const opt = (v: string, l: string, cur: unknown): string => `<option ${v === cur ? 'selected' : ''} value="${esc(v)}">${l}</option>`;

function passoHtml(c: CtxHist, p: number, u: UnidadePeso): string {
  const k = c.cad as Cad, g = c.cfg as G;
  if (p === PASSO.objetivo) return OBJ.map((o) => escolha(o, OBJ_NOME[o] || o, '', k.objetivo === o)).join('');
  if (p === PASSO.nivel) return NIVEIS.map(([n, d]) => escolha(n, n, d, g.nivel === n)).join('');
  if (p === PASSO.voce) return grupo('Sexo', ['Feminino', 'Masculino'].map((s) => ficha('radio', 'w_sexo', s, s, k.sexo === s)).join(''))
    + campo('w_idade', 'Idade', k.idade || '', 'numeric', 'anos')
    + campo('w_peso', 'Peso', k.peso ? (u === 'lb' ? String(Math.round(paraTela(+k.peso, u) * 10) / 10).replace('.', ',') : k.peso) : '', 'decimal', u)
    + campo('w_altura', 'Altura', k.altura || '', 'numeric', 'cm');
  if (p === PASSO.quando) {
    const d = lista(g.diasSem).length ? (g.diasSem as number[]) : [1, 3, 5];
    return grupo('De 2 a 6 dias.', [1, 2, 3, 4, 5, 6, 0].map((x) => ficha('checkbox', 'w_dia', String(x), DSEM[x]!, d.includes(x))).join(''))
      + grupo('Quanto tempo por treino?', [30, 45, 60, 75, 90].map((m) => ficha('radio', 'w_dur', String(m), m + ' min', +(g.duracao || 60) === m)).join(''));
  }
  if (p === PASSO.onde) {
    const L = lista(g.locais);
    return `<div class="q-ops">${Object.entries(LOCAIS).filter(([l]) => l !== 'viagem').map(([l, [n, , d]]) => `<label class="q-op"><input type="checkbox" name="w_local" value="${l}" ${L.includes(l) ? 'checked' : ''} data-ch="w-local"><b>${n}</b>${d && l !== 'casa' ? `<small>${d}</small>` : ''}</label>`).join('')}</div>`
      + grupo('O que você tem em casa?', CASA.map((e) => ficha('checkbox', 'w_eq', e, EQ[e]!, String(g.casaEq || '').includes(e))).join('') + '<p class="note">Sem nada? Montamos com o peso do corpo.</p>', ` id="w_casaBox"${L.includes('casa') ? '' : ' hidden'}`);
  }
  if (p === PASSO.saude) {
    const s = situacoes(c);
    return grupo('Saúde', ESP.map(([e, l]) => ficha('checkbox', 'w_esp', e, l, s.includes(e))).join(''))
      + `<fieldset class="q-gr"><legend>Alguma dor ou limitação?</legend><div id="dorBox">${dores(c).length ? dorListaHtml(c, true) : ''}</div><div class="q-chs">${Object.entries(REG).map(([r, x]) => `<button type="button" class="q-ch" data-act="q-dor" data-r="${r}">${x.n}</button>`).join('')}</div><p class="note">Tiramos do treino o que incomoda. O app não faz diagnóstico.</p></fieldset>`
      + (idoso(c) ? '<p class="note">Como você tem 65 anos ou mais, incluímos exercícios de equilíbrio.</p>' : '');
  }
  return `<div class="q-ops">${PARQ.map((q, i) => `<label class="q-op q-sim"><input type="checkbox" name="w_parq" value="${i}" ${lista(g.parq)[i] ? 'checked' : ''}><span>${q}</span></label>`).join('')}</div>`;
}

/** os dias do treino que vai ser salvo */
export const diasHtml = (dias: readonly { k: string; nome: string }[]): string => dias.map((d) => `<li><b>Treino ${d.k}</b> <span>${esc(d.nome)}</span></li>`).join('');

function ajustes(c: CtxHist, aberto: boolean): string {
  const g = c.cfg as G, as = (g.assim as { tipo?: string; reg?: string; lado?: string } | null) || {};
  const sel = (id: string, t: string, L: readonly (readonly [string, string])[], cur: unknown) => `<label class="f">${t}<select id="${id}">${L.map(([v, l]) => opt(v, l, cur)).join('')}</select></label>`;
  return `<details class="q-det" id="wAj"${aberto ? ' open' : ''}><summary>Ajustes finos (opcional)</summary>
   ${sel('w_foco', 'Foco extra', [['', 'Equilibrado'], ['inf', 'Mais pernas e glúteos'], ['sup', 'Mais parte de cima']], g.foco || '')}
   ${sel('w_cardio', 'Cardio', [['auto', 'Recomendado para meu objetivo'], ['sim', 'Quero mais cardio'], ['nao', 'Sem cardio por enquanto']], g.cardio || 'auto')}
   ${sel('w_conj', 'Exercícios conjugados (dois seguidos, sem descanso entre eles)', CONJ_OPC, g.conj || 'auto')}
   ${sel('w_as_tipo', 'Tem um lado do corpo diferente do outro?', ASSIM_T, as.tipo || 'nao')}
   <div id="wAsBox"${as.tipo ? '' : ' hidden'}>${sel('w_as_reg', 'Onde', ASSIM_R, as.reg || 'pernas')}${sel('w_as_lado', 'Qual lado é o mais fraco, menor ou mais curto?', [['esq', 'Esquerdo'], ['dir', 'Direito']], as.lado || 'esq')}</div>
   ${grupo('Equipamentos que você prefere', EQ_OPC.map(([e, n]) => ficha('checkbox', 'w_eqp', e, n, String(g.eqPref || '').includes(e))).join(''))}</details>`;
}

function resumoHtml(c: CtxHist, o: OpcoesQuestionario): string {
  const k = c.cad as Cad, g = c.cfg as G, st = estiloDe(c), sug = sugestaoEstilo(c), D = dores(c), sit = situacoes(c), sim = lista(g.parq).filter(Boolean).length;
  const peso = num(k.peso), dias = [1, 2, 3, 4, 5, 6, 0].filter((d) => ((g.diasSem as number[]) || []).includes(d));
  const L: [number, string, string][] = [
    [PASSO.objetivo, 'Objetivo', OBJ_NOME[k.objetivo || ''] || '—'],
    [PASSO.voce, 'Sobre você', `${k.sexo || '—'}, ${k.idade || '—'} anos, ${peso == null ? '—' : String(Math.round(paraTela(peso, o.u) * 10) / 10).replace('.', ',')} ${o.u}, ${k.altura || '—'} cm`],
    [PASSO.nivel, 'Experiência', String(g.nivel || '—')],
    [PASSO.quando, 'Dias e tempo', `${dias.map((d) => DSEM[d]).join(', ') || '—'} · ${g.duracao || 60} min`],
    [PASSO.onde, 'Locais', lista(g.locais).map((l) => LOCAIS[l]?.[0] || l).join(', ') || '—'],
    [PASSO.saude, 'Saúde e dores', [...sit.map((e) => ESP.find((x) => x[0] === e)?.[1] || e), ...D.map((d) => dorTitulo(d))].join(', ') || 'Nada marcado'],
    [PASSO.seguranca, 'Perguntas de segurança', sim ? `${sim} com sim` : 'Nenhuma com sim'],
  ];
  return `<div class="q-pronto"><b>${esc(nomeEstiloT(st))}${st === sug ? ' <em class="mn-selo">sugerido</em>' : ''}</b><small>${INDICADO[st] || ''}</small></div>
   <ul class="q-dias" id="wDias">${diasHtml(o.dias)}</ul>
   <details class="q-det" id="wEst"><summary>Trocar estilo</summary><div class="q-ops">${ESTILOS_T.map(([e, n]) => `<button type="button" class="q-op" data-act="q-estilo" data-v="${e}" aria-pressed="${e === st}"><b>${n}${e === sug ? ' <em class="mn-selo">sugerido</em>' : ''}</b><small>${INDICADO[e] || ''}</small></button>`).join('')}</div></details>
   <details class="q-det" id="wResp"${pronto(c) ? ' open' : ''}><summary>Suas respostas</summary>${L.map(([p, t, v]) => `<button type="button" class="q-li" data-act="q-ir" data-v="${p}"><span><small>${t}</small><b>${esc(v)}</b></span><i aria-hidden="true">›</i></button>`).join('')}</details>
   ${ajustes(c, o.ajustes)}`;
}

export interface OpcoesQuestionario { u: UnidadePeso; /** dias do treino gerado com as respostas (só no resumo) */ dias: readonly { k: string; nome: string }[]; /** ajustes finos abertos */ ajustes: boolean; /** já passou pelo resumo: a pergunta volta para ele */ completo: boolean }
export function questionarioHtml(c0: CtxHist, p: number, o: OpcoesQuestionario): string {
  const m = migrarLims(c0), c = m ? { ...c0, cfg: { ...c0.cfg, dores: m } } : c0, tem = pronto(c);
  if (p >= N) return vhead('perfil', tem ? 'Seu treino' : 'Seu treino está pronto', tem ? 'Toque no que quiser mudar.' : 'Confira e comece.')
    + `<form id="fWiz" class="q card" novalidate>${resumoHtml(c, o)}<div class="q-go"><button type="button" class="btn sec" data-act="${tem ? 'wiz-sair' : 'wiz-volta'}">${tem ? 'Cancelar' : 'Voltar'}</button><button class="btn" type="submit">${tem ? 'Salvar e refazer o treino' : 'Começar a treinar'}</button></div></form>`;
  const unica = p === PASSO.objetivo || p === PASSO.nivel, nada = p === PASSO.saude || p === PASSO.seguranca;
  const vazio = p === PASSO.saude ? !situacoes(c).length && !dores(c).length : !lista((c.cfg as G).parq).some(Boolean);
  const volta = o.completo || p > 0 ? '<button type="button" class="btn sec" data-act="wiz-volta">Voltar</button>' : '';
  const vai = unica ? '' : `<button class="btn" type="submit" id="wGo"${nada ? ' data-nada=""' : ''}>${nada && vazio ? 'Nenhuma dessas' : 'Continuar'}</button>`;
  return vhead('perfil', TITULO[p]!, o.completo ? '' : `Pergunta ${p + 1} de ${N}`)
    + `<form id="fWiz" class="q card" novalidate><div class="q-bar" aria-hidden="true"><i style="width:${Math.round(((p + 1) / N) * 100)}%"></i></div>${passoHtml(c, p, o.u)}<p class="err" id="wErr" role="alert"></p>${volta || vai ? `<div class="q-go">${volta}${vai}</div>` : ''}</form>`;
}

/** lê o formulário (valores por id, marcados por nome, e o valor do botão nas perguntas de um toque) */
export interface LeitorForm { v(id: string): string; chk(nome: string): string[]; toque?: string }
/** o que muda; em cfg, undefined apaga a chave. Texto = erro para mostrar */
export function coletaPasso(c: CtxHist, p: number, f: LeitorForm, u: UnidadePeso): string | { cad: G; cfg: G } {
  if (p === PASSO.objetivo) return OBJ.includes(f.toque || '') ? { cad: { objetivo: f.toque }, cfg: {} } : 'Escolha uma opção.';
  if (p === PASSO.nivel) return NIVEIS.some(([n]) => n === f.toque) ? { cad: {}, cfg: { nivel: f.toque } } : 'Escolha uma opção.';
  if (p === PASSO.voce) {
    const sexo = f.chk('w_sexo')[0] || '', idade = num(f.v('w_idade')), pt = num(f.v('w_peso')), alt = alturaCm(f.v('w_altura'));
    const peso = pt == null ? null : Math.round((u === 'lb' ? pt / LB : pt) * 10) / 10, e = erroVoce(idade, peso, alt, sexo, u);
    return e || { cad: { sexo, idade: String(idade), peso: String(peso), altura: String(alt) }, cfg: {} };
  }
  if (p === PASSO.quando) {
    const d = f.chk('w_dia').map(Number);
    return d.length < 2 || d.length > 6 ? 'Escolha de 2 a 6 dias.' : { cad: {}, cfg: { diasSem: d, duracao: +(f.chk('w_dur')[0] || 60) } };
  }
  if (p === PASSO.onde) {
    const l = f.chk('w_local');
    return l.length ? { cad: {}, cfg: { locais: l, casaEq: f.chk('w_eq').join('') } } : 'Escolha pelo menos um local.';
  }
  if (p === PASSO.saude) return { cad: {}, cfg: { esp: f.chk('w_esp') } };
  if (p === PASSO.seguranca) {
    const m = f.chk('w_parq').map(Number), parq = PARQ.map((_, i) => m.includes(i));
    // resposta diferente derruba a liberação médica dada antes
    return { cad: {}, cfg: { parq, ...(JSON.stringify(parq) !== JSON.stringify(c.cfg.parq || []) ? { parqLib: undefined } : {}) } };
  }
  const tipo = f.v('w_as_tipo');
  return { cad: {}, cfg: { foco: f.v('w_foco'), cardio: f.v('w_cardio') || 'auto', conj: f.v('w_conj') || 'auto', eqPref: f.chk('w_eqp').join(''), assim: tipo && tipo !== 'nao' ? { tipo, reg: tipo === 'dismetria' ? 'pernas' : f.v('w_as_reg') || 'pernas', lado: f.v('w_as_lado') || 'esq' } : null } };
}
