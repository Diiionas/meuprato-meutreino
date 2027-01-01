/**
 * Início do MeuTreino (renderInicio do original): saudação e prontidão, treino de hoje ou o próximo, aviso de saúde,
 * pesagem da semana, semana leve, cargas paradas, cuidados especiais e a semana no calendário integrado.
 * Mesma marcação do original; os botões de ação (começar, semana leve, pesagem, calendário) entram junto com as telas
 * que eles abrem.
 */
import { enderecoApp } from '../../../shared/lib/enderecos';
import { registrarEvento } from '../../../services/uso';
import { useEffect, useReducer, useState, type ReactNode } from 'react';
import { FormProntidaoBase } from '../../../features/prontidao/FormProntidao';
import { podeAbrirSozinha } from '../../../features/prontidao/preferencias';
import { useDialogo } from '../../../shared/ui/Dialogo';
import { useToast } from '../../../shared/ui/Toasts';
import { dcv } from '../../../shared/lib/unidades';
import { lerAtivo, useSessaoTreino } from '../sessao';
import { treinoVencido } from '../../../domain/treino/treinoAtivo';
import { DlgDiaI, DlgMesT, type AcoesCal } from './DialogosInicio';
import { MED_NOME, medalhasNovas } from '../../../domain/treino/conquistas';
import { cuidadosAberto, marcaCuidados, salvarCuidados } from '../../../domain/treino/cuidados';
import { cirRecente, dores } from '../../../domain/treino/dor';
import { tempoDia } from '../../../domain/treino/montagem';
import { exsDoDia } from '../../../domain/treino/nota';
import { idoso, jovem, temEsp } from '../../../domain/treino/perfil';
import { ciclo } from '../../../domain/treino/prescricao';
import {
  assimMedida, cautela, diaInfo, diasSemPeso, estagnados, integ, nRefPlano, pedeLeve, pronto, proximoDia, segDe, semanaSess, seqSemanas, seriesSess, sessL, volSess, type CtxHist,
} from '../../../domain/treino/sessoes';
import { dlgEstagHtml } from '../../../domain/treino/telaProgresso';
import { rdDia, rdScore } from '../../../domain/prontidao/prontidao';
import { minTreino } from '../../../domain/rotina/agua';
import { addD, br, dt, n0, nf, num } from '../../../shared/lib/format';
import { paraTela, resolverUnidade, type UnidadePeso } from '../../../shared/lib/unidades';
import { ComEmojis } from '../../../shared/ui/ComEmojis';
import { Emo } from '../../../shared/ui/Emo';
import { IcoT } from '../icones';
import { COMPAT, enx } from '../../../domain/treino/compat';
import { temaMistura } from '../../../shared/lib/tema';
import { InicioMisturaT } from './InicioMisturaT';
import { ultimo } from '../../../domain/treino/progressao';

/** melhor série da última vez que o exercício foi feito ("60 kg × 8"), para a tabela do cartão do treino */
function ultimaVez(c: Parameters<typeof ultimo>[0], exId: string, u: UnidadePeso): string {
  const l = ultimo(c, exId);
  if (!l || !l.ser.length) return 'primeira vez';
  const kgN = (z: { kg?: unknown }) => Number(String(z.kg ?? '').replace(',', '.')) || 0;
  const m = l.ser.reduce((a, z) => (kgN(z) > kgN(a) ? z : a), l.ser[0]!);
  return kgN(m) > 0 ? `${nf(paraTela(kgN(m), u), 1).replace(/,0$/, '')} ${u} × ${m.r ?? '?'}` : `${m.r ?? '?'} reps`;
}

const DSEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const f1 = (n: number) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const kgf = (n: number, u: UnidadePeso) => f1(u === 'lb' ? Math.round(paraTela(n, u) * 2) / 2 : n);

export interface PropsInicioT {
  c: CtxHist;
  /** "Começar treino": escolhe o dia, abre a aba Treino e inicia a sessão */
  comecar?(k: string): void;
  /** "Registrar aeróbio" no dia do calendário */
  aqAbrir?(d: string): void;
  /** "Rever respostas": abre o questionário de saúde (etapa 3 do cadastro) no Perfil */
  verSaude?(): void;
  nome: string;
  unid?: string;
  pront: Record<string, import('../../../domain/contexto').RespostaProntidao>;
}

