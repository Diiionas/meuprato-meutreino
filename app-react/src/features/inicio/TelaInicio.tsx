import { useEffect, useRef } from 'react';
import { InicioMistura } from './InicioMistura';
import { temaMistura } from '../../shared/lib/tema';
import { COMPAT } from '../../domain/treino/compat';
import { useSessao } from '../../app/sessao';
import { mudarTela } from '../../app/estadoTela';
import { useContexto } from '../../app/useContexto';
import { consumoDoDia, soma, tagsTreino } from '../../domain/alimentos/itens';
import { essOk, etapasOk } from '../../domain/cadastro/questoes';
import { adesao, conselho, tendencia } from '../../domain/metas/acompanhamento';
import { metas } from '../../domain/metas/calculo';
import { revisoes, riscoREDs, type Revisao } from '../../domain/metas/energia';
import type { Metas } from '../../domain/metas/tipos';
import type { ItemRefeicao, Plano } from '../../domain/alimentos/tipos';
import { AlimentosRegistrados } from '../registro/RegistroAlimento';
import { rdAnalise, rdDia } from '../../domain/prontidao/prontidao';
import { aguaMeta } from '../../domain/rotina/agua';
import { inicioMacro } from '../../domain/rotina/calendario';
import { dt, hoje, iso, n0, nf } from '../../shared/lib/format';
import { Icone } from '../../shared/ui/Icone';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { BotaoDia } from '../calendario/BotaoDia';
import { useCalendario } from '../calendario/DialogosCalendario';
import { useAcoesDia } from '../dia/useAcoesDia';
import { FormProntidao } from '../prontidao/FormProntidao';
import { podeAbrirSozinha } from '../prontidao/preferencias';
import { RegistroPeso } from '../registro/RegistroPeso';

const REDS_KEY = 'reds_ate';
const lerRedsAte = (): string | null => {
  try {
    return localStorage.getItem(REDS_KEY);
  } catch {
    return null;
  }
};

/** Próxima refeição ainda não marcada hoje (-1 se todas). */
export const proximaRefeicao = (p: Plano | null, marcadas: boolean[]): number => (p ? p.refeicoes.findIndex((_r, i) => !marcadas[i]) : -1);

export function CardCompletar({ cad }: { cad: Record<string, string | undefined> }) {
  const n = etapasOk(cad).filter(Boolean).length;
  return (
    <div className="card hero">
      <svg className="deco" viewBox="0 0 200 200" fill="none" stroke="#fff" strokeWidth="8"><circle cx="100" cy="100" r="80" /><circle cx="100" cy="100" r="50" /></svg>
      <h2>Vamos montar seu plano</h2>
      <p>{`Complete seu perfil (${n} de 3 etapas) para calcular metas e gerar seu plano alimentar. Leva cerca de 3 minutos.`}</p>
      <a className="btn hero-acao" href="#perfil" onClick={() => mudarTela({ wiz: Math.max(0, etapasOk(cad).indexOf(false)) })}>{n ? 'Continuar perfil' : 'Começar agora'}</a>
    </div>
  );
}

