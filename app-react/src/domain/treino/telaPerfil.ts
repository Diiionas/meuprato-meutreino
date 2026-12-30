/**
 * Tela Perfil do MeuTreino (renderPerfil) e o assistente "Montar meu treino" (etapaHtml, coletaEtapa), com os cartões
 * que ela mostra: dores, modalidades, conquistas, seu treino, idioma, seu plano (assinatura), comentários, lembretes,
 * aparência, unidade, treinos anteriores, integração, privacidade, ligação com o MeuPrato e metodologia.
 * Geram a mesma marcação (texto) do original.
 */
import { enderecoApp } from '../../shared/lib/enderecos';
import { COMPAT } from './compat';
import { br, esc, num } from '../../shared/lib/format';
import { LUC } from '../../shared/ui/icones-lucide';
import { LB, paraTela, type UnidadePeso } from '../../shared/lib/unidades';
import { diasAte, diasRestantes, emTeste, fimTeste, fmtRS, gatewayMP, NOME_APP, pixVelho, stAss, type App, type Assinatura, type EstadoVendas } from '../assinaturas/regras';
import { dorTitulo, nomeEstiloT, vhead } from './blocos';
import { conquistas, medalha } from './conquistas';
import { EQ, LIMS, LOCAIS, PAD } from './dados/biblioteca';
import { ASSIM_R, ASSIM_T, CONJ_OPC, DSEML, ETAPAS, INTEGRA_ITENS, MOD_DICA, MOD_ICO, MODALIDADES, MOTIVOS } from './dados/perfil';
import { INDICADO, SAUDE_NAO_INFORMADA, saudeInformada, SO_SUGESTAO, sugestaoEstilo, temCuidado } from './sugestao';
import { EQ_OPC, ESP, ESTILOS, ESTILOS_T, NIVEIS, OBJ, PARQ, REG } from './dados/regras';
import { dorAlerta, dores, exclDe } from './dor';
import { ico } from './icones';
import { estiloT, exsDoDia, type DiaPlano } from './nota';
import { idoso } from './perfil';
import { integ, pronto, type CtxHist } from './sessoes';
import type { Dor } from './tipos';

export const icoL = (n: string, cls = ''): string => (LUC[n] ? `<svg class="li ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LUC[n]}</svg>` : '');
const DSEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const somLigado = (c: CtxHist): boolean => c.cfg.som !== false;
export const botaoSom = (c: CtxHist): string => `<button type="button" class="btn ghost sm tsom" data-act="som" aria-pressed="${somLigado(c)}" aria-label="${somLigado(c) ? 'Desligar' : 'Ligar'} o apito do descanso" title="Apito no fim do descanso">${somLigado(c) ? '🔔' : '🔕'}</button>`;
export const estiloNome = (k: string): string => (ESTILOS.find((x) => x[0] === k) || ESTILOS[0]!)[1];
export { estiloAviso } from './montagem';
export const motivoTxt = (k: string | undefined): string => (k === 'restaurado' ? 'Voltou a um treino anterior' : k === 'dor' ? 'Dor ou limitação registrada' : (MOTIVOS.find((m) => m[0] === k) || [, k || ''])[1]!);

/* ----- dores ----- */
/** quem marcou as caixas antigas ganha um registro simples (migrarLims); devolve a lista nova ou null se nada muda */
export function migrarLims(c: CtxHist): Dor[] | null {
  if (Array.isArray(c.cfg.dores)) return null;
  const m: Record<string, string> = { O: 'ombro', J: 'joelho', L: 'lombar', P: 'punho' };
  return [...((c.cfg.lims as string) || '')].filter((k) => m[k]).map((k) => ({ reg: m[k]!, lado: REG[m[k]!]!.lado ? 'ambos' : '', ponto: '', tipo: 'ns', inicio: '', padrao: '', int: 3, provoca: [], semProb: [], carga: 'ns', alertas: [], antigo: 1, criado: c.hoje }) as unknown as Dor);
}
export function dorResumo(d: Dor): { tira: string[]; reforco: boolean; alerta: boolean } {
  const R = REG[d.reg]!, e = exclDe(d), pds = [...e.pd].map((p) => (PAD[p] ? PAD[p]![0].toLowerCase() : p)), n = e.id.size;
  const tira = [...pds.map((x) => 'exercícios de ' + x), ...(n ? [n + ' exercício' + (n > 1 ? 's' : '') + ' específico' + (n > 1 ? 's' : '')] : []), ...(e.tag.includes('X') ? ['impacto e saltos'] : []), ...(e.tag.includes('P') ? ['apoio sobre as mãos'] : []), ...(e.tag.includes('F') ? ['flexão da coluna'] : []), ...(e.tag.includes('S') ? ['exercícios deitado de bruços ou de costas'] : [])];
  return { tira, reforco: !!R.letra, alerta: dorAlerta(d) };
}
export function dorListaHtml(c: CtxHist, edit: boolean): string {
  const L = dores(c);
  return L.length ? `<ul class="dorlist">${L.map((d, i) => { const r = dorResumo(d); return `<li><div><b>${esc(dorTitulo(d))}</b><small>${esc(d.ponto || '')} · ${d.int}/10${r.alerta ? ' · <span class="warn-t">avaliação recomendada</span>' : ''}</small></div>${edit ? `<button type="button" class="btn ghost sm" data-act="dor-edit" data-i="${i}" aria-label="Editar ${esc(dorTitulo(d))}">${ico('edit')}</button><button type="button" class="btn ghost sm" data-act="dor-del" data-i="${i}" aria-label="Remover ${esc(dorTitulo(d))}">✕</button>` : ''}</li>`; }).join('')}</ul>` : '<p class="note">Nenhuma dor ou limitação registrada.</p>';
}