/** "Hoje no MeuPrato": resumo da dieta, refeições marcadas e água (resumoDieta/aguaBase do original). */
function aguaBase(cad: Record<string, unknown>): number {
  const peso = num(cad.peso), idade = num(cad.idade), f = cad.sexo === 'Feminino', piso = f ? 1600 : 2000;
  if (!peso || !idade || !cad.sexo) return piso;
  const i = ['Sedentário (sentado quase o dia todo)', 'Pouco ativo', 'Ativo (anda bastante)', 'Muito ativo (trabalho físico)'].indexOf(String(cad.fora)), naf = i >= 0 ? [1.2, 1.3, 1.4, 1.5][i]! : 1.3,
    t = ({ ameno: 20, quente: 25, muito: 28 } as Record<string, number>)[String(cad.clima)] || 25;
  const wt = 1.076 * naf + 0.01434 * peso + 0.3749 * (f ? 0 : 1) + 0.005823 * 70 - 0.3529 * idade * idade / 1000 + 0.02478 * idade + 0.001865 * t * t - 0.01966 * t - 0.7131;
  return Math.round(Math.min(4000, Math.max(piso, wt * 0.68 * 1000)) / 50) * 50;
}
function resumoDieta(c: CtxHist) {
  const p = c.dieta as { refeicoes?: { itens?: { kcal?: number }[] }[] } | null;
  if (!p || !Array.isArray(p.refeicoes)) return null;
  const kcal = p.refeicoes.reduce((s, r) => s + (r.itens || []).reduce((a, i) => a + (Number(i.kcal) || 0), 0), 0), n = p.refeicoes.length, dd = (c.dias[c.hoje] || {}) as Record<string, unknown>,
    seg = Array.isArray(dd.ref) ? (dd.ref as unknown[]).slice(0, n).filter(Boolean).length : 0;
  const base = aguaBase(c.cad), ex = Math.round(minTreino(String(c.cad.duracao || '')) / 60 * 500 / 50) * 50;
  return { kcal, n, seg, agua: Number(dd.agua) || 0, aguaMeta: base + (dd.treino ? ex : 0), treino: !!dd.treino };
}

function CardMontar({ c }: { c: CtxHist }) {
  const temCad = ['sexo', 'idade', 'peso', 'objetivo'].every((k) => c.cad[k]);
  return (
    <div className="card hero">
      <svg className="deco" viewBox="0 0 200 200" fill="none" stroke="#fff" strokeWidth="10"><path d="M50 60v80M150 60v80M25 80v40M175 80v40M50 100h100" /></svg>
      <h2>Vamos montar seu treino</h2>
      <p>{temCad ? 'Já trouxemos seus dados do MeuPrato. Faltam só algumas perguntas sobre sua rotina de treino.' : enx('Responda 3 etapas rápidas: você, sua rotina e sua saúde. Leva uns 2 minutos.', 'Responda 7 perguntas rápidas e o app monta tudo.')}</p>
      <a className="btn hero-ir" href="#perfil" data-act="ir-wiz">Começar agora</a>
    </div>
  );
}

function CardPrato({ c }: { c: CtxHist }) {
  if (!integ(c, 'nutricao')) return null;
  const r = resumoDieta(c);
  if (!r)
    return (
      <div className="card prato">
        <div className="chead"><h3><IcoT k="prato" /> Sua alimentação</h3></div>
        <p className="note">Treino e dieta andam juntos. No MeuPrato você monta um plano alimentar com a mesma conta, e os dias de treino aumentam sua meta de água automaticamente.</p>
        <a className="btn sec" href={enderecoApp('prato')} target="_blank" rel="noopener">Abrir o MeuPrato <IcoT k="ext" /></a>
      </div>
    );
  const pa = Math.min(1, r.agua / r.aguaMeta);
  return (
    <div className="card prato">
      <div className="chead"><h3><IcoT k="prato" /> Hoje no MeuPrato</h3><a className="btn ghost sm" href={enderecoApp('prato')} target="_blank" rel="noopener">Abrir <IcoT k="ext" /></a></div>
      <div className="pr-l"><div><b>{`${n0(r.kcal)} kcal`}</b><span>no seu plano</span></div><div><b>{`${r.seg} de ${r.n}`}</b><span>refeições seguidas</span></div></div>
      <div className="pr-ag"><div><span>Água</span><span>{`${nf(r.agua / 1000)} de ${nf(r.aguaMeta / 1000)} L`}</span></div><div className="pr-tr"><i style={{ width: `${pa * 100}%` }} /></div></div>
      <p className="note mb0">{r.treino ? 'Treino de hoje registrado: sua meta de água já inclui o extra do exercício.' : 'Quando você concluir o treino, sua meta de água no MeuPrato sobe automaticamente.'}</p>
    </div>
  );
}

