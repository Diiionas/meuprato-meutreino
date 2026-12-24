/**
 * Acesso a dados com uma interface única para o Firestore real e para o banco em memória do modo demonstração.
 * Os caminhos dos documentos são os mesmos do app original (users/{uid}, users/{uid}/dados/plano, ...).
 */
export type Dados = Record<string, unknown>;

export interface Instantaneo<T = Dados> {
  id: string;
  data: T;
}

export interface OpcoesGravar {
  merge?: boolean;
  mergeFields?: string[];
}

export interface Filtro {
  /** comparação (padrão: igual) */
  op?: '==' | '>=';
  campo: string;
  valor: unknown;
}

export interface Banco {
  ler<T = Dados>(caminho: string): Promise<T | null>;
  /** cópia guardada no aparelho, sem esperar a internet (null se não houver) */
  lerLocal?<T = Dados>(caminho: string): Promise<T | null>;
  gravar(caminho: string, dados: Dados, op?: OpcoesGravar): Promise<void>;
  adicionar(colecao: string, dados: Dados): Promise<string>;
  apagar(caminho: string): Promise<void>;
  listar<T = Dados>(colecao: string, filtro?: Filtro): Promise<Instantaneo<T>[]>;
  /** Observa uma coleção; retorna a função para parar. */
  observar<T = Dados>(colecao: string, cb: (docs: Instantaneo<T>[]) => void, filtro?: Filtro): () => void;
  /** Observa um documento (null quando não existe); retorna a função para parar. */
  observarDoc<T = Dados>(caminho: string, cb: (d: T | null) => void): () => void;
}

/** Cópia profunda via JSON: tira undefined, como o original fazia antes de gravar. */
export const limpa = <T,>(o: T): T => JSON.parse(JSON.stringify(o)) as T;
