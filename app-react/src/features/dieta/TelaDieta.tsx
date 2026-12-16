import { Fragment, useEffect, useRef } from 'react';
import { AjustesDieta } from './AjustesDieta';
import { useSessao } from '../../app/sessao';
import { lerTela, mudarTela, useTela } from '../../app/estadoTela';
import { useContexto } from '../../app/useContexto';
import { bebidaTag, mk, soma, tagsTreino, tot } from '../../domain/alimentos/itens';
import { alergBloq, criarRestricoes } from '../../domain/alimentos/restricoes';
import type { ItemRefeicao, Plano } from '../../domain/alimentos/tipos';
import { essOk } from '../../domain/cadastro/questoes';
import { metas } from '../../domain/metas/calculo';
import { DIAS_ADAPT } from '../../domain/rotina/calendario';
import { fmtH, hm, hoje, n0, nf, num } from '../../shared/lib/format';
import { paraTela } from '../../shared/lib/unidades';
import { useDobra } from '../../shared/ui/Dobra';
import { Emo } from '../../shared/ui/Emo';
import { Icone } from '../../shared/ui/Icone';
import { Barra, Donut, LegendaMacros, Mps, MStack } from '../../shared/ui/Macros';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { CardAgua } from '../agua/CardAgua';
import { useAcoesDia } from '../dia/useAcoesDia';
import { CardCompletar } from '../inicio/TelaInicio';
import { diasDoPlano, usePlano } from '../plano/usePlano';
import { AdicionarAlimento } from './AdicionarAlimento';
import { consumirBusca, ouvirBusca } from './atalhoBusca';
import { Comparar } from './Comparar';
import { HistoricoDietas, useHistorico } from './HistoricoDietas';
import { useMenuPdf } from './MenuPdf';
import { PainelTroca } from './PainelTroca';
import { useAcoes } from '../assinaturas/Planos';

/** Refeições abertas: na primeira vez, a próxima pelo horário (como mealAb() no original). */
function abertas(p: Plano | null): Set<number> {
  const t = lerTela();
  if (t.mealAb) return t.mealAb;
  const rs = p?.refeicoes || [];
  const agora = new Date().toTimeString().slice(0, 5);
  let k = rs.findIndex((r) => (r.hora || '') >= agora);
  if (k < 0) k = 0;
  const s = new Set([k]);
  mudarTela({ mealAb: s });
  return s;
}

/** Itens do plano com alimentos marcados como alergia. */
export function alergNoPlano(p: Plano | null, B: Set<string>): string[] {
  if (!p || !B.size) return [];
  const L: string[] = [];
  for (const r of p.refeicoes || []) for (const it of r.itens || []) if (it.f && B.has(it.f) && !L.includes(it.a)) L.push(it.a);
  return L;
}