function CardPesagem({ c, u, salvar, depois }: { c: CtxHist; u: UnidadePeso; salvar(): void; depois(): void }) {
  if (!integ(c, 'nutricao')) return null;
  const x = diasSemPeso(c);
  if (!x || x.n < 7) return null;
  try { if (localStorage.getItem('pes_adiar') === c.hoje) return null; } catch { /* sem armazenamento */ }
  return (
    <div className="card pescard">
      <div className="chead"><h3><ComEmojis texto="⚖️ Pesagem da semana" /></h3></div>
      <p className="mt0">Faz <b>{`${x.n} dias`}</b> <span>desde a última pesagem</span>{`${x.kg ? ` (${kgf(Number(x.kg), u)} ${u})` : ''}. `}<span>Uma por semana já mostra a tendência. Pese-se de manhã, em jejum e depois de ir ao banheiro.</span></p>
      <div className="pesrow"><label><span className="sr">{`Peso de hoje em ${u}`}</span><input id="pesKg" type="text" inputMode="decimal" placeholder={u} /></label><button className="btn" data-act="pes-salvar" onClick={salvar}>Salvar</button><button className="btn ghost" data-act="pes-depois" onClick={depois}>Mais tarde</button></div>
      <p className="note mb0">Vai direto para o seu histórico no MeuPrato.</p>
    </div>
  );
}

function CardLeve({ c, ligar }: { c: CtxHist; ligar(v: boolean): void }) {
  const m = pedeLeve(c);
  if (ciclo(c).leve) return <div className="alert ok"><b>{`Semana leve até ${br(String(c.cfg.leveAte))}.`}</b> Mesma carga, uma série a menos em cada exercício. <button className="btn ghost sm" data-act="leve-off" onClick={() => ligar(false)}>Encerrar</button></div>;
  return m ? <div className="alert info"><b>Hora de uma semana leve?</b> {m}<div className="mt8"><button className="btn sm" data-act="leve-on" onClick={() => ligar(true)}>Fazer semana leve</button></div></div> : null;
}

function CardEstagCurto({ c, abrir }: { c: CtxHist; abrir(html: string): void }) {
  if (ciclo(c).leve) return null;
  const L = estagnados(c);
  if (!L.length) return null;
  return <div className="alert info"><b>{`${L.length === 1 ? '1 exercício está' : L.length + ' exercícios estão'} com a carga parada.`}</b> <button type="button" className="lnk" data-act="estag-ver" aria-haspopup="dialog" onClick={() => abrir(dlgEstagHtml(L))}>Ver dicas</button></div>;
}

