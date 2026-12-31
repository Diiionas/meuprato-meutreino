import { continuidade, diaDe, mesBr, normBusca, pct, planoDe, RS, somaDias, statusAss, varTxt, type CalcBI, type DadosBI, contratou } from '../../domain/admin/bi';
import { br, hoje, n0, nf } from '../../shared/lib/format';
import { Barras, Kpi, LinhasH } from './Graficos';
import { mudarAdmin, useAdmin } from './estado';

const nomeP = (B: DadosBI, id: string) => (planoDe(B, id) || { nome: id }).nome || id;

export function Geral({ B, C }: { B: DadosBI; C: CalcBI }) {
  return (
    <>
      <div className="grid g4">
        <Kpi l="Contas criadas" v={n0(C.total)} sub={`${n0(C.novos)} no período · ${varTxt(C.novos, C.novosA)}`} />
        <Kpi l="Usuários ativos" v={n0(C.ativos)} sub={varTxt(C.ativos, C.ativosA)} />
        <Kpi l="Assinaturas ativas" v={n0(C.atv.length)} sub={`${C.atv.filter((a) => a.simulada).length} simuladas`} />
        <Kpi l="MRR" v={RS(C.mrrReal)} sub={C.mrrSim ? `+ ${RS(C.mrrSim)} simulado` : 'receita mensal recorrente real'} />
      </div>
      <div className="grid g2 bi-mt">
        <div className="card"><h3>Novas contas por mês</h3><Barras L={C.porMes((m) => B.contas.filter((c) => diaDe(c.criado).startsWith(m)).length).map(([m, v]) => [mesBr(m), v])} /></div>
        <div className="card"><h3>Usuários ativos por mês</h3><Barras L={C.porMes((m) => new Set(B.eventos.filter((e) => e.tipo === 'acesso' && e.dia.startsWith(m)).map((e) => e.uid)).size).map(([m, v]) => [mesBr(m), v])} /></div>
        <div className="card"><h3>Funil do período</h3><LinhasH L={[['Contas criadas', C.funil[0]], ['Usaram dieta ou treino', C.funil[1], pct(C.funil[1], C.funil[0])], ['Contrataram plano', C.funil[2], pct(C.funil[2], C.funil[0])]]} /></div>
        <div className="card"><h3>Retenção</h3><LinhasH L={C.ret.map(([N, c, o]) => [`Após ${N} dias`, c ? Math.round((o / c) * 100) : 0, c ? `${o} de ${c}` : 'sem contas suficientes'])} fmt={(v) => v + '%'} /></div>
      </div>
    </>
  );
}

