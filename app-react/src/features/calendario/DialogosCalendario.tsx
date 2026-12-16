import { useSessao } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { fracDia, marcadores } from '../../domain/rotina/calendario';
import { dt, esc, hoje, iso, nf } from '../../shared/lib/format';
import { paraTela } from '../../shared/lib/unidades';
import { ComEmojis } from '../../shared/ui/ComEmojis';
import { Emo } from '../../shared/ui/Emo';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { BotaoDia } from './BotaoDia';
import { RegistroPeso } from '../registro/RegistroPeso';

const LEGENDA = ['⚖️ pesagem', '📏 avaliação', '🔄 revisar dieta', '🍕 livre', '🏋️ treino', '🏃 aeróbio'];

/** Abre o mês (deslocamento em meses a partir do atual). */
export function useCalendario() {
  const dlg = useDialogo();
  const abrirDia = (d: string) => dlg.abrir(<DiaDetalhe d={d} />);
  const abrirMes = (off: number) => dlg.abrir(<Mes off={off} onMes={abrirMes} onDia={abrirDia} />);
  return { abrirDia, abrirMes };
}

function Mes({ off, onMes, onDia }: { off: number; onMes(o: number): void; onDia(d: string): void }) {
  const dlg = useDialogo();
  const b = new Date(dt(hoje()));
  b.setDate(1);
  b.setMonth(b.getMonth() + off);
  const ano = b.getFullYear();
  const mes = b.getMonth();
  const pad = (b.getDay() + 6) % 7;
  const nd = new Date(ano, mes + 1, 0).getDate();
  const t = b.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return (
    <>
      <div className="mes-h">
        <button type="button" className="btn ghost sm" aria-label="Mês anterior" onClick={() => onMes(off - 1)}>‹</button>
        <h3 id="dlgTit">{t[0]!.toUpperCase() + t.slice(1)}</h3>
        <button type="button" className="btn ghost sm" aria-label="Próximo mês" onClick={() => onMes(off + 1)}>›</button>
      </div>
      <div className="mes-g">
        {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((x, i) => <b key={i}>{x}</b>)}
        {Array.from({ length: pad }, (_, i) => <span key={'p' + i} />)}
        {Array.from({ length: nd }, (_, i) => {
          const d = iso(new Date(ano, mes, i + 1, 12));
          return <BotaoDia key={d} d={d} compacto onAbrir={onDia} />;
        })}
      </div>
      <div className="cal-leg">{LEGENDA.map((x) => <span key={x}><ComEmojis texto={x} /></span>)}</div>
      <p className="note">Toque em um dia para ver detalhes ou marcar uma refeição livre.</p>
      <div className="dlgbtns"><button type="button" className="btn" onClick={() => dlg.fechar()}>Fechar</button></div>
    </>
  );
}