/* ----- modalidades ----- */
export function cardModsV(c: CtxHist, compacto: boolean, modsMudou: boolean): string {
  const M = (c.cfg.mods as string[] | undefined) || [];
  return `<div class="card mods"><div class="chead"><h3>Modalidades que você pratica</h3>${compacto ? '<a class="btn ghost sm" href="#perfil">Editar</a>' : ''}</div>
   ${compacto ? (M.length ? `<div class="modchips">${M.map((k) => `<span class="modchip on"><i aria-hidden="true">${MOD_ICO[k] || '•'}</i>${esc((MODALIDADES.find((x) => x[0] === k) || [, k])[1]!)}</span>`).join('')}</div>` : '<p class="note" style="margin:0">Nenhuma modalidade marcada. <a href="#perfil">Escolher</a></p>')
    : `<p class="note" style="margin-top:0">Toque para marcar ou desmarcar. Ajuda a adaptar o treino${integ(c, 'treino') ? ' e a nutrição no MeuPrato' : ''}.</p><div class="modchips">${MODALIDADES.map(([k, n]) => `<button type="button" class="modchip${M.includes(k) ? ' on' : ''}" aria-pressed="${M.includes(k)}" data-act="mod-tg" data-v="${k}"><i aria-hidden="true">${MOD_ICO[k] || '•'}</i>${esc(n)}</button>`).join('')}</div>
   <div id="modsRef" class="alertabox ok" style="margin-top:10px"${modsMudou && c.plano ? '' : ' hidden'}><p style="margin:0 0 8px">Modalidades salvas. O treino atual ainda não tem os ajustes para elas (potência, pegada, prevenção etc.).</p><button type="button" class="btn sm" data-act="mods-refazer">Refazer o treino com os ajustes</button></div>`}</div>`;
}
export function cardModDicas(c: CtxHist): string {
  const M = ((c.cfg.mods as string[] | undefined) || []).filter((k) => MOD_DICA[k]), L: [string, string][] = M.map((k) => [MODALIDADES.find((x) => x[0] === k)![1], MOD_DICA[k]!]);
  if (idoso(c)) L.push(['Mais de 65 anos', 'Equilíbrio 2 a 3 vezes por semana e exercícios de potência com cargas leves e movimentos rápidos ajudam a prevenir quedas.']);
  if (!L.length) return '';
  return `<div class="card"><div class="chead"><h3>Para complementar</h3></div><ul class="refs">${L.map(([n, t]) => `<li><b>${esc(n)}:</b> ${esc(t)}</li>`).join('')}</ul></div>`;
}
export const modalidadeTxt = (mods: string[]): string => mods.map((x) => (MODALIDADES.find((y) => y[0] === x) || [, x])[1]).join(', ');

/* ----- treinos anteriores ----- */
export interface TreinoArq { id: string; nome?: string; criado?: string; ate: string; motivo?: string; arquivado?: string; plano: { dias: DiaPlano[]; nome?: string; [k: string]: unknown } }
type PlanoP = NonNullable<CtxHist['plano']> & { nome?: string; criado?: string; alterado?: string; motivo?: string };
export function treinosHtml(c: CtxHist, treinos: TreinoArq[]): string {
  const L = treinos.slice().sort((a, b) => ((a.arquivado || '') < (b.arquivado || '') ? 1 : -1)), P = c.plano as PlanoP | null;
  return `<div class="card"><div class="chead"><h3>Treinos anteriores</h3></div>${P ? `<p class="note" style="margin-top:0">Atual: <b>${esc(P.nome)}</b>, criado em ${br(P.criado || c.hoje)}${P.alterado && P.alterado !== P.criado ? ` · alterado em ${br(P.alterado)}` : ''}${P.motivo ? ` · motivo: ${esc(motivoTxt(P.motivo).toLowerCase())}` : ''}.</p>` : ''}
   ${L.length ? `<ul class="dorlist">${L.slice(0, 10).map((t) => `<li><div><b>${esc(t.nome || 'Treino')}</b><small>${t.criado ? br(t.criado) : '—'} a ${br(t.ate)}${t.motivo ? ` · trocado por: ${esc(motivoTxt(t.motivo).toLowerCase())}` : ''}</small></div><button type="button" class="btn ghost sm" data-act="tr-ver" data-id="${esc(t.id)}">Ver</button><button type="button" class="btn sec sm" data-act="tr-usar" data-id="${esc(t.id)}">Usar</button></li>`).join('')}</ul>` : '<p class="note">Quando você criar um treino novo, o anterior fica guardado aqui e pode voltar a ser usado.</p>'}</div>`;
}
export function verTreinoHtml(c: CtxHist, t: TreinoArq): string {
  const p = t.plano, loc = ((c.cfg.locais as string[] | undefined) || ['academia'])[0]!, cc = { ...c, plano: p as never }, L = p.dias.map((d) => [d, exsDoDia(cc, d, loc)] as const);
  return `<h3 id="dlgTit">${esc(t.nome || 'Treino')}</h3><p class="note">Usado de ${t.criado ? br(t.criado) : '—'} a ${br(t.ate)}.</p>${L.map(([d, xs]) => `<div class="prevdia"><b>Treino ${d.k} · ${esc(d.nome)}</b><ol>${xs.map((x) => (x ? `<li>${esc(x.n)}</li>` : '')).join('')}</ol></div>`).join('')}<div class="dlgbtns"><button class="btn sec" data-act="dlg-no">Fechar</button><button class="btn" data-act="tr-usar" data-id="${esc(t.id)}">Voltar a usar</button></div>`;
}
/** plano novo a partir do gerado, como o original faz em novoPlano: guarda o motivo e repete as escolhas do anterior */
export function prepararNovo(gerado: PlanoP, velho: PlanoP | null, motivo: string, hj: string): PlanoP {
  const P = gerado;
  P.motivo = motivo;
  P.alterado = hj;
  if (velho) for (const d of (P.dias || []) as DiaPlano[]) { const o = ((velho.dias || []) as DiaPlano[]).find((x) => x.k === d.k && x.nome === d.nome); if (o) d.slots.forEach((s) => { const os = o.slots.find((z) => z.pd === s.pd && z.rot === s.rot); if (os && os.esc) s.esc = os.esc; }); }
  return P;
}

