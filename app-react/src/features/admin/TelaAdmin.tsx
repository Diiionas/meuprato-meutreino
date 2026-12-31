import { useEffect, useLayoutEffect, useRef, type FormEvent } from 'react';
import { useSessao } from '../../app/sessao';
import { BI_ABAS, biCalc, biPeriodo } from '../../domain/admin/bi';
import { br, hoje } from '../../shared/lib/format';
import { Icone } from '../../shared/ui/Icone';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { Cabecalho } from '../progresso/Cabecalho';
import { Churn, Conversao, Financeiro, Geral, Log, Retencao, Uso, Usuarios } from './Abas';
import { useAcoesAdmin } from './acoes';
import { mudarAdmin, useAdmin } from './estado';
import { PlanosPagamentos } from './PlanosPagamentos';

type Comentario = { id: string; uid?: string; nome?: string; email?: string; tipo?: string; texto?: string; criado?: string; lido?: boolean; resposta?: string; app?: string };

function Abas() {
  const { aba } = useAdmin();
  const s = useSessao();
  const nl = s.estado.dados.coments.filter((c) => !c.lido).length;
  // o original redesenhava a tela a cada aba: a faixa de abas voltava ao começo
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (ref.current) ref.current.scrollLeft = 0; }, [aba]);
  return (
    <div className="biabas" role="tablist" aria-label="Seções do painel" ref={ref}>
      {BI_ABAS.map(([k, n]) => <button key={k} role="tab" className="cf" aria-selected={aba === k} data-act="bi-aba" onClick={() => mudarAdmin({ aba: k })}>{`${n}${k === 'comentarios' && nl ? ` (${nl})` : ''}`}</button>)}
    </div>
  );
}