function NotasEsp({ c }: { c: CtxHist }) {
  const marca = marcaCuidados(c);
  const [, redesenha] = useReducer((x: number) => x + 1, 0);
  const aberto = cuidadosAberto(marca, c.hoje), alternar = () => { salvarCuidados(marca, c.hoje, !aberto); redesenha(); };
  const L: ReactNode[] = [];
  if (temEsp(c, 'g')) L.push(<><b>Gestação:</b> sem exercícios deitada de costas a partir do 2º trimestre, sem saltos ou risco de queda. Treine num ritmo em que dá para conversar. Pare e procure sua equipe obstétrica se houver sangramento, perda de líquido, contrações dolorosas, tontura ou dor no peito.</>);
  if (temEsp(c, 'h')) L.push(<><b>Pressão alta:</b> incluímos isometria (agachamento na parede ou prancha), o tipo de exercício que mais reduziu a pressão nos estudos. Não prenda a respiração durante o esforço.</>);
  if (temEsp(c, 'd')) L.push(<><b>Diabetes:</b> combinar força e aeróbio controla melhor a glicose do que cada um sozinho. Levante e caminhe um pouco a cada 30 a 60 minutos sentado. Se usa insulina, atenção a sinais de hipoglicemia.</>);
  if (temEsp(c, 'fv')) L.push(<><b>Fratura na coluna:</b> retiramos saltos e flexões fortes do tronco. Ao levantar peso, mantenha a coluna reta.</>);
  else if (temEsp(c, 'o')) L.push(<><b>Osteoporose:</b> força progressiva e impacto moderado fortalecem o osso. Evitamos flexões fortes do tronco.</>);
  if (jovem(c)) L.push(<><b>Menos de 18 anos:</b> treinar força é seguro e faz bem na adolescência, desde que a técnica venha antes da carga. Por isso as séries ficam entre 8 e 15 repetições, sempre com folga, e sem técnicas avançadas. O ideal é treinar com a orientação de um profissional de Educação Física e com o conhecimento do seu responsável.</>);
  if (idoso(c)) L.push(<><b>Mais de 65 anos:</b> incluímos exercícios de equilíbrio em todos os treinos para reduzir o risco de quedas.</>);
  if (temEsp(c, 'm')) L.push(<><b>Mounjaro, Ozempic ou similar:</b> parte do peso perdido pode ser músculo. O treino de força é a principal proteção; não pule os treinos e mantenha a proteína em dia no MeuPrato.</>);
  if (c.cfg.lims) L.push(<><b>Dor ou limitação:</b> continue treinando, com versões mais leves e um exercício de reforço da região. Regra da dor: tudo bem até 5 numa escala de 0 a 10, desde que melhore até a manhã seguinte. Dor forte, que piora ou depois de uma queda: procure um profissional.</>);
  const a = c.cfg.assim;
  if (a && a.tipo) {
    if (a.tipo === 'dismetria') L.push(<><b>Perna mais curta (dismetria):</b> se a diferença passar de 1 cm ou der dor, vale uma avaliação com ortopedista, que pode indicar palmilha. No treino, entram exercícios de uma perna só e cuidado para manter a bacia nivelada.</>);
    else {
      const m = assimMedida(c);
      L.push(<><b>Lado mais fraco ou menor:</b> o treino tem exercícios de um lado só, começando pelo lado mais fraco e igualando as repetições do lado forte. Diferenças pequenas entre os lados são comuns; com o tempo, a tendência é diminuir.{m ? <>{' '}<span>Na última avaliação do MeuPrato, a diferença foi de</span>{` ${nf(m.dif, 1)} cm (${nf(m.pct, 1)}%)`}<span>. Meça de novo em 4 a 8 semanas para acompanhar.</span></> : null}</>);
    }
  }
  for (const d of dores(c)) {
    if (d.reg === 'lombar' && d.cond === 'hernia') L.push(<><b>Hérnia de disco:</b> sem carga nas costas, sem inclinar o tronco com peso e sem abdominais que dobram a coluna. Se a dor descer pela perna ou aparecer formigamento, pare o exercício.</>);
    if (cirRecente(d)) L.push(<><b>Cirurgia no joelho há menos de 6 meses:</b> siga o protocolo do fisioterapeuta. O treino evita agachar, escadas e impacto até a liberação.</>);
  }
  if (!L.length) return null;
  return (
    <div className={'card esp' + (aberto ? ' aberta' : '')} data-dobra="">
      <div className="chead" onClick={alternar}><h3>Cuidados no seu treino</h3>
        <button type="button" className="btn ghost sm dobra-b" aria-expanded={aberto} aria-label="Cuidados no seu treino"><svg className="li" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></button>
      </div>
      <p className="esp-prof"><b>Procure um profissional.</b> <span>Seu treino é uma sugestão montada com as recomendações mais seguras para o seu caso, mas não substitui o acompanhamento de um profissional de Educação Física e do seu médico. Mostre este treino a eles antes de começar e sempre que tiver dúvidas.</span></p>
      <ul>{L.map((x, i) => <li key={i}>{x}</li>)}</ul>
    </div>
  );
}

