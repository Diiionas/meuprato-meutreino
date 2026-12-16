import { useState } from 'react';
import { cabe, GRUPO, momento, substituto, sugestoes } from '../../domain/alimentos/itens';
import { norm } from '../../domain/alimentos/normalizar';
import type { Restricoes } from '../../domain/alimentos/restricoes';
import type { Catalogo, ItemRefeicao } from '../../domain/alimentos/tipos';
import { n0 } from '../../shared/lib/format';

/** Opções de troca: sugestões sem busca; com busca, alimentos pelo nome (mais parecidos em calorias primeiro). */
export function opcoesTroca(F: Catalogo, R: Restricoes, nomeRef: string, it: ItemRefeicao, q0: string): ItemRefeicao[] {
  const q = norm(q0 || '');
  const mom = momento(nomeRef);
  if (!q) return sugestoes(F, R, it, mom).slice(0, 6);
  return Object.keys(F)
    .filter((k) => k !== it.f && !R.bloqueado(k) && norm(F[k]!.n + ' ' + (F[k]!.w || '')).includes(q))
    .map((k) => substituto(F, it, k))
    .sort((a, b) => (cabe(F, a.f!, mom) ? 0 : 1) - (cabe(F, b.f!, mom) ? 0 : 1) || Math.abs(a.kcal - it.kcal) - Math.abs(b.kcal - it.kcal))
    .slice(0, 10);
}

/** Painel "Trocar …" dentro da refeição. */
export function PainelTroca({ F, R, nomeRef, it, onFechar, onEscolher }: { F: Catalogo; R: Restricoes; nomeRef: string; it: ItemRefeicao; onFechar(): void; onEscolher(e: ItemRefeicao): void }) {
  const [q, setQ] = useState('');
  const L = opcoesTroca(F, R, nomeRef, it, q);
  return (
    <div className="swap2" id="swap" role="region" aria-label={`Trocar ${it.a}`}>
      <div className="sw-h">
        <div><b>{`Trocar ${it.a.toLowerCase()}`}</b><span>{`${it.q} · ${n0(it.kcal)} kcal`}</span></div>
        <button type="button" className="btn ghost sm" aria-label="Fechar troca" onClick={onFechar}>✕</button>
      </div>
      <label className="sr" htmlFor="swBusca">Buscar alimento</label>
      <input type="search" id="swBusca" placeholder="Buscar outro alimento (ex.: tapioca, tofu)" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
      <p className="sw-l" id="swTit">{`Opções que combinam com ${nomeRef.toLowerCase()}. Toque para trocar; a quantidade já vem calculada.`}</p>
      <ul className="sw-list" id="swList">
        {L.length ? (
          L.map((e) => {
            const d = e.kcal - (+it.kcal || 0);
            const cls = Math.abs(d) <= 20 ? 'eq' : d > 0 ? 'up' : 'down';
            const txt = Math.abs(d) <= 20 ? 'mesmas calorias' : `${d > 0 ? '+' : '−'}${n0(Math.abs(d))} kcal`;
            return (
              <li key={e.f}>
                <button type="button" className="sw-o" onClick={() => onEscolher(e)}>
                  <span className="sw-n"><b>{e.a}</b><small>{GRUPO[F[e.f!]!.t]![2]}</small></span>
                  <span className="sw-q">{e.q}</span>
                  <span className={'sw-d ' + cls}>{txt}</span>
                </button>
              </li>
            );
          })
        ) : (
          <li className="sw-vazio">{q ? 'Nenhum alimento encontrado com esse nome.' : 'Sem sugestões diretas. Busque pelo nome acima.'}</li>
        )}
      </ul>
    </div>
  );
}
