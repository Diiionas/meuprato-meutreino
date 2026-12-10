import { useContexto } from '../../app/useContexto';
import { ciclos } from '../../domain/rotina/calendario';
import { dt, hoje, iso } from '../../shared/lib/format';
import { ComEmojis } from '../../shared/ui/ComEmojis';
import { Icone } from '../../shared/ui/Icone';
import { BotaoDia } from './BotaoDia';
import { useCalendario } from './DialogosCalendario';

const LEGENDA = ['⚖️ pesagem', '📏 avaliação', '🔄 revisar dieta', '🍕 livre', '🏋️ treino', '🏃 aeróbio'];

/** "Seu planejamento": macrociclo, mesociclo e a semana (calHtml no original). */
export function CardPlanejamento({ cortado = false }: { cortado?: boolean }) {
  const c = useContexto();
  const cal = useCalendario();
  const C = ciclos(c);
  const [fn, fd] = C.fase(C.meso);
  const seg = new Date(dt(hoje()));
  seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7));
  const semana = Array.from({ length: 7 }, (_, i) => { const x = new Date(seg); x.setDate(x.getDate() + i); return iso(x); });
  return (
    <div className="card cal" data-cortado={cortado ? '' : undefined} data-dobra={cortado ? '' : undefined}>
      <div className="chead"><h3>Seu planejamento</h3><button className="btn ghost sm" onClick={() => cal.abrirMes(0)}><Icone nome="cal" />Ver mês</button></div>
      <div className="ciclo">
        <div className="cl-lab"><b>Macrociclo</b><span>{C.passou ? 'concluído: hora de definir a próxima fase' : `semana ${C.sem} de ${C.W}`}</span></div>
        <div className="mbar">
          {Array.from({ length: C.nM }, (_, i) => (
            <div key={i} className={`mseg ${i + 1 < C.meso || C.passou ? 'feito' : i + 1 === C.meso ? 'agora' : ''}`} title={`Mesociclo ${i + 1}: ${C.fase(i + 1)[0]}`}>
              {i + 1 === C.meso && !C.passou ? <i style={{ width: `${Math.min(100, (C.diaMeso / 28) * 100)}%` }} /> : null}
            </div>
          ))}
        </div>
      </div>
      <div className="ciclo"><div className="cl-lab"><b>{`Mesociclo ${C.meso} de ${C.nM}`}</b><span className="pill">{fn}</span></div><p className="note cal-fase">{`${fd} Dia ${Math.min(28, C.diaMeso)} de 28.`}</p></div>
      <div className="ciclo"><div className="cl-lab"><b>Microciclo</b><span>esta semana</span></div><div className="semana">{semana.map((d) => <BotaoDia key={d} d={d} onAbrir={cal.abrirDia} />)}</div></div>
      <div className="cal-leg">{LEGENDA.map((x) => <span key={x}><ComEmojis texto={x} /></span>)}<span><i className="lg ok" />plano seguido</span></div>
    </div>
  );
}