/* ----- cartões compartilhados ----- */
export function cardIntegra(c: CtxHist): string {
  return `<div class="card"><div class="chead"><h3>Integração com o MeuPrato</h3></div><p class="note" style="margin-top:0">Cada app funciona sozinho. Com a mesma conta, você escolhe o que os dois compartilham. Seus dados básicos (idade, sexo, altura, peso e objetivo) são da conta e valem para os dois.</p><div class="chks one">${INTEGRA_ITENS.map(([k, t, d]) => `<label class="chk"><input type="checkbox" data-ch="integra" value="${k}" ${integ(c, k) ? 'checked' : ''}><span><b>${t}</b><br><small class="note">${d}</small></span></label>`).join('')}</div></div>`;
}
export function cardPrivacidade(consent: { em?: string } | null): string {
  return `<div class="card"><div class="chead"><h3>Privacidade e dados</h3></div><p class="note" style="margin-top:0">O ${NOME_APP.treino} é uma ferramenta educativa e não substitui o acompanhamento de um profissional. Seus dados são seus: veja os termos, baixe uma cópia ou apague sua conta.</p>${consent && consent.em ? `<p class="note">Consentimento dado em ${br(consent.em.slice(0, 10))}.</p>` : ''}<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost sm" data-act="metodo-ver">Ciência e metodologia</button><button class="btn ghost sm" data-act="termos">Termos e privacidade</button><button class="btn sec sm" data-act="exportar-dados">Baixar meus dados</button><button class="btn danger sec sm" data-act="apagar-conta">Apagar minha conta</button></div></div>`;
}
interface I18NCard { opcoes?: () => string; lang?: string }
const I18N = (): I18NCard | undefined => (globalThis as { I18N?: I18NCard }).I18N;
export const cardIdioma = (): string => { const I = I18N(); return I && I.opcoes ? `<div class="card" id="cardIdioma"><div class="chead"><h3>Idioma</h3></div><p class="note" style="margin-top:0">Escolha o idioma do app. A escolha vale para o MeuPrato e o MeuTreino e fica salva na sua conta.</p>${I.opcoes()}</div>` : ''; };
const ST_ASS: Record<string, string> = { ativa: 'ativo', pendente: 'aguardando a confirmação do pagamento', recusado: 'pagamento recusado', pausada: 'pausada no Mercado Pago', cancelada: 'cancelada', cancelada_acesso: 'cancelada', expirada: 'vencida' };
type AssP = Assinatura & { id: string; tipo?: string; gateway?: string; status?: string; vencimento?: string; proximaCobranca?: string; planoNome?: string; plano?: string; valor?: number; periodo?: string; promo?: unknown; promoAte?: string; apps?: App[]; simulada?: boolean; criado?: string; inicio?: string };
/** "Seu plano" (meuPlanoHtml); E nulo enquanto as assinaturas não carregam */
export function meuPlanoHtml(E: EstadoVendas | null, hj: string, agoraMs: number): string {
  if (!E) return '';
  const en = I18N()?.lang === 'en';
  const a = (E.minhas as AssP[]).filter((x) => !pixVelho(x, agoraMs)).filter((x) => x.status !== 'cancelada' || (x.vencimento && x.vencimento >= hj)).sort((x, y) => ((x.criado || x.inicio || '') < (y.criado || y.inicio || '') ? 1 : -1))[0], bloq = E.vendas && E.vendas.bloquear;
  if (!a) return E.vendas && (E.vendas.teste || bloq || gatewayMP(E)) ? `<div class="card"><div class="chead"><h3>Seu plano</h3></div><p>${bloq && !E.admin ? (emTeste(E, hj) ? `<b>Teste grátis</b> até ${br(fimTeste(E)!)} (${diasRestantes(E, hj) <= 1 ? 'último dia' : 'faltam ' + diasRestantes(E, hj) + ' dias'}).` : 'Sem plano ativo: assine para continuar usando.') : 'Sem plano ativo.'}</p><button class="btn sec sm" data-act="ver-planos">Ver planos</button></div>` : '';
  const st = stAss(a, hj), px = a.tipo === 'pix', mp = a.gateway === 'mercadopago' && !px, det = st === 'ativa' ? `ativo até ${br(a.vencimento!)}${px ? (en ? ' · paid with Pix, no automatic renewal' : ' · pago com Pix, sem renovação automática') : ''}${a.proximaCobranca && mp ? ` · próxima cobrança em ${br(a.proximaCobranca)}` : ''}` : st === 'cancelada_acesso' ? `cancelada · acesso até ${br(a.vencimento!)}, sem novas cobranças` : ST_ASS[st] || st;
  const aviso = st === 'pendente' && px ? 'Pix aguardando pagamento. Abra o QR Code e pague no app do seu banco; o acesso é liberado sozinho em poucos segundos.' : st === 'ativa' && px && (diasAte(a.vencimento, hj) ?? 0) <= 7 ? 'Para continuar depois dessa data, pague de novo com Pix (o novo período começa quando este terminar) ou assine com cartão quando ele terminar.' : st === 'pendente' && mp ? 'O acesso é liberado quando o Mercado Pago confirmar o pagamento, o que costuma levar poucos minutos. Voltar do checkout não confirma o pagamento.' : st === 'recusado' ? 'A cobrança não foi aprovada. O Mercado Pago tenta de novo nos próximos dias; confira o cartão na sua conta do Mercado Pago ou assine com outro cartão.' : st === 'pausada' ? `A assinatura está pausada no Mercado Pago e não haverá cobranças até ser retomada lá.${a.vencimento && a.vencimento >= hj ? ' O acesso continua até ' + br(a.vencimento) + '.' : ''}` : '';
  return `<div class="card"><div class="chead"><h3>Seu plano</h3><span class="pill${st === 'ativa' ? ' ok' : ''}">${esc(({ ativa: 'ativo', pendente: 'pendente', recusado: 'recusado', pausada: 'pausada', cancelada: 'cancelada', cancelada_acesso: 'cancelada', expirada: 'vencida' } as Record<string, string>)[st] || st)}</span></div><p><b>${esc(a.planoNome || 'Plano')}</b> · ${esc(det)}${a.valor != null ? ` · ${fmtRS(a.valor)}${px ? (en ? ` for ${a.periodo === 'anual' ? '1 year' : '1 month'}` : ` por ${a.periodo === 'anual' ? '1 ano' : '1 mês'}`) : `/${a.periodo === 'anual' ? 'ano' : 'mês'}`}` : ''}${a.promo && a.promoAte ? ` (oferta até ${br(a.promoAte)})` : ''}</p>${aviso ? `<p class="note">${aviso}</p>` : ''}<p class="note">Inclui: ${(a.apps || []).map((x) => NOME_APP[x]).join(' e ')}.${a.simulada ? ' Assinatura de teste, sem cobrança.' : ''}</p><div style="display:flex;gap:8px;flex-wrap:wrap">${px && st === 'pendente' ? `<button class="btn sm" data-act="pix-ver" data-id="${esc(a.id)}">Ver QR Code do Pix</button>` : ''}${px && st === 'ativa' ? `<button class="btn sm" data-act="pagar-pix" data-id="${esc(a.plano)}">Renovar com Pix</button>` : ''}${(mp || (px && st === 'pendente')) && st !== 'cancelada_acesso' && st !== 'expirada' ? `<button class="btn sec sm" data-act="meu-consultar" data-id="${esc(a.id)}">Atualizar status</button>` : ''}${px && st === 'ativa' ? '' : px && st === 'pendente' ? `<button class="btn ghost sm" data-act="meu-cancelar" data-id="${esc(a.id)}">Cancelar Pix</button>` : ['ativa', 'pendente', 'recusado', 'pausada'].includes(st) ? `<button class="btn ghost sm" data-act="meu-cancelar" data-id="${esc(a.id)}">Cancelar assinatura</button>` : `<button class="btn sec sm" data-act="ver-planos">Ver planos</button>`}</div></div>`;
}

