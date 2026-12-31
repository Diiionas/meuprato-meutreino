import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { COMPAT } from '../../domain/treino/compat';
import { assAtiva, assRecente, diasPlano, mesesPlano, avisoPlanoInfo, cobranca, diaPorExtenso, diasDepois, diasTeste, diasRestantes, emTeste, fimTeste, fmtRS, gatewayMP, NOME_APP, pixVelho, promoAtiva, stAss, vendasPausadas, type App, type Assinatura, type Vendedor } from '../../domain/assinaturas/regras';
import { chamarFn } from '../../services/pagamentos/funcoes';
import { useGarantirCpf } from './Cpf';
import { registrarEvento } from '../../services/uso';
import { br } from '../../shared/lib/format';
import { ComEmojis } from '../../shared/ui/ComEmojis';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { ST_ASS, useVendas, type PlanoPub } from './Vendas';

const MOTIVOS_CANC = ['Preço alto', 'Não estou usando', 'Não atendeu o que eu esperava', 'Encontrei outro app', 'Problemas técnicos', 'Vou dar um tempo', 'Outro'];
const emIngles = () => (window.I18N as unknown as { lang?: string } | undefined)?.lang === 'en';
const porPeriodo = (p: { periodo?: string; meses?: number }) => ({ 1: 'mês', 3: 'trimestre', 6: 'semestre', 12: 'ano' } as Record<number, string>)[mesesPlano(p)]!;
const PERIODOS: { m: number; n: string }[] = [{ m: 1, n: 'Mensal' }, { m: 3, n: 'Trimestral' }, { m: 6, n: 'Semestral' }, { m: 12, n: 'Anual' }];
const ACADA: Record<number, string> = { 1: 'por mês', 3: 'a cada 3 meses', 6: 'a cada 6 meses', 12: 'por ano' };
type Produto = 'prato' | 'treino' | 'combo';
const produtoDe = (p: PlanoPub): Produto => { const L = p.apps && p.apps.length ? p.apps : ['prato', 'treino']; return L.length > 1 ? 'combo' : (L[0] as Produto); };
// o Combo vem primeiro: é o produto em destaque e o da oferta de lançamento
const PRODUTOS: { k: Produto; nome: string; frase: string }[] = [
  { k: 'combo', nome: 'MeuPrato + MeuTreino', frase: 'Alimentação e treino juntos, um ajustando o outro' },
  { k: 'prato', nome: 'MeuPrato', frase: 'Sua alimentação organizada' },
  { k: 'treino', nome: 'MeuTreino', frase: 'Seus treinos acompanhados' },
];
const rs = (v: number) => fmtRS(Math.round(v * 100) / 100);
/** Cupom de colaborador aplicado na tela (dez/2026). Os preços vêm do servidor, que confere de novo na hora de pagar. */
export interface CupomAp { codigo: string; desconto: number; precos: Record<string, number> }

