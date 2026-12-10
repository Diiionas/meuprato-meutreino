/** Pesagem diária (users/{uid}/registros/{data}). */
export interface Registro {
  data: string;
  peso?: number;
  cint?: number;
  nota?: string;
  [extra: string]: unknown;
}

/** Avaliação física (users/{uid}/avaliacoes/{id}). */
export interface Avaliacao {
  id?: string;
  data: string;
  metodo?: string;
  peso?: number | string;
  gordura?: number | string;
  [extra: string]: unknown;
}

/** Ajustes manuais das metas (users/{uid}.aj): valores como digitados. */
export interface AjustesMetas {
  fator?: string | number | null;
  def?: string | number | null;
  prot?: string | number | null;
  [extra: string]: unknown;
}

export interface GorduraPrecisa {
  g: number;
  met: string;
  data: string | null;
}

export interface Metas {
  idade: number;
  alt: number;
  peso: number;
  imc: number;
  obj: string;
  tmb: number;
  tmbMif?: number;
  km?: { g: number; met: string; data: string | null; mm: number } | null;
  fator: number;
  fatorA: number;
  def: number;
  defA: number;
  get: number;
  meta: number;
  prot: number;
  protA: number;
  gord: number;
  carb: number;
  fib: number;
  ref: number;
  gkg: number;
  ado: boolean;
  zimc: number | null;
  cat?: number;
  gest?: boolean;
  gExtra?: number;
  ajustado: boolean;
}
