/** Peças visuais de macronutrientes (mesmo HTML do original: .mp, .mstack, donut, legenda, barras). */
import type { Macros } from '../../domain/alimentos/tipos';
import { n0 } from '../lib/format';

const MACN = { p: ['Proteína', 'prot', '--pc'], c: ['Carboidrato', 'carb', '--cc'], g: ['Gordura', 'gord', '--gc'] } as const;
type K = keyof typeof MACN;

export function Mp({ k, v, longo }: { k: K; v: number; longo?: boolean }) {
  return (
    <span className={'mp ' + k} title={`${MACN[k][0]}: ${Math.round(v)} g`}>
      <i aria-hidden="true" />
      {`${Math.round(v)} g`}
      <em>{longo ? MACN[k][0].toLowerCase() : MACN[k][1]}</em>
    </span>
  );
}

export function Mps({ o, longo }: { o: Pick<Macros, 'p' | 'c' | 'g'>; longo?: boolean }) {
  return <><Mp k="p" v={o.p} longo={longo} /><Mp k="c" v={o.c} longo={longo} /><Mp k="g" v={o.g} longo={longo} /></>;
}

export function MStack({ o }: { o: Pick<Macros, 'p' | 'c' | 'g'> }) {
  const v = [o.p * 4, o.c * 4, o.g * 9];
  const s = v.reduce((a, b) => a + b, 0) || 1;
  return (
    <div className="mstack" aria-hidden="true">
      {v.map((x, i) => <i key={i} style={{ width: `${(x / s) * 100}%`, background: `var(${['--pc', '--cc', '--gc'][i]})` }} />)}
    </div>
  );
}

export function Donut({ t }: { t: Macros }) {
  const kc = [t.p * 4, t.c * 4, t.g * 9];
  const sum = kc.reduce((a, b) => a + b, 0) || 1;
  const R = 54;
  const C = 2 * Math.PI * R;
  const cols = ['var(--pc)', 'var(--cc)', 'var(--gc)'];
  let off = 0;
  const segs = kc.map((v, i) => {
    const len = (v / sum) * C;
    const el = <circle key={i} cx="70" cy="70" r={R} fill="none" stroke={cols[i]} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" />;
    off += len;
    return el;
  });
  return (
    <svg viewBox="0 0 140 140" role="img" aria-label={`Distribuição de calorias: proteínas ${Math.round((kc[0]! / sum) * 100)}%, carboidratos ${Math.round((kc[1]! / sum) * 100)}%, gorduras ${Math.round((kc[2]! / sum) * 100)}%`}>
      <circle cx="70" cy="70" r={R} fill="none" stroke="var(--surface2)" strokeWidth="18" />
      {segs}
      <text x="70" y="68" textAnchor="middle" fontFamily="Plus Jakarta Sans,sans-serif" fontWeight="700" fontSize="22" fill="currentColor">{n0(t.kcal)}</text>
      <text x="70" y="86" textAnchor="middle" fontSize="11" fill="currentColor" opacity=".65">kcal</text>
    </svg>
  );
}

export function LegendaMacros({ t, m }: { t: Macros; m: { prot: number; carb: number; gord: number } | null }) {
  const kc = t.p * 4 + t.c * 4 + t.g * 9 || 1;
  const L = [['Proteínas', t.p, 4, '--pc', m?.prot], ['Carboidratos', t.c, 4, '--cc', m?.carb], ['Gorduras', t.g, 9, '--gc', m?.gord]] as const;
  return (
    <div className="legend">
      {L.map(([n, v, k, c, alvo]) => (
        <div key={n}>
          <span className="dot" style={{ background: `var(${c})` }} />
          <span>{n + ' '}<span className="note nowrap">{`${Math.round(((v * k) / kc) * 100)}%`}</span></span>
          <b>{`${Math.round(v)} g${alvo ? ' ' : ''}`}{alvo ? <span className="note">{`/ ${Math.round(alvo)}`}</span> : null}</b>
        </div>
      ))}
    </div>
  );
}

export function Barra({ n, v, alvo, u, cor }: { n: string; v: number; alvo: number; u: string; cor: string }) {
  const pc = alvo ? (v / alvo) * 100 : 0;
  const dif = alvo ? (v - alvo) / alvo : 0;
  return (
    <div className="mbar">
      <div className="top">
        <span>{n}</span>
        <span>{`${n0(v)} / ${n0(alvo)} ${u}${Math.abs(dif) > 0.1 ? ' ' : ''}`}{Math.abs(dif) > 0.1 ? <span className="dif-ruim">{`(${dif > 0 ? '+' : ''}${Math.round(dif * 100)}%)`}</span> : null}</span>
      </div>
      <div className="track" role="progressbar" aria-label={n} aria-valuenow={Math.round(pc)} aria-valuemin={0} aria-valuemax={100}>
        <i style={{ width: `${Math.min(100, pc)}%`, background: `var(${cor})` }} />
      </div>
    </div>
  );
}
