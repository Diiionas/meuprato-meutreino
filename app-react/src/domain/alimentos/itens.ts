import { hm, r10 } from '../../shared/lib/format';
import { norm } from './normalizar';
import type { Restricoes } from './restricoes';
import type { Catalogo, ItemRefeicao, Macros, Plano } from './tipos';

/** Grupo de cada tipo: [macro principal, nome do macro, rótulo do grupo]. */
export const GRUPO: Readonly<Record<string, readonly [('p' | 'c' | 'g') | null, string, string]>> = {
  p: ['p', 'proteína', 'Proteínas'],
  d: ['p', 'proteína', 'Laticínios'],
  c: ['c', 'carboidrato', 'Carboidratos'],
  l: ['c', 'carboidrato', 'Leguminosas'],
  f: ['c', 'carboidrato', 'Frutas'],
  g: ['g', 'gordura', 'Gorduras'],
  v: [null, '', 'Vegetais'],
  a: [null, '', 'Doces e açúcares'],
  b: [null, '', 'Bebidas'],
  u: [null, '', 'Seus produtos'],
};

/** Texto da quantidade: "2 ovos (100 g)", "150 g", "200 ml". */
export function rot(F: Catalogo, k: string, q: number): string {
  const f = F[k]!;
  if (f.u && q % f.u === 0 && q > 0) {
    const n = q / f.u;
    return `${n} ${n > 1 ? f.up : f.us} (${q} g)`;
  }
  return `${Math.round(q)} ${f.ml ? 'ml' : 'g'}`;
}

/** Monta um item de refeição com os valores calculados para a quantidade. */
export function mk(F: Catalogo, k: string, q: number, txt?: string): ItemRefeicao {
  const f = F[k]!;
  const x = q / 100;
  return {
    f: k,
    qtd: Math.round(q),
    a: f.n,
    q: txt || rot(F, k, Math.round(q)),
    kcal: Math.round(f.k * x),
    p: +(f.p * x).toFixed(1),
    c: +(f.c * x).toFixed(1),
    g: +(f.g * x).toFixed(1),
  };
}

export const soma = (items: readonly (Partial<Macros> | null | undefined)[]): Macros =>
  items.reduce<Macros>(
    (s, i) => ({ kcal: s.kcal + (+(i?.kcal ?? 0) || 0), p: s.p + (+(i?.p ?? 0) || 0), c: s.c + (+(i?.c ?? 0) || 0), g: s.g + (+(i?.g ?? 0) || 0) }),
    { kcal: 0, p: 0, c: 0, g: 0 },
  );

export const tot = (p: Plano | null | undefined): Macros => soma((p?.refeicoes || []).flatMap((r) => r.itens));

/** Consumo do dia: refeições seguidas e alimentos registrados separadamente. */
export function consumoDoDia(plano: Plano | null, marcadas?: readonly boolean[], alimentos?: readonly ItemRefeicao[]): Macros {
  const refeicoes = plano?.refeicoes.flatMap((refeicao, i) => marcadas?.[i] ? refeicao.itens : []) ?? [];
  return soma(refeicoes.concat(alimentos ?? []));
}

/** Etiqueta das bebidas (sem calorias / com açúcar / sem açúcar adicionado). '' se não for bebida. */
export function bebidaTag(F: Catalogo, it: ItemRefeicao | null | undefined): { texto: string; acucar: boolean } | null {
  const f = it && it.f ? F[it.f] : undefined;
  if (!f || f.t !== 'b') return null;
  return { texto: f.z ? 'sem calorias' : f.ac ? 'com açúcar' : 'sem açúcar adicionado', acucar: !!f.ac };
}

/** Momento da refeição pelo nome: M almoço/jantar, C café, L lanche/ceia. */
export function momento(nome: string | undefined): 'M' | 'C' | 'L' | null {
  const n = norm(nome || '');
  return /almoco|jantar|janta/.test(n) ? 'M' : /cafe|desjejum/.test(n) ? 'C' : /lanche|ceia/.test(n) ? 'L' : null;
}

export const cabe = (F: Catalogo, k: string, mom: string | null): boolean => !mom || (F[k]!.mo || 'CLM').includes(mom);

/** Arredonda uma porção: por unidade (≥ 40 g) ou de 5 em 5 g. */
export function arred(F: Catalogo, k: string, q: number): number {
  const b = F[k]!;
  if (b.u && b.u >= 40) return Math.max(b.u, Math.round(q / b.u) * b.u);
  return Math.max(5, Math.round(q / 5) * 5);
}

