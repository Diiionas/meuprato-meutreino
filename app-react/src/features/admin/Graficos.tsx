/** Gráficos simples do painel (barras e linhas horizontais), sem biblioteca, como no original. */
export type Fmt = (v: number) => string | number;
const id: Fmt = (v) => v;

export function Barras({ L, fmt = id, cor = 'var(--brand)', alt = 120 }: { L: [string, number][]; fmt?: Fmt; cor?: string; alt?: number }) {
  const mx = Math.max(1, ...L.map((x) => +x[1] || 0));
  const dens = L.length > 7;
  return (
    <div className={`bichart${dens ? ' dens' : ''}`} style={{ height: `${alt}px` }} role="img" aria-label={L.map((x) => x[0] + ': ' + fmt(x[1])).join('; ')}>
      {L.map(([l, v], i) => (
        <div key={i} title={`${l}: ${String(fmt(v))}`}>
          <em>{v ? fmt(v) : ''}</em>
          <i style={{ height: `${Math.round(((+v || 0) / mx) * 100)}%`, background: cor }} />
          <span className={dens && (L.length - 1 - i) % 2 ? 'alt' : undefined}>{l}</span>
        </div>
      ))}
    </div>
  );
}

export function LinhasH({ L, fmt = id }: { L: [string, number, string?][]; fmt?: Fmt }) {
  const mx = Math.max(1, ...L.map((x) => +x[1] || 0));
  return (
    <div className="bih">
      {L.map(([l, v, ex], i) => (
        <div key={i}><span>{l}</span><b>{`${fmt(v)}${ex ? ' ' : ''}`}{ex ? <small>{ex}</small> : null}</b><i style={{ width: `${Math.round(((+v || 0) / mx) * 100)}%` }} /></div>
      ))}
    </div>
  );
}

export function Kpi({ l, v, sub, cls = '' }: { l: string; v: string | number; sub?: string; cls?: string }) {
  return <div className={`card kpi ${cls}`}><div className="lab">{l}</div><div className="val">{v}</div>{sub ? <div className="sub">{sub}</div> : null}</div>;
}
