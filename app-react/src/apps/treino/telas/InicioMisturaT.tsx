/**
 * Tela Hoje do MeuTreino no layout "Mistura" (dez/2026), igual à prévia aprovada:
 * semana em bolinhas, cartão do treino com a tabela "última vez / hoje", recuperação por músculo
 * e o botão "Começar" preso embaixo. Os avisos (saúde, pesagem, semana leve...) continuam abaixo.
 */
import type { ReactNode } from 'react';
import { EX } from '../../../domain/treino/dados/biblioteca';
import { exsDoDia, type DiaPlano } from '../../../domain/treino/nota';
import { fmtR, grupoEx, kgf, sugestao, ultimo } from '../../../domain/treino/progressao';
import { sessL, type CtxHist } from '../../../domain/treino/sessoes';
import { tempoDia } from '../../../domain/treino/montagem';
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

/** "60 kg × 8": melhor série da última vez */
function ultimaTxt(c: CtxHist, exId: string, u: UnidadePeso): string {
  const l = ultimo(c, exId);
  if (!l || !l.ser.length) return '—';
  const kg = (z: { kg?: unknown }) => Number(String(z.kg ?? '').replace(',', '.')) || 0;
  const m = l.ser.reduce((a, z) => (kg(z) > kg(a) ? z : a), l.ser[0]!);
  return kg(m) > 0 ? `${nf(paraTela(kg(m), u), 1).replace(/,0$/, '')} × ${m.r ?? '?'}` : `${m.r ?? '?'} reps`;
}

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
  const { c, u, px } = P;
  const brutos = exsDoDia(c as never, px, P.loc);
  const linhas = px.slots.map((sl, i) => ({ sl, ex: brutos[i] })).filter((x) => !!x.ex);
  const gruposHoje = [...new Set(linhas.map((x) => grupoEx(x.ex!)).filter((g): g is string => !!g))];
  const rec = recuperacao(c, c.hoje);
  const outros = Object.keys(rec).filter((g) => !gruposHoje.includes(g)).sort((a, b) => rec[a]! - rec[b]!);
  const mostrar = [...gruposHoje, ...outros].slice(0, 4);
  const pct = (g: string) => rec[g] ?? 100;
  const cansados = gruposHoje.filter((g) => pct(g) < 70);
  const sessDia = new Map(sessL(c).map((s) => [s.data, s]));
  const diasSem = (c.cfg.diasSem as number[] | undefined) || [];

  return (
    <>
      <div className="mx-topo mx-topo-t">
        <div>
          <p className="mx-data">{new Date(c.hoje + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 id="h-inicio">{P.ehDia ? 'Treino de hoje' : 'Próximo treino'}</h1>
        </div>
        {P.prontidao}
      </div>

      <section className="mx-semt" aria-label="Sua semana">
        <div className="mx-bolas">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addD(P.seg, i), s = sessDia.get(d), hoje = d === c.hoje, plan = diasSem.includes((i + 1) % 7);
            const tipo = s ? 'feito' : hoje && plan ? 'hoje' : plan && d > c.hoje ? 'plan' : '';
            return (
              <button type="button" key={d} className={'mx-bola ' + tipo + (hoje ? ' eh-hoje' : '')} onClick={() => P.abrirDia(d)}
                aria-label={`${NOMES[i]}${s ? `: treino ${s.dia ?? ''} feito` : tipo === 'hoje' ? `: treino ${px.k} hoje` : plan ? ': dia de treino' : ''}`}>
                <span className="mx-dl" data-l={letra(d)} aria-hidden="true" />
                <i>{s ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg> : tipo === 'hoje' ? px.k : ''}</i>
              </button>
            );
          })}
        </div>
        <button type="button" className="mx-semt-r" onClick={P.abrirMes}>
          <span><b>{`${P.feitosSemana} de ${P.alvo}`}</b>{` treinos · ${P.minSemana} min`}</span>
          <span className="mx-link"><IcoT k="cal" />Ver mês</span>
        </button>
      </section>

      {P.feito ?? (
        <section className="mx-card mx-treino">
          <div className="mx-treino-h">
            <div><h2>{`Treino ${px.k}`}</h2><p>{`${px.nome ? px.nome + ' · ' : ''}${linhas.length} exercícios · ${tempoDia(px)} min`}</p></div>
            {P.leve ? <span className="mx-selo">semana leve</span> : null}
          </div>
          <table className="mx-tab">
            <thead><tr><th scope="col">Exercício</th><th scope="col">Última vez</th><th scope="col">Hoje</th></tr></thead>
            <tbody>
              {linhas.slice(0, 3).map(({ sl, ex }, i) => {
                const sg = sugestao(c, ex!, sl, u);
                return <tr key={ex!.id + i}><td>{ex!.n}</td><td>{ultimaTxt(c, ex!.id, u)}</td><td>{sg && sg.kg ? `${kgf(sg.kg, u)} × ${sl.hi ?? fmtR(ex!, sl)}` : fmtR(ex!, sl)}</td></tr>;
              })}
            </tbody>
          </table>
          {linhas.length > 3 ? <a className="mx-link mx-vertodos" href="#treino">{`Ver os ${linhas.length} exercícios`}</a> : null}
          {P.ehDia ? null : <p className="mx-nota">Hoje não é um dos seus dias de treino. Descansar também faz parte do plano.</p>}
        </section>
      )}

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
          <p className="mx-nota">Estimativa pelo tempo desde o último treino de cada grupo (cerca de 72 h para recuperar).</p>
        </section>
      ) : null}

      {P.children}

      {P.feito ? null : (
        <div className="mx-busca mx-comecar">
          <button type="button" className="btn mx-comecar-b" data-act="comecar" data-k={px.k} onClick={P.comecar}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>{P.ehDia ? `Começar Treino ${px.k}` : 'Treinar mesmo assim'}
          </button>
          <a className="mx-busca-cod" href="#exercicios" aria-label="Buscar exercício">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          </a>
        </div>
      )}
    </>
  );
}
