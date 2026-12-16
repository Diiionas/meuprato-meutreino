/** Tipo do alimento: p proteína, d laticínio, c carboidrato, l leguminosa, f fruta, g gordura, v vegetal, a doce, b bebida, u produto do usuário. */
export type TipoAlimento = 'p' | 'd' | 'c' | 'l' | 'f' | 'g' | 'v' | 'a' | 'b' | 'u';

/** Valores por 100 g (ou 100 ml). Os nomes curtos são os mesmos gravados no Firestore. */
export interface Alimento {
  /** nome */ n: string;
  /** kcal */ k: number;
  /** proteína (g) */ p: number;
  /** carboidrato (g) */ c: number;
  /** gordura (g) */ g: number;
  t: TipoAlimento | string;
  /** marcadores de restrição: m carne/peixe, o ovo, a outro animal, L lactose, G glúten, S muito sódio */ x?: string;
  /** momentos em que faz sentido: C café, L lanche/ceia, M almoço/jantar */ mo?: string;
  /** palavras extras para busca e preferências */ w?: string;
  /** gramas por unidade, e nomes da unidade no singular/plural */ u?: number; us?: string; up?: string;
  /** medido em ml */ ml?: number;
  /** bebida com açúcar */ ac?: number;
  /** bebida sem calorias */ z?: number;
}

export type Catalogo = Readonly<Record<string, Alimento>>;

/** Item de uma refeição (formato gravado em users/{uid}/dados/plano). */
export interface ItemRefeicao {
  f?: string;
  qtd: number;
  a: string;
  q: string;
  kcal: number;
  p: number;
  c: number;
  g: number;
}

export interface Macros {
  kcal: number;
  p: number;
  c: number;
  g: number;
}

export interface Refeicao {
  nome: string;
  hora: string;
  itens: ItemRefeicao[];
  /** marcador interno durante a geração (refeição principal); removido antes de salvar */
  _a?: boolean;
}

export interface Plano {
  refeicoes: Refeicao[];
  origem?: string;
  criado?: string;
  pesoBase?: number;
  nota?: string;
  editado?: string;
  prod?: Record<string, ProdutoUsuario>;
  [extra: string]: unknown;
}

/** Produto cadastrado pelo usuário (código de barras), guardado junto do plano. */
export interface ProdutoUsuario {
  n: string;
  k: number | string;
  p: number | string;
  c: number | string;
  g: number | string;
  [extra: string]: unknown;
}