/* ----- assistente ----- */
const opt = (v: string, l: string, cur: unknown) => `<option ${v === cur ? 'selected' : ''} value="${esc(v)}">${esc(l || v)}</option>`;
function espIni(c: CtxHist): string[] {
  if (Array.isArray(c.cfg.esp)) return c.cfg.esp as string[];
  const p = String(c.cad.perfis || ''), o: string[] = [];
  if (/Gestante/.test(p)) o.push('g'); if (/Pressão alta/.test(p)) o.push('h'); if (/Diabetes/.test(p)) o.push('d'); if (/Mounjaro/.test(p)) o.push('m');
  return o;
}
/** questionário: para quem é o estilo escolhido e a sugestão pelo objetivo (30/12/2026) */
export function estAjudaHtml(c: CtxHist, k: string): string {
  const sg = sugestaoEstilo(c);
  return `<b>${esc(INDICADO[k] || '')}</b>${sg ? `<br><span>${esc(sg[1])}</span> <span>${esc(SO_SUGESTAO)}</span>${saudeInformada(c) || temCuidado(c) ? '' : ` <span>${esc(SAUDE_NAO_INFORMADA)}</span>`}` : ''}`;
}
export function etapaHtml(c: CtxHist, s: number, u: UnidadePeso): string {
  const k = c.cad as Record<string, string | undefined>, g = c.cfg as Record<string, unknown>;
  if (s === 0) return `<h2>Sobre você</h2><p class="note">${['sexo', 'idade', 'peso', 'altura'].some((x) => k[x]) ? 'Os dados que você já informou no MeuPrato vieram preenchidos. Se mudar aqui, muda lá também.' : 'Esses dados são compartilhados com o MeuPrato, para você não precisar preencher duas vezes.'}</p>
   <div class="grid2f"><label class="f">Sexo<select id="w_sexo">${opt('', 'Escolha', k.sexo)}${opt('Feminino', '', k.sexo)}${opt('Masculino', '', k.sexo)}</select></label><label class="f">Idade<input id="w_idade" inputmode="numeric" value="${esc(k.idade || '')}" placeholder="anos"></label>
   <label class="f">Peso (${u})<input id="w_peso" inputmode="decimal" value="${esc(k.peso ? (u === 'lb' ? String(Math.round(paraTela(+k.peso, u) * 10) / 10).replace('.', ',') : k.peso) : '')}"></label><label class="f">Altura (cm)<input id="w_altura" inputmode="numeric" value="${esc(k.altura || '')}"></label>
   <label class="f wide">Objetivo principal<select id="w_obj">${opt('', 'Escolha', k.objetivo)}${OBJ.map((o) => opt(o, '', k.objetivo)).join('')}</select></label></div>
   <fieldset class="chkset"><legend>Experiência com musculação</legend><div class="chks">${NIVEIS.map(([n, d]) => `<label class="chk"><input type="radio" name="w_nivel" value="${n}" ${g.nivel === n ? 'checked' : ''}><span><b>${n}</b><br><small class="note">${d}</small></span></label>`).join('')}</div></fieldset>`;
  if (s === 1) return `<h2>Sua rotina de treino</h2><fieldset class="chkset"><legend>Em quais dias você pode treinar?</legend><div class="dsem">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label class="chk"><input type="checkbox" name="w_dia" value="${d}" ${((g.diasSem as number[]) || []).includes(d) ? 'checked' : ''}><span>${DSEM[d]}</span></label>`).join('')}</div><p class="help">De 2 a 6 dias. Para quem está começando, 2 ou 3 já trazem ótimos resultados.</p></fieldset>
   <label class="f">Estilo de treinamento<select id="w_estT"${COMPAT.original ? '' : ' data-ch="w-est"'}>${ESTILOS_T.map(([kk, l]) => opt(kk, l, estiloT(c))).join('')}</select><span class="help">A divisão dos treinos (corpo inteiro, superior/inferior etc.) é definida pelo app de acordo com seus dias; dá para mudar depois no Início.</span>${COMPAT.original ? '' : `<span class="help" id="w_estInfo">${estAjudaHtml(c, estiloT(c))}</span>`}</label>
   <fieldset class="chkset"><legend>Equipamentos que você tem ou prefere usar</legend><div class="chks">${EQ_OPC.map(([cc, n]) => `<label class="chk"><input type="checkbox" name="w_eqp" value="${cc}" ${((g.eqPref as string) || '').includes(cc) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div><p class="help">O treino dá prioridade a esses equipamentos. Quando faltar algum, entra uma alternativa equivalente. Sem marcar nada, usamos o que cada local oferece.</p></fieldset>
   <label class="f">Tempo disponível por treino<select id="w_dur">${[30, 45, 60, 75, 90].map((m) => opt(String(m), m + ' minutos', String(g.duracao || 60))).join('')}</select></label>
    <label class="f">Exercícios conjugados (dois seguidos, sem descanso entre eles)<select id="w_conj">${CONJ_OPC.map(([kk, l]) => opt(kk, l, g.conj || 'auto')).join('')}</select><span class="help">Com conjugados cabem mais exercícios no mesmo tempo. Sem conjugados, o treino fica com menos exercícios e as mesmas séries.</span></label>
   <fieldset class="chkset"><legend>Onde você costuma treinar? Pode marcar mais de um.</legend><div class="chks">${Object.entries(LOCAIS).filter(([kk]) => kk !== 'viagem').map(([kk, [n, , d]]) => `<label class="chk"><input type="checkbox" name="w_local" value="${kk}" ${((g.locais as string[]) || []).includes(kk) ? 'checked' : ''} data-ch="w-local"><span><b>${n}</b>${d ? `<br><small class="note">${d}</small>` : ''}</span></label>`).join('')}</div><p class="help">O modo "Viagem (só o corpo)" fica sempre disponível no dia do treino.</p></fieldset>
   <fieldset class="chkset" id="w_casaBox" ${((g.locais as string[]) || []).includes('casa') ? '' : 'hidden'}><legend>O que você tem em casa?</legend><div class="chks">${['h', 'k', 'e', 'f', 'n', 's', 'q', 'c', 'w', 'o', 'r', 'a', 't', 'g'].map((cc) => `<label class="chk"><input type="checkbox" name="w_eq" value="${cc}" ${((g.casaEq as string) || '').includes(cc) ? 'checked' : ''}><span>${EQ[cc]}</span></label>`).join('')}</div><p class="help">Sem nada? Tudo bem: montamos com o peso do corpo.</p></fieldset>`;
  const as = (g.assim as { tipo?: string; reg?: string; lado?: string } | null) || {};
  return `<h2>Saúde e preferências</h2><fieldset class="chkset"><legend>Tem alguma dor ou limitação?</legend><div id="dorBox">${dorListaHtml(c, true)}</div><button type="button" class="btn sec sm" data-act="dor-add">${ico('mais')}Adicionar dor ou limitação</button><p class="help">Algumas perguntas rápidas sobre onde dói, como é e quais movimentos incomodam. Você continua treinando: tiramos só o que incomoda e incluímos reforço da região. O site não faz diagnóstico.</p></fieldset>
   <fieldset class="chkset"><legend>Alguma dessas situações?</legend><div class="chks">${ESP.map(([kk, l]) => `<label class="chk"><input type="checkbox" name="w_esp" value="${kk}" ${espIni(c).includes(kk) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div><p class="help">Ajustamos os exercícios e mostramos cuidados específicos.${idoso(c) ? ' Como você tem 65 anos ou mais, incluímos exercícios de equilíbrio.' : ''}</p></fieldset>
   <fieldset class="chkset"><legend>Tem um lado do corpo diferente do outro?</legend><label class="f">Tipo<select id="w_as_tipo">${ASSIM_T.map(([kk, l]) => `<option value="${kk}" ${as.tipo === kk ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="f">Onde<select id="w_as_reg">${ASSIM_R.map(([kk, l]) => `<option value="${kk}" ${as.reg === kk ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="f">Qual lado é o mais fraco, menor ou mais curto?<select id="w_as_lado"><option value="esq" ${as.lado === 'esq' ? 'selected' : ''}>Esquerdo</option><option value="dir" ${as.lado === 'dir' ? 'selected' : ''}>Direito</option></select></label><p class="help">Uma diferença pequena entre os lados é normal. O treino passa a ter exercícios de um lado só e começa sempre pelo lado mais fraco.</p></fieldset> <fieldset class="chkset"><legend>Prontidão para atividade física (PAR-Q+)</legend><p class="help" style="margin-top:0">Marque só as perguntas em que a resposta é <b>sim</b>.</p><div class="chks one">${PARQ.map((q, i) => `<label class="chk"><input type="checkbox" name="w_parq" value="${i}" ${((g.parq as unknown[]) || [])[i] ? 'checked' : ''}><span>${q}</span></label>`).join('')}</div></fieldset>
   <div class="grid2f"><label class="f">Foco extra (opcional)<select id="w_foco">${opt('', 'Equilibrado', g.foco || '')}${opt('inf', 'Mais pernas e glúteos', g.foco || '')}${opt('sup', 'Mais parte de cima', g.foco || '')}</select></label>
   <label class="f">Cardio<select id="w_cardio">${opt('auto', 'Recomendado para meu objetivo', g.cardio || 'auto')}${opt('sim', 'Quero mais cardio', g.cardio || 'auto')}${opt('nao', 'Sem cardio por enquanto', g.cardio || 'auto')}</select></label></div>`;
}
export function wizHtml(c0: CtxHist, wiz: number, u: UnidadePeso): string {
  const c = wiz === 2 ? comDores(c0) : c0;
  return vheadP('Montar meu treino', 'Etapa ' + (wiz + 1) + ' de 3') + `<div class="wiz card"><div class="prog">${ETAPAS.map((e, i) => `<div class="${i <= wiz ? 'on' : ''}"><div class="bar"></div><span>${e}</span></div>`).join('')}</div><form id="fWiz" novalidate>${etapaHtml(c, wiz, u)}<p class="err" id="wErr" role="alert"></p><div class="wizbtns">${wiz ? '<button type="button" class="btn sec" data-act="wiz-volta">Voltar</button>' : pronto(c) ? '<button type="button" class="btn sec" data-act="wiz-sair">Cancelar</button>' : '<span></span>'}<button class="btn" type="submit">${wiz < 2 ? 'Continuar' : pronto(c) ? 'Salvar e refazer o treino' : 'Montar meu treino'}</button></div></form></div>`;
}
/** lê o formulário da etapa (valores por id e caixas marcadas por nome); devolve o erro ou o que muda em cad e cfg */
export interface LeitorForm { v(id: string): string; chk(nome: string): string[] }
export function coletaEtapa(c: CtxHist, s: number, f: LeitorForm, u: UnidadePeso): string | { cad: Record<string, unknown>; cfg: Record<string, unknown>; tirar?: string[] } {
  if (s === 0) {
    const idade = num(f.v('w_idade')), pesoT = num(f.v('w_peso')), peso = pesoT == null ? null : Math.round((u === 'lb' ? pesoT / LB : pesoT) * 10) / 10 /* o dcv do MeuTreino não arredonda antes */, alt = num(f.v('w_altura')), niv = f.chk('w_nivel')[0];
    if (!f.v('w_sexo') || !idade || !peso || !alt || !f.v('w_obj') || !niv) return 'Preencha todos os campos.';
    if (idade < 12 || idade > 100) return 'Idade entre 12 e 100 anos.';
    if (peso < 30 || peso > 300) return u === 'lb' ? 'Peso entre 66 e 661 lb.' : 'Peso entre 30 e 300 kg.';
    if (alt < 120 || alt > 230) return 'Altura entre 120 e 230 cm.';
    return { cad: { sexo: f.v('w_sexo'), idade: String(idade), peso: String(peso), altura: String(alt), objetivo: f.v('w_obj') }, cfg: { nivel: niv } };
  }
  if (s === 1) {
    const d = f.chk('w_dia').map(Number), l = f.chk('w_local');
    if (d.length < 2 || d.length > 6) return 'Escolha de 2 a 6 dias.';
    if (!l.length) return 'Escolha pelo menos um local.';
    const eT = f.v('w_estT') || 'trad';
    return { cad: {}, cfg: { diasSem: d, estiloT: eT, estilo: eT === 'func' ? 'func' : (c.cfg.estilo === 'func' ? 'auto' : (c.cfg.estilo || 'auto')), duracao: +f.v('w_dur') || 60, conj: f.v('w_conj') || 'auto', locais: l, casaEq: f.chk('w_eq').join(''), eqPref: f.chk('w_eqp').join('') } };
  }
  const pq = f.chk('w_parq').map(Number), pqA = JSON.stringify(c.cfg.parq || []), pqN = PARQ.map((_, i) => pq.includes(i)), tipo = f.v('w_as_tipo');
  const cfg: Record<string, unknown> = { assim: tipo && tipo !== 'nao' ? { tipo, reg: tipo === 'dismetria' ? 'pernas' : (f.v('w_as_reg') || 'pernas'), lado: f.v('w_as_lado') || 'esq' } : null, esp: f.chk('w_esp'), parq: PARQ.map((_, i) => pq.includes(i)), foco: f.v('w_foco'), cardio: f.v('w_cardio') || 'auto' };
  return { cad: {}, cfg, tirar: JSON.stringify(pqN) !== pqA ? ['parqLib'] : [] };
}

/* ----- tela ----- */
const vheadP = (t: string, sub: string) => vhead('perfil', t, sub);
/** a lista de dores como o original a vê depois de migrarLims() */
const comDores = (c: CtxHist): CtxHist => { const m = migrarLims(c); return m ? { ...c, cfg: { ...c.cfg, dores: m } } : c; };
export interface OpcoesPerfil { email: string; u: UnidadePeso; tema: string; treinos: TreinoArq[]; consent: { em?: string } | null; modsMudou: boolean; vendas: EstadoVendas | null; agoraMs: number; /** CPF já mascarado (•••.456.789-••), '' sem CPF, undefined ainda lendo ou indisponível */ cpf?: string; /** cartão do colaborador já montado (colabHtml), '' para quem não tem cupom */ colab?: string }
/** CPF para pagamentos: obrigatório para pagar (dez/2026), mostrado só mascarado, com a finalidade explicada e a opção de apagar */
export function cardPagamento(cpf: string | undefined): string {
  if (cpf === undefined) return '';
  return `<div class="card cpfcard"><div class="chead"><h3>Dados para pagamento</h3></div><p class="note" style="margin-top:0">O CPF é obrigatório para pagar com Pix ou cartão. Ele só é usado para identificar você no pagamento pelo Mercado Pago e na nota fiscal. Não aparece para outras pessoas nem para a equipe no app, e você pode apagar quando quiser.</p>${cpf ? `<div class="cpfl"><span>CPF</span><b>${cpf}</b><button class="btn ghost sm" data-act="cpf-editar">Alterar</button><button class="btn ghost sm" data-act="cpf-apagar">Apagar</button></div>` : '<button class="btn sec sm" data-act="cpf-editar">Adicionar CPF</button>'}</div>`;
}
/** formulário do CPF (diálogo) */
export const dlgCpfHtml = (): string => `<h3 id="dlgTit">CPF para pagamentos</h3><form id="fCpf" novalidate><label class="f">CPF<input id="cpfIn" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="000.000.000-00" aria-describedby="cpfErr cpfNota"></label><span class="err" id="cpfErr" role="alert"></span><p class="note" id="cpfNota">Usado só no pagamento (Pix ou cartão) e na nota fiscal. Guardado separado do seu perfil, sem acesso pela equipe no app.</p><div class="dlgbtns"><button type="button" class="btn sec" data-act="dlg-no">Cancelar</button><button class="btn" type="submit">Salvar</button></div></form>`;
export function perfilHtml(c0: CtxHist, o: OpcoesPerfil): string {
  const c = comDores(c0);
  const g = c.cfg as Record<string, unknown>, k = c.cad as Record<string, string | undefined>, P = c.plano as PlanoP | null, u = o.u;
  const L = conquistas(c).lista;
  return vheadP('Perfil', esc(o.email)) + `<div class="card dorcard"><div class="chead"><h3>${icoL('triangle-alert')}Dores e limitações</h3><button class="btn sm" data-act="dor-add">${ico('mais')}Adicionar</button></div><p class="note" style="margin-top:0">Tudo o que estiver aqui é considerado antes de escolher cada exercício: o que pode piorar sai do treino, entra reforço para a região e as trocas só oferecem opções seguras.</p>${dorListaHtml(c, true)}</div>${cardModsV(c, false, o.modsMudou)}${cardModDicas(c)}<div class="grid gmain"><div class="grid" style="align-content:start"><div class="card conqp"><div class="chead"><h3>Suas conquistas</h3><button class="btn ghost sm" data-act="conq-ver">Ver tudo</button></div><div class="meds">${L.filter((m) => m.ok).map((m) => medalha(m)).join('') || '<p class="note" style="margin:0">Conclua o primeiro treino para ganhar a primeira medalha.</p>'}</div></div><div class="card"><div class="chead"><h3>Seu treino</h3><button class="btn sec sm" data-act="ir-wiz">${ico('edit')}Editar</button></div>
   <dl class="dl"><dt>Objetivo</dt><dd>${esc(k.objetivo || '—')}</dd><dt>Experiência</dt><dd>${esc((g.nivel as string) || '—')}</dd><dt>Estilo de treinamento</dt><dd>${esc(nomeEstiloT(estiloT(c)))}</dd><dt>Divisão</dt><dd>${esc(g.estilo && g.estilo !== 'auto' && g.estilo !== 'func' ? estiloNome(g.estilo as string) + ' (sua escolha)' : 'Definida pelo app' + (P ? ': ' + (P.nome as string).replace(/ \(.*\)$/, '').toLowerCase() : ''))}</dd><dt>Equipamentos</dt><dd>${esc(((g.eqPref as string) || '').split('').map((cc) => (EQ_OPC.find((x) => x[0] === cc) || [, cc])[1]).join(', ') || 'O que cada local oferece')}</dd><dt>Apito do descanso</dt><dd>${somLigado(c) ? 'Ligado' : 'Desligado'} ${botaoSom(c)}</dd><dt>Dias</dt><dd>${((g.diasSem as number[]) || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DSEML[d]).join(', ')}</dd><dt>Tempo</dt><dd>${g.duracao} min</dd><dt>Locais</dt><dd>${((g.locais as string[]) || []).map((kk) => LOCAIS[kk]![0]).join(', ')}</dd>${((g.locais as string[]) || []).includes('casa') ? `<dt>Em casa</dt><dd>${[...((g.casaEq as string) || '')].map((x) => EQ[x]).join(', ') || 'Só o peso do corpo'}</dd>` : ''}<dt>Limitações</dt><dd>${[...((g.lims as string) || '')].map((x) => LIMS.find((l) => l[0] === x)![1]).join(', ') || 'Nenhuma'}</dd><dt>Situações</dt><dd>${((g.esp as string[]) || []).map((kk) => ESP.find((x) => x[0] === kk)![1]).join(', ') || 'Nenhuma'}</dd></dl>
   <div class="acts2"><button class="btn sec" data-act="pdf">${ico('pdf')}Baixar ficha</button><a class="btn ghost" href="#montar">${ico('troca')}Trocar treino</a></div></div>
   ${cardIdioma()}${meuPlanoHtml(o.vendas, c.hoje, o.agoraMs)}${o.colab || ''}${cardPagamento(o.cpf)}<div class="card"><div class="chead"><h3>Comentários e sugestões</h3></div><p class="note" style="margin-top:0">Encontrou um problema ou tem uma ideia? Envie direto para a equipe.</p><button class="btn sec" data-act="fb-abrir">${icoL('sparkles')}Enviar comentário</button></div><div class="card"><div class="chead"><h3>Lembretes</h3></div><p class="note" style="margin-top:0">Alarme nos dias de treino (e do cardio) no calendário do seu celular, mesmo com o app fechado.</p><button class="btn sec" data-act="lembretes">${ico('relogio')}Criar lembretes no calendário</button></div><div class="card"><div class="chead"><h3>Aparência</h3></div><div class="segf" role="group" aria-label="Tema">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([v, l]) => `<button aria-pressed="${(o.tema || 'light') === v}" data-act="tema" data-v="${v}">${l}</button>`).join('')}</div><p class="note" style="margin-bottom:0">Automático segue o tema claro ou escuro do celular.</p></div><div class="card"><div class="chead"><h3>Unidade de peso</h3></div><div class="segf" role="group" aria-label="Unidade de peso">${[['kg', 'Quilos (kg)'], ['lb', 'Libras (lb)']].map(([v, l]) => `<button aria-pressed="${u === v}" data-act="unid" data-v="${v}">${l}</button>`).join('')}</div><p class="note" style="margin-bottom:0">${COMPAT.original ? 'Vale para cargas, anilhas, recordes e peso corporal, aqui e no MeuPrato. O que já foi registrado é convertido automaticamente.' : 'Unidade padrão para cargas, anilhas, recordes e peso corporal, aqui e no MeuPrato. Na tela do treino, o botão kg ⇄ lb muda só aquele exercício. O que já foi registrado é convertido automaticamente.'}</p></div>${treinosHtml(c, o.treinos)}${cardIntegra(c)}${cardPrivacidade(o.consent)}

   <div class="card"><div class="chead"><h3>Ligado ao MeuPrato</h3></div><p class="note">Você usa a mesma conta nos dois sites. Seu peso, objetivo e dias de treino são compartilhados. Cada treino concluído aparece no MeuPrato e aumenta sua meta de água do dia.</p><a class="btn sec" href="${enderecoApp('prato')}" target="_blank" rel="noopener">${ico('prato')}Abrir o MeuPrato ${ico('ext')}</a></div></div>
   <div class="grid" style="align-content:start"><div class="card" data-dobra><div class="chead"><h3>Como seu treino é montado</h3></div><ul class="refs"><li><b>Demonstrações:</b> fotos do free-exercise-db (domínio público); ilustrações: Exercise data by <a href="https://repdb.co" target="_blank" rel="noopener nofollow">RepDB (repdb.co)</a>; animações desenhadas pelo MeuTreino.</li><li><b>Séries, cargas e frequência</b> seguem a diretriz do American College of Sports Medicine de 2026, que reuniu 137 revisões sistemáticas: todos os grandes grupos musculares pelo menos 2 vezes por semana e cerca de 10 séries por músculo por semana para ganhar massa.</li><li><b>Folga de repetições:</b> chegar perto da falha ajuda a ganhar músculo; para força, parar 3 a 5 repetições antes funciona tão bem (Robinson et al., 2024).</li><li><b>Descanso:</b> mais de 60 segundos entre séries traz pequena vantagem; acima de 90 segundos, não muda (Singer et al., 2024).</li><li><b>Músculo alongado:</b> para ganhar massa, damos preferência a exercícios que carregam o músculo alongado, como o tríceps acima da cabeça e a rosca inclinada (Maeo et al., 2023; revisão sistemática de 2025).</li>${COMPAT.original ? '<li><b>Variação com critério:</b> quando um músculo aparece duas vezes na semana, a segunda usa um exercício complementar (outro ângulo ou outra família), sem trocas aleatórias (Kassiano et al., 2022).</li>' : '<li><b>Variação com critério:</b> quando um músculo aparece duas vezes na semana, a segunda usa um exercício complementar (outro ângulo ou outra família). A cada bloco de 4 semanas, os acessórios trocam por opções equivalentes; os exercícios principais ficam 12 semanas para a carga progredir, e para iniciantes ficam fixos (Kassiano et al., 2022).</li><li><b>Técnicas avançadas</b> entram sozinhas a partir do intermediário, só na última série de exercícios estáveis, fora das semanas de base e alívio: drop-set, rest-pause e myo-reps para hipertrofia; séries cluster e pirâmide para força; conjugados para economizar tempo. Nunca para iniciantes, menores de 18 anos ou quem precisa de cautela.</li>'}<li><b>Unilateral:</b> ganha massa como o bilateral, mas a força segue a especificidade; por isso tem prioridade para quem corre, luta ou joga (Kassiano et al., 2025).</li><li><b>Cargas:</b> perto da falha, cargas leves e pesadas dão ganho de massa parecido; a força máxima pede carga alta (Schoenfeld et al., 2017).</li><li><b>Ondulação:</b> avançados com objetivo de desempenho alternam dias mais pesados e moderados no mesmo exercício (Moesgaard et al., 2022).</li><li><b>Progressão dupla:</b> quando você faz o topo da faixa em todas as séries, a carga sobe de 2,5% a 5%.</li><li><b>Semana leve</b> quando o cansaço se acumula, e não em data fixa (consenso de Bell et al., 2023).</li><li><b>Cardio</b> conforme a OMS (2020); combinado com musculação, não atrapalha o ganho de massa (Schumann et al., 2022). A bicicleta interfere menos que a corrida (Lundberg et al., 2022), e intervalado e contínuo emagrecem de forma parecida (Wewege et al., 2017).</li><li><b>Dor:</b> regra de até 5 numa escala de 0 a 10 (Silbernagel et al.) e reforço ativo, como recomendam as diretrizes de lombar, joelho e ombro.</li><li><b>Situações especiais:</b> gestação (ACOG, 2020), pressão alta (Edwards et al., 2023), diabetes (ACSM, 2022), idosos (ICFSR) e osteoporose (ESSA).</li><li><b>Triagem de saúde</b> pelo questionário PAR-Q+.</li></ul></div>
   <div class="card"><p class="disc" style="margin:0">O MeuTreino é uma ferramenta educativa: os treinos são sugestões automáticas, não prescrição, e não substituem a orientação de um profissional de Educação Física (CREF) ou de saúde. Pare o exercício se sentir dor no peito, falta de ar fora do normal ou tontura.</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn sec sm" data-act="novidades">✨ Novidades</button><button class="btn sec sm" data-act="promo">📱 Instalar app</button><button class="btn sec sm" data-act="sair">Sair da conta</button></div></div></div></div>`;
}