/** Um dia do calendário integrado (diaBtnI do original). */
export function BotaoDiaT({ c, d, compacto, u, onAbrir }: { c: CtxHist; d: string; compacto?: boolean; u: UnidadePeso; onAbrir?(d: string): void }) {
  const I = diaInfo(c, d), h = c.hoje, D = dt(d), mk: [string, string][] = [];
  if (I.fe.length) mk.push(['Treino feito', '🏋️']); else if (I.plan && d >= h) mk.push(['Treino planejado', '📅']);
  if (I.ae.length) mk.push(['Aeróbio', '🏃']);
  if (I.peso) mk.push(['Pesagem ' + nf(paraTela(Number(I.peso.peso), u)) + ' ' + u, '⚖️']);
  if (I.aval) mk.push(['Avaliação física', '📏']);
  const f = I.ref ? I.ref[0] / I.ref[1] : null, st = I.fe.length || I.ae.length ? 'ok' : d > h ? 'fut' : d === h ? 'hoje' : I.plan ? 'baixo' : 'vazio';
  const longo = D.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <button type="button" className={`cd ${st}${d === h ? ' agora' : ''}`} data-act="cal-dia" data-d={d} onClick={onAbrir ? () => onAbrir(d) : undefined} aria-label={`${longo}${mk.length ? ': ' + mk.map((x) => x[0]).join(', ') : ''}${I.ref ? `, ${I.ref[0]} de ${I.ref[1]} refeições` : ''}`}>
      {compacto ? null : <span className="cd-s">{DSEM[D.getDay()]}</span>}
      <span className="cd-n">{D.getDate()}</span>
      <span className="cd-m">{mk.map((x) => <i key={x[0]} title={x[0]}><Emo e={x[1]} /></i>)}</span>
      {I.ref ? <span className={`cd-r ${f! >= 0.75 ? 'ok' : f! >= 0.4 ? 'meio' : 'baixo'}`} aria-hidden="true"><i style={{ width: `${Math.round(f! * 100)}%` }} /></span> : null}
    </button>
  );
}
export const LEGENDA_CAL = (
  <div className="cal-leg">
    {['🏋️ treino', '🏃 aeróbio', '⚖️ pesagem', '📏 avaliação', '📅 planejado'].map((x) => <span key={x}><ComEmojis texto={x} /></span>)}
    <span><i className="lg ref" />refeições do MeuPrato</span>
  </div>
);

/** Peso de hoje (salvarPesoT do original): lê o campo `id` (Início: pesKg; folha Registrar: pesKgB), valida e grava
 *  em registros/ (aparece no MeuPrato). `aoValidar` roda só com o peso válido, antes de gravar (fecha a folha). */
export function useSalvarPesoT(c: CtxHist, u: UnidadePeso) {
  const s = useSessaoTreino();
  const toast = useToast();
  const uid = s.estado.usuario?.uid ?? '';
  return async (id: string, aoValidar?: () => void) => {
    const v = dcv(num((document.getElementById(id) as HTMLInputElement | null)?.value), u);
    if (v == null || v < 30 || v > 300) { toast(u === 'lb' ? 'Digite um peso entre 66 e 661 lb.' : 'Digite um peso entre 30 e 300 kg.', true); return; }
    aoValidar?.();
    const h = c.hoje, r = { ...(c.regT[h] || {}), data: h, peso: Math.round(v * 10) / 10 };
    s.mudar({ regT: { ...c.regT, [h]: r } });
    const ok = await s.gravar(`users/${uid}/registros/${h}`, r);
    toast(ok ? 'Peso salvo. Já aparece no MeuPrato.' : 'Não consegui salvar. Verifique a internet.', !ok);
    if (ok) void registrarEvento('peso');
  };
}