/** Anel de calorias restantes e barras de macros do que já foi marcado hoje. */
function Resumo({ m, p, marcadas, alimentos }: { m: Metas | null; p: Plano | null; marcadas: boolean[]; alimentos?: ItemRefeicao[] }) {
  const c = consumoDoDia(p, marcadas, alimentos);
  const meta = m ? m.meta : 0;
  const rest = Math.max(0, meta - c.kcal);
  const fr = meta ? Math.min(1, c.kcal / meta) : 0;
  const R = 64;
  const C = 2 * Math.PI * R;
  const bar = (cl: string, n: string, v: number, a: number) => (
    <div className={cl}>
      <div><b>{n}</b><span>{`${n0(v)} / ${n0(a)} g`}</span></div>
      <div className="b-bar"><i style={{ width: (a ? Math.min(100, (v / a) * 100).toFixed(0) : 0) + '%' }} /></div>
    </div>
  );
  return (
    <div className="b-res">
      {COMPAT.original ? null : (
        <div className="b-eq" role="group" aria-label={`Meta ${n0(meta)} menos comido ${n0(c.kcal)} igual a ${n0(rest)} kcal restantes`}>
          <div><b>{n0(meta)}</b><span>Meta</span></div><i aria-hidden="true">−</i>
          <div><b>{n0(c.kcal)}</b><span>Comido</span></div><i aria-hidden="true">=</i>
          <div className="b-eq-r"><b>{n0(rest)}</b><span>Restam</span></div>
        </div>
      )}
      <svg className="anel" viewBox="0 0 150 150" role="img" aria-label={`${n0(rest)} kcal restantes de ${n0(meta)}`}>
        <circle className="tr" cx="75" cy="75" r={R} fill="none" strokeWidth="12" />
        {fr > 0 ? <circle className="vl" cx="75" cy="75" r={R} fill="none" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(C * fr).toFixed(1)} ${C.toFixed(1)}`} transform="rotate(-90 75 75)" /> : null}
        <text className="an-n" x="75" y="78" textAnchor="middle">{n0(rest)}</text>
        <text className="an-l" x="75" y="98" textAnchor="middle">kcal restantes</text>
      </svg>
      <div className="b-mac">
        {m ? <>{bar('p', 'Proteína', c.p, m.prot)}{bar('c', 'Carboidrato', c.c, m.carb)}{bar('g', 'Gordura', c.g, m.gord)}</> : null}
        <small className="b-mac-nota">{`Meta de ${n0(meta)} kcal (estimativa). Conta as refeições que você marcou.`}</small>
      </div>
    </div>
  );
}

function CardREDs({ r, onAdiar }: { r: { mot: string[]; f: boolean } | null; onAdiar(): void }) {
  if (!r) return null;
  return (
    <div className="alert reds">
      <b>Atenção à energia para treinar</b>
      <p className="reds-p">Treinar muito comendo pouco, por várias semanas, pode deixar o corpo sem energia para funções básicas. Isso afeta hormônios, ossos, imunidade, humor e o próprio desempenho, em mulheres e em homens.</p>
      <p className="note reds-n">{`O que chamou a atenção: ${r.mot.join('; ')}.`}</p>
      <p className="note reds-n">{`Sinais para observar: cansaço que não passa, queda de rendimento, lesões frequentes, irritabilidade, sono ruim${r.f ? ', menstruação irregular ou ausente' : ', queda da libido'}.`}</p>
      <p className="reds-p">Considere reduzir o déficit e converse com um nutricionista ou médico do esporte.</p>
      <div className="reds-acts">
        <a className="btn sec sm" href="#metas">Rever minhas metas</a>
        <button className="btn ghost sm" onClick={onAdiar}>Entendi, lembrar em 2 semanas</button>
      </div>
    </div>
  );
}

function CardRevisoes({ L, onAcao }: { L: Revisao[]; onAcao(r: Revisao): void }) {
  if (!L.length) return null;
  return (
    <div className="card">
      <div className="chead"><h3>Revisões sugeridas</h3></div>
      <ul className="revl">
        {L.map((x) => (
          <li key={x.t}>
            <b>{x.t}</b>
            <p className="note">{x.p}</p>
            {x.acao.tipo === 'atualizarTreinos' ? <button className="btn sm" onClick={() => onAcao(x)}>{`Atualizar para ${x.acao.n}`}</button> : x.acao.tipo === 'verMetas' ? <a className="btn sec sm" href="#metas">Ver minhas metas</a> : <button className="btn sm" onClick={() => onAcao(x)}>Registrar peso</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TelaInicio() {
  const s = useSessao();
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  const cal = useCalendario();
  const { marcarRefeicao, agua } = useAcoesDia();
  const nome = s.estado.usuario?.nome || '';
  const hr = new Date().getHours();
  const saud = hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite';
  const ok = essOk(c.cad);
  const an = ok ? rdAnalise(c) : null;
  const nota = an && an.score != null ? Math.round(an.score) : null;
  const m = metas({ cad: c.cad, aj: c.aj, reg: c.reg, avals: c.avals }, c.agora);
  const p = c.plano;
  const d = hoje();
  const marcadas = (c.dias[d] || {}).ref || [];

  // a data de início do acompanhamento fica salva no perfil (como no original)
  const salvouInicio = useRef(false);
  useEffect(() => {
    if (!ok || c.cad.inicio || salvouInicio.current || !s.repo || s.estado.demo) return;
    salvouInicio.current = true;
    const cad = { ...c.cad, inicio: inicioMacro(c) };
    s.mudar({ cad });
    void s.repo.salvarPerfil({ cad, aj: c.aj, hist: [...c.hist], livres: [...c.livres] });
  }, [ok, c, s]);

  // a pergunta de prontidão abre sozinha uma vez por dia
  useEffect(() => {
    if (s.estado.demo || !ok || rdDia(c, d)) return;
    if (!podeAbrirSozinha(d)) return;
    const t = setTimeout(() => {
      if (location.hash.replace('#', '') in { '': 1, inicio: 1 } && !document.querySelector('dialog[open]')) dlg.abrir(<FormProntidao />);
    }, 700);
    return () => clearTimeout(t);
    // só ao abrir a tela
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const topo = (
    <div className="hj-top">
      <div className="grow">
        <p className="hj-data">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 id="h-inicio">{saud + (nome ? ', ' + nome.split(' ')[0] : '')}</h1>
      </div>
      {ok ? <button type="button" className={'hj-selo' + (nota != null ? ' ok' : '')} onClick={() => dlg.abrir(<FormProntidao />)}>{nota != null ? `Prontidão ${nota}` : 'Como está hoje?'}</button> : null}
    </div>
  );
  if (!ok) return <>{topo}<CardCompletar cad={c.cad} /></>;

  const k = proximaRefeicao(p, marcadas);
  const nF = marcadas.filter(Boolean).length;
  const tot = p ? p.refeicoes.length : 0;
  let prox;
  if (!p) prox = <div className="card"><div className="empty">Você ainda não tem um plano.<br /><a className="btn" href="#dieta">Criar meu plano</a></div></div>;
  else if (k < 0)
    prox = (
      <div className="hj-ref">
        <p className="hj-rot"><Icone nome="ok" />Dia completo</p>
        <h2>Todas as refeições feitas</h2>
        <p className="hj-info">O que conta é a média da semana.</p>
        <a className="btn sec" href="#dieta">Ver o plano</a>
      </div>
    );
  else {
    const r = p.refeicoes[k]!;
    const x = soma(r.itens);
    const tg = tagsTreino(c.cad.horaTreino, p)[k];
    prox = (
      <div className="hj-ref">
        <p className="hj-rot">{`Próxima refeição${tg ? ` · ${tg}` : ''}`}</p>
        <div className="hj-rl"><h2>{r.nome}</h2><span>{`${r.hora || ''} · ${n0(x.kcal)} kcal`}</span></div>
        <p className="hj-itens">{r.itens.map((z) => z.a).join(' · ') || 'Sem alimentos'}</p>
        <div className="hj-acts">
          <button type="button" className="btn hj-go" onClick={() => void marcarRefeicao(k, true, 'Refeição marcada.')}><Icone nome="ok" />Marcar como feita</button>
          <a className="btn hj-ver" href="#dieta" onClick={() => mudarTela({ mealAb: new Set([k]) })}>Ver e trocar</a>
        </div>
      </div>
    );
  }
  const a = adesao(p, c.dias, c.agora);
  const seg = new Date(dt(d));
  seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7));
  const semana = Array.from({ length: 7 }, (_, i) => {
    const x = new Date(seg);
    x.setDate(x.getDate() + i);
    return iso(x);
  });
  const ml = +((c.dias[d] || {}).agua || 0);
  const M = aguaMeta(c, d);
  const cons = conselho(m, tendencia(c.reg), a, c.unid);
  const reds = riscoREDs(c, m, lerRedsAte());
  const rev = revisoes(c);

  async function acaoRevisao(r: Revisao) {
    if (r.acao.tipo === 'registrarPeso') return dlg.abrir(<RegistroPeso />);
    if (r.acao.tipo !== 'atualizarTreinos') return;
    const n = r.acao.n;
    const ant = c.cad.treinos;
    const m0 = metas({ cad: c.cad, aj: c.aj, reg: c.reg, avals: c.avals })!;
    const m1 = metas({ cad: { ...c.cad, treinos: String(n) }, aj: c.aj, reg: c.reg, avals: c.avals })!;
    if (!(await dlg.confirmar('Atualizar treinos por semana', `Seu perfil passa de ${ant} para ${n} treinos por semana. A meta diária estimada vai de ${n0(m0.meta)} para ${n0(m1.meta)} kcal. Seu plano alimentar atual não muda; gere um novo plano se quiser seguir a meta nova.`, 'Atualizar'))) return;
    const cad = { ...c.cad, treinos: String(n) };
    const hist = [...c.hist, { d: hoje(), t: `Treinos por semana: ${ant} → ${n} (pelos registros do MeuTreino)`.slice(0, 240) }];
    s.mudar({ cad, hist });
    if (s.repo) await s.repo.salvarPerfil({ cad, aj: c.aj, hist, livres: [...c.livres] });
    toast('Perfil atualizado.');
  }

  const cardReds = (
    <CardREDs
      r={reds}
      onAdiar={() => {
        try {
          localStorage.setItem(REDS_KEY, iso(new Date(Date.now() + 14 * 864e5)));
        } catch {
          /* sem armazenamento */
        }
        s.mudar({});
      }}
    />
  );
  const cardAgua = (
    <div className="card hj-agua">
      <svg className="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" /></svg>
      <div className="grow">
        <b>{`Água: ${nf(ml / 1000, 1)} de ${nf(M.total / 1000, 1)} L`}</b>
        <div className="ag-bar"><i style={{ width: Math.min(100, (ml / M.total) * 100).toFixed(0) + '%' }} /></div>
      </div>
      <button type="button" className="btn sec sm" onClick={() => void agua(250)}>+ Copo</button>
    </div>
  );
  const conselhoEl = /^No ritmo certo/.test(cons.t) ? null : <div className="advice"><b>{cons.t}</b><p>{cons.p}</p></div>;

  // layout da prévia "Mistura" (ambiente de teste)
  if (!COMPAT.original && temaMistura())
    return (
      <InicioMistura
        m={m} p={p} marcadas={marcadas} k={k} hoje={d} semana={semana} dias={c.dias} reg={c.reg} unid={c.unid}
        prontidao={<button type="button" className={'hj-selo' + (nota != null ? ' ok' : '')} onClick={() => dlg.abrir(<FormProntidao />)}>{nota != null ? `Prontidão ${nota}` : 'Como está hoje?'}</button>}
        marcar={(i) => void marcarRefeicao(i, true, 'Refeição marcada.')}
        abrirDia={cal.abrirDia} abrirMes={() => cal.abrirMes(0)} registrarPeso={() => dlg.abrir(<RegistroPeso />)}
      >
        {cardReds}
        {cardAgua}
        <CardRevisoes L={rev} onAcao={(r) => void acaoRevisao(r)} />
        {conselhoEl}
      </InicioMistura>
    );

  return (
    <>
      {topo}
      {prox}
      <div className="hj-res"><Resumo m={m} p={p} marcadas={marcadas} alimentos={c.dias[d]?.alimentos} /></div>
      <AlimentosRegistrados />
      <CardREDs
        r={reds}
        onAdiar={() => {
          try {
            localStorage.setItem(REDS_KEY, iso(new Date(Date.now() + 14 * 864e5)));
          } catch {
            /* sem armazenamento */
          }
          s.mudar({});
        }}
      />
      <div className="card cal calint">
        <div className="chead"><h3>Sua semana</h3><button className="btn ghost sm" onClick={() => cal.abrirMes(0)}><Icone nome="cal" />Ver mês</button></div>
        <p className="hj-sem">{a != null ? <><b>{`${Math.round(a * 100)}%`}</b>{` do plano seguido em 7 dias${tot ? ` · hoje ${nF} de ${tot}` : ''}`}</> : `Marque as refeições para ver sua semana${tot ? ` · hoje ${nF} de ${tot}` : ''}`}</p>
        <div className="semana">{semana.map((x) => <BotaoDia key={x} d={x} onAbrir={cal.abrirDia} />)}</div>
      </div>
      <div className="card hj-agua">
        <svg className="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" /></svg>
        <div className="grow">
          <b>{`Água: ${nf(ml / 1000, 1)} de ${nf(M.total / 1000, 1)} L`}</b>
          <div className="ag-bar"><i style={{ width: Math.min(100, (ml / M.total) * 100).toFixed(0) + '%' }} /></div>
        </div>
        <button type="button" className="btn sec sm" onClick={() => void agua(250)}>+ Copo</button>
      </div>
      <CardRevisoes L={rev} onAcao={(r) => void acaoRevisao(r)} />
      {/^No ritmo certo/.test(cons.t) ? null : <div className="advice"><b>{cons.t}</b><p>{cons.p}</p></div>}
    </>
  );
}