/** Campo "Tem um cupom?": confere o código na função cupom-validar e mostra os preços com desconto. */
export function CampoCupom({ planos, cupom, setCupom }: { planos: string[]; cupom: CupomAp | null; setCupom(c: CupomAp | null): void }) {
  const [txt, setTxt] = useState('');
  // recusado: o servidor conferiu e não aceitou; sem resposta (internet, login), o cupom ainda pode valer
  const [falha, setFalha] = useState<{ titulo: string; motivo: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const aplicado = cupom?.codigo;
  useEffect(() => { if (aplicado || falha) caixa.current?.scrollIntoView?.({ block: 'nearest' }); }, [aplicado, falha]);
  if (cupom) return (
    <div className="pl2-cupom ok" role="status" ref={caixa}>
      <div className="pl2-cupres ok"><b><span aria-hidden="true">✓ </span><span>Cupom aplicado</span></b>
        <p>{`${cupom.codigo}: ${cupom.desconto}% de desconto no 1º período.`}</p>
        <small>O preço com desconto já aparece em cada plano. Não vale junto com a oferta de lançamento.</small></div>
      <button type="button" className="btn ghost sm" data-act="cupom-tirar" onClick={() => { setCupom(null); setFalha(null); }}>Remover</button>
    </div>
  );
  const aplicar = async (e: FormEvent) => {
    e.preventDefault();
    const c = txt.trim().toUpperCase();
    if (!c) return;
    setOcupado(true); setFalha(null);
    try {
      const j = await chamarFn<{ ok: boolean; erro?: string; codigo?: string; desconto?: number; precos?: Record<string, number> }>('cupom-validar', { cupom: c, planos });
      if (j.ok && j.codigo) { setCupom({ codigo: j.codigo, desconto: j.desconto || 10, precos: j.precos || {} }); void registrarEvento('cupom_aplicado'); }
      else setFalha({ titulo: 'Cupom recusado', motivo: j.erro || 'Cupom inválido.' });
    } catch (x) { setFalha({ titulo: 'Cupom não conferido', motivo: x instanceof TypeError ? 'Falha na conexão.' : (x as Error).message }); }
    setOcupado(false);
  };
  return (
    <form className="pl2-cupom" onSubmit={(e) => void aplicar(e)}>
      <label htmlFor="cupomCod">Tem um cupom?</label>
      <input id="cupomCod" value={txt} maxLength={20} autoCapitalize="characters" autoComplete="off" placeholder="CÓDIGO" onChange={(e) => { setTxt(e.target.value); setFalha(null); }} />
      <button className="btn sm sec" data-act="cupom-aplicar" disabled={ocupado || !txt.trim()}>{ocupado ? 'Conferindo…' : 'Aplicar'}</button>
      {falha ? <div className="pl2-cupres nao" role="alert" ref={caixa}><b><span aria-hidden="true">✕ </span><span>{falha.titulo}</span></b><p>{falha.motivo}</p></div> : null}
    </form>
  );
}

/** Lista de planos com os botões de compra (planosHtml no original). */
export function Planos({ L, app }: { L: PlanoPub[]; app: App }) {
  const vd = useVendas();
  const a = useAcoes();
  const { E, hj } = vd;
  const teste = E.vendas && E.vendas.teste, ja = assAtiva(E, app, hj), pr = promoAtiva(E, hj), pp = pr ? L.find((p) => p.id === pr.plano) : undefined;
  const mp = gatewayMP(E), pix = mp && E.vendas!.pix !== false;
  const pixOk = (id: string) => !ja || (ja.tipo === 'pix' && ja.plano === id);
  const pausada = mp && vendasPausadas(E, hj);
  const [cupom, setCupom] = useState<CupomAp | null>(null);
  const cp = (promo?: boolean) => (promo || !cupom ? undefined : cupom); // o cupom não vale junto com a oferta
  /** Pix em destaque (31/12/2026): vem antes do cartão e é o botão principal */
  const pixAntes = (id: string) => pix && pixOk(id) && !COMPAT.original;
  const btPix = (id: string, promo?: boolean): ReactNode => <button className={`btn ${promo ? '' : 'sm'}${pixAntes(id) ? '' : ' sec'}`} data-act="pagar-pix" onClick={() => void a.pagarPix(id, !!promo, cp(promo))}>{ja ? 'Renovar com Pix' : 'Pagar com Pix'}</button>;
  const bt = (id: string, promo?: boolean): ReactNode =>
    // antes da abertura ninguém começa um plano; quem já tem um Pix ativo continua podendo renovar
    pausada && !(ja && pix && pixOk(id)) ? <span className="note">{`Assinaturas a partir de ${diaPorExtenso(E.vendas!.abreEm!)}.`}</span> : mp ? (
      <div className="pagbts">
        {pixAntes(id) ? btPix(id, promo) : null}
        <button className={`btn ${promo ? '' : 'sm'}${pixAntes(id) ? ' sec' : ''}`} data-act="assinar-mp" disabled={!!ja} onClick={() => void a.assinarMP(id, !!promo, cp(promo))}>{ja ? 'Você já tem um plano ativo' : promo ? 'Quero a oferta no cartão' : 'Assinar no cartão'}</button>
        {pix && pixOk(id) && !pixAntes(id) ? btPix(id, promo) : null}
      </div>
    ) : teste ? (
      <button className={`btn ${promo ? '' : 'sm'}`} data-act="assinar-teste" disabled={!!ja} onClick={() => void a.assinarTeste(id, !!promo)}>{ja ? 'Você já tem um plano ativo' : promo ? 'Quero a oferta (teste, sem cobrança)' : 'Assinar (teste, sem cobrança)'}</button>
    ) : <span className="note">Assinaturas a partir de 3 de janeiro.</span>;
  const f = fimTeste(E);
  if (!COMPAT.original) return <PlanosPorPeriodo L={L} pr={pp && pr ? pr : null} pp={pp} bt={bt} mp={mp} pix={pix} teste={!!teste} vendedor={E.vendas?.vendedor} cupom={mp && !ja && !pausada ? { valor: cupom, mudar: setCupom } : undefined} />;
  return (
    <>
      {pp && pr ? (
        <div className="promo">
          <span className="pill">oferta especial</span><h3>{pp.nome}</h3>
          <div className="preco">{fmtRS(pr.preco)}<small>{`/${porPeriodo(pp)}`}</small></div>
          <p className="note">{`Nos primeiros ${+(pr.meses ?? 0) || 1} ${(+(pr.meses ?? 0) || 1) > 1 ? 'meses' : 'mês'}; depois, ${fmtRS(pp.preco)}/${porPeriodo(pp)}. ${f ? `Válida até ${br(diasDepois(f, +(pr.validade ?? 0) || 7))}.` : ''}`}</p>
          {bt(pp.id, true)}
        </div>
      ) : null}
      {L.length ? (
        <div className="planos">
          {L.map((p) => (
            <div key={p.id} className="planoc">
              <b>{p.nome}</b>
              <div className="preco">{fmtRS(p.preco)}<small>{`/${porPeriodo(p)}`}</small></div>
              <p className="note">{p.recursos || ''}</p>
              <p className="note">{`Apps: ${(p.apps && p.apps.length ? p.apps : ['prato', 'treino'] as App[]).map((x) => NOME_APP[x]).join(' e ')}`}</p>
              {bt(p.id)}
            </div>
          ))}
        </div>
      ) : <p className="note">Nenhum plano disponível ainda.</p>}
      {mp ? <p className="note as-n10">Pagamento pelo Mercado Pago. <b>Cartão:</b>{` renova sozinho; cancele quando quiser no Perfil.${pix ? ' ' : ''}`}{pix ? <><b>Pix:</b> paga um período por vez (1 mês ou 1 ano), sem renovação automática; para continuar, pague de novo.</> : null}</p>
        : teste ? <p className="note as-n10">Modo de testes: nenhum valor é cobrado e a assinatura fica marcada como teste.</p> : null}
    </>
  );
}

/**
 * Tela de planos (dez/2026): um seletor de período (mensal, trimestral, semestral, anual) e um cartão por produto
 * (MeuPrato, MeuTreino e os dois juntos), com o preço por mês, o total cobrado e a economia. A oferta de lançamento
 * aparece no topo com as vagas que restam (o servidor conta e decide; aqui só mostra).
 */
export function PlanosPorPeriodo({ L, pr, pp, bt, mp, pix, teste, cupom, vendedor }: { L: PlanoPub[]; pr: { preco: number; meses?: number; vagas?: number } | null; pp?: PlanoPub; bt(id: string, promo?: boolean): ReactNode; mp: boolean; pix: boolean; teste: boolean; vendedor?: Vendedor | null; cupom?: { valor: CupomAp | null; mudar(c: CupomAp | null): void } }) {
  const ativos = L.filter((p) => p.ativo !== false && +(p.preco ?? 0) > 0);
  const periodos = PERIODOS.filter((x) => ativos.some((p) => mesesPlano(p) === x.m));
  const [per, setPer] = useState(() => (periodos.some((x) => x.m === 1) ? 1 : periodos[0]?.m ?? 1));
  const [vagas, setVagas] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    if (!pr || !(+(pr.vagas ?? 0) > 0)) return;
    let vivo = true;
    void chamarFn<{ restantes?: number | null }>('mp-promo', {}).then((j) => { if (vivo) setVagas(j.restantes ?? null); }).catch(() => { if (vivo) setVagas(null); });
    return () => { vivo = false; };
  }, [pr]);
  const mensal = (k: Produto) => ativos.find((p) => produtoDe(p) === k && mesesPlano(p) === 1);
  const doPeriodo = (k: Produto) => ativos.find((p) => produtoDe(p) === k && mesesPlano(p) === per);
  const ofertaAberta = !!(pr && pp && (!(+(pr.vagas ?? 0) > 0) || (vagas != null && vagas > 0)));
  const mesesOferta = +(pr?.meses ?? 0) || 1;
  if (!ativos.length) return <p className="note">Nenhum plano disponível ainda.</p>;
  return (
    <div className="pl2">
      {ofertaAberta && pr && pp ? (
        <div className="pl2-oferta">
          <span className="pill">Oferta de lançamento</span>
          <h3>{pp.nome}</h3>
          <div className="pl2-preco"><b>{rs(pr.preco)}</b><span>{mesesOferta > 1 ? `por mês nos primeiros ${mesesOferta} meses` : 'no 1º mês'}</span></div>
          <p className="note">{`Depois, ${rs(+(pp.preco ?? 0))} ${ACADA[mesesPlano(pp)]}.`}{vagas != null ? <> <b>{`${vagas === 1 ? 'Resta 1 vaga' : `Restam ${vagas} vagas`} de ${pr.vagas}.`}</b></> : null}</p>
          {bt(pp.id, true)}
        </div>
      ) : null}
      {periodos.length > 1 ? (
        <div className="seg pl2-per" role="radiogroup" aria-label="Período do plano">
          {periodos.map((x) => <button key={x.m} type="button" role="radio" aria-checked={per === x.m} aria-pressed={per === x.m} onClick={() => setPer(x.m)}>{x.n}</button>)}
        </div>
      ) : null}
      <div className="pl2-cards">
        {PRODUTOS.map(({ k, nome, frase }) => {
          const p = doPeriodo(k);
          if (!p) return null;
          const preco = +(p.preco ?? 0), m = mesesPlano(p), base = mensal(k), cheio = base ? +(base.preco ?? 0) * m : 0;
          const desc = cheio > preco ? Math.round((1 - preco / cheio) * 100) : 0;
          const sep = k === 'combo' ? (['prato', 'treino'] as Produto[]).map((x) => ativos.find((q) => produtoDe(q) === x && mesesPlano(q) === per)) : [];
          const somaSep = sep.length === 2 && sep[0] && sep[1] ? +(sep[0].preco ?? 0) + +(sep[1].preco ?? 0) : 0;
          return (
            <div key={k} className={'pl2-card' + (k === 'combo' ? ' destaque' : '')}>
              <div className="pl2-top"><b>{nome}</b>{k === 'combo' ? <span className="pill">Melhor custo-benefício</span> : null}</div>
              <p className="note">{p.recursos || frase}</p>
              <div className="pl2-preco"><b>{rs(preco / m)}</b><span>por mês</span></div>
              <p className="pl2-total">{m > 1 ? `${rs(preco)} ${ACADA[m]}` : 'Cobrado todo mês'}{desc > 0 ? <span className="pl2-desc">{`−${desc}%`}</span> : null}</p>
              {cupom?.valor?.precos[p.id] != null ? <p className="pl2-total pl2-comcupom">{`Com o cupom ${cupom.valor.codigo}: ${rs(cupom.valor.precos[p.id]!)} no 1º ${m > 1 ? 'período' : 'mês'}`}</p> : null}
              {somaSep > preco ? <p className="note pl2-eco">{`Economia de ${rs(somaSep - preco)} em relação aos dois separados.`}</p> : null}
              {bt(p.id)}
            </div>
          );
        })}
      </div>
      {cupom ? <CampoCupom planos={ativos.map((p) => p.id)} cupom={cupom.valor} setCupom={cupom.mudar} /> : null}
      {mp ? <p className="note as-n10"><b>Cartão:</b>{` renova sozinho no mesmo período; cancele quando quiser no Perfil.${pix ? ' ' : ''}`}{pix ? <><b>Pix:</b> paga um período por vez, sem renovação automática; para continuar, pague de novo.</> : null}</p>
        : teste ? <p className="note as-n10">Modo de testes: nenhum valor é cobrado e a assinatura fica marcada como teste.</p> : null}
      {mp ? <p className="note">Só maiores de 18 anos podem contratar. Para quem tem de 12 a 17 anos, o pai, a mãe ou o responsável legal contrata, paga e autoriza o uso.</p> : null}
      <DadosVendedor v={vendedor} />
    </div>
  );
}

