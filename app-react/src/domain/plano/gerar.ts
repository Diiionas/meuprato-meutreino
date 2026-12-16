/**
 * Plano alimentar automático: escolhe alimentos pelas preferências e restrições,
 * distribui as metas entre as refeições e faz o ajuste fino das porções. Mesmo algoritmo do app original.
 */
import { fmtH, hm, hoje as hojeIso, num, r10 } from '../../shared/lib/format';
import type { Cadastro } from '../cadastro/questoes';
import { mk, soma } from '../alimentos/itens';
import { norm } from '../alimentos/normalizar';
import type { Restricoes } from '../alimentos/restricoes';
import type { Catalogo, ItemRefeicao, Plano, Refeicao } from '../alimentos/tipos';
import type { Metas } from '../metas/tipos';

export interface Preferencias {
  prots: string[];
  okOvo: boolean;
  leiteK: string | null;
  iogK: string | null;
  carbo: string | null;
  carbo2: string | null;
  usaBatata: boolean;
  leg: string | null;
  frutas: string[];
  pao: string;
  aveia: boolean;
  tofu: boolean;
  azeite: boolean;
  bari: boolean;
  glp1: boolean;
  vegs: string[];
}

export function preferencias(F: Catalogo, R: Restricoes, c: Cadastro): Preferencias {
  const p = R.perfil;
  const ok = (k: string) => !!F[k] && !R.bloqueado(k);
  const pri = (L: readonly string[]) => L.find(ok) || null;
  const gosta = norm(c.gosta || '');
  const preferido = (L: readonly string[]) => {
    const g = L.filter((k) => gosta && norm(F[k]!.n + ' ' + (F[k]!.w || '')).split(' ').some((w) => w.length > 3 && gosta.includes(w)));
    return [...g, ...L.filter((k) => !g.includes(k))];
  };
  let prots = preferido(['frango', 'patinho', 'tilapia', 'alcatra', 'sobrecoxa', 'lombo', 'maminha', 'merluza', 'salmao', 'tofu', 'pts']).filter(ok);
  if (p.veg) prots = prots.filter((k) => ['tofu', 'pts'].includes(k));
  if (!prots.length && ok('ovo')) prots = ['ovo'];
  if (!prots.length) prots = ['pts'];
  const leiteK = pri(p.vegano ? ['bebsoja'] : p.lac ? ['leitesl', 'bebsoja'] : p.has || p.dm2 ? ['desnatado', 'leite', 'leitesl'] : ['leite', 'leitesl', 'desnatado', 'bebsoja']);
  const iogK = pri(p.vegano ? [] : p.lac ? ['ioglac'] : p.has || p.dm2 ? ['iogdesn', 'iogurte', 'ioglac'] : ['iogurte', 'iogdesn', 'ioglac']);
  const carbo = pri(p.dm2 ? ['integral', 'arroz', 'quinoa', 'batatadoce'] : ['arroz', 'integral', 'macarrao', 'batatadoce', 'mandioca', 'quinoa']);
  const carbo2 = pri((p.dm2 ? ['batatadoce', 'quinoa', 'inhame', 'integral'] : ['batatadoce', 'mandioca', 'inhame', 'macarrao', 'arroz']).filter((k) => k !== carbo)) || carbo;
  const frutas = preferido(['banana', 'maca', 'laranja', 'mamao', 'manga', 'mexerica', 'abacaxi', 'morango', 'pera', 'goiaba']).filter(ok);
  return {
    prots, okOvo: ok('ovo'), leiteK, iogK, carbo, carbo2,
    usaBatata: /batata/.test(gosta) && ok('batata'),
    leg: pri(preferido(['feijao', 'feijaopreto', 'lentilha', 'grao', 'ervilha'])),
    frutas: frutas.length ? frutas : ['banana'],
    pao: pri(p.cel ? ['tapioca', 'cuscuz'] : p.dm2 ? ['painteg', 'pao', 'tapioca'] : ['pao', 'painteg', 'tapioca', 'cuscuz']) || 'cuscuz',
    aveia: ok('aveia'), tofu: ok('tofu'), azeite: ok('azeite'), bari: p.bari, glp1: p.glp1,
    vegs: ['legumes', 'brocolis', 'abobrinha', 'cenoura', 'abobora'].filter(ok),
  };
}

/** Bebida da refeição: c café da manhã, a almoço/jantar, l lanche. */
export function bebidaPara(F: Catalogo, R: Restricoes, c: Cadastro, tp: string, i: number): string | null {
  const g = norm(c.gosta || '');
  const ok = (k: string) => !!F[k] && !R.bloqueado(k);
  if (tp === 'c') {
    if (/cafe/.test(g) && ok('cafe')) return 'cafe';
    return ok('cha') ? 'cha' : null;
  }
  if (tp === 'a') return ok('agua') ? (i % 2 && ok('aguagas') && /gas/.test(g) ? 'aguagas' : 'agua') : null;
  return ok('cha') && i % 2 ? 'cha' : ok('agua') ? 'agua' : null;
}

