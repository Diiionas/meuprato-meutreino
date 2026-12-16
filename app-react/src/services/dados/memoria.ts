import { limpa, type Banco, type Dados, type Filtro, type Instantaneo } from './banco';

/** Banco em memória do modo demonstração (nada fica salvo). Mesmo comportamento do usarMemoria() original. */
export function criarBancoMemoria(inicial: Record<string, Dados> = {}): Banco & { dump(): Record<string, Dados> } {
  const DB: Record<string, Dados> = limpa(inicial);
  const subs: { col: string; filtro: Filtro | undefined; cb: (d: Instantaneo[]) => void }[] = [];
  const subsDoc: { c: string; cb: (d: Dados | null) => void }[] = [];
  const snap = (col: string, w?: Filtro): Instantaneo[] => {
    const pre = col + '/';
    return Object.keys(DB)
      .filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes('/') && (!w || (w.op === '>=' ? String(DB[k]![w.campo] ?? '') >= String(w.valor) : DB[k]![w.campo] === w.valor)))
      .map((k) => ({ id: k.slice(pre.length), data: limpa(DB[k]!) }));
  };
  const avisa = () => {
    for (const x of subs) x.cb(snap(x.col, x.filtro));
    for (const x of subsDoc) x.cb(x.c in DB ? limpa(DB[x.c]!) : null);
  };
  return {
    async ler<T>(c: string) {
      return c in DB ? (limpa(DB[c]) as T) : null;
    },
    async gravar(c, o, op) {
      DB[c] = op && (op.merge || op.mergeFields) ? { ...(DB[c] || {}), ...limpa(o) } : limpa(o);
      avisa();
    },
    async adicionar(col, o) {
      const id = 'd' + Math.random().toString(36).slice(2, 9);
      DB[col + '/' + id] = limpa(o);
      avisa();
      return id;
    },
    async apagar(c) {
      delete DB[c];
      avisa();
    },
    async listar<T>(col: string, f?: Filtro) {
      return snap(col, f) as Instantaneo<T>[];
    },
    observar<T>(col: string, cb: (d: Instantaneo<T>[]) => void, filtro?: Filtro) {
      const x = { col, filtro, cb: cb as (d: Instantaneo[]) => void };
      subs.push(x);
      setTimeout(() => cb(snap(col, filtro) as Instantaneo<T>[]), 0);
      return () => {
        const i = subs.indexOf(x);
        if (i >= 0) subs.splice(i, 1);
      };
    },
    observarDoc<T>(c: string, cb: (d: T | null) => void) {
      const x = { c, cb: cb as (d: Dados | null) => void };
      subsDoc.push(x);
      setTimeout(() => cb(c in DB ? (limpa(DB[c]!) as T) : null), 0);
      return () => {
        const i = subsDoc.indexOf(x);
        if (i >= 0) subsDoc.splice(i, 1);
      };
    },
    dump: () => limpa(DB),
  };
}
