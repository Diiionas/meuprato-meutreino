import { useState } from 'react';
import type { Alimento, Catalogo } from '../../domain/alimentos/tipos';
import { nf, num } from '../../shared/lib/format';
import { useDialogo } from '../../shared/ui/Dialogo';

/* a última comparação fica guardada enquanto o app estiver aberto (como S.cmpA/B no original) */
const ultimo = { a: '', b: '', qa: 100, qb: 100 };

const un = (x: Alimento, g: number) => (x.u ? ` (≈ ${nf(g / x.u, 1)} ${g / x.u >= 1.5 ? x.up || x.us : x.us})` : '');

/** "Comparar alimentos": valores lado a lado e quanto de um equivale ao outro. */
export function Comparar({ F }: { F: Catalogo }) {
  const dlg = useDialogo();
  const ks = Object.keys(F);
  const [a, setA] = useState(ultimo.a || 'frango');
  const [b, setB] = useState(ultimo.b || (ks.includes('ovo') ? 'ovo' : ks[1]!));
  const [ta, setTa] = useState(String(ultimo.qa));
  const [tb, setTb] = useState(String(ultimo.qb));
  const qa = Math.min(2000, Math.max(1, num(ta) || 100));
  const qb = Math.min(2000, Math.max(1, num(tb) || 100));
  Object.assign(ultimo, { a, b, qa, qb });
  const ops = Object.entries(F).filter(([, x]) => x && x.n && x.k != null).sort((x, y) => x[1].n.localeCompare(y[1].n, 'pt'));
  const A = F[a];
  const B = F[b];
  let tabela = null;
  if (A && B) {
    const f = (x: Alimento, q: number) => ({ k: (x.k * q) / 100, p: (x.p * q) / 100, c: (x.c * q) / 100, g: (x.g * q) / 100 });
    const va = f(A, qa);
    const vb = f(B, qb);
    const lin = [['Calorias', 'k', 'kcal', 0], ['Proteína', 'p', 'g', 1], ['Carboidrato', 'c', 'g', 1], ['Gordura', 'g', 'g', 1]] as const;
    const eqK = B.k > 0 ? Math.round((va.k / B.k) * 100) : null;
    const eqP = B.p > 0.5 ? Math.round((va.p / B.p) * 100) : null;
    tabela = (
      <>
        <table className="cmpt">
          <thead><tr><th /><th className="n">{A.n}<br /><small>{`${qa} g${un(A, qa)}`}</small></th><th className="n">{B.n}<br /><small>{`${qb} g${un(B, qb)}`}</small></th></tr></thead>
          <tbody>{lin.map(([n, k, u, d]) => <tr key={k}><td>{n}</td><td className="n">{`${nf(va[k], d)} ${u}`}</td><td className="n">{`${nf(vb[k], d)} ${u}`}</td></tr>)}</tbody>
        </table>
        <ul className="refs">
          {eqK ? <li>{`Para ter as mesmas calorias de ${qa} g de ${A.n.toLowerCase()}: `}<b>{`${eqK} g`}</b>{` de ${B.n.toLowerCase()}${un(B, eqK)}.`}</li> : null}
          {eqP ? <li>Para ter a mesma proteína: <b>{`${eqP} g`}</b>{` de ${B.n.toLowerCase()}${un(B, eqP)}.`}</li> : null}
        </ul>
      </>
    );
  }
  const sel = (v: string, set: (x: string) => void, id: string) => (
    <select id={id} value={v} onChange={(e) => set(e.target.value)}>{ops.map(([k, x]) => <option key={k} value={k}>{x.n}</option>)}</select>
  );
  return (
    <>
      <h3 id="dlgTit">Comparar alimentos</h3>
      <div className="grid2f">
        <label className="f">Alimento 1{sel(a, setA, 'cmpA')}</label>
        <label className="f">Quantidade (g ou ml)<input type="text" inputMode="numeric" id="cmpQa" value={ta} onChange={(e) => setTa(e.target.value)} /></label>
        <label className="f">Alimento 2{sel(b, setB, 'cmpB')}</label>
        <label className="f">Quantidade (g ou ml)<input type="text" inputMode="numeric" id="cmpQb" value={tb} onChange={(e) => setTb(e.target.value)} /></label>
      </div>
      <div id="cmpOut">{tabela}</div>
      <p className="note">Valores da base do app (Tabela TACO e USDA, arredondados), não análise do produto que você compra. Produtos lidos pelo código de barras usam o rótulo do Open Food Facts.</p>
      <div className="dlgbtns"><button className="btn" onClick={() => dlg.fechar()}>Fechar</button></div>
    </>
  );
}
