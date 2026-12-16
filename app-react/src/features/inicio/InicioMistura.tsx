/**
 * Tela Hoje do MeuPrato no layout "Mistura" (dez/2026), igual à prévia aprovada:
 * cabeçalho curto, conta do dia, semana + peso lado a lado, lista de refeições com a da vez aberta
 * e, no rodapé, a busca de alimento com o botão de código de barras.
 * Os cartões de água, avisos e revisões continuam abaixo, sem mudar o que fazem.
 */
import type { ReactNode } from 'react';
import { soma } from '../../domain/alimentos/itens';
import type { Plano } from '../../domain/alimentos/tipos';
import { tendencia } from '../../domain/metas/acompanhamento';
import { regs } from '../../domain/metas/calculo';
import type { Metas, Registro } from '../../domain/metas/tipos';
import { mudarTela } from '../../app/estadoTela';
import { n0, nf } from '../../shared/lib/format';
import { paraTela, type UnidadePeso } from '../../shared/lib/unidades';
import { pedirBusca } from '../dieta/atalhoBusca';

interface Props {
  m: Metas | null;
  p: Plano | null;
  marcadas: boolean[];
  /** próxima refeição ainda não marcada (-1 se todas) */
  k: number;
  hoje: string;
  semana: string[];
  dias: Record<string, { ref?: boolean[] } | undefined>;
  reg: Record<string, Registro>;
  unid: UnidadePeso;
  prontidao: ReactNode;
  marcar(i: number): void;
  abrirDia(d: string): void;
  abrirMes(): void;
  registrarPeso(): void;
  /** cartões que continuam embaixo (água, avisos, revisões) */
  children?: ReactNode;
}

const kcalDia = (p: Plano | null, ref: boolean[] | undefined): number | null => {
  if (!p || !Array.isArray(ref) || !ref.some(Boolean)) return null;
  return p.refeicoes.reduce((t, r, i) => t + (ref[i] ? soma(r.itens).kcal : 0), 0);
};

/** ícone e cor de cada refeição pelo nome (café, almoço, lanche, jantar/ceia) */
function iconeRefeicao(nome: string): { cl: string; svg: ReactNode } {
  const n = nome.toLowerCase();
  if (/caf[eé]|manh/.test(n)) return { cl: 'mx-ic-cafe', svg: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></> };
  if (/almo/.test(n)) return { cl: 'mx-ic-almoco', svg: <path d="M4 12h16a8 8 0 0 1-16 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4" /> };
  if (/jantar|ceia|noite/.test(n)) return { cl: 'mx-ic-jantar', svg: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /> };
  return { cl: 'mx-ic-lanche', svg: <path d="M7 4h10l-1 16H8zM7 9h10" /> };
}

const dataCurta = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