/** Caixa de entrada de comentários (renderAdmin no original). */
function Comentarios() {
  const s = useSessao();
  const dlg = useDialogo();
  const toast = useToast();
  const { filtro: f } = useAdmin();
  const L = (s.estado.dados.coments as Comentario[]).slice().sort((a, b) => ((a.criado || '') < (b.criado || '') ? 1 : -1));
  const nl = L.filter((c) => !c.lido).length, rs = L.filter((c) => c.resposta).length;
  const V = f === 'nl' ? L.filter((c) => !c.lido) : f === 'sr' ? L.filter((c) => !c.resposta) : L;
  async function salvar(c: Comentario, mud: Partial<Comentario>) {
    const { id, ...o } = { ...c, ...mud };
    try { await s.banco!.gravar(`comentarios/${id}`, o); return true; } catch { toast('Não consegui salvar.', true); return false; }
  }
  function responder(c: Comentario) {
    let tx = c.resposta || '';
    dlg.abrir(
      <>
        <h3 id="dlgTit">{`Responder ${c.nome || 'usuário'}`}</h3>
        <p className="note">{c.texto}</p>
        <form id="fResp" data-id={c.id} noValidate onSubmit={async (e: FormEvent) => { e.preventDefault(); dlg.fechar(); if (await salvar(c, { resposta: tx.trim().slice(0, 1000), lido: true, respondido: new Date().toISOString() } as Partial<Comentario>)) toast('Resposta salva.'); }}>
          <label className="f">Resposta<textarea id="rTexto" rows={4} maxLength={1000} data-autofocus="" defaultValue={c.resposta || ''} onChange={(e) => (tx = e.target.value)} /></label>
          <p className="note">A pessoa vê a resposta no Perfil dela.</p>
          <div className="dlgbtns"><button type="button" className="btn sec" data-act="dlg-no" onClick={() => dlg.fechar()}>Cancelar</button><button className="btn" type="submit">Enviar resposta</button></div>
        </form>
      </>,
    );
  }
  return (
    <>
      <Cabecalho id="admin" titulo="Administração" sub="Comentários enviados pelos usuários do site." />
      <Abas />
      <div className="grid g4 bi-mb">
        <div className="card kpi"><div className="lab">Comentários</div><div className="val">{L.length}</div></div>
        <div className="card kpi"><div className="lab">Não lidos</div><div className={`val ${nl ? 'bad' : ''}`}>{nl}</div></div>
        <div className="card kpi"><div className="lab">Respondidos</div><div className="val">{rs}</div></div>
        <div className="card kpi"><div className="lab">Pessoas</div><div className="val">{new Set(L.map((c) => c.uid)).size}</div></div>
      </div>
      <div className="card">
        <div className="chead"><h3>Caixa de entrada</h3><div className="segf" role="group" aria-label="Filtro">{[['todos', 'Todos'], ['nl', 'Não lidos'], ['sr', 'Sem resposta']].map(([k, n]) => <button key={k} type="button" data-act="adm-f" aria-pressed={f === k} onClick={() => mudarAdmin({ filtro: k })}>{n}</button>)}</div></div>
        {V.length ? (
          <ul className="coms adm">
            {V.map((c) => (
              <li key={c.id} className={c.lido ? '' : 'novo'}>
                <div className="cm"><span className="pill">{c.tipo}</span>{c.app ? <span className={`pill ${c.app === 'treino' ? '' : 'ok'}`}>{c.app === 'treino' ? 'MeuTreino' : 'MeuPrato'}</span> : null}<b>{c.nome || 'Sem nome'}</b><span className="note">{`${c.email || ''} · ${br(c.criado || '')}`}</span></div>
                <p>{c.texto}</p>
                {c.resposta ? <div className="resp"><b>Sua resposta</b><p>{c.resposta}</p></div> : null}
                <div className="acts2">
                  {c.lido ? null : <button className="btn sec sm" data-act="adm-lido" onClick={() => void salvar(c, { lido: true })}>Marcar como lido</button>}
                  <button className="btn sm" data-act="adm-resp" onClick={() => responder(c)}>{c.resposta ? 'Editar resposta' : 'Responder'}</button>
                  <button className="btn ghost sm" data-act="adm-del" aria-label="Excluir comentário" onClick={async () => { if (await dlg.confirmar('Excluir comentário?', 'O comentário será apagado definitivamente.', 'Excluir', true)) { try { await s.banco!.apagar(`comentarios/${c.id}`); toast('Comentário excluído.'); } catch { toast('Não consegui excluir.', true); } } }}><Icone nome="lixo" /></button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="note">Nada por aqui.</p>}
      </div>
      <p className="note">Por privacidade, o painel mostra só os comentários. Os dados de dieta, peso e fotos de cada pessoa continuam acessíveis apenas a ela.</p>
    </>
  );
}

/** Painel do administrador (renderBI e renderAdmin no original). */
export function TelaAdmin() {
  const s = useSessao();
  const A = useAdmin();
  const ac = useAcoesAdmin();
  const admin = !!s.estado.dados.admin, semDados = !A.bi;
  useEffect(() => { if (admin && A.aba !== 'comentarios' && semDados) void ac.carregar(); }, [admin, A.aba, semDados]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s.estado.dados.admin) return <><Cabecalho id="admin" titulo="Painel do administrador" /><div className="card empty">Acesso restrito ao administrador.</div></>;
  if (A.aba === 'comentarios') return <Comentarios />;
  const B = A.bi;
  if (!B) return <><Cabecalho id="admin" titulo="Administração" sub="Carregando dados…" /><div className="card"><p className="note">Carregando indicadores…</p></div></>;
  if (B.erro) return <><Cabecalho id="admin" titulo="Administração" /><div className="alert">{`Não consegui ler os dados do painel (${B.erro}). Confira se as regras novas do Firebase foram publicadas e se esta conta está cadastrada como administradora.`}</div><button className="btn sec" data-act="bi-aba" onClick={() => mudarAdmin({ aba: 'comentarios' })}>Ver comentários</button></>;
  const aba = A.aba, C = biCalc(B, A.per, hoje()), p = A.per;
  const corpo = ({ geral: <Geral B={B} C={C} />, usuarios: <Usuarios B={B} C={C} onCsv={ac.exportar} />, uso: <Uso B={B} C={C} onCsv={ac.exportar} />, conversao: <Conversao B={B} C={C} />, retencao: <Retencao B={B} C={C} />, churn: <Churn B={B} C={C} />, planos: <PlanosPagamentos B={B} C={C} />, financeiro: <Financeiro B={B} C={C} />, log: <Log B={B} /> } as Record<string, React.ReactNode>)[aba];
  const datas = (ini: string, fim: string) => mudarAdmin({ per: ini > fim ? { dias: 0, ini: fim, fim: ini } : { dias: 0, ini, fim } });
  return (
    <>
      <Cabecalho id="admin" titulo="Administração" sub={`${B.demo ? 'Dados fictícios da demonstração · ' : ''}Atualizado às ${new Date(B.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`} acoes={<button className="btn sec" data-act="bi-recarregar" onClick={async () => { mudarAdmin({ bi: null, carregando: true }); await ac.carregar(true); }}>Atualizar</button>} />
      <Abas />
      {['geral', 'usuarios', 'uso', 'conversao', 'churn', 'financeiro'].includes(aba) ? (
        <div className="biper">
          <span className="note">Período:</span>
          {[7, 30, 90].map((d) => <button key={d} className="cf" aria-pressed={p.dias === d} data-act="bi-per" onClick={() => mudarAdmin({ per: { dias: d } })}>{`${d} dias`}</button>)}
          <button className="cf" aria-pressed={!p.dias} data-act="bi-per" onClick={() => mudarAdmin({ per: { dias: 0, ini: biPeriodo(p, hoje())[0], fim: hoje() } })}>Personalizado</button>
          {!p.dias ? <><input type="date" id="biIni" value={C.ini} max={hoje()} aria-label="Início" onChange={(e) => datas(e.target.value, C.fim)} /><input type="date" id="biFim" value={C.fim} max={hoje()} aria-label="Fim" onChange={(e) => datas(C.ini, e.target.value)} /></> : null}
          <span className="note">{`${br(C.ini)} a ${br(C.fim)}`}</span>
          <button className="btn ghost sm" data-act="bi-csv" onClick={() => ac.exportar('resumo')}>Exportar resumo</button>
        </div>
      ) : null}
      {corpo}
      {C.total < 10 && !B.demo ? <p className="note bi-mt14">Ainda há poucas contas: os percentuais vão ficar mais confiáveis com o tempo. Os eventos de uso começam a ser registrados a partir desta versão.</p> : null}
    </>
  );
}