const rolarAte = (mi: number) =>
  setTimeout(() => {
    const t = document.querySelector(`#v-dieta .meal[data-m="${mi}"]`);
    if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 60);

export function TelaDieta() {
  const s = useSessao();
  const c = useContexto();
  const tela = useTela();
  const dlg = useDialogo();
  const toast = useToast();
  const pl = usePlano();
  const hist = useHistorico();
  const menuPdf = useMenuPdf();
  const ass = useAcoes();
  const { marcarRefeicao } = useAcoesDia();
  const focoTroca = useRef(false);
  const F = pl.F;
  const p = c.plano;
  const m = metas(c, c.agora);
  const algPlano = alergNoPlano(p, alergBloq(c.cad));
  // regras de dobra da tela (DOBRA_REGRAS.dieta no original): só ficam abertos o topo, as refeições e o aviso de alergia
  const dbTot = useDobra('Total do dia');

  useEffect(() => {
    if (focoTroca.current && tela.troca) {
      focoTroca.current = false;
      setTimeout(() => document.getElementById('swap')?.querySelector<HTMLElement>('.chip')?.focus(), 30);
    }
  }, [tela.troca]);

  const cabecalho = (
    <div className="vhead">
      <div><h1 id="h-dieta">Seu plano</h1><p>Configure, gere e ajuste seu plano: troque alimentos, porções e horários.</p></div>
      {p ? <button className="btn sec" onClick={() => { if (ass.exigir('Baixar o plano em PDF')) menuPdf(); }}><Icone nome="pdf" />Baixar PDF</button> : null}
    </div>
  );
  if (!essOk(c.cad)) return <>{cabecalho}<CardCompletar cad={c.cad} /></>;

  const R = criarRestricoes(c.cad, F);
  const ab = abertas(p);
  const aberta = (mi: number) => (tela.troca != null && tela.troca.split('_')[0] === String(mi)) || ab.has(mi);

  /** Muda uma cópia do plano e grava (com histórico). */
  function editar(fn: (q: Plano) => string | void) {
    const atual = s.dadosAtuais().plano;
    if (!atual) return;
    const q = structuredClone(atual);
    const txt = fn(q);
    pl.planoMudou(q, txt || undefined);
  }

  /* "Trocar ou criar dieta" (dez/2026): mesmo formato do "Trocar ou criar treino" do MeuTreino. Abre a janela com o
     objetivo, as refeições, as alergias e "Gerar novo plano" (o antigo cartão "Ajustes", que saiu da tela). */
  const barraNova = (
    <button type="button" className="card montbar" aria-haspopup="dialog" onClick={() => dlg.abrir(<AjustesDieta />)}>
      <span className="mb-ico" aria-hidden="true"><Icone nome="troca" /></span>
      <span className="mb-t"><b>{p ? 'Trocar ou criar dieta' : 'Criar minha dieta'}</b><small>{p ? <><span>{m ? `Atual: ${n0(m.meta)} kcal · ${p.refeicoes.length} refeições` : `Atual: ${p.refeicoes.length} refeições`}</span>{c.cad.objetivo ? <> · <span>{c.cad.objetivo}</span></> : null}</> : 'Com seu objetivo e o número de refeições'}</small></span>
      <span className="mb-seta" aria-hidden="true">›</span>
    </button>
  );
  // aviso de alimentos alérgicos no plano atual: continua na tela, com o botão para atualizar
  const cfg = algPlano.length ? <div className="alert"><b>Seu plano atual tem alimentos que você marcou:</b>{` ${algPlano.join(', ')}. `}<button type="button" className="btn sm" onClick={() => void pl.gerar(true)}>Atualizar o plano</button></div> : null;

  // cartão da refeição selecionada (no topo)
  let topo = null;
  if (p) {
    const i = [...ab][0] ?? 0;
    const r = p.refeicoes[i];
    if (r) {
      const x = soma(r.itens);
      const feita = !!((c.dias[hoje()] || {}).ref || [])[i];
      topo = (
        <div className="card pr-hero">
          <div className="chead"><h2 className="pr-big">{r.nome}</h2></div>
          <p className="pr-sub">{`${r.hora || ''}${r.hora ? ' · ' : ''}${n0(x.kcal)} kcal`}</p>
          <p className="pr-mac">{`Proteína ${n0(x.p)} g · Carboidrato ${n0(x.c)} g · Gordura ${n0(x.g)} g`}</p>
          <p className="pr-itens">{r.itens.map((z) => z.a).join(' · ') || 'Sem alimentos'}</p>
          <div className="hj-acts">
            {feita ? <span className="pill ok"><Icone nome="ok" />Feita hoje</span> : <button type="button" className="btn pr-go" onClick={() => void marcarRefeicao(i, true, 'Refeição marcada.')}><Icone nome="ok" />Marcar como feita</button>}
            <button type="button" className="btn sec pr-ver" onClick={() => { mudarTela({ mealAb: new Set([i]) }); rolarAte(i); }}>Ver e trocar alimentos</button>
          </div>
        </div>
      );
    }
  }

  const comparar = (
    <div className="card dt-cmp" data-cortado="" data-dobra="">
      <div className="chead"><h3>Comparar alimentos</h3></div>
      <p className="note dt-cmpnota">Veja lado a lado calorias e macronutrientes de dois alimentos e quanto de um equivale ao outro.</p>
      <button className="btn sec sm" onClick={() => dlg.abrir(<Comparar F={F} />)}>Comparar</button>
    </div>
  );

  if (!p) {
    return (
      <>
        {cabecalho}
        <div className="dt-agua"><CardAgua dobra /></div>
        {barraNova}
        {cfg}
        <div className="card empty">Seu plano aparecerá aqui depois de gerado.</div>
        <HistoricoDietas dobra />
        {comparar}
      </>
    );
  }

  const tp = tot(p);
  const tags = tagsTreino(c.cad.horaTreino, p);
  const dd = diasDoPlano(p);

  function adicionar(mi: number, bebida?: boolean, camera?: boolean) {
    const nome = p!.refeicoes[mi]?.nome || '';
    dlg.abrir(
      <AdicionarAlimento
        F={F}
        R={R}
        nomeRef={nome}
        bebida={bebida}
        camera={camera}
        onAdicionar={(it, produto) => {
          dlg.fechar();
          editar((q) => {
            if (produto) q.prod = { ...(q.prod || {}), [produto.k]: produto.d };
            q.refeicoes[mi]!.itens.push(it);
            return `Adicionado em ${q.refeicoes[mi]!.nome}: ${it.a} (${it.q})`;
          });
          toast('Alimento adicionado.');
        }}
      />,
    );
  }
  // atalho "Buscar alimento" da tela Hoje (dez/2026): abre a busca na refeição da vez
  const adicionarRef = useRef(adicionar);
  adicionarRef.current = adicionar;
  useEffect(() => {
    const abrir = () => {
      const b = consumirBusca();
      if (!b || !p || !p.refeicoes.length) return;
      adicionarRef.current(Math.min(b.mi, p.refeicoes.length - 1), undefined, b.camera);
    };
    abrir();
    return ouvirBusca(abrir);
  }, [!!p]); // eslint-disable-line react-hooks/exhaustive-deps

  function mudarQtd(el: HTMLInputElement, mi: number, ii: number, it: ItemRefeicao) {
    const q = num(el.value);
    if (q === it.qtd) return;
    if (!q || q < 1 || q > 2000) {
      toast('Use uma quantidade entre 1 e 2000.', true);
      el.value = String(it.qtd);
      return;
    }
    editar((pq) => {
      pq.refeicoes[mi]!.itens[ii] = mk(F, it.f!, q);
      return `Quantidade em ${pq.refeicoes[mi]!.nome}: ${it.a} ${it.qtd} → ${Math.round(q)}`;
    });
  }

  const refeicoes = p.refeicoes.map((r, mi) => {
    const sm = soma(r.itens);
    const abr = aberta(mi);
    return (
      <article key={mi} className="card meal" data-m={mi} aria-label={r.nome}>
        <header>
          <h3>{r.nome}</h3>
          {tags[mi] ? <span className="tag">{tags[mi]}</span> : null}
          <label className="sr" htmlFor={`hr${mi}`}>{`Horário de ${r.nome}`}</label>
          <input type="time" id={`hr${mi}`} value={r.hora || ''} onChange={(e) => { const v = e.target.value; editar((q) => { q.refeicoes[mi]!.hora = v; return `Horário de ${q.refeicoes[mi]!.nome}: ${v || 'sem horário'}`; }); }} />
          <span className="mk">{`${n0(sm.kcal)} kcal`}</span>
          <button
            type="button"
            className="btn ghost sm mtg"
            aria-expanded={abr}
            aria-label={`${abr ? 'Recolher' : 'Mostrar'} ${r.nome}`}
            onClick={() => { const n = new Set(abertas(p)); if (n.has(mi)) n.delete(mi); else n.add(mi); mudarTela({ mealAb: n }); }}
          >
            <Icone nome="chev" className="chev" />
          </button>
        </header>
        {abr ? null : (
          <button type="button" className="msum" onClick={() => { const n = new Set(abertas(p)); n.add(mi); mudarTela({ mealAb: n }); }}>
            <b>{`${n0(sm.kcal)} kcal`}</b>{`${tags[mi] ? ` · ${tags[mi]}` : ''} · ${r.itens.map((x) => x.a).join(', ') || 'Sem alimentos'}`}
          </button>
        )}
        <div className="mbody" hidden={!abr}>
          {r.itens.map((it, ii) => {
            const f = it.f ? F[it.f] : undefined;
            const bt = bebidaTag(F, it);
            const chave = `${mi}_${ii}`;
            return (
              <Fragment key={`${ii}-${it.f}-${it.qtd}`}>
                <div className={`item${f && f.t === 'b' ? ' beb' : ''}`}>
                  <div className="info">
                    <div className="nm">{it.a}{bt ? <>{' '}<span className={`btag ${bt.acucar ? 'acu' : ''}`}>{bt.texto}</span></> : null}</div>
                    <div className="mc">{f && f.z ? <span className="kc">0 kcal</span> : <><span className="kc">{`${n0(it.kcal)} kcal`}</span><Mps o={it} /></>}</div>
                  </div>
                  <div className="qty">
                    {f ? (
                      <>
                        <label className="sr" htmlFor={`q${chave}`}>{`Quantidade de ${it.a}`}</label>
                        <input type="text" inputMode="numeric" id={`q${chave}`} defaultValue={it.qtd} min="1" max="2000" step={f.u && f.u >= 40 ? f.u : 5} onBlur={(e) => mudarQtd(e.currentTarget, mi, ii, it)} onKeyDown={(e) => { if (e.key === 'Enter') mudarQtd(e.currentTarget, mi, ii, it); }} />
                        <small>{f.ml ? 'ml' : 'g'}</small>
                        {f.u && it.qtd % f.u === 0 ? <small>{`= ${it.qtd / f.u} ${it.qtd / f.u > 1 ? f.up : f.us}`}</small> : null}
                      </>
                    ) : <span className="qtxt">{it.q}</span>}
                  </div>
                  <div className="acts">
                    <button className="btn sec sm troca" aria-label={`Trocar ${it.a}`} aria-expanded={tela.troca === chave} title="Trocar por outro alimento" onClick={() => { const nv = tela.troca === chave ? null : chave; focoTroca.current = !!nv; mudarTela({ troca: nv }); }}><Icone nome="troca" />Trocar</button>
                    <button className="btn ghost sm" aria-label={`Remover ${it.a}`} title="Remover" onClick={() => { editar((q) => { q.refeicoes[mi]!.itens.splice(ii, 1); return `Removido de ${q.refeicoes[mi]!.nome}: ${it.a}`; }); toast('Alimento removido.'); }}><Icone nome="lixo" /></button>
                  </div>
                </div>
                {tela.troca === chave ? (
                  <PainelTroca
                    F={F}
                    R={R}
                    nomeRef={r.nome}
                    it={it}
                    onFechar={() => mudarTela({ troca: null })}
                    onEscolher={(nv) => {
                      mudarTela({ troca: null });
                      editar((q) => { q.refeicoes[mi]!.itens[ii] = nv; return `Troca em ${q.refeicoes[mi]!.nome}: ${it.a} → ${nv.a}`; });
                      toast(`Trocado: ${nv.a.toLowerCase()}, ${nv.q}.`);
                    }}
                  />
                ) : null}
              </Fragment>
            );
          })}
          <div className="mtot"><MStack o={sm} /><div className="row"><b>{`Total ${n0(sm.kcal)} kcal`}</b><Mps o={sm} longo /></div></div>
          <footer>
            <button className="btn sec sm" onClick={() => adicionar(mi)}><Icone nome="mais" />Adicionar alimento</button>
            <button className="btn sec sm" onClick={() => adicionar(mi, true)}><Emo e="🥤" /> Adicionar bebida</button>
            <button className="btn ghost sm" onClick={async () => { if (await dlg.confirmar(`Remover ${r.nome}?`, 'Todos os alimentos desta refeição serão removidos do plano.', 'Remover', true)) editar((q) => { q.refeicoes.splice(mi, 1); return `Refeição removida: ${r.nome}`; }); }}>Remover refeição</button>
          </footer>
        </div>
      </article>
    );
  });

  const ul = c.unid === 'lb' ? 'lb' : 'kg';
  return (
    <>
      {cabecalho}
      {topo}
      <div className="dt-agua"><CardAgua dobra /></div>
      {barraNova}
      {cfg}
      <div className="grid gmain">
        <div className="grid dt-col">
          {dd != null ? (
            <div className="card" data-cortado="">
              <div className="adapt">
                <span><b>{dd < DIAS_ADAPT ? `Dia ${dd + 1} de ${DIAS_ADAPT}` : 'Período de adaptação concluído'}</b><br /><span className="note">{dd < DIAS_ADAPT ? 'Dê tempo ao plano antes de mudá-lo: trocas de alimentos equivalentes estão liberadas.' : 'Já dá para reavaliar com base na média semanal do peso.'}</span></span>
                <div className="track" aria-hidden="true"><i className="dt-cor" style={{ width: `${Math.min(100, ((dd + 1) / DIAS_ADAPT) * 100)}%` }} /></div>
              </div>
            </div>
          ) : null}
          {m && p.pesoBase && Math.abs(m.peso - p.pesoBase) >= 3 ? <div className="alert info">{`Seu peso mudou ${nf(paraTela(m.peso - p.pesoBase, c.unid))} ${ul} desde que este plano foi gerado. Gere um novo plano para recalcular as porções.`}</div> : null}
          {refeicoes}
          <button className="btn sec dt-addref" onClick={() => { editar((q) => { const last = q.refeicoes.at(-1); const h = hm(last?.hora); q.refeicoes.push({ nome: 'Lanche', hora: h != null ? fmtH(Math.min(23.5, h + 1.5)) : '', itens: [] }); return 'Refeição adicionada'; }); toast('Refeição adicionada. Agora inclua os alimentos.'); }}><Icone nome="mais" />Adicionar refeição</button>
        </div>
        <div>
          <div className="sticky grid dt-col">
            <div {...dbTot.card('card')}>
              <div className="chead" onClick={dbTot.onClickTitulo}><h3>Total do dia</h3>{dbTot.botao}</div>
              <div className="donutwrap dt-mb"><Donut t={tp} /><LegendaMacros t={tp} m={m} /></div>
              <div className="macrobox dt-mb">
                {([['p', 'Proteína', tp.p, m?.prot], ['c', 'Carboidrato', tp.c, m?.carb], ['g', 'Gordura', tp.g, m?.gord]] as const).map(([k, n, v, a]) => (
                  <div key={k} className={k}><b>{`${Math.round(v)} g`}</b><span>{`${n}${a ? ` · meta ${Math.round(a)} g` : ''}`}</span></div>
                ))}
              </div>
              {m ? <><Barra n="Calorias" v={tp.kcal} alvo={m.meta} u="kcal" cor="--brand" /><Barra n="Proteínas" v={tp.p} alvo={m.prot} u="g" cor="--pc" /><Barra n="Carboidratos" v={tp.c} alvo={m.carb} u="g" cor="--cc" /><Barra n="Gorduras" v={tp.g} alvo={m.gord} u="g" cor="--gc" /></> : null}
              <p className="note">Valores aproximados pela tabela TACO/USDA. Diferenças de até ~10% em relação à meta são normais.</p>
              <div className="btns dt-btns"><button className="btn sec sm" onClick={hist.salvarVersao}>Salvar esta versão</button></div>
            </div>
            <div className="card" data-cortado="" data-dobra="">
              <h3>Calorias por refeição</h3>
              {p.refeicoes.map((r, i) => {
                const k = soma(r.itens).kcal;
                return (
                  <div key={i} className="mbar">
                    <div className="top"><span>{r.nome}</span><span>{`${n0(k)} kcal · ${Math.round((k / (tp.kcal || 1)) * 100)}%`}</span></div>
                    <div className="track"><i className="dt-cor" style={{ width: `${Math.min(100, (k / (tp.kcal || 1)) * 100 * 2)}%` }} /></div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <HistoricoDietas dobra />
      {comparar}
    </>
  );
}