export function InicioMistura(P: Props) {
  const { m, p, marcadas, k } = P;
  const meta = m ? m.meta : 0;
  const c = { kcal: 0, p: 0, c: 0, g: 0 };
  p?.refeicoes.forEach((r, i) => {
    if (!marcadas[i]) return;
    const x = soma(r.itens);
    c.kcal += x.kcal; c.p += x.p; c.c += x.c; c.g += x.g;
  });
  const rest = Math.max(0, meta - c.kcal);
  const mac = (cl: string, n: string, v: number, a: number) => (
    <div className={'mx-mac ' + cl}>
      <div><span>{n}</span><b>{`${n0(v)}/${n0(a)}`}</b></div>
      <div className="mx-barra"><i style={{ width: (a ? Math.min(100, (v / a) * 100).toFixed(0) : 0) + '%' }} /></div>
    </div>
  );

  // semana: barra de cada dia = kcal das refeições marcadas ÷ meta; a linha tracejada é a meta
  const barras = P.semana.map((d, i) => {
    const kc = kcalDia(p, P.dias[d]?.ref), fr = kc != null && meta ? kc / meta : null;
    const tipo = d > P.hoje ? 'fut' : fr == null ? 'vazio' : d === P.hoje ? 'hoje' : fr > 1.1 ? 'alto' : fr >= 0.9 ? 'ok' : 'baixo';
    return { d, i, fr, tipo, kc };
  });
  const naMeta = barras.filter((b) => b.tipo === 'ok').length;

  // peso: último registro, ritmo da semana e linha dos últimos registros
  const t = tendencia(P.reg), L = regs(P.reg).slice(-8);
  const pts = L.length > 1 ? (() => {
    const v = L.map((r) => r.peso), lo = Math.min(...v), hi = Math.max(...v), d = hi - lo || 1;
    return v.map((x, i) => `${((i / (v.length - 1)) * 100).toFixed(1)},${(3 + (1 - (x - lo) / d) * 14).toFixed(1)}`).join(' ');
  })() : '';

  return (
    <>
      <div className="mx-topo">
        <h1 id="h-inicio">Hoje <span>{`· ${dataCurta(P.hoje)}`}</span></h1>
        {P.prontidao}
      </div>

      <section className="mx-card mx-conta" aria-label="Calorias de hoje">
        <div className="mx-eq">
          <div><b>{n0(meta)}</b><span>Meta</span></div><i aria-hidden="true">−</i>
          <div><b>{n0(c.kcal)}</b><span>Comido</span></div><i aria-hidden="true">=</i>
          <div className="mx-eq-r"><b>{n0(rest)}</b><span>Restam</span></div>
        </div>
        {m ? <div className="mx-macs">{mac('p', 'Prot', c.p, m.prot)}{mac('c', 'Carb', c.c, m.carb)}{mac('g', 'Gord', c.g, m.gord)}</div> : null}
      </section>

      <div className="mx-duo">
        <section className="mx-card mx-semana" aria-label="Sua semana">
          <button type="button" className="mx-sem-h" onClick={P.abrirMes}><b>Semana</b><span>{`${naMeta} de 7 na meta`}</span></button>
          <div className="mx-barras">
            <span className="mx-alvo" aria-hidden="true" />
            {barras.map((b) => (
              <button type="button" key={b.d} className={'mx-b ' + b.tipo} onClick={() => P.abrirDia(b.d)}
                aria-label={`${DIAS[b.i]}: ${b.kc != null ? n0(b.kc) + ' kcal' : 'sem registro'}`}>
                <i style={{ height: (b.fr != null ? Math.max(8, Math.min(100, b.fr * 82)) : b.tipo === 'fut' ? 8 : 6) + '%' }} />
              </button>
            ))}
          </div>
        </section>
        <section className="mx-card mx-peso" aria-label="Peso">
          {t ? (
            <a href="#progresso">
              <b className="mx-peso-t">Peso</b>
              <span className="mx-peso-v">{nf(paraTela(t.ult.peso, P.unid), 1)}</span>
              {t.ritmo != null ? <span className={'mx-peso-r' + (t.ritmo > 0.05 ? ' sobe' : '')}>{`${t.ritmo > 0 ? '+' : t.ritmo < 0 ? '−' : ''}${nf(Math.abs(paraTela(t.ritmo, P.unid)), 1)} ${P.unid}/sem`}</span> : <span className="mx-peso-r neutro">{P.unid}</span>}
              {pts ? <svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><polyline points={pts} /></svg> : null}
            </a>
          ) : (
            <button type="button" className="mx-peso-vazio" onClick={P.registrarPeso}><b className="mx-peso-t">Peso</b><span>Registrar</span></button>
          )}
        </section>
      </div>

      <h2 className="mx-h2">Refeições</h2>
      {!p ? (
        <div className="mx-card"><p className="note">Você ainda não tem um plano.</p><a className="btn" href="#dieta">Criar meu plano</a></div>
      ) : (
        <div className="mx-refs">
          {p.refeicoes.map((r, i) => {
            const x = soma(r.itens), ic = iconeRefeicao(r.nome), itens = r.itens.map((z) => z.a).join(', ') || 'Sem alimentos';
            const abrir = () => mudarTela({ mealAb: new Set([i]) });
            if (i === k)
              return (
                <div key={i} className="mx-ref mx-ref-agora">
                  <div className="mx-ref-l">
                    <span className={'mx-ic ' + ic.cl} aria-hidden="true"><svg viewBox="0 0 24 24">{ic.svg}</svg></span>
                    <div className="grow"><b>{r.nome} <em>{`· agora${r.hora ? ', ' + r.hora : ''}`}</em></b><span>{`Sugerido · ${n0(x.kcal)} kcal`}</span></div>
                  </div>
                  <p className="mx-ref-itens">{itens}</p>
                  <div className="mx-ref-acts">
                    <button type="button" className="btn" onClick={() => P.marcar(i)}>Comi isso</button>
                    <a className="btn sec" href="#dieta" onClick={abrir}>Trocar</a>
                  </div>
                </div>
              );
            return (
              <div key={i} className={'mx-ref' + (marcadas[i] ? ' feita' : '')}>
                <a className="mx-ref-l" href="#dieta" onClick={abrir}>
                  <span className={'mx-ic ' + ic.cl} aria-hidden="true"><svg viewBox="0 0 24 24">{ic.svg}</svg></span>
                  <div className="grow"><b>{r.nome}</b><span>{itens}</span></div>
                  <b className="mx-ref-k">{n0(x.kcal)}</b>
                </a>
                {marcadas[i] ? (
                  <span className="mx-ref-ok" role="img" aria-label="Feita"><svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7" /></svg></span>
                ) : (
                  <button type="button" className="mx-ref-mais" aria-label={`Registrar ${r.nome}`} onClick={() => P.marcar(i)}><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg></button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {P.children}

      {p ? (
        <div className="mx-busca">
          <button type="button" className="mx-busca-c" onClick={() => pedirBusca(k < 0 ? 0 : k)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <span>Buscar alimento</span>
          </button>
          <button type="button" className="mx-busca-cod" aria-label="Ler código de barras" onClick={() => pedirBusca(k < 0 ? 0 : k, true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6v12M7 6v12M11 6v12M14 6v12M18 6v12M20 6v12" /></svg>
          </button>
        </div>
      ) : null}
    </>
  );
}
