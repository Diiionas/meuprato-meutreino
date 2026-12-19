/**
 * Tela Hoje do MeuTreino no layout "Mistura" (dez/2026), igual à prévia aprovada:
 * ficha em destaque, calendário compacto e registros anteriores. Os detalhes existentes continuam abaixo.
 */
import type { ReactNode } from 'react';
import { EX } from '../../../domain/treino/dados/biblioteca';
import { exsDoDia, type DiaPlano } from '../../../domain/treino/nota';
import { grupoEx } from '../../../domain/treino/progressao';
import { sessL, type CtxHist } from '../../../domain/treino/sessoes';
import { addD } from '../../../shared/lib/format';
import type { UnidadePeso } from '../../../shared/lib/unidades';
import { IcoT } from '../icones';
import { formatarUltimoRegistro, indexarUltimosRegistros } from './registrosInicio';

interface Props {
  c: CtxHist & { hoje: string; cfg: Record<string, unknown> };
  u: UnidadePeso;
  px: DiaPlano & { k: string; nome?: string };
  loc: string;
  ehDia: boolean;
  leve: boolean;
  /** cartão do dia já concluído (mostrado no lugar do cartão do treino) */
  feito: ReactNode | null;
  seg: string;
  feitosSemana: number;
  alvo: number;
  minSemana: number;
  prontidao: ReactNode;
  comecar(): void;
  abrirDia(d: string): void;
  abrirMes(): void;
  children?: ReactNode;
}

/** inicial do dia no idioma da página (fica fora do texto traduzido, para não virar outra palavra) */
const letra = (d: string): string => {
  try {
    return new Intl.DateTimeFormat(document.documentElement.lang || 'pt-BR', { weekday: 'narrow' }).format(new Date(d + 'T12:00:00')).toUpperCase();
  } catch {
    return '';
  }
};
const NOMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

/** recuperação estimada de cada grupo: 0% logo após treinar, 100% depois de 72 h (ou se nunca treinou) */
function recuperacao(c: CtxHist, hoje: string): Record<string, number> {
  const agora = new Date(hoje + 'T12:00:00').getTime(), o: Record<string, number> = {};
  for (const s of sessL(c)) {
    const t = typeof s.ini === 'number' ? s.ini : new Date(s.data + 'T12:00:00').getTime(), h = Math.max(0, (agora - t) / 36e5);
    for (const it of s.itens || []) {
      const ex = EX[it.ex], g = ex ? grupoEx(ex) : undefined;
      if (!g || !(it.ser || []).some((z) => z && !z.x)) continue;
      const pct = Math.min(100, Math.round((h / 72) * 100));
      if (o[g] == null || pct < o[g]!) o[g] = pct;
    }
  }
  return o;
}