/** Quem vende (Decreto 7.962/2013, art. 2º): vem do painel do administrador e some enquanto não for preenchido. */
function DadosVendedor({ v }: { v?: Vendedor | null }) {
  if (!v || !v.nome) return null;
  return (
    <div className="note" data-vendedor>
      <b>Quem vende:</b>{' '}<span data-i18n-off>{[v.nome, v.doc, v.endereco, v.email].filter(Boolean).join(' · ')}</span>
    </div>
  );
}

/** Carrega os planos e mostra; enquanto isso, mostra `carregando`. */
function ComPlanos({ app, carregando, children, aoCarregar }: { app: App | null; carregando?: ReactNode; children(L: PlanoPub[]): ReactNode; aoCarregar?: () => void }) {
  const vd = useVendas();
  const [L, setL] = useState<PlanoPub[] | null>(null);
  useLayoutEffect(() => { if (L) aoCarregar?.(); }, [L]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { let vivo = true; void vd.carregarPlanos().then((x) => { if (vivo) setL(x.filter((p) => !app || !p.apps || !p.apps.length || p.apps.includes(app))); }).catch(() => vivo && setL([])); return () => { vivo = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{L ? children(L) : carregando}</>;
}

function DlgPlanos({ recurso, app }: { recurso?: string; app?: App }) {
  const dlg = useDialogo();
  const APP = useVendas().app;
  return (
    <ComPlanos app={app || null} carregando={<p className="note">Carregando planos…</p>} aoCarregar={dlg.refocar}>{(L) => (
      <>
        <h3 id="dlgTit">{recurso ? 'Recurso do plano pago' : 'Planos'}</h3>
        {recurso ? <p><b>{recurso}</b>{` faz parte dos planos pagos${app ? ' do ' + NOME_APP[app] : ''}.`}</p> : null}
        <Planos L={L} app={app || APP} />
        <div className="dlgbtns"><button className="btn sec" data-act="dlg-no" onClick={() => dlg.fechar()}>Fechar</button></div>
      </>
    )}</ComPlanos>
  );
}

/** A assinatura mostrada em "Seu plano" (a mais recente, sem Pix vencido nem cancelada já sem acesso). */
function assDoCartao(minhas: Assinatura[], hj: string) {
  return minhas.filter((x) => !pixVelho(x, Date.now())).filter((x) => x.status !== 'cancelada' || (x.vencimento && x.vencimento >= hj)).sort((x, y) => ((x.criado || x.inicio || '') < (y.criado || y.inicio || '') ? 1 : -1))[0];
}

/** "Seu plano" (meuPlanoHtml no original). `semVerPlanos` tira o botão "Ver planos" (dentro de "Meu plano"). */
export function CardSeuPlano({ semVerPlanos = false, dobra }: { semVerPlanos?: boolean; dobra?: { card(c: string): Record<string, unknown>; onClickTitulo(e: React.MouseEvent): void; botao: ReactNode } }) {
  const vd = useVendas();
  const ac = useAcoes();
  const { E, hj } = vd;
  const a = assDoCartao(E.minhas, hj);
  const bloq = !!(E.vendas && E.vendas.bloquear);
  const cardProps = dobra ? dobra.card('card') : { className: 'card' };
  const cab = (extra?: ReactNode) => <div className="chead" onClick={dobra?.onClickTitulo}><h3>Seu plano</h3>{extra}{dobra?.botao}</div>;
  if (!a) {
    if (!(E.vendas && (E.vendas.teste || bloq || gatewayMP(E)))) return null;
    const n = diasRestantes(E, hj);
    return (
      <div {...cardProps}>
        {cab()}
        <p>{bloq && !E.admin ? (emTeste(E, hj) ? <><b>Teste grátis</b>{` até ${br(fimTeste(E)!)} (${n <= 1 ? 'último dia' : 'faltam ' + n + ' dias'}).`}</> : 'Sem plano ativo: assine para continuar usando.') : 'Sem plano ativo.'}</p>
        {semVerPlanos ? null : <button className="btn sec sm" data-act="ver-planos" onClick={() => ac.abrirPlanos()}>Ver planos</button>}
      </div>
    );
  }
  const st = stAss(a, hj), px = a.tipo === 'pix', mp = a.gateway === 'mercadopago' && !px, en = emIngles();
  const det = st === 'ativa' ? `ativo até ${br(a.vencimento!)}${px ? (en ? ' · paid with Pix, no automatic renewal' : ' · pago com Pix, sem renovação automática') : ''}${a.proximaCobranca && mp ? ` · próxima cobrança em ${br(a.proximaCobranca)}` : ''}` : st === 'cancelada_acesso' ? `cancelada · acesso até ${br(a.vencimento!)}, sem novas cobranças` : ST_ASS[st] || st;
  const aviso = st === 'pendente' && px ? 'Pix aguardando pagamento. Abra o QR Code e pague no app do seu banco; o acesso é liberado sozinho em poucos segundos.'
    : st === 'ativa' && px && (Math.round((new Date(a.vencimento + 'T12:00').getTime() - new Date(hj + 'T12:00').getTime()) / 864e5)) <= 7 ? 'Para continuar depois dessa data, pague de novo com Pix (o novo período começa quando este terminar) ou assine com cartão quando ele terminar.'
    : st === 'pendente' && mp ? 'O acesso é liberado quando o Mercado Pago confirmar o pagamento, o que costuma levar poucos minutos. Voltar do checkout não confirma o pagamento.'
    : st === 'recusado' ? 'A cobrança não foi aprovada. O Mercado Pago tenta de novo nos próximos dias; confira o cartão na sua conta do Mercado Pago ou assine com outro cartão.'
    : st === 'pausada' ? `A assinatura está pausada no Mercado Pago e não haverá cobranças até ser retomada lá.${a.vencimento && a.vencimento >= hj ? ' O acesso continua até ' + br(a.vencimento) + '.' : ''}` : '';
  const pill = ({ ativa: 'ativo', pendente: 'pendente', recusado: 'recusado', pausada: 'pausada', cancelada: 'cancelada', cancelada_acesso: 'cancelada', expirada: 'vencida' } as Record<string, string>)[st] || st;
  const valor = a.valor != null ? ` · ${fmtRS(a.valor)}${px ? (en ? ` for ${({ 1: '1 month', 3: '3 months', 6: '6 months', 12: '1 year' } as Record<number, string>)[mesesPlano(a)]}` : ` por ${({ 1: '1 mês', 3: '3 meses', 6: '6 meses', 12: '1 ano' } as Record<number, string>)[mesesPlano(a)]}`) : `/${a.periodo === 'anual' ? 'ano' : 'mês'}`}` : '';
  return (
    <div {...cardProps}>
      {cab(<span className={`pill${st === 'ativa' ? ' ok' : ''}`}>{pill}</span>)}
      <p><b>{a.planoNome || 'Plano'}</b>{` · ${det}${valor}${a.promo && a.promoAte ? ` (oferta até ${br(a.promoAte)})` : ''}`}</p>
      {aviso ? <p className="note">{aviso}</p> : null}
      <p className="note">{`Inclui: ${(a.apps || []).map((x) => NOME_APP[x]).join(' e ')}.${a.simulada ? ' Assinatura de teste, sem cobrança.' : ''}`}</p>
      <div className="as-btns">
        {px && st === 'pendente' ? <button className="btn sm" data-act="pix-ver" onClick={() => ac.verPix(a.id)}>Ver QR Code do Pix</button> : null}
        {px && st === 'ativa' ? <button className="btn sm" data-act="pagar-pix" onClick={() => void ac.pagarPix(a.plano!, false)}>Renovar com Pix</button> : null}
        {(mp || (px && st === 'pendente')) && st !== 'cancelada_acesso' && st !== 'expirada' ? <button className="btn sec sm" data-act="meu-consultar" onClick={() => void vd.consultar(a.id)}>Atualizar status</button> : null}
        {px && st === 'ativa' ? null : px && st === 'pendente' ? <button className="btn ghost sm" data-act="meu-cancelar" onClick={() => ac.cancelar(a.id)}>Cancelar Pix</button>
          : ['ativa', 'pendente', 'recusado', 'pausada'].includes(st) ? <button className="btn ghost sm" data-act="meu-cancelar" onClick={() => ac.cancelar(a.id)}>Cancelar assinatura</button>
          : semVerPlanos ? null : <button className="btn sec sm" data-act="ver-planos" onClick={() => ac.abrirPlanos()}>Ver planos</button>}
      </div>
    </div>
  );
}

function DlgMeuPlano() {
  const vd = useVendas();
  const APP = vd.app;
  const dlg = useDialogo();
  const { E, hj } = vd;
  const a = assRecente(E, APP, Date.now());
  const [L, setL] = useState<PlanoPub[] | null>(null);
  useEffect(() => { void vd.carregarPlanos().then((x) => setL(x.filter((p) => !p.apps || !p.apps.length || p.apps.includes(APP)))).catch(() => setL([])); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // planos carregados: foca o "Fechar" de novo, como o segundo abrir() do original
  useLayoutEffect(() => { if (L) dlg.refocar(); }, [L]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!L) return <><h3 id="dlgTit">Meu plano e pagamento</h3><p className="note">Carregando planos…</p></>;
  const temCartao = !!assDoCartao(E.minhas, hj) || !!(E.vendas && (E.vendas.teste || E.vendas.bloquear || gatewayMP(E)));
  const forma = !a ? '' : a.tipo === 'pix' ? 'Pix pelo Mercado Pago: cada pagamento libera um período (o do plano escolhido), sem renovação automática. Para continuar, pague de novo com Pix ou assine no cartão.' : a.gateway === 'mercadopago' ? 'Cartão pelo Mercado Pago, com renovação automática. Para trocar o cartão, use sua conta do Mercado Pago ou cancele e assine de novo com o cartão novo.' : a.simulada ? 'Assinatura de teste: nada é cobrado.' : '';
  return (
    <>
      <h3 id="dlgTit">Meu plano e pagamento</h3>
      {temCartao ? <CardSeuPlano semVerPlanos /> : <div className="card"><div className="chead"><h3>Seu plano</h3></div><p>{E.admin ? 'Você é administrador: acesso liberado.' : vd.temAcesso(APP) ? 'Acesso liberado.' : 'Sem plano ativo.'}</p></div>}
      {forma ? <div className="card"><div className="chead"><h3>Forma de pagamento</h3></div><p className="note">{forma}</p></div> : null}
      <div className="card"><div className="chead"><h3>Planos</h3></div><Planos L={L} app={APP} /></div>
      <div className="dlgbtns"><button className="btn sec" data-act="dlg-no" onClick={() => dlg.fechar()}>Fechar</button></div>
    </>
  );
}

interface PixResp { id: string; codigo?: string; img?: string; expira?: string; valor?: number; plano?: string }

function DlgPix({ j, p }: { j: PixResp; p: PlanoPub | undefined }) {
  const vd = useVendas();
  const dlg = useDialogo();
  const toast = useToast();
  const [st, setSt] = useState('Aguardando o pagamento… esta tela confirma sozinha.');
  const cod = useRef<HTMLInputElement>(null);
  const en = emIngles();
  const fim = new Date(j.expira || 0);
  const hh = String(fim.getHours()).padStart(2, '0') + ':' + String(fim.getMinutes()).padStart(2, '0');
  useEffect(() => {
    let n = 0;
    const t = setInterval(async () => {
      if (!document.getElementById('pixSt')) { clearInterval(t); return; }
      if (++n > 120) { clearInterval(t); return; }
      if (n % 2) return;
      try {
        const r = await chamarFn<{ status: string; vencimento?: string }>('mp-consultar', { id: j.id });
        if (r.status === 'ativa') {
          clearInterval(t);
          vd.mudarAss(j.id, { status: 'ativa', vencimento: r.vencimento });
          void registrarEvento('pix_pago');
          dlg.abrir(<><h3 id="dlgTit"><ComEmojis texto="Pagamento confirmado 🎉" /></h3><p>{en ? 'Your access is unlocked until' : 'Seu acesso está liberado até'} <b>{br(r.vencimento || '')}</b>.</p><div className="dlgbtns"><button className="btn" data-act="dlg-no" onClick={() => dlg.fechar()}>Continuar</button></div></>);
        } else if (r.status === 'cancelada') { clearInterval(t); setSt('Este código Pix expirou. Feche e gere outro.'); }
      } catch { /* tenta de novo */ }
    }, 2500);
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <h3 id="dlgTit">Pagar com Pix</h3>
      <p><b>{p ? p.nome : 'Plano'}</b>{` · ${fmtRS(j.valor)} · ${en ? ({ 1: '1 month', 3: '3 months', 6: '6 months', 12: '1 year' } as Record<number, string>)[mesesPlano(p)] + ' of access' : ({ 1: '1 mês', 3: '3 meses', 6: '6 meses', 12: '1 ano' } as Record<number, string>)[mesesPlano(p)] + ' de acesso'}`}</p>
      {j.img ? <div className="pixqr"><img src={`data:image/png;base64,${j.img}`} alt="QR Code do Pix" width={220} height={220} /></div> : null}
      <p className="note">{en ? <>{'Open your bank app and choose '}<b>{'Pix → Scan QR code'}</b>{' or '}<b>Pix copy and paste</b>{`. The code is valid until ${hh}.`}</> : <>{'Abra o app do seu banco, escolha '}<b>{'Pix → Ler QR Code'}</b>{' ou '}<b>Pix copia e cola</b>{`. O código vale até ${hh}.`}</>}</p>
      <div className="pixcod"><input id="pixCod" ref={cod} readOnly value={j.codigo || ''} aria-label="Código Pix copia e cola" /><button className="btn sm" data-act="pix-copiar" onClick={async () => { const i = cod.current!; try { await navigator.clipboard.writeText(i.value); } catch { i.select(); try { document.execCommand('copy'); } catch { /* sem cópia */ } } toast('Código Pix copiado.'); }}>Copiar código</button></div>
      <p className="note" id="pixSt" role="status">{st}</p>
      <div className="dlgbtns">
        <button className="btn sec" data-act="dlg-no" onClick={() => dlg.fechar()}>Fechar</button>
        <button className="btn" data-act="pix-conferir" onClick={async () => { setSt('Conferindo com o Mercado Pago…'); try { const r = await chamarFn<{ status: string }>('mp-consultar', { id: j.id }); if (r.status !== 'ativa') setSt('Ainda não recebemos o pagamento. Pode levar alguns segundos depois de pagar; esta tela continua conferindo.'); } catch (x) { setSt((x as Error).message); } }}>Já paguei</button>
      </div>
    </>
  );
}

function DlgCancelar({ id }: { id: string }) {
  const vd = useVendas();
  const banco = vd.fonte.banco;
  const dlg = useDialogo();
  const toast = useToast();
  const [erro, setErro] = useState('');
  const [off, setOff] = useState(false);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const a = vd.E.minhas.find((x) => x.id === id);
    if (!a || off) return;
    const f = e.currentTarget;
    const mt = (f.querySelector('#cnMot') as HTMLSelectElement).value, tx = (f.querySelector('#cnTxt') as HTMLInputElement).value.trim();
    const motivo = (mt || 'Não informado') + (tx ? ': ' + tx.slice(0, 140) : '');
    setOff(true);
    try {
      let ate: string | null = null;
      if (a.gateway === 'mercadopago') { const j = await chamarFn<{ vencimento?: string }>('mp-cancelar', { id: a.id, motivo }, vd.E.admin); ate = j.vencimento || null; }
      else { await banco!.gravar(`assinaturas/${a.id}`, { status: 'cancelada', canceladaEm: vd.hj, motivoCancel: motivo }, { merge: true }); ate = a.vencimento && a.vencimento >= vd.hj ? a.vencimento : null; }
      vd.mudarAss(a.id, { status: 'cancelada', canceladaEm: vd.hj, motivoCancel: motivo });
      void registrarEvento('assinatura_cancelada');
      dlg.fechar();
      toast(ate ? `Assinatura cancelada. Você continua com acesso até ${br(ate)}.` : 'Assinatura cancelada.');
    } catch (x) { setOff(false); setErro(a.gateway === 'mercadopago' ? (x as Error).message : 'Não consegui cancelar. Tente de novo.'); }
  }
  return (
    <>
      <h3 id="dlgTit">Cancelar assinatura</h3>
      <p className="note">Se quiser, conte o motivo. Isso nos ajuda a melhorar (é opcional).</p>
      <form id="fCancelar" data-id={id} noValidate onSubmit={(e) => void enviar(e)}>
        <label className="f">Motivo<select id="cnMot"><option value="">Prefiro não dizer</option>{MOTIVOS_CANC.map((m) => <option key={m}>{m}</option>)}</select></label>
        <label className="f">Comentário (opcional)<input id="cnTxt" maxLength={140} /></label><span className="err" id="cnErr">{erro}</span>
        <div className="dlgbtns"><button type="button" className="btn sec" data-act="dlg-no" onClick={() => dlg.fechar()}>Voltar</button><button className="btn danger" type="submit" disabled={off}>Cancelar assinatura</button></div>
      </form>
    </>
  );
}

/** Ações de assinatura: abrir planos, "Meu plano", exigir acesso, assinar, Pix e cancelar. */
export function useAcoes() {
  const vd = useVendas();
  const APP = vd.app;
  const dlg = useDialogo();
  const toast = useToast();
  const { E, hj } = vd;
  const garantirCpf = useGarantirCpf();
  const abrirPlanos = (recurso?: string, app?: App) => dlg.abrir(<DlgPlanos recurso={recurso} app={app} />);
  const abrirPix = async (j: PixResp) => {
    const pid = (E.minhas.find((a) => a.id === j.id) || {} as Assinatura).plano || j.plano;
    const p = pid ? (await vd.planoPub(pid)) || undefined : undefined;
    dlg.abrir(<DlgPix key={j.id + Date.now()} j={j} p={p} />);
  };
  return {
    abrirPlanos,
    abrirMeuPlano: () => dlg.abrir(<DlgMeuPlano />),
    /** true quando pode usar o recurso; senão abre os planos (exigir() no original) */
    exigir(recurso: string, app: App = APP) { if (vd.temAcesso(app)) return true; abrirPlanos(recurso, app); return false; },
    cancelar: (id: string) => dlg.abrir(<DlgCancelar id={id} />),
    verPix(id: string) {
      const a = E.minhas.find((x) => x.id === id);
      if (!a || !a.pixCodigo) { toast('Este Pix não está mais disponível. Gere outro.', true); return; }
      void abrirPix({ id, codigo: a.pixCodigo, img: a.pixImg, expira: a.pixExpira, valor: a.valor, plano: a.plano });
    },
    async pagarPix(id: string, comPromo: boolean, cupom?: CupomAp) {
      const p = await vd.planoPub(id);
      if (!p) return;
      if (!(await garantirCpf())) return; // CPF obrigatório para pagar
      dlg.abrir(<><h3 id="dlgTit">Pagar com Pix</h3><p className="note">Gerando o QR Code…</p></>);
      try {
        const pr = comPromo ? promoAtiva(E, hj) : null;
        const j = await chamarFn<PixResp>('mp-pix', { plano: id, promo: !!(pr && pr.plano === id), app: APP, ...(cupom ? { cupom: cupom.codigo } : {}) }, E.admin);
        j.plano = id;
        void registrarEvento('pix_gerado', { plano: p.nome });
        await abrirPix(j);
      } catch (e) { dlg.abrir(<><h3 id="dlgTit">Pagar com Pix</h3><p>{(e as Error).message}</p><div className="dlgbtns"><button className="btn sec" data-act="dlg-no" onClick={() => dlg.fechar()}>Fechar</button></div></>); }
    },
    async assinarMP(id: string, comPromo: boolean, cupom?: CupomAp) {
      dlg.fechar();
      const p = await vd.planoPub(id);
      if (!p) return;
      if (!(await garantirCpf())) return; // CPF obrigatório para pagar
      const pr = comPromo ? promoAtiva(E, hj) : null, comCupom = !pr && cupom && cupom.precos[id] != null ? cupom : null;
      const valor = pr && pr.plano === id ? +pr.preco : comCupom ? comCupom.precos[id]! : +(p.preco ?? 0) || 0;
      // o Mercado Pago pode recusar o cartão quando a conta de lá tem outro e-mail; o Pix não depende disso
      const email = vd.fonte.usuario?.email || '', temPix = E.vendas!.pix !== false;
      const nota = email ? `No Mercado Pago, entre com o mesmo e-mail desta conta (${email}). Com outro e-mail, o pagamento no cartão pode ser recusado${temPix ? '; nesse caso, prefira o Pix' : ''}.` : undefined;
      if (!(await dlg.confirmar('Ir para o pagamento?', `${p.nome} · ${fmtRS(valor)} por ${porPeriodo(p)}${pr ? ` nos primeiros ${+(pr.meses ?? 0) || 1} ${(+(pr.meses ?? 0) || 1) > 1 ? 'meses' : 'mês'} (depois ${fmtRS(p.preco)})` : ''}${comCupom ? ` com o cupom ${comCupom.codigo} no 1º período (depois ${fmtRS(p.preco)})` : ''}. Você vai para o Mercado Pago para pagar com segurança. A renovação é automática e pode ser cancelada no Perfil.`, 'Continuar', false, nota))) return;
      toast('Abrindo o Mercado Pago…');
      try { const j = await chamarFn<{ url: string }>('mp-assinar', { plano: id, promo: !!pr, app: APP, ...(comCupom ? { cupom: comCupom.codigo } : {}) }, E.admin); void registrarEvento('checkout_iniciado', { plano: p.nome }); location.href = j.url; } catch (e) { toast((e as Error).message, true); }
    },
    async assinarTeste(id: string, comPromo: boolean) {
      dlg.fechar();
      const p = await vd.planoPub(id);
      if (!p || !(E.vendas && E.vendas.teste)) return;
      const pr = comPromo ? promoAtiva(E, hj) : null, valor = pr && pr.plano === id ? +pr.preco : +(p.preco ?? 0) || 0;
      if (!(await dlg.confirmar('Assinar em modo de teste?', `${p.nome} · ${fmtRS(valor)} por ${porPeriodo(p)}${pr ? ` nos primeiros ${+(pr.meses ?? 0) || 1} ${(+(pr.meses ?? 0) || 1) > 1 ? 'meses' : 'mês'} (depois ${fmtRS(p.preco)})` : ''}. Nada será cobrado: é só para testar.`, 'Assinar'))) return;
      const u = vd.fonte.usuario!;
      const ini = hj, sid = 's' + u.uid.slice(0, 6) + Date.now().toString(36), agora = new Date().toISOString();
      const a = { uid: u.uid, email: String(u.email || '').slice(0, 120), plano: p.id, status: 'ativa', inicio: ini, vencimento: diasDepois(ini, diasPlano(p)), canceladaEm: null, motivoCancel: '', simulada: true, gateway: 'simulado', criado: agora, valor, promo: !!pr, promoAte: pr ? diasDepois(ini, 30 * (+(pr.meses ?? 0) || 1)) : null };
      const g = { uid: u.uid, assinatura: sid, plano: p.id, valor, status: 'aprovado', data: ini, simulado: true, gateway: 'simulado', criado: agora };
      try {
        await vd.fonte.banco!.gravar(`assinaturas/${sid}`, a);
        await vd.fonte.banco!.gravar(`pagamentos/g${u.uid.slice(0, 6)}${Date.now().toString(36)}`, g);
        if (vd.fonte.demo) vd.incluirAss({ id: sid, ...a, planoNome: p.nome, apps: p.apps && p.apps.length ? p.apps : ['prato', 'treino'] } as Assinatura);
        void registrarEvento('assinatura_teste', { plano: p.nome });
        toast('Assinatura de teste ativada.');
      } catch (e) { toast('Não consegui assinar (' + ((e as { code?: string }).code || 'erro') + '). Confira se as regras novas do Firebase foram publicadas.', true); }
    },
  };
}

/** Aviso do teste grátis no topo do Início (avisoTeste no original). */
export function AvisoTeste() {
  const vd = useVendas();
  const APP = vd.app;
  const ac = useAcoes();
  const { E, hj } = vd;
  if (!cobranca(E) || E.admin || assAtiva(E, APP, hj) || !emTeste(E, hj)) return null;
  const n = diasRestantes(E, hj), pr = promoAtiva(E, hj);
  return (
    <div className="avteste">
      <span><ComEmojis texto="🎁 " /><b>Teste grátis:</b>{` ${n <= 1 ? 'último dia' : 'faltam ' + n + ' dias'}.${pr ? ` Depois, oferta especial de ${fmtRS(pr.preco)} nos primeiros meses.` : ''}`}</span>
      <button className="btn sm" data-act="ver-planos" onClick={() => ac.abrirPlanos()}>Ver planos</button>
    </div>
  );
}

/** Aviso do plano (vencendo, recusado, Pix pendente…) no topo das telas (avisoPlano no original). */
export function AvisoPlano({ view }: { view: string }) {
  const vd = useVendas();
  const APP = vd.app;
  const ac = useAcoes();
  const [, setX] = useState(0);
  if (['perfil', 'admin'].includes(view)) return null;
  const i = avisoPlanoInfo(vd.E, APP, vd.hj, Date.now());
  if (!i || (i.so && i.so !== view)) return null;
  let dis = '';
  try { dis = localStorage.getItem('avpl') || ''; } catch { /* armazenamento indisponível */ }
  if (dis === i.k + '|' + vd.hj) return null;
  return (
    <div className={`avteste avplano ${i.cls || ''}`} role="status">
      <span><ComEmojis texto="💳 " /><b>{i.t}</b>{i.dt ? <>{' '}<b>{br(i.dt)}</b>.</> : null}{i.s ? <>{' '}<span>{i.s}</span></> : null}</span>
      <span className="avx">
        <button className="btn sm" data-act="meu-plano" onClick={ac.abrirMeuPlano}>Meu plano</button>
        <button className="btn ghost sm" data-act="avpl-x" data-k={i.k} aria-label="Dispensar aviso por hoje" title="Dispensar aviso por hoje" onClick={() => { try { localStorage.setItem('avpl', i.k + '|' + vd.hj); } catch { /* armazenamento indisponível */ } setX((x) => x + 1); }}>✕</button>
      </span>
    </div>
  );
}

/** Tela de bloqueio quando o teste acabou e não há plano (telaBloqueio no original); Perfil e Admin ficam livres. */
export function Bloqueio({ view }: { view: string }) {
  const vd = useVendas();
  const APP = vd.app;
  const trav = !vd.temAcesso(APP) && !['perfil', 'admin'].includes(view);
  // a tela de assinatura abre sempre pelo começo (a tela de trás podia estar rolada quando o bloqueio chegou)
  useEffect(() => {
    document.body.classList.toggle('travado', trav);
    if (trav) window.scrollTo(0, 0);
    return () => document.body.classList.remove('travado');
  }, [trav, view]);
  if (!trav) return null;
  const abre = gatewayMP(vd.E) && vendasPausadas(vd.E, vd.hj) ? diaPorExtenso(vd.E.vendas!.abreEm!) : null;
  return (
    <div id="bloqOv" className="bloqueio">
      <div className="card">
        <h2>{abre ? `As assinaturas abrem em ${abre}` : vd.E.testeIni && diasTeste(vd.E) > 0 ? 'Seu teste grátis terminou' : 'Assine para continuar'}</h2>
        <p>{abre ? 'Conheça os planos abaixo e volte nesse dia para assinar. Seus dados ficam guardados na sua conta.' : diasTeste(vd.E) > 0 ? `Seus dados continuam guardados. Escolha um plano para voltar a usar o ${NOME_APP[APP]}.` : `Escolha um plano para usar o ${NOME_APP[APP]}. Seus dados ficam guardados na sua conta.`}</p>
        <div id="blqPlanos"><ComPlanos app={APP} carregando={<p className="note">Carregando planos…</p>}>{(L) => <Planos L={L} app={APP} />}</ComPlanos></div>
        <p className="note as-n12">O Perfil continua disponível para ver sua assinatura ou sair da conta.</p>
        <a className="btn sec sm" href="#perfil">Perfil</a>
      </div>
    </div>
  );
}
