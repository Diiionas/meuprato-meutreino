/**
 * Equilíbrio da semana: leva cada músculo para perto de 10 séries semanais (ACSM 2026; Pelland 2024), sem passar do tempo
 * escolhido. O encaixe no tempo (caberNoTempo) olha um dia por vez e podia deixar, por exemplo, o peito com metade das
 * séries das costas. Aqui se olha a semana inteira: sobe, desce, tira ou acrescenta séries e acessórios enquanto melhorar.
 * Vale para a musculação tradicional. Circuito, cross, funcional, calistenia e híbrido têm formato próprio.
 */
import { PAD_G } from './dados/biblioteca';
import { TPL } from './dados/regras';
import { candidatos } from './escolha';
import { tempoDia, tirarSlot, volGrupos } from './montagem';
import type { DiaPlano, Espaco } from './nota';
import { jovem } from './perfil';
import { nivelN, presc } from './prescricao';
import type { CtxTreino } from './tipos';

export const META_SERIES = 10;
const FOLGA = 2;
const CIMA = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps'];
const BAIXO = ['Quadríceps', 'Posterior de coxa', 'Glúteos', 'Panturrilha'];
export const MUSCULOS_META: readonly string[] = [...CIMA, ...BAIXO];
/** acessórios que podem entrar para cada músculo, do preferido para o alternativo */
const ACESSORIOS: Record<string, string[]> = {
  'Peito': ['cr', 'eh'], 'Costas': ['ph', 'pv'], 'Ombros': ['el', 'po'], 'Bíceps': ['bi'], 'Tríceps': ['tr'],
  'Quadríceps': ['ex', 'un'], 'Posterior de coxa': ['fl'], 'Glúteos': ['gl'], 'Panturrilha': ['pa'],
};
const MAX_EX = 8;

/** Séries semanais por músculo. Em rodízio (ex.: ABC em 4 dias), o plano roda mais ou menos de uma vez por semana. */
export function seriesSemana(c: CtxTreino, dias: DiaPlano[]): Record<string, number> {
  const k = Math.min(6, Math.max(1, (c.cfg.diasSem || []).length || 3)) / Math.max(1, dias.length), v = volGrupos({ dias });
  return Object.fromEntries(MUSCULOS_META.map((g) => [g, (v[g] || 0) * k]));
}

const fixo = (x: Espaco): boolean => x.t === 'R' || !!x.pot || !!x.skill || x.pd === 'co' || !MUSCULOS_META.includes(PAD_G[x.pd]!);

/**
 * Quanto menor, melhor. O que falta para a meta pesa mais do que o que sobra; passar um pouco da meta não conta.
 * Pesos pequenos escolhem entre semanas parecidas: séries perto da prescrição do nível (sobretudo nos principais), pouca
 * repetição do mesmo movimento no dia e, nos dias de superiores, dois exercícios de peito, como já é com as costas.
 */
function custo(c: CtxTreino, dias: DiaPlano[]): number {
  const v = seriesSemana(c, dias), foco = c.cfg.foco === 'inf' ? BAIXO : c.cfg.foco === 'sup' ? CIMA : [];
  let t = 0;
  for (const g of MUSCULOS_META) {
    const falta = Math.max(0, META_SERIES - v[g]!), sobra = Math.max(0, v[g]! - META_SERIES - FOLGA * (foco.includes(g) ? 2 : 1));
    t += falta * falta + 0.5 * sobra * sobra;
  }
  for (const d of dias) {
    const vistos = new Set<string>();
    for (const x of d.slots) {
      if (fixo(x)) continue;
      const dif = x.s - presc(c, x.t, x.pd).s;
      t += (x.t === 'P' ? 0.4 : 0.15) * dif * dif + (vistos.has(x.pd) ? 0.8 : 0);
      vistos.add(x.pd);
    }
    if (d.nome === 'Superior' && d.slots.filter((x) => PAD_G[x.pd] === 'Peito').length < 2) t += 4;
  }
  return t;
}

/** músculos que combinam com o dia, conforme o modelo de onde ele saiu */
function musculosDoDia(d: DiaPlano): string[] {
  const t = Object.values(TPL).find((x) => x[0] === d.nome);
  const gs = new Set((t ? t[1] : d.slots).map((x) => PAD_G[Array.isArray(x) ? x[0] : (x as Espaco).pd]!));
  return [...CIMA.filter((g) => gs.has(g)), ...(BAIXO.some((g) => gs.has(g)) ? BAIXO : [])];
}

const ordem = (x: Espaco): number => (x.t === 'R' || x.pd === 'co' ? 3 : x.pd === 'pa' ? 2 : x.pd === 'bi' || x.pd === 'tr' ? 1 : 0);
function inserir(sl: Espaco[], o: Espaco): void {
  let i = sl.map((x) => x.t).lastIndexOf('P') + 1;
  while (i < sl.length && ordem(sl[i]!) <= ordem(o)) i++;
  if (i > 0 && sl[i - 1]!.bs) i++;
  sl.splice(i, 0, o);
}

/** ref: os exercícios na ordem em que o passo foi pensado (outro passo pode ter mudado a lista) */
type Passo = { dia: number; ex?: number; novo?: boolean; faz: (sl: Espaco[], ref: Espaco[]) => void };

