import { mudarTela, useTela } from '../../app/estadoTela';
import { useContexto } from '../../app/useContexto';
import { rdAdd, rdClasse, rdHist, treinouApp } from '../../domain/prontidao/prontidao';
import { br, hoje, nf } from '../../shared/lib/format';
import { useDobra } from '../../shared/ui/Dobra';

const mediaDe = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

/** Card "Prontidão" com as barras dos últimos 7 ou 30 dias. */
export function HistProntidao({ dobra = false }: { dobra?: boolean }) {
  const c = useContexto();
  const n = useTela().rdPer || 7;
  const db = useDobra('Prontidão', dobra);
  if (!Object.keys(c.pront || {}).length) return null;
  const L = rdHist(c, n);
  const ok = L.filter((x) => x.s != null);
  const W = n === 7 ? 280 : 600, bw = W / n, H = 110;
  const ms = mediaDe(ok.map((x) => x.s!));
  const mp = mediaDe(rdHist(c, n, rdAdd(hoje(), -n)).filter((x) => x.s != null).map((x) => x.s!));
  const av = (k: 'sh' | 'es' | 'rm') => mediaDe(L.filter((x) => x.r && x.r[k] != null).map((x) => +x.r![k]!));
  const hs = av('sh'), es = av('es'), rm = av('rm');
  const per = (k: number) => <button aria-pressed={n === k} onClick={() => mudarTela({ rdPer: k })}>{`${k} dias`}</button>;
  return (
    <div {...db.card('card')}>
      <div className="chead" onClick={db.onClickTitulo}><h3>Prontidão</h3><div className="segf" role="group" aria-label="Período">{per(7)}{per(30)}</div>{db.botao}</div>
      <svg viewBox={`0 0 ${W} ${H + 16}`} className="rdchart" role="img" aria-label={`Prontidão diária nos últimos ${n} dias`}>
        <line x1="0" x2={W} y1={H - (75 / 100) * H} y2={H - (75 / 100) * H} className="rdg" />
        <line x1="0" x2={W} y1={H - (40 / 100) * H} y2={H - (40 / 100) * H} className="rdg" />
        {L.map((x, i) => {
          const h = x.s != null ? Math.max(3, (x.s / 100) * H) : 0;
          const ck = rdClasse(x.s)[1];
          const t = treinouApp(c, x.d);
          return (
            <g key={x.d}>
              {x.s != null ? <rect x={i * bw + bw * 0.15} y={H - h} width={bw * 0.7} height={h} rx="2" className={`rdb ${ck}`}><title>{`${br(x.d)}: ${x.s}`}</title></rect> : null}
              {t ? <circle cx={i * bw + bw / 2} cy={H + 8} r="3" className="rdt"><title>{`${br(x.d)}: treino`}</title></circle> : null}
            </g>
          );
        })}
      </svg>
      <div className="rdkpi">
        <div><b>{ms != null ? Math.round(ms) : '–'}</b><span>{`média${mp != null && ms != null ? ` (${ms - mp >= 0 ? '+' : ''}${Math.round(ms - mp)} vs. período anterior)` : ''}`}</span></div>
        <div><b>{hs != null ? nf(hs, 1) + ' h' : '–'}</b><span>sono médio</span></div>
        <div><b>{es != null ? nf(es, 1) : '–'}</b><span>estresse (1 a 5)</span></div>
        <div><b>{rm != null ? nf(rm, 1) : '–'}</b><span>recuperação (1 a 5)</span></div>
      </div>
      <p className="note pg-nota0">{`${ok.length} de ${n} dias respondidos. Linhas: 75 (boa) e 40 (baixa). Pontos embaixo: dias com treino. Ver duas coisas mudando juntas não quer dizer que uma causou a outra.`}</p>
    </div>
  );
}