type Distribuicao = readonly (readonly [nome: string, tipo: 'c' | 'a' | 'l', fracao: number])[];
const TIPOS: Record<number, Distribuicao> = {
  3: [['Café da manhã', 'c', 0.3], ['Almoço', 'a', 0.37], ['Jantar', 'a', 0.33]],
  4: [['Café da manhã', 'c', 0.25], ['Almoço', 'a', 0.3], ['Lanche', 'l', 0.15], ['Jantar', 'a', 0.3]],
  5: [['Café da manhã', 'c', 0.22], ['Lanche da manhã', 'l', 0.1], ['Almoço', 'a', 0.28], ['Lanche da tarde', 'l', 0.12], ['Jantar', 'a', 0.28]],
  6: [['Café da manhã', 'c', 0.2], ['Lanche da manhã', 'l', 0.1], ['Almoço', 'a', 0.26], ['Lanche da tarde', 'l', 0.1], ['Jantar', 'a', 0.26], ['Ceia', 'l', 0.08]],
};

export interface EntradaPlano {
  F: Catalogo;
  R: Restricoes;
  cad: Cadastro;
  metas: Metas;
  /** plano atual: os produtos do usuário acompanham o plano novo */
  planoAtual?: Plano | null;
  hoje?: string;
}

export function gerarPlano(e: EntradaPlano): Plano {
  const P = gerarPlanoBase(e);
  if (e.planoAtual && e.planoAtual.prod) P.prod = { ...e.planoAtual.prod };
  return P;
}

export function gerarPlanoBase({ F, R, cad: c, metas: m, hoje = hojeIso() }: EntradaPlano): Plano {
  const P = preferencias(F, R, c);
  const bloqueado = (k: string) => R.bloqueado(k);
  const mkF = (k: string, q: number, txt?: string) => mk(F, k, q, txt);
  let n = Math.min(6, Math.max(3, num(c.refeicoes) || 3));
  if (P.glp1) n = Math.max(n, 5);
  if (P.bari) n = 6;
  const tipos = TIPOS[n]!;
  let w = hm(c.acorda);
  if (w == null) w = 7;
  let b = hm(c.dorme);
  if (b == null) b = 23;
  if (b <= w) b += 24;
  const h0 = w + 0.5;
  const h1 = b - (n >= 6 ? 1 : 1.5);
  const step = (h1 - h0) / (n - 1);
  let ai = 0;
  let fi = 0;
  const fruta = () => {
    const k = P.frutas[fi++ % P.frutas.length]!;
    return mkF(k, F[k]!.u || 150);
  };
  const refeicoes: Refeicao[] = tipos.map(([nome, tp, s], i) => {
    const Pm = m.prot * s;
    const Cm = m.carb * s;
    const Gm = m.gord * s;
    const it: ItemRefeicao[] = [];
    if (tp === 'a') {
      const idx = ai++;
      const pk = P.prots[Math.min(idx, P.prots.length - 1)]!;
      const ck = (idx % 2 ? P.carbo2 : P.carbo)!;
      const leg = P.leg ? mkF(P.leg, s > 0.3 ? 150 : 100, s > 0.3 ? '1 concha cheia (150 g)' : '1 concha (100 g)') : null;
      const vk = P.vegs.length ? P.vegs[idx % P.vegs.length]! : null;
      const veg = vk ? mkF(vk, 100) : null;
      const sal = F.salada && !bloqueado('salada') ? mkF('salada', 100, 'À vontade (~100 g)') : null;
      const extra = [leg, veg, sal].filter((x): x is ItemRefeicao => !!x);
      const cr = Math.max(0, Cm - soma(extra).c);
      if (P.usaBatata && ck !== 'batata') {
        it.push(mkF(ck, Math.max(50, r10(((cr * 0.65) / F[ck]!.c) * 100))));
        it.push(mkF('batata', Math.max(50, r10(((cr * 0.35) / F.batata!.c) * 100))));
      } else it.push(mkF(ck, Math.max(60, r10((cr / F[ck]!.c) * 100))));
      if (leg) it.push(leg);
      const pAte = soma([...it, veg, sal]).p;
      const pg = ((Pm - pAte) / F[pk]!.p) * 100;
      it.push(pk === 'ovo' ? mkF('ovo', Math.max(2, Math.round(pg / 50)) * 50) : mkF(pk, Math.max(60, r10(pg))));
      if (veg) it.push(veg);
      if (sal) it.push(sal);
      const oil = Math.round(Math.max(0, Math.min(13, Gm - soma(it).g)) / 4) * 4;
      if (oil >= 4 && P.azeite) it.push(mkF('azeite', oil));
    } else if (tp === 'c') {
      const un = Math.max(1, Math.min(3, Math.round((Cm * 0.5) / 29.3)));
      it.push(P.pao === 'cuscuz' ? mkF('cuscuz', un * 100) : mkF(P.pao, un * 50));
      it.push(fruta());
      if (P.leiteK && !P.bari) it.push(mkF(P.leiteK, 200, '1 copo (200 ml)'));
      const pf = Pm - soma(it).p;
      if (P.okOvo) it.push(mkF('ovo', Math.max(1, Math.min(3, Math.round(pf / 6.65))) * 50));
      else if (P.iogK) it.push(mkF(P.iogK, 170));
      else if (P.tofu) it.push(mkF('tofu', Math.max(80, r10((pf / F.tofu!.p) * 100))));
      const cf = Cm - soma(it).c;
      if (cf > 12 && P.aveia) {
        const g = Math.min(60, r10((cf / F.aveia!.c) * 100));
        if (g >= 10) it.push(mkF('aveia', g));
      }
    } else {
      if (P.iogK) it.push(mkF(P.iogK, 170));
      else if (P.leiteK) it.push(mkF(P.leiteK, 200, '1 copo (200 ml)'));
      it.push(fruta());
      const cf = Cm - soma(it).c;
      if (cf > 8 && P.aveia) {
        const g = Math.min(60, r10((cf / F.aveia!.c) * 100));
        if (g >= 10) it.push(mkF('aveia', g));
      }
      const pf = Pm - soma(it).p;
      if (pf > 8 && P.okOvo) {
        const ov = Math.min(2, Math.round(pf / 6.65));
        if (ov) it.push(mkF('ovo', ov * 50));
      } else if (pf > 8 && !P.okOvo && !bloqueado('castanha')) it.push(mkF('castanha', 8));
    }
    const bk = bebidaPara(F, R, c, tp, i);
    if (bk) it.push(mkF(bk, bk === 'cafe' ? 100 : 200, bk === 'cafe' ? '1 xícara (100 ml)' : '1 copo (200 ml)'));
    return { nome, hora: fmtH(h0 + step * i), itens: it, _a: tp === 'a' };
  });
  balancear(F, refeicoes, m);
  refeicoes.forEach((r) => delete r._a);
  const p = R.perfil;
  const notas: string[] = [];
  if (p.bari) notas.push('Coma a proteína primeiro, mastigue bem e beba líquidos fora das refeições (cerca de 30 minutos antes ou depois).');
  if (p.glp1) notas.push('Refeições menores e mais frequentes. Coma devagar e pare ao sentir saciedade; priorize a proteína do prato.');
  if (p.dm2) notas.push('Distribua os carboidratos entre as refeições e sempre junto com proteína e fibras.');
  if (p.has) notas.push('Tempere com ervas, alho e limão e use pouco sal; evite enlatados, embutidos e temperos prontos.');
  return { refeicoes, origem: 'auto', criado: hoje, pesoBase: m.peso, nota: notas.join(' ') };
}