export function Usuarios({ B, C, onCsv }: { B: DadosBI; C: CalcBI; onCsv(t: string): void }) {
  const { busca } = useAdmin();
  const q = normBusca(busca);
  const ativa = (uid: string) => C.atv.find((a) => a.uid === uid);
  const L = B.contas.filter((c) => !q || normBusca((c.email || '') + ' ' + (c.nome || '')).includes(q)).sort((a, b) => ((b.ultimo || '') > (a.ultimo || '') ? 1 : -1));
  const tot = Object.values(C.porPlano).reduce((a, b) => a + b, 0);
  return (
    <>
      <div className="grid g4">
        <Kpi l="Total de contas" v={n0(C.total)} />
        <Kpi l="Novas no período" v={n0(C.novos)} sub={varTxt(C.novos, C.novosA)} />
        <Kpi l="Ativos no período" v={n0(C.ativos)} sub={`${C.freq ? nf(C.freq, 1) : '0'} acessos por ativo`} />
        <Kpi l="Pararam de usar" v={n0(C.inativos)} sub={`sem acesso há 30 dias · ${pct(C.inativos, C.total)}`} />
      </div>
      <div className="grid g2 bi-mt">
        <div className="card"><h3>Tempo médio de uso</h3><div className="big2">{C.minMed != null ? nf(C.minMed, 0) + ' min' : '—'}</div><p className="note">{`Por dia de acesso, medido enquanto o app fica aberto na tela. ${C.minMed == null ? 'Ainda não há dados suficientes.' : ''}`}</p></div>
        <div className="card"><h3>Usuários por plano</h3><LinhasH L={[['Gratuito', C.total - tot], ...Object.entries(C.porPlano).map(([p, n]) => [nomeP(B, p), n] as [string, number])]} /></div>
      </div>
      <div className="card bi-mt">
        <div className="chead"><h3>{`Contas (${L.length})`}</h3><button className="btn sec sm" data-act="bi-csv" onClick={() => onCsv('usuarios')}>Exportar CSV</button></div>
        <label className="f bi-busca"><span className="sr">Buscar</span><input type="search" id="biBusca" defaultValue={busca} placeholder="Buscar por e-mail ou nome" onChange={(e) => { const v = e.target.value; clearTimeout(tBusca); tBusca = setTimeout(() => mudarAdmin({ busca: v }), 250); }} /></label>
        <div className="pg-tab">
          <table className="bitab">
            <thead><tr><th>Conta</th><th>Criada</th><th>Último acesso</th><th className="n">Dias de acesso</th><th>Plano</th></tr></thead>
            <tbody>
              {L.slice(0, 200).map((c) => {
                const a = ativa(c.uid);
                return (
                  <tr key={c.uid}>
                    <td><b>{c.nome || '—'}</b><br /><small>{c.email || c.uid}</small></td>
                    <td>{br(diaDe(c.criado))}</td>
                    <td>{c.ultimo ? br(diaDe(c.ultimo)) : '—'}</td>
                    <td className="n">{(C.diasAc[c.uid] || new Set()).size}</td>
                    <td>{a ? <>{nomeP(B, a.plano)}{a.simulada ? <>{' '}<span className="pill">teste</span></> : null}</> : 'Gratuito'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {L.length > 200 ? <p className="note">Mostrando 200. Use a busca ou exporte o CSV para ver todos.</p> : null}
      </div>
    </>
  );
}
let tBusca: ReturnType<typeof setTimeout> | undefined;

export function Uso({ B, C, onCsv }: { B: DadosBI; C: CalcBI; onCsv(t: string): void }) {
  const t = C.cont, u = C.contU;
  const sem = [...Array(12)].map((_, i) => somaDias(hoje(), -7 * (11 - i) - 6));
  const porSem = (tipos: string[]): [string, number][] => sem.map((d) => [br(d).slice(0, 5), B.eventos.filter((e) => tipos.includes(e.tipo) && e.dia >= d && e.dia <= somaDias(d, 6)).length]);
  const k = continuidade(B, C);
  return (
    <>
      <div className="grid g2">
        <div className="card">
          <h3>MeuPrato no período</h3>
          <LinhasH L={[['Dietas criadas', t('dieta_gerada')], ['Dietas atualizadas', t('dieta_editada'), 'dias com edição'], ['Dias com refeições marcadas', t('registro_dia'), `${u('registro_dia')} pessoas`], ['Avaliações físicas', t('avaliacao')], ['Pesagens registradas', t('peso')]]} />
          <p className="note">{`Continuidade: ${pct(k.contPrato30, k.contPrato)} de quem criou dieta continuou acessando 30 dias depois (${k.contPrato30} de ${k.contPrato}).`}</p>
          <Barras L={porSem(['registro_dia', 'dieta_editada', 'dieta_gerada'])} alt={90} />
        </div>
        <div className="card">
          <h3>MeuTreino no período</h3>
          <LinhasH L={[['Treinos criados', t('treino_gerado')], ['Treinos trocados', t('treino_novo')], ['Treinos concluídos', t('sessao_concluida'), `${u('sessao_concluida')} pessoas`], ['Uso da biblioteca', t('biblioteca'), 'dias com consulta'], ['Aeróbios registrados', t('aerobio_registrado')], ['Visitas à área de aeróbio', t('aerobio_visto')]]} />
          <p className="note">{`Continuidade: ${pct(k.contTr30, k.contTr)} de quem criou treino ainda concluía treinos 30 dias depois (${k.contTr30} de ${k.contTr}).`}</p>
          <Barras L={porSem(['sessao_concluida', 'aerobio_registrado'])} alt={90} />
        </div>
      </div>
      <div className="card bi-mt">
        <h3>Acessos por app</h3>
        <LinhasH L={[['MeuPrato', C.evP.filter((e) => e.tipo === 'acesso' && e.app === 'prato').length], ['MeuTreino', C.evP.filter((e) => e.tipo === 'acesso' && e.app === 'treino').length]]} />
        <div className="bi-mt10"><button className="btn sec sm" data-act="bi-csv" onClick={() => onCsv('eventos')}>Exportar eventos do período (CSV)</button></div>
      </div>
    </>
  );
}

export function Conversao({ B, C }: { B: DadosBI; C: CalcBI }) {
  const [a, b, c] = C.funil, [a0, b0, c0] = C.funilA;
  const mens = C.porMes((m) => { const cs = B.contas.filter((x) => diaDe(x.criado).startsWith(m)).map((x) => x.uid); return cs.length ? Math.round((cs.filter((u) => B.assin.some((s) => s.uid === u && contratou(s))).length / cs.length) * 1000) / 10 : 0; });
  return (
    <>
      <div className="card">
        <h3>Funil: período atual × anterior</h3>
        <p className="note">{`${br(C.ini)} a ${br(C.fim)} comparado com ${br(C.iniA)} a ${br(C.fimA)}.`}</p>
        <div className="pg-tab">
          <table className="bitab">
            <thead><tr><th>Etapa</th><th className="n">Atual</th><th className="n">Taxa</th><th className="n">Anterior</th><th className="n">Taxa</th></tr></thead>
            <tbody>
              <tr><td>Visitantes</td><td className="n" colSpan={4}><span className="note">Indisponível: precisa de uma ferramenta de análise de visitas (Netlify Analytics ou Google Analytics).</span></td></tr>
              <tr><td>Contas criadas</td><td className="n">{a}</td><td className="n">—</td><td className="n">{a0}</td><td className="n">—</td></tr>
              <tr><td>Experimentaram (criaram dieta ou treino)</td><td className="n">{b}</td><td className="n">{pct(b, a)}</td><td className="n">{b0}</td><td className="n">{pct(b0, a0)}</td></tr>
              <tr><td>Contrataram um plano</td><td className="n">{c}</td><td className="n">{pct(c, a)}</td><td className="n">{c0}</td><td className="n">{pct(c0, a0)}</td></tr>
              <tr><td><b>Gratuito → pagante</b> (entre quem experimentou)</td><td className="n" colSpan={2}><b>{pct(c, b)}</b></td><td className="n" colSpan={2}>{pct(c0, b0)}</td></tr>
            </tbody>
          </table>
        </div>
        <p className="note">{`Maior perda: ${a ? (a - b >= b - c ? 'entre criar a conta e usar dieta ou treino' : 'entre experimentar e contratar') : 'ainda sem contas no período'}.`}</p>
      </div>
      <div className="card bi-mt"><h3>Conversão por mês de cadastro</h3><Barras L={mens.map(([m, v]) => [mesBr(m), v])} fmt={(v) => v + '%'} /><p className="note">Percentual das contas criadas em cada mês que já contrataram algum plano.</p></div>
    </>
  );
}

export function Retencao({ B, C }: { B: DadosBI; C: CalcBI }) {
  const coorte = C.porMes((m) => { const cs = B.contas.filter((x) => diaDe(x.criado).startsWith(m)); const el = cs.filter((c) => diaDe(c.criado) <= somaDias(hoje(), -30)); return el.length ? Math.round((el.filter((c) => [...(C.diasAc[c.uid] || [])].some((d) => d >= somaDias(diaDe(c.criado), 30))).length / el.length) * 100) : 0; });
  return (
    <>
      <div className="grid g4">{C.ret.map(([N, c, o]) => <Kpi key={N} l={`Retenção ${N} dias`} v={c ? Math.round((o / c) * 100) + '%' : '—'} sub={c ? `${o} de ${c} contas` : 'contas ainda muito novas'} />)}</div>
      <div className="grid g2 bi-mt">
        <div className="card"><h3>Abandono</h3><div className="big2">{pct(C.inativos, C.total)}</div><p className="note">{`${C.inativos} contas sem acesso há mais de 30 dias.`}</p><h4>Último acesso de quem parou</h4><Barras L={Object.entries(C.abandonoMes).sort().slice(-12).map(([m, v]) => [mesBr(m), v])} cor="#c62828" /></div>
        <div className="card"><h3>Retenção de 30 dias por mês de cadastro</h3><Barras L={coorte.map(([m, v]) => [mesBr(m), v])} fmt={(v) => v + '%'} /><h4>Assinantes</h4><p>Tempo médio como assinante: <b>{C.permanencia != null ? n0(C.permanencia) + ' dias' : '—'}</b></p></div>
      </div>
      <p className="note">Ativo = abriu o MeuPrato ou o MeuTreino. Retenção em N dias = conta criada há pelo menos N dias que voltou no dia N ou depois.</p>
    </>
  );
}

export function Churn({ B, C }: { B: DadosBI; C: CalcBI }) {
  const canc = B.assin.filter((a) => a.canceladaEm), porPl: Record<string, [number, number]> = {};
  for (const a of B.assin) { const k = a.plano; porPl[k] = porPl[k] || [0, 0]; porPl[k]![0]++; if (a.canceladaEm) porPl[k]![1]++; }
  return (
    <>
      <div className="grid g4">
        <Kpi l="Cancelamentos no período" v={n0(C.canc.length)} />
        <Kpi l="Taxa de cancelamento" v={pct(C.canc.length, C.baseIni)} sub={`sobre ${C.baseIni} assinantes no início do período`} />
        <Kpi l="Total de cancelamentos" v={n0(canc.length)} />
        <Kpi l="Expiradas sem renovar" v={n0(B.assin.filter((a) => statusAss(a, hoje()) === 'expirada').length)} />
      </div>
      <div className="grid g2 bi-mt">
        <div className="card"><h3>Motivos informados</h3>{Object.keys(C.motivos).length ? <LinhasH L={Object.entries(C.motivos).sort((a, b) => b[1] - a[1])} /> : <p className="note">Nenhum cancelamento ainda.</p>}<p className="note">O usuário pode informar o motivo ao cancelar no Perfil (opcional).</p></div>
        <div className="card"><h3>Cancelamento por plano</h3><LinhasH L={Object.entries(porPl).map(([p, [t, c]]) => [nomeP(B, p), t ? Math.round((c / t) * 100) : 0, `${c} de ${t}`])} fmt={(v) => v + '%'} /></div>
      </div>
      <div className="card bi-mt"><h3>Cancelamentos por mês</h3><Barras L={C.porMes((m) => canc.filter((a) => a.canceladaEm!.startsWith(m)).length).map(([m, v]) => [mesBr(m), v])} cor="#c62828" /></div>
    </>
  );
}

export function Financeiro({ B, C }: { B: DadosBI; C: CalcBI }) {
  const aprovP = C.aprovP, rReal = aprovP.filter(C.real).reduce((s, p) => s + (+p.valor || 0), 0), rSim = aprovP.filter((p) => p.simulado).reduce((s, p) => s + (+p.valor || 0), 0);
  const pend = B.pag.filter((p) => p.status === 'pendente'), cancP = B.pag.filter((p) => ['cancelado', 'recusado', 'reembolsado'].includes(p.status));
  const ticket = aprovP.length ? (rReal + rSim) / aprovP.length : null, porPlano: Record<string, number> = {};
  for (const p of aprovP) porPlano[p.plano] = (porPlano[p.plano] || 0) + (+p.valor || 0);
  return (
    <>
      <div className="grid g4">
        <Kpi l="Recebido no período" v={RS(rReal)} sub="pagamentos reais aprovados" />
        <Kpi l="Simulado no período" v={RS(rSim)} sub="testes: não é receita" cls="sim" />
        <Kpi l="Pendente" v={RS(pend.reduce((s, p) => s + (+p.valor || 0), 0))} sub={`${pend.length} pagamentos`} />
        <Kpi l="Previsto (próximos 30 dias)" v={RS(C.prev30)} sub="renovações de assinaturas ativas, não realizadas" cls="prev" />
      </div>
      <div className="grid g4 bi-mt">
        <Kpi l="MRR real" v={RS(C.mrrReal)} sub="receita mensal recorrente" />
        <Kpi l="MRR simulado" v={RS(C.mrrSim)} sub="só testes" cls="sim" />
        <Kpi l="ARR estimado" v={RS(C.mrrReal * 12)} sub="MRR real × 12: projeção, não receita" cls="prev" />
        <Kpi l="Ticket médio" v={ticket != null ? RS(ticket) : '—'} sub={`${aprovP.length} pagamentos aprovados (reais e simulados)`} />
      </div>
      <div className="grid g2 bi-mt">
        <div className="card"><h3>Receita aprovada por mês</h3><Barras L={C.porMes((m) => Math.round(B.pag.filter((p) => p.status === 'aprovado' && String(p.data).startsWith(m)).reduce((s, p) => s + (+p.valor || 0), 0))).map(([m, v]) => [mesBr(m), v])} fmt={(v) => 'R$' + v} /><p className="note">Inclui simulados enquanto não houver pagamentos reais.</p></div>
        <div className="card">
          <h3>Receita por plano no período</h3>
          {Object.keys(porPlano).length ? <LinhasH L={Object.entries(porPlano).map(([p, v]) => [nomeP(B, p), v])} fmt={RS} /> : <p className="note">Sem pagamentos aprovados no período.</p>}
          <h4>Pagamentos</h4>
          <LinhasH L={[['Aprovados', B.pag.filter((p) => p.status === 'aprovado').length], ['Pendentes', pend.length], ['Cancelados ou recusados', cancP.length]]} />
        </div>
      </div>
    </>
  );
}

export function Log({ B }: { B: DadosBI }) {
  const L = (B.log || []).slice().sort((a, b) => (a.em < b.em ? 1 : -1));
  return (
    <div className="card">
      <h3>Registro de ações administrativas</h3>
      {L.length ? (
        <div className="pg-tab">
          <table className="bitab">
            <thead><tr><th>Quando</th><th>Quem</th><th>Ação</th><th>Detalhes</th></tr></thead>
            <tbody>{L.slice(0, 200).map((x, i) => <tr key={i}><td>{new Date(x.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}</td><td>{x.por || ''}</td><td>{x.acao}</td><td><small>{x.det || ''}</small></td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="note">Nenhuma ação registrada ainda.</p>}
    </div>
  );
}
