/**
 * Tela Hoje do MeuTreino no layout "Mistura" (dez/2026), igual à prévia aprovada:
 * ficha em destaque, calendário compacto e registros anteriores. Os detalhes existentes continuam abaixo.
 */
import type { ReactNode } from 'react';
import { EX } from '../../../domain/treino/dados/biblioteca';
import { exsDoDia, type DiaPlano } from '../../../domain/treino/nota';
import { diaNoLocal } from '../../../domain/treino/troca';
import { fmtR, grupoEx, kgf, sugestao, ultimo } from '../../../domain/treino/progressao';
import { tempoDia } from '../../../domain/treino/montagem';
import { cardioDoTreino } from '../../../domain/treino/cardioTreino';
import { sessL, type CtxHist } from '../../../domain/treino/sessoes';
import { addD, nf } from '../../../shared/lib/format';
import { paraTela, type UnidadePeso } from '../../../shared/lib/unidades';
import { IcoT } from '../icones';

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
  /** dia do treino em andamento (o botão vira "Continuar") */
  andamento?: string | null;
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

/** "60 × 8": melhor série da última vez */
function ultimaTxt(c: CtxHist, exId: string, u: UnidadePeso): string {
  const l = ultimo(c, exId);
  if (!l || !l.ser.length) return '—';
  const kg = (z: { kg?: unknown }) => Number(String(z.kg ?? '').replace(',', '.')) || 0;
  const m = l.ser.reduce((a, z) => (kg(z) > kg(a) ? z : a), l.ser[0]!);
  return kg(m) > 0 ? `${nf(paraTela(kg(m), u), 1).replace(/,0$/, '')} × ${m.r ?? '?'}` : `${m.r ?? '?'} reps`;
}

export function InicioMisturaT(P: Props) {
  const { c, u, px } = P;
  const brutos = exsDoDia(c as never, px, P.loc);
  const linhas = diaNoLocal(c as never, px, P.loc, brutos).slots.map((sl, i) => ({ sl, ex: brutos[i] })).filter((x) => !!x.ex);
  const gruposHoje = [...new Set(linhas.map((x) => grupoEx(x.ex!)).filter((g): g is string => !!g))];
  const rec = recuperacao(c, c.hoje);
  const outros = Object.keys(rec).filter((g) => !gruposHoje.includes(g)).sort((a, b) => rec[a]! - rec[b]!);
  const mostrar = [...gruposHoje, ...outros].slice(0, 4);
  const pct = (g: string) => rec[g] ?? 100;
  const cansados = gruposHoje.filter((g) => pct(g) < 70);
  const sessoes = sessL(c);
  const cardio = cardioDoTreino(c, px, P.loc);
  const sessDia = new Map(sessoes.map((s) => [s.data, s]));
  const diasSem = (c.cfg.diasSem as number[] | undefined) || [];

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
            {P.leve ? <span className="mx-selo">semana leve</span> : null}
          </div>
          <h2>{`Treino ${px.k}`}</h2>
          <p className="mt14-workout-meta">{`${px.nome ? px.nome + ' · ' : ''}${linhas.length} exercícios · ${tempoDia(px)} min`}</p>
          {cardio && !cardio.feito ? <p className="mt14-workout-meta">{cardio.extra ? `+ ${cardio.min} min de cardio no fim` : `Inclui ${cardio.min} min de cardio no fim`}</p> : null}
          {linhas.length > 0 && (
            <table className="mt14-exercises">
              <thead><tr><th scope="col">Exercício</th><th scope="col">Última vez</th><th scope="col">Hoje</th></tr></thead>
              <tbody>
                {linhas.slice(0, 3).map(({ sl, ex }, i) => {
                  const sg = sugestao(c, ex!, sl, u);
                  return <tr key={ex!.id + i}><td>{ex!.n}</td><td>{ultimaTxt(c, ex!.id, u)}</td><td>{sg && sg.kg ? `${kgf(sg.kg, u)} × ${sl.hi ?? fmtR(ex!, sl)}` : fmtR(ex!, sl)}</td></tr>;
                })}
              </tbody>
            </table>
          )}
          {linhas.length > 3 ? <a className="mt14-link mt14-all" href="#treino">{`Ver os ${linhas.length} exercícios`}</a> : null}
          {P.ehDia ? null : <p className="mt14-rest">Hoje não é um dos seus dias de treino. Descansar também faz parte do plano.</p>}
          <button type="button" className="btn mt14-primary" data-act="comecar" data-k={px.k} onClick={P.comecar}><IcoT k="play" />{P.andamento ? `Continuar Treino ${P.andamento}` : P.ehDia ? `Começar Treino ${px.k}` : 'Treinar mesmo assim'}</button>
        </section>
      )}

      <section className="mt14-week" aria-label="Sua semana">
        <div className="mt14-section-head"><h2>Sua semana</h2><button type="button" className="mt14-link" onClick={P.abrirMes}><IcoT k="cal" />Ver mês</button></div>
        <div className="mt14-days">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addD(P.seg, i), s = sessDia.get(d), hoje = d === c.hoje, plan = !s && d >= c.hoje && diasSem.includes((i + 1) % 7);
            return (
              <button type="button" key={d} className={'mt14-day' + (hoje ? ' is-today' : '')} onClick={() => P.abrirDia(d)}
                aria-current={hoje ? 'date' : undefined} aria-label={`${NOMES[i]}, ${new Date(d + 'T12:00:00').getDate()}${s ? `: treino ${s.dia ?? ''} feito` : plan ? ': dia de treino' : ''}`}>
                <span className="mt14-day-letter" data-i18n-off="">{letra(d)}</span>
                <b>{new Date(d + 'T12:00:00').getDate()}</b>
                <i aria-hidden="true" className={s ? 'has-record' : plan ? 'is-plan' : ''} />
              </button>
            );
          })}
        </div>
        <p className="mt14-week-note"><b>{`${P.feitosSemana} de ${P.alvo}`}</b>{` treinos · ${P.minSemana} min`}</p>
      </section>

    </div>
      {P.children}

      {mostrar.length ? (
        <section className="mx-card mx-rec" aria-label="Recuperação">
          <div className="mx-rec-h"><b>Recuperação</b><span>{!gruposHoje.length ? 'estimativa' : cansados.length ? `${cansados.join(', ').toLowerCase()} ainda se recuperando` : 'pronto para o treino de hoje'}</span></div>
          <div className="mx-rec-l">
            {mostrar.map((g) => (
              <div key={g} className={pct(g) < 70 ? 'baixo' : ''}>
                <div><span>{g}</span><b>{`${pct(g)}%`}</b></div>
                <div className="mx-barra"><i style={{ width: pct(g) + '%' }} /></div>
              </div>
            ))}
          </div>
          <p className="mx-nota">Estimativa pelo tempo de descanso.</p>
        </section>
      ) : null}

    </>
  );
}