/** passos possíveis: os que abrem tempo (menos séries, tira acessório) e os que usam tempo (mais séries, novo acessório) */
function passos(c: CtxTreino, dias: DiaPlano[], podeEntrar: (pd: string, n: number) => boolean): [Passo[], Passo[]] {
  const abre: Passo[] = [], usa: Passo[] = [], max = jovem(c) ? 3 : 4;
  const conta = (pd: string) => dias.reduce((s, d) => s + d.slots.filter((x) => x.pd === pd).length, 0);
  dias.forEach((d, dia) => {
    if (d.circ || (d.st && d.st !== 'trad')) return;
    d.slots.forEach((x, i) => {
      if (fixo(x)) return;
      /* conjugado ou bi-set: os dois exercícios andam juntos, uma série de cada */
      const par = x.bs ? [i, i + 1] : i > 0 && d.slots[i - 1]!.bs ? null : [i];
      if (par && par.every((j) => d.slots[j] && !fixo(d.slots[j]!))) {
        if (par.every((j) => d.slots[j]!.s > 2)) abre.push({ dia, ex: i, faz: (_, ref) => par.forEach((j) => { ref[j]!.s--; }) });
        if (par.every((j) => d.slots[j]!.s < max)) usa.push({ dia, faz: (_, ref) => par.forEach((j) => { ref[j]!.s++; }) });
      }
      const ultimoBraco = (x.pd === 'tr' && d.slots.filter((y) => y.pd === 'tr').length < 2) || (x.pd === 'bi' && conta('bi') < 2);
      if (x.t === 'A' && !x.esc && !x.mod && !x.assim && !ultimoBraco) abre.push({ dia, ex: i, faz: (sl, ref) => tirarSlot(sl, sl.indexOf(ref[i]!)) });
    });
    if (d.slots.filter((x) => x.t !== 'R').length >= MAX_EX) return;
    for (const g of musculosDoDia(d)) for (const pd of ACESSORIOS[g]!) {
      const n = d.slots.filter((x) => x.pd === pd).length;
      /* no máximo 2 exercícios do mesmo movimento no dia; panturrilha repete só se houver um único dia de pernas */
      if (n >= (pd === 'pa' && dias.filter((y) => y.slots.some((x) => BAIXO.includes(PAD_G[x.pd]!) && x.pd !== 'pa')).length > 1 ? 1 : 2) || !podeEntrar(pd, n)) continue;
      const pr = presc(c, 'A', pd);
      usa.push({ dia, novo: true, faz: (sl) => inserir(sl, { pd, t: 'A', ...pr, s: 2, rot: conta(pd), st: 'trad' }) });
    }
  });
  return [abre, usa];
}

const copia = (d: DiaPlano): DiaPlano => ({ ...d, slots: d.slots.map((x) => ({ ...x })) });

/** Ajusta os dias recebidos, sempre pelo passo que mais aproxima a semana da meta. */
export function equilibrarSemana(c: CtxTreino, dias: DiaPlano[], dur: number): void {
  const locs = c.cfg.locais && c.cfg.locais.length ? c.cfg.locais : ['academia'], opc = new Map<string, number>();
  /* só entra movimento que a pessoa pode fazer (equipamento, nível, dor) em todos os locais, sem repetir exercício no dia */
  const podeEntrar = (pd: string, n: number) => {
    if (!opc.has(pd)) opc.set(pd, Math.min(...locs.map((l) => candidatos(c, pd, l).filter((x) => x.lv <= nivelN(c)).length)));
    return opc.get(pd)! > n;
  };
  const aplica = (ps: Passo[]): DiaPlano[] | null => {
    const novo = [...dias], ref: Record<number, Espaco[]> = {};
    for (const p of ps) {
      if (!ref[p.dia]) { novo[p.dia] = copia(dias[p.dia]!); ref[p.dia] = [...novo[p.dia]!.slots]; }
      p.faz(novo[p.dia]!.slots, ref[p.dia]!);
    }
    return novo.every((d, i) => d === dias[i] || tempoDia(d) <= Math.max(dur, tempoDia(dias[i]!))) ? novo : null;
  };
  let atual = custo(c, dias);
  for (let volta = 0; volta < 60 && atual > 0; volta++) {
    const [abre, usa] = passos(c, dias, podeEntrar);
    let melhor: DiaPlano[] | null = null, mv = atual - 0.1;
    const tenta = (ps: Passo[]) => { const n = aplica(ps); if (!n) return; const v = custo(c, n); if (v < mv - 1e-9) { mv = v; melhor = n; } };
    for (const u of usa) tenta([u]);
    for (const a of abre) tenta([a]);
    /* troca no mesmo dia, só quando nada simples resolve */
    if (!melhor) for (const a of abre) for (const u of usa) if (a.dia === u.dia) tenta([a, u]);
    /* às vezes é preciso abrir tempo em dois exercícios para caber um novo */
    if (!melhor) for (let i = 0; i < abre.length; i++) for (let j = i + 1; j < abre.length; j++) if (abre[i]!.dia === abre[j]!.dia && abre[i]!.ex !== abre[j]!.ex) {
      for (const u of usa) if (u.novo && u.dia === abre[i]!.dia) tenta([abre[i]!, abre[j]!, u]);
    }
    if (!melhor) return;
    (melhor as DiaPlano[]).forEach((d, i) => { if (d !== dias[i]) dias[i]!.slots = d.slots; });
    atual = mv;
  }
}