export function TelaInicioT({ c, nome, unid, pront, comecar, aqAbrir, verSaude }: PropsInicioT) {
  const u = resolverUnidade(unid ?? (c.cfg.unid as string | undefined));
  const s = useSessaoTreino();
  const dlg = useDialogo();
  const toast = useToast();
  const [, redesenhar] = useState(0);
  const uid = s.estado.usuario?.uid ?? '';
  const fonteRd = {
    integra: c.integra, pront, app: 'treino',
    mudar: (p: PropsInicioT['pront']) => s.mudar({ pront: p }),
    gravar: async (id: string, o: Record<string, unknown>) => { if (!(await s.gravar(`users/${uid}/prontidao/${id}`, o))) throw new Error('não gravou'); },
  };
  const abrirRd = () => dlg.abrir(<FormProntidaoBase fonte={fonteRd} />);
  const cal: AcoesCal = {
    mes: (off) => dlg.abrir(<DlgMesT c={c} off={off} u={u} acoes={cal} />),
    dia: (d) => dlg.abrir(<DlgDiaI c={c} d={d} u={u} acoes={cal} />),
    fechar: () => dlg.fechar(),
    aq: (d) => aqAbrir?.(d),
  };
  const mudarCfg = (cfg: typeof c.cfg, msg: string) => { s.mudar({ cfg }); void s.salvarCfg(cfg); toast(msg); };
  const semanaLeve = (v: boolean) => {
    if (v) { const ate = addD(c.hoje, 6); mudarCfg({ ...c.cfg, leveIni: c.hoje, leveAte: ate }, 'Semana leve ativada até ' + br(ate) + '.'); }
    else mudarCfg({ ...c.cfg, leveAte: null }, 'Semana leve encerrada.');
  };
  const salvarPeso = useSalvarPesoT(c, u);
  const pesoDepois = () => { try { localStorage.setItem('pes_adiar', c.hoje); } catch { /* sem armazenamento */ } redesenhar((x) => x + 1); };
  async function liberacao() {
    if (!(await dlg.confirmar('Liberação médica', 'Confirme só se um médico avaliou sua saúde e liberou o exercício. O treino volta à intensidade normal.', 'Tenho liberação'))) return;
    mudarCfg({ ...c.cfg, parqLib: c.hoje }, 'Intensidade normal ativada.');
  }
  const okRd = pronto(c);
  const respondeu = !!rdDia({ integra: c.integra, pront }, c.hoje, 'treino');
  /* medalhas novas (checarMedalhas do original): só depois de carregar o histórico, para não anunciar as antigas */
  const { sessOk, aeroOk } = s.estado.dados;
  useEffect(() => {
    if (!sessOk || !aeroOk || !okRdOuNao()) return;
    const r = medalhasNovas(c);
    if (!r) return;
    const cfg = { ...c.cfg, medVistas: r.vistas };
    s.mudar({ cfg });
    if (!s.estado.demo) void s.salvarCfg(cfg);
    r.novas.slice(0, 2).forEach((m, i) => setTimeout(() => toast(`🏅 Nova conquista: ${m.t} (${MED_NOME[m.nv]!.toLowerCase()})`), 400 + i * 2600));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessOk, aeroOk, c.sess, c.aero]);
  function okRdOuNao() { return pronto(c); }
  /* "Como você está hoje?": abre sozinha uma vez por dia, só se ainda não respondeu (rdPopAuto do original) */
  useEffect(() => {
    if (s.estado.demo || !okRd || respondeu || !podeAbrirSozinha(c.hoje)) return;
    const t = setTimeout(() => { if ((location.hash.replace('#', '') || 'inicio') === 'inicio' && !lerAtivo(uid) && !document.querySelector('dialog[open],#rsSheet,#bloqOv')) abrirRd(); }, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.estado.demo, okRd, respondeu]);
  const hr = new Date().getHours(), saud = hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite';
  const ok = pronto(c);
  const r = ok ? rdDia({ integra: c.integra, pront }, c.hoje, 'treino') : null, sc = r ? rdScore(r) : null, nota = sc && sc.score != null ? Math.round(sc.score) : null;
  const selo = ok ? <button type="button" className={`hj-selo${nota != null ? ' ok' : ''}`} data-act="rd-form" onClick={abrirRd}>{nota != null ? `Prontidão ${nota}` : 'Como está hoje?'}</button> : null;
  const topo = (
    <div className="hj-top">
      <div className="grow">
        <p className="hj-data">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 id="h-inicio">{`${saud}${nome ? ', ' + nome.split(' ')[0] : ''}`}</h1>
      </div>
      {selo}
    </div>
  );
  if (!ok) return <>{topo}<CardMontar c={c} /><CardPrato c={c} /></>;

  const alvo = (c.cfg.diasSem || []).length, sem = semanaSess(c, segDe(c.hoje)), min = sem.reduce((t, x) => t + (Number(x.min) || 0), 0), px = proximoDia(c)!, sq = seqSemanas(c),
    hojeFeito = sessL(c).find((x) => x.data === c.hoje);
  const ehDia = (c.cfg.diasSem || []).includes(new Date().getDay()), loc = (c.cfg.locais as string[] | undefined)?.[0] || 'academia', exs = exsDoDia(c, px, loc).filter(Boolean), C = ciclo(c);
  const vol = hojeFeito ? volSess(hojeFeito) : 0;
  const hero = hojeFeito ? (
    <div className="hj-hero feito">
      <p className="hj-rot"><IcoT k="ok" />Concluído hoje</p>
      <h2>{`Treino ${hojeFeito.dia ?? ''}`}</h2>
      <p className="hj-nome">{hojeFeito.nome || ''}</p>
      <p className="hj-info">{`${hojeFeito.min || 0} min · ${seriesSess(hojeFeito)} séries${vol ? ` · ${n0(paraTela(vol, u))} ${u} levantados` : ''}`}</p>
      <a className="btn sec" href="#progresso">Ver progresso</a>
    </div>
  ) : (
    <div className="hj-hero">
      <p className="hj-rot">{`${ehDia ? 'Treino de hoje' : 'Próximo treino'}${C.leve ? ' · semana leve' : ''}`}</p>
      <h2>{`Treino ${px.k}`}</h2>
      <p className="hj-nome">{px.nome}</p>
      <p className="hj-info">{`${exs.length} exercícios · cerca de ${tempoDia(px)} min${px.fin ? ` · + ${px.fin.min} min de cardio` : ''}`}</p>
      {COMPAT.original || !exs.length ? null : (
        <table className="hj-exs">
          <thead><tr><th scope="col">Exercício</th><th scope="col">Última vez</th></tr></thead>
          <tbody>{exs.map((ex, k) => <tr key={ex!.id + k}><td>{ex!.n}</td><td>{ultimaVez(c, ex!.id, u)}</td></tr>)}</tbody>
        </table>
      )}
      <button type="button" className="btn hj-go" data-act="comecar" data-k={px.k} onClick={() => { if (comecar) comecar(px.k); else location.hash = '#treino'; }}><IcoT k="play" />{ehDia ? 'Começar treino' : 'Treinar mesmo assim'}</button>
      {ehDia ? null : <p className="hj-info">Hoje não é um dos seus dias de treino. Descansar também faz parte do plano.</p>}
    </div>
  );
  const seg = segDe(c.hoje);
  const avisos = (
    <>
      {cautela(c) ? (
        <div className="alert">
          {'Você marcou "sim" em alguma pergunta de saúde, então seu treino está mais leve (1 série a menos, mais folga nas repetições). Converse com um médico antes de aumentar a intensidade.'}
          <div className="alert-acoes"><button className="btn sec sm" data-act="parq-lib-home" onClick={() => void liberacao()}>Já tenho liberação médica</button><a className="btn ghost sm" href="#perfil" data-act="ver-saude" onClick={(e) => { if (verSaude) { e.preventDefault(); verSaude(); } }}>Rever respostas</a></div>
        </div>
      ) : null}
      <CardPesagem c={c} u={u} salvar={() => void salvarPeso('pesKg')} depois={pesoDepois} />
      <CardLeve c={c} ligar={semanaLeve} />
      <CardEstagCurto c={c} abrir={dlg.abrirHtml} />
      <NotasEsp c={c} />
    </>
  );
  // layout da prévia "Mistura" (ambiente de teste)
  if (!COMPAT.original && temaMistura()) {
    const emAberto = lerAtivo(uid);
    return (
      <InicioMisturaT
        c={c} u={u} px={px} loc={loc} ehDia={ehDia} leve={!!C.leve} feito={hojeFeito ? hero : null} seg={seg}
        feitosSemana={sem.length} alvo={alvo} minSemana={min}
        prontidao={selo} andamento={emAberto && !treinoVencido(emAberto, c.hoje) ? emAberto.dia : null}
        comecar={() => { if (comecar) comecar(px.k); else location.hash = '#treino'; }}
        abrirDia={cal.dia} abrirMes={() => cal.mes(0)}
      >
        {avisos}
      </InicioMisturaT>
    );
  }
  return (
    <>
      {topo}
      {hero}
      {avisos}
      <div className="card cal calint">
        <div className="chead"><h3>Sua semana</h3><button className="btn ghost sm" data-act="cal-mes" data-off="0" onClick={() => cal.mes(0)}><IcoT k="cal" />Ver mês</button></div>
        <p className="hj-sem"><b>{`${sem.length} de ${alvo}`}</b>{` treinos na semana · ${min} min${sq ? ` · ${sq} ${sq === 1 ? 'semana' : 'semanas'} no ritmo` : ''}`}</p>
        <div className="semana">{Array.from({ length: 7 }, (_, i) => <BotaoDiaT key={i} c={c} d={addD(seg, i)} u={u} onAbrir={cal.dia} />)}</div>
        {LEGENDA_CAL}
        {integ(c, 'nutricao') ? (nRefPlano(c) ? null : <p className="note mb0">Monte sua dieta no MeuPrato para ver as refeições aqui.</p>) : <p className="note mb0">{'Para ver a alimentação aqui, ative "Alimentação e peso" em Perfil → Integração com o MeuPrato.'}</p>}
      </div>
    </>
  );
}