/** Equivalentes do mesmo grupo (mesma quantidade do macro principal), do mais parecido em calorias. */
export function equivalentes(F: Catalogo, k: string, q: number): ItemRefeicao[] {
  const a = F[k]!;
  const gr = GRUPO[a.t];
  if (!gr || !gr[0]) return [];
  const m = gr[0];
  const alvo = (a[m] * q) / 100;
  if (!alvo) return [];
  return Object.entries(F)
    .filter(([j, b]) => j !== k && GRUPO[b.t] && GRUPO[b.t]![0] === m && b[m] > 0)
    .map(([j, b]) => {
      let qq = (alvo / b[m]) * 100;
      if (b.u && b.u >= 40) qq = Math.max(b.u, Math.round(qq / b.u) * b.u);
      else qq = Math.max(5, Math.round(qq / 5) * 5);
      return mk(F, j, qq);
    })
    .sort((x, y) => Math.abs(x.kcal - (a.k * q) / 100) - Math.abs(y.kcal - (a.k * q) / 100));
}

/** Sinônimos para reconhecer alimentos escritos à mão. */
export const SIN: readonly (readonly [string, string])[] = [['peito de frango','frango'],['frango','frango'],['carne moida','patinho'],['patinho','patinho'],['carne','patinho'],['sobrecoxa','sobrecoxa'],['coxa','sobrecoxa'],['lombo','lombo'],['porco','lombo'],['figado','figado'],['ovos','ovo'],['ovo','ovo'],['proteina de soja','pts'],['soja','pts'],['pts','pts'],['arroz integral','integral'],['arroz','arroz'],['batata doce','batatadoce'],['batata-doce','batatadoce'],['batatas','batata'],['batata','batata'],['macarrao','macarrao'],['massa','macarrao'],['mandioca','mandioca'],['aipim','mandioca'],['macaxeira','mandioca'],['cuscuz','cuscuz'],['pao frances','pao'],['paes','pao'],['pao','pao'],['aveia','aveia'],['feijao','feijao'],['lentilha','lentilha'],['grao de bico','grao'],['grao-de-bico','grao'],['bananas','banana'],['banana','banana'],['macas','maca'],['maca','maca'],['mamao','mamao'],['laranjas','laranja'],['laranja','laranja'],['leite sem lactose','leitesl'],['leite','leite'],['iogurte','iogurte'],['queijo','queijo'],['mussarela','queijo'],['mucarela','queijo'],['legumes','legumes'],['salada','salada'],['folhas','salada'],['azeite','azeite'],['amendoim','amendoim']];

/** Reconhece alimentos num texto, na ordem em que aparecem (o nome mais longo vence). */
export function acharAlimentos(F: Catalogo, txt: string): string[] {
  const t = ' ' + norm(txt).replace(/[^a-z0-9-]+/g, ' ') + ' ';
  const out: { k: string; pos: number }[] = [];
  const cand = [...Object.entries(F).map(([k, f]) => [norm(f.n), k] as const), ...SIN].sort((a, b) => b[0].length - a[0].length);
  const usado: [number, number][] = [];
  for (const [nome, k] of cand) {
    let i = t.indexOf(' ' + nome + ' ');
    while (i >= 0) {
      const fim = i + nome.length + 1;
      if (!usado.some(([a, b]) => i < b && fim > a)) {
        usado.push([i, fim]);
        out.push({ k, pos: i });
      }
      i = t.indexOf(' ' + nome + ' ', i + 1);
    }
  }
  return out.sort((a, b) => a.pos - b.pos).map((x) => x.k);
}
export const acharAlimento = (F: Catalogo, txt: string): string | null => acharAlimentos(F, txt)[0] || null;

/** Planos antigos não guardavam o código do alimento: recupera pelo nome. Altera o plano; retorna se mudou. */
export function migrarPlano(F: Catalogo, p: Plano | null | undefined): boolean {
  let mud = false;
  if (!p || !Array.isArray(p.refeicoes)) return false;
  const porNome: Record<string, string> = {};
  for (const [k, f] of Object.entries(F)) porNome[norm(f.n)] = k;
  for (const r of p.refeicoes) {
    if (!Array.isArray(r.itens)) continue;
    r.itens = r.itens.map((it) => {
      if (it.f && F[it.f]) return it;
      const k = porNome[norm(it.a)];
      if (!k || !F[k]!.k || !(+it.kcal > 0)) return it;
      mud = true;
      return mk(F, k, Math.max(1, Math.round((+it.kcal / F[k]!.k) * 100)));
    });
  }
  return mud;
}

/** Evita porções fora da realidade (ex.: 3 potes de iogurte no lugar de ovos). */
export function porcaoOk(F: Catalogo, e: ItemRefeicao): boolean {
  const f = F[e.f!]!;
  const q = e.qtd;
  if (f.t === 'b') return q <= 600;
  if (f.ml) return q <= 300;
  if (f.u && f.u >= 40) return q <= f.u * (e.f === 'ovo' ? 4 : 2);
  const LIM: Record<string, number> = { p: 300, d: 250, c: 350, l: 250, f: 350, g: 40, v: 400 };
  return q <= (LIM[f.t] || 300);
}

