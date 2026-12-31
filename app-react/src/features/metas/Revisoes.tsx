/**
 * Sugestões de revisão (regras em domain/metas/energia). Desde 31/12/2026 não ocupam mais a tela Hoje: aparecem em uma linha
 * no alto de Metas, com um ponto na aba Progresso. O peso antigo é lembrado no próprio quadro de peso da tela Hoje.
 */
import { useSessao } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { essOk } from '../../domain/cadastro/questoes';
import type { Contexto } from '../../domain/contexto';
import { metas } from '../../domain/metas/calculo';
import { revisoes, type Revisao } from '../../domain/metas/energia';
import { hoje, iso, n0 } from '../../shared/lib/format';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { RegistroPeso } from '../registro/RegistroPeso';

const KEY = 'rev_ate';
type Tipo = Revisao['acao']['tipo'];
const lerAdiadas = (): Partial<Record<Tipo, string>> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
};

/** Sugestões que a pessoa não dispensou nas últimas 2 semanas. */
export function revisoesVisiveis(c: Contexto): Revisao[] {
  if (!essOk(c.cad)) return [];
  const ate = lerAdiadas(), h = hoje();
  return revisoes(c).filter((r) => (ate[r.acao.tipo] ?? '') < h);
}
/** O ponto na aba não conta o peso, que já é lembrado na tela Hoje. */
export const temPonto = (c: Contexto): boolean => revisoesVisiveis(c).some((r) => r.acao.tipo !== 'registrarPeso');

export const Ponto = () => <i className="ponto-av" role="img" aria-label="Tem sugestão em Metas" />;

export function LinhasRevisao() {
  const s = useSessao();
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  const L = revisoesVisiveis(c);
  if (!L.length) return null;

  function dispensar(t: Tipo) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...lerAdiadas(), [t]: iso(new Date(Date.now() + 14 * 864e5)) }));
    } catch {
      /* sem armazenamento */
    }
    s.mudar({});
  }
  async function atualizarTreinos(n: number) {
    const ant = c.cad.treinos;
    const m0 = metas({ cad: c.cad, aj: c.aj, reg: c.reg, avals: c.avals })!;
    const m1 = metas({ cad: { ...c.cad, treinos: String(n) }, aj: c.aj, reg: c.reg, avals: c.avals })!;
    if (!(await dlg.confirmar('Atualizar treinos por semana', `Seu perfil passa de ${ant} para ${n} treinos por semana. A meta diária estimada vai de ${n0(m0.meta)} para ${n0(m1.meta)} kcal. Seu plano alimentar atual não muda; gere um novo plano se quiser seguir a meta nova.`, 'Atualizar'))) return;
    const cad = { ...c.cad, treinos: String(n) };
    const hist = [...c.hist, { d: hoje(), t: `Treinos por semana: ${ant} → ${n} (pelos registros do MeuTreino)`.slice(0, 240) }];
    s.mudar({ cad, hist });
    if (s.repo) await s.repo.salvarPerfil({ cad, aj: c.aj, hist, livres: [...c.livres] });
    toast('Perfil atualizado.');
  }

  return (
    <ul className="rev-linhas" aria-label="Sugestões">
      {L.map(({ t, acao }) => (
        <li key={acao.tipo}>
          <span>{acao.tipo === 'atualizarTreinos' ? `Você treina ${acao.n}x por semana; o perfil diz ${c.cad.treinos}x.` : acao.tipo === 'registrarPeso' ? 'Seu último peso tem mais de 2 semanas.' : `${t.replace(/ \(.*$/, '.')} Se o peso cair rápido demais, revise a meta.`}</span>
          {acao.tipo === 'atualizarTreinos' ? <button type="button" className="rev-ok" onClick={() => void atualizarTreinos(acao.n)}>{`Mudar para ${acao.n}x`}</button> : acao.tipo === 'registrarPeso' ? <button type="button" className="rev-ok" onClick={() => dlg.abrir(<RegistroPeso />)}>Registrar</button> : null}
          <button type="button" className="rev-x" aria-label="Dispensar por 2 semanas" onClick={() => dispensar(acao.tipo)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </li>
      ))}
    </ul>
  );
}