export function InicioMisturaT(P: Props) {
  const { c, px } = P;
  const brutos = exsDoDia(c as never, px, P.loc);
  const linhas = px.slots.map((sl, i) => ({ sl, ex: brutos[i] })).filter((x) => !!x.ex);
  const gruposHoje = [...new Set(linhas.map((x) => grupoEx(x.ex!)).filter((g): g is string => !!g))];
  const rec = recuperacao(c, c.hoje);
  const outros = Object.keys(rec).filter((g) => !gruposHoje.includes(g)).sort((a, b) => rec[a]! - rec[b]!);
  const mostrar = [...gruposHoje, ...outros].slice(0, 4);
  const pct = (g: string) => rec[g] ?? 100;
  const cansados = gruposHoje.filter((g) => pct(g) < 70);
  const sessoes = sessL(c);
  const sessDia = new Map(sessoes.map((s) => [s.data, s]));
  const ultimos = indexarUltimosRegistros(sessoes);

  return (
    <>
    <div className="mt14-home">
      <div className="mx-topo mx-topo-t mt14-home-heading">
        <div>
          <p className="mx-data">{new Date(c.hoje + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 id="h-inicio">Hoje</h1>
        </div>
        {P.prontidao}
      </div>

      {P.feito ?? (
        <section className="mt14-workout">
          <div className="mt14-workout-head">
            <span>{P.ehDia ? 'Treino de hoje' : 'Próxima ficha'}</span>
            <a href="#treino" className="mt14-link">Treinos</a>
          </div>
          <h2>{`Treino ${px.k}`}</h2>
          <p className="mt14-workout-meta">{[px.nome, `${linhas.length} exercícios`, P.leve ? 'semana leve' : ''].filter(Boolean).join(' · ')}</p>
          {linhas.length > 0 && (
            <table className="mt14-exercises">
              <thead><tr><th scope="col">Exercício</th><th scope="col">Último registro</th></tr></thead>
              <tbody>
                {linhas.slice(0, 3).map(({ ex }, i) => <tr key={ex!.id + i}><td>{ex!.n}</td><td>{formatarUltimoRegistro(ultimos.get(ex!.id), document.documentElement.lang)}</td></tr>)}
              </tbody>
            </table>
          )}
          {linhas.length > 3 ? <a className="mt14-link mt14-all" href="#treino">Ver fichas</a> : null}
          {P.ehDia ? (
            <button type="button" className="btn mt14-primary" data-act="comecar" data-k={px.k} onClick={P.comecar}><IcoT k="play" />Abrir sessão</button>
          ) : <p className="mt14-rest">Hoje não é um dia de treino previsto.</p>}
        </section>
      )}

      <section className="mt14-week" aria-label="Sua semana">
        <div className="mt14-section-head"><h2>Sua semana</h2><button type="button" className="mt14-link" onClick={P.abrirMes}><IcoT k="cal" />Calendário</button></div>
        <div className="mt14-days">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addD(P.seg, i), registro = sessDia.has(d), hoje = d === c.hoje;
            return (
              <button type="button" key={d} className={'mt14-day' + (hoje ? ' is-today' : '')} onClick={() => P.abrirDia(d)}
                aria-current={hoje ? 'date' : undefined} aria-label={`${NOMES[i]}, ${new Date(d + 'T12:00:00').getDate()}${registro ? ', registro disponível' : ''}`}>
                <span className="mt14-day-letter" data-i18n-off="">{letra(d)}</span>
                <b>{new Date(d + 'T12:00:00').getDate()}</b>
                <i aria-hidden="true" className={registro ? 'has-record' : ''} />
              </button>
            );
          })}
        </div>
        <p className="mt14-week-note">{`${P.feitosSemana} ${P.feitosSemana === 1 ? 'sessão registrada' : 'sessões registradas'}`}</p>
      </section>

      <nav className="mt14-shortcuts" aria-label="Atalhos">
        <a href="#aerobio">Cardio <span aria-hidden="true">›</span></a>
        <a href="#exercicios">Exercícios <span aria-hidden="true">›</span></a>
      </nav>

    </div>
      {P.children}

      {mostrar.length ? (
        <details className="mx-card mx-rec mt14-detail"><summary>Estimativa de recuperação</summary>
          <div className="mx-rec-h"><b>Recuperação</b><span>{!gruposHoje.length ? 'estimativa' : cansados.length ? `${cansados.join(', ').toLowerCase()} ainda se recuperando` : 'pronto para o treino de hoje'}</span></div>
          <div className="mx-rec-l">
            {mostrar.map((g) => (
              <div key={g} className={pct(g) < 70 ? 'baixo' : ''}>
                <div><span>{g}</span><b>{`${pct(g)}%`}</b></div>
                <div className="mx-barra"><i style={{ width: pct(g) + '%' }} /></div>
              </div>
            ))}
          </div>
          <p className="mx-nota">Estimativa pelo tempo desde o último treino de cada grupo (cerca de 72 h para recuperar).</p>
        </details>
      ) : null}

    </>
  );
}
