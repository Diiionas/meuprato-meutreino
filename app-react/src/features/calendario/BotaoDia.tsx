import { estadoDia, marcadores } from '../../domain/rotina/calendario';
import { dt, hoje } from '../../shared/lib/format';
import { Emo } from '../../shared/ui/Emo';
import { useContexto } from '../../app/useContexto';

const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** Um dia do calendário: estado (seguiu o plano?) e marcadores. */
export function BotaoDia({ d, compacto, onAbrir }: { d: string; compacto?: boolean; onAbrir(d: string): void }) {
  const c = useContexto();
  const D = dt(d);
  const mk = marcadores(c, d);
  const st = estadoDia(c, d);
  const longo = D.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <button type="button" className={`cd ${st}${d === hoje() ? ' agora' : ''}`} data-d={d} aria-label={longo + (mk.length ? ': ' + mk.map((x) => x[1]).join(', ') : '')} onClick={() => onAbrir(d)}>
      {compacto ? null : <span className="cd-s">{SEM[D.getDay()]}</span>}
      <span className="cd-n">{D.getDate()}</span>
      <span className="cd-m">
        {mk.map((x) => (
          <i key={x[0]} title={x[1]}><Emo e={x[2]} /></i>
        ))}
      </span>
    </button>
  );
}