/** Sugestões de troca para um item, respeitando restrições e o momento da refeição. */
export function sugestoes(F: Catalogo, R: Restricoes, it: ItemRefeicao, mom: string | null): ItemRefeicao[] {
  const kc = +it.kcal || 0;
  const tp = it.f && F[it.f] ? F[it.f]!.t : null;
  let m: 'p' | 'c' | 'g';
  let alvo: number;
  if (tp === 'v') return Object.entries(F).filter(([j, b]) => b.t === 'v' && j !== it.f && !R.bloqueado(j) && cabe(F, j, mom)).map(([j]) => mk(F, j, it.qtd));
  if (tp === 'b')
    return Object.entries(F)
      .filter(([j, b]) => b.t === 'b' && j !== it.f && !b.ac && !R.bloqueado(j) && cabe(F, j, mom))
      .sort((x, y) => x[1].k - y[1].k)
      .map(([j]) => mk(F, j, it.qtd));
  if (tp) {
    const a = F[it.f!]!;
    m = GRUPO[a.t]![0]!;
    alvo = (a[m] * it.qtd) / 100;
  } else {
    const e = ([['p', (+it.p || 0) * 4], ['c', (+it.c || 0) * 4], ['g', (+it.g || 0) * 9]] as const).slice().sort((x, y) => y[1] - x[1])[0]!;
    m = e[0];
    alvo = +it[m] || 0;
  }
  if (!alvo) return [];
  const fam = (t: string | null) => (t === 'd' ? 'p' : t);
  const esp = (k: string) => (mom && mom !== 'M' ? (F[k]!.mo || 'CLM').length : 0);
  let L = Object.entries(F)
    .filter(([j, b]) => j !== it.f && b.t !== 'v' && GRUPO[b.t]![0] === m && b[m] > 0 && !R.bloqueado(j) && cabe(F, j, mom))
    .map(([j, b]) => mk(F, j, arred(F, j, (alvo / b[m]) * 100)))
    .filter((e) => porcaoOk(F, e) && Math.abs(e.kcal - kc) <= Math.max(60, kc * 0.5))
    .sort(
      (x, y) =>
        (fam(F[x.f!]!.t) === fam(tp) ? 0 : 1) - (fam(F[y.f!]!.t) === fam(tp) ? 0 : 1) ||
        (F[x.f!]!.t === tp ? 0 : 1) - (F[y.f!]!.t === tp ? 0 : 1) ||
        esp(x.f!) - esp(y.f!) ||
        Math.abs(x.kcal - kc) - Math.abs(y.kcal - kc),
    );
  if (tp && L.filter((e) => fam(F[e.f!]!.t) === fam(tp)).length >= 3) L = L.filter((e) => fam(F[e.f!]!.t) === fam(tp));
  return L;
}

/** Quantidade de um alimento novo para substituir outro: mesmo macro principal no mesmo grupo, senão mesmas calorias. */
export function substituto(F: Catalogo, it: ItemRefeicao, k: string): ItemRefeicao {
  const b = F[k]!;
  let q: number | undefined;
  if (b.t === 'b' || (it.f && F[it.f] && F[it.f]!.t === 'b')) return mk(F, k, it.qtd || 200);
  if (it.f && F[it.f] && F[it.f]!.t !== 'v' && b.t !== 'v') {
    const m = GRUPO[F[it.f]!.t]![0];
    if (m && GRUPO[b.t]![0] === m && b[m] > 0) q = (((F[it.f]![m] * it.qtd) / 100) / b[m]) * 100;
  }
  if (q == null) q = b.t === 'v' ? it.qtd || 100 : ((+it.kcal || 0) / b.k) * 100;
  return mk(F, k, arred(F, k, q || 100));
}

/** Marca as refeições de pré e pós-treino pelo horário do treino. */
export function tagsTreino(horaTreino: string | undefined, p: Plano | null | undefined): string[] {
  const t = hm(horaTreino);
  if (t == null || !p) return (p?.refeicoes || []).map(() => '');
  const hs = p.refeicoes.map((r) => hm(r.hora));
  let pre = -1;
  let pos = -1;
  hs.forEach((h, i) => {
    if (h == null) return;
    if (h <= t - 1 && (pre < 0 || h > hs[pre]!)) pre = i;
    if (h >= t && (pos < 0 || h < hs[pos]!)) pos = i;
  });
  return hs.map((_h, i) => (i === pre ? 'pré-treino' : i === pos ? 'pós-treino' : ''));
}

export { r10 };
