/**
 * Situações especiais de peso e saúde que mudam as metas ou o plano.
 * O domínio só identifica a situação; o texto é montado na interface (features/metas/AvisoSituacao).
 */
import type { Cadastro } from '../cadastro/questoes';
import { gestFase } from '../cadastro/questoes';
import { perf } from '../alimentos/restricoes';
import { IDADE_MIN } from './adolescentes';
import type { Metas } from './tipos';

export type SituacaoPeso =
  | { tipo: 'idadeMinima'; bloq: true; idadeMin: number }
  | { tipo: 'adolescenteBaixoPeso'; bloq: false }
  | { tipo: 'adolescente'; bloq: false; idade: number; acimaComObjetivoDePerda: boolean }
  | { tipo: 'imcMuitoBaixo'; bloq: false }
  | { tipo: 'gestante'; bloq: false; fase: number; gExtra: number }
  | { tipo: 'imcBaixo'; bloq: false }
  | { tipo: 'eutrofiaEmagrecer'; bloq: false };

export function situacaoPeso(m: Metas | null, cad: Cadastro): SituacaoPeso | null {
  if (!m) return null;
  if (m.idade < IDADE_MIN) return { tipo: 'idadeMinima', bloq: true, idadeMin: IDADE_MIN };
  if (m.ado) {
    if (m.zimc != null && m.zimc < -2) return { tipo: 'adolescenteBaixoPeso', bloq: false };
    return { tipo: 'adolescente', bloq: false, idade: m.idade, acimaComObjetivoDePerda: (m.zimc ?? 0) > 1 && /Emagrec|Recompos/.test(m.obj) };
  }
  if (m.imc < 17) return { tipo: 'imcMuitoBaixo', bloq: false };
  if (m.gest) return { tipo: 'gestante', bloq: false, fase: gestFase(cad), gExtra: m.gExtra ?? 0 };
  if (m.imc < 18.5) return { tipo: 'imcBaixo', bloq: false };
  if (m.imc < 25 && m.obj === 'Emagrecimento') return { tipo: 'eutrofiaEmagrecer', bloq: false };
  return null;
}

/** Motivo para não gerar o plano automático (hoje: bariátrica no primeiro ano). */
export function bloqueioPlano(cad: Cadastro): string | null {
  const p = perf(cad);
  if (p.bari && cad.bariTempo !== 'Mais de 1 ano')
    return 'No primeiro ano depois da cirurgia bariátrica, a alimentação segue fases definidas pela sua equipe (líquida, pastosa, branda) e o volume é muito pequeno. Por segurança, o plano automático fica desativado. Use o site para registrar peso, medidas e fotos e siga o plano da sua equipe.';
  return null;
}