function DiaDetalhe({ d }: { d: string }) {
  const c = useContexto();
  const s = useSessao();
  const dlg = useDialogo();
  const toast = useToast();
  const D = dt(d);
  const mk = marcadores(c, d);
  const f = fracDia(c, d);
  const h = hoje();
  const lv = (c.livres || []).find((x) => x.d === d);
  const r = c.reg[d] as (typeof c.reg)[string] & { cintura?: number; obs?: string } | undefined;
  const sT = Object.values(c.sessT || {}).filter((x) => x && x.data === d) as { min?: number; itens?: unknown[]; local?: string }[];
  const aT = Object.values(c.aeroT || {}).filter((x) => x && x.data === d) as { min?: number; mod?: string; km?: number }[];
  const av = (c.avals || []).find((x) => x.data === d) as { peso?: number; cintura?: number } | undefined;
  const u = c.unid;
  const info: Record<string, string> = {
    pesou: r ? `${nf(paraTela(r.peso!, u))} ${u}${r.cintura ? ` · cintura ${nf(r.cintura)} cm` : ''}${r.obs ? ` · ${r.obs}` : ''}.` : '',
    avalok: av ? `${av.peso ? nf(paraTela(av.peso, u)) + ' ' + u : ''}${av.cintura ? ` · cintura ${nf(av.cintura)} cm` : ''}. Detalhes na aba Avaliação.` : '',
    treino: sT.length ? sT.map((x) => `${x.min || 0} min${x.itens ? ` · ${x.itens.length} exercícios` : ''}${x.local ? ' · ' + x.local : ''}`).join(' | ') + '. Registrado no MeuTreino.' : 'Registrado no MeuTreino.',
    aerobio: aT.length ? aT.map((x) => `${String(x.mod || 'aeróbio')}: ${x.min || 0} min${x.km ? ` · ${nf(x.km)} km` : ''}`).join(' | ') + '. Registrado no MeuTreino.' : 'Registrado no MeuTreino.',
    pesar: 'Pese-se ao acordar, depois de ir ao banheiro e antes de comer. O que importa é a média da semana, não um número isolado.',
    aval: 'Fim do mesociclo: tire as fotos (frente, lado e costas) e meça cintura e abdômen na aba Avaliação.',
    rev: 'Seu plano completou o período de adaptação. Olhe a média do peso e a adesão antes de decidir qualquer mudança.',
    livre: lv && lv.tipo === 'dia' ? 'Dia livre planejado. Mantenha a proteína e volte ao plano no dia seguinte, sem compensar.' : 'Refeição livre planejada. Aproveite sem culpa e siga o plano na próxima refeição.',
  };
  async function livre(t: string) {
    const L = (c.livres || []).filter((x) => x.d !== d);
    if (t) L.push({ d, tipo: t });
    L.sort((x, y) => (x.d < y.d ? -1 : 1));
    s.mudar({ livres: L });
    dlg.fechar();
    toast(t ? (t === 'dia' ? 'Dia livre marcado no calendário.' : 'Refeição livre marcada no calendário.') : 'Removido do calendário.');
    const dd = s.estado.dados;
    if (!s.repo || !(await s.repo.salvarPerfil({ cad: dd.cad, aj: dd.aj, hist: dd.hist, livres: L }))) toast('Não consegui salvar.', true);
  }
  void esc;
  return (
    <>
      <h3 id="dlgTit">{D.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
      {d <= h && f != null ? (
        f >= 0.75 ? <div className="alert ok">{`Você seguiu ${Math.round(f * 100)}% das refeições. Ótimo trabalho!`}</div> : <div className="alert info">{`Você seguiu ${Math.round(f * 100)}% das refeições. Tudo bem: um dia não define o resultado. O que conta é a média da semana.`}</div>
      ) : null}
      {mk.length ? (
        <ul className="cal-lista">
          {mk.map((x) => (
            <li key={x[0]}>
              <span><Emo e={x[2]} /></span>
              <div>
                <b>{x[1]}</b>
                <p>{info[x[0]]}</p>
                {x[0] === 'pesar' && d <= h ? (r ? <p className="note">{`Registrado: ${nf(paraTela(r.peso!, u))} ${u}.`}</p> : <button className="btn sm" onClick={() => dlg.abrir(<RegistroPeso />)}>Registrar peso</button>) : null}
                {x[0] === 'aval' && d <= h ? <a className="btn sm sec" href="#avaliacao" onClick={() => dlg.fechar()}>Ir para Avaliação</a> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="note">Dia comum: siga o plano e registre o que fizer.</p>
      )}
      {d >= h ? (
        <>
          <h4 className="cal-livre-tit">Planejar refeição livre</h4>
          <p className="note cal-livre-txt">Até 1 ou 2 refeições livres por semana costumam caber no plano sem travar o progresso.</p>
          <div className="dlgbtns cal-livre-btns">
            {lv ? (
              <button className="btn sec" onClick={() => livre('')}>{`Remover ${lv.tipo === 'dia' ? 'dia livre' : 'refeição livre'}`}</button>
            ) : (
              <>
                <button className="btn sec" onClick={() => livre('ref')}><Emo e="🍕" /> Refeição livre</button>
                <button className="btn sec" onClick={() => livre('dia')}>Dia livre</button>
              </>
            )}
          </div>
        </>
      ) : null}
      <div className="dlgbtns"><button type="button" className="btn" onClick={() => dlg.fechar()}>Fechar</button></div>
    </>
  );
}