/** Ajuste fino: leva os totais do dia para perto das metas mexendo nas porções das refeições principais. */
export function balancear(F: Catalogo, refs: Refeicao[], m: Pick<Metas, 'prot' | 'carb' | 'gord'>): void {
  const main = refs.filter((r) => r._a);
  if (!main.length) return;
  const all = () => soma(refs.flatMap((r) => r.itens));
  for (let pass = 0; pass < 3; pass++) {
    let d = (m.prot - all().p) / main.length;
    for (const r of main) {
      const i = r.itens.findIndex((x) => !!x.f && F[x.f] && F[x.f]!.t === 'p' && x.f !== 'ovo');
      if (i < 0) continue;
      const x = r.itens[i]!;
      r.itens[i] = mk(F, x.f!, Math.max(60, r10(x.qtd + (d / F[x.f!]!.p) * 100)));
    }
    d = (m.carb - all().c) / main.length;
    for (const r of main) {
      const i = r.itens.findIndex((x) => !!x.f && F[x.f] && F[x.f]!.t === 'c');
      if (i < 0) continue;
      const x = r.itens[i]!;
      r.itens[i] = mk(F, x.f!, Math.max(50, r10(x.qtd + (d / F[x.f!]!.c) * 100)));
    }
    d = (m.gord - all().g) / main.length;
    for (const r of main) {
      const i = r.itens.findIndex((x) => x.f === 'azeite');
      const cur = i >= 0 ? r.itens[i]!.qtd : 0;
      const nv = Math.round(Math.max(0, Math.min(16, cur + d)) / 4) * 4;
      if (i >= 0) {
        if (nv >= 4) r.itens[i] = mk(F, 'azeite', nv);
        else r.itens.splice(i, 1);
      } else if (nv >= 4) r.itens.push(mk(F, 'azeite', nv));
    }
  }
}
