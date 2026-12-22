/**
 * Dados do usuário que as regras precisam (o que no original ficava no objeto global S).
 * As telas montam este objeto a partir da sessão; as regras nunca leem estado global.
 */
import type { ItemRefeicao, Plano } from './alimentos/tipos';
import type { Cadastro } from './cadastro/questoes';
import type { DiaRefeicoes } from './metas/acompanhamento';
import type { AjustesMetas, Avaliacao, Registro } from './metas/tipos';
import type { UnidadePeso } from '../shared/lib/unidades';

/** Dia do MeuPrato (users/{uid}/dias/{data}): refeições marcadas, água, treino. */
export interface Dia extends DiaRefeicoes {
  alimentos?: (ItemRefeicao & { id: string })[];
  agua?: number;
  treino?: boolean;
  treinoMin?: number;
  treinoNome?: string;
  aerobio?: boolean;
  aerobioMin?: number;
  extraKcal?: number;
  [extra: string]: unknown;
}

/** Sessão de treino ou aeróbio vinda do MeuTreino (users/{uid}/sessoes e /aerobio). */
export interface TreinoExterno {
  data: string;
  min?: number;
  dia?: string;
  nome?: string;
  [extra: string]: unknown;
}

export interface RespostaProntidao {
  sq?: number | string;
  sh?: number | string;
  ac?: number | string;
  es?: number | string;
  rm?: number | string;
  di?: number | string;
  dor?: string;
  [extra: string]: unknown;
}

export interface Contexto {
  cad: Cadastro;
  aj: AjustesMetas;
  reg: Record<string, Registro>;
  dias: Record<string, Dia>;
  avals: readonly Avaliacao[];
  plano: Plano | null;
  hist: readonly { d: string; t: string }[];
  livres: readonly { d: string; tipo: string }[];
  /** compartilhamento entre os apps (users/{uid}.integra); ausente = ligado */
  integra: Record<string, boolean>;
  pront: Record<string, RespostaProntidao>;
  sessT: Record<string, TreinoExterno>;
  aeroT: Record<string, TreinoExterno>;
  unid: UnidadePeso;
  /** "agora" em ms (permite testes com data fixa) */
  agora: number;
}

export const APP_ID = 'prato';
export const integ = (c: Pick<Contexto, 'integra'>, k: string): boolean => !(c.integra && c.integra[k] === false);
/** Treinos do MeuTreino (só com o compartilhamento de treinos ligado). */
export const tLista = (c: Contexto): TreinoExterno[] => (integ(c, 'treino') ? [...Object.values(c.sessT || {}), ...Object.values(c.aeroT || {})].filter((x) => x && x.data) : []);
