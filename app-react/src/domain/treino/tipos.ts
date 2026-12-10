/** Tipos do domínio do MeuTreino (mesmos campos do app original). */

/** Exercício da biblioteca: [id, nome, padrão, equipamento, nível 1-3, limitações, dica] do original. */
export interface Exercicio {
  id: string;
  n: string;
  /** padrão de movimento (eh, ev, ph, pv, ag, qd, un, gl, fl, ex, pa, bi, tr, co, ...) */
  pd: string;
  /** '' = peso do corpo; letras = itens exigidos ('+' = todos, '|' = qualquer um) */
  eq: string;
  lv: number;
  /** letras de limitação (J joelho, L lombar, O ombro, P punho) e marcas S, X, F */
  lim: string;
  dica: string;
}

/** Ficha extra do exercício (músculos, passos, dicas, cuidados, substituições, modalidades...). */
export interface Ficha {
  m?: [string[], string[]];
  p?: string[];
  t?: string[];
  s?: string[];
  c?: string;
  md?: string[];
  vf?: string;
  len?: number;
  uni?: number;
  x?: string;
  pot?: number;
  g?: string;
  lados?: number;
  iso?: number;
}

/** [nome, equipamentos, descrição] */
export type Local = readonly [string, string, string];

/** Regras de um movimento que dói: padrões, exercícios e marcas que saem. */
export interface RegraMov {
  pd?: string[];
  id?: string[];
  tag?: string;
}

/** Região do corpo no questionário de dor. */
export interface Regiao {
  n: string;
  lado: number;
  letra: string;
  pontos: string[];
  mov: [string, string, RegraMov][];
}

/** Espaço do modelo de treino: [padrão, tipo] ou [padrão, tipo, escolha1, escolha2]. */
export type EspacoTpl = readonly [string, string] | readonly [string, string, string, string];
export type Template = readonly [string, readonly EspacoTpl[]];

/** Dor ou lesão informada (S.cfg.dores). */
export interface Dor {
  reg: string;
  lado?: string;
  int?: number;
  ponto?: string;
  carga?: string;
  provoca?: string[];
  volta?: string[];
  alertas?: string[];
  cond?: string;
  cir?: string;
  cirTempo?: string;
  antigo?: boolean;
  [extra: string]: unknown;
}

/** Configuração do treino (users/{uid}/treino/cfg). Só os campos que as regras leem estão tipados. */
export interface CfgTreino {
  nivel?: string;
  esp?: string[];
  dores?: Dor[];
  lims?: string;
  casaEq?: string;
  leveAte?: string | null;
  mods?: string[];
  estilo?: string;
  estiloT?: string;
  diasSem?: number[];
  duracao?: number | string;
  foco?: string;
  cardio?: string;
  eqPref?: string;
  locais?: string[];
  assim?: { tipo?: string; reg?: string; [extra: string]: unknown };
  [extra: string]: unknown;
}

/** Cadastro compartilhado com o MeuPrato (users/{uid}.cad): só o que o treino usa. */
export interface CadTreino {
  objetivo?: string;
  idade?: number | string;
  sexo?: string;
  [extra: string]: unknown;
}

/** Plano salvo (users/{uid}/treino/plano). Os detalhes entram nas próximas etapas. */
export interface PlanoTreino {
  criado?: string;
  bib?: number;
  evitar?: string[];
  [extra: string]: unknown;
}

/**
 * O que as regras precisam saber da pessoa (no original vinha do objeto global S).
 * `gerando` corresponde à variável BIB_GERANDO do original (verdadeira enquanto um plano novo é montado).
 */
export interface CtxTreino {
  cad: CadTreino;
  cfg: CfgTreino;
  plano: PlanoTreino | null;
  hoje: string;
  gerando?: boolean;
}
