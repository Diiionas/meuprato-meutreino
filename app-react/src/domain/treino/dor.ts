/**
 * Dores e lesões: que padrões, exercícios e marcas saem do treino (exclDe, exclDor, dorBloqueia... do original).
 */
import { COMPAT } from './compat';
import { HERNIA_X, IMPACTO, J_OK, REG } from './dados/regras';
import type { CtxTreino, Dor, Exercicio } from './tipos';

export interface Exclusao {
  pd: Set<string>;
  id: Set<string>;
  tag: string;
  ok: Set<string>;
}

/** cirurgia no joelho há menos de 6 meses */
export const cirRecente = (d: Dor): boolean => d.reg === 'joelho' && !!d.cir && d.cir !== 'nao' && d.cirTempo === '6m';

/** dor lombar que desce para o glúteo ou a perna: sem corrida nem saltos até ser avaliada (31/12/2026) */
export const lombarDesce = (d: Dor): boolean => !COMPAT.original && d.reg === 'lombar' && /Desce/.test(d.ponto || '');

/** movimentos evitados automaticamente pela condição (hérnia de disco, dor que desce para a perna, cirurgia no joelho) */
export function provAuto(d: Dor): string[] {
  const a: string[] = [];
  if (d.reg === 'lombar' && d.cond === 'hernia') a.push('carga', 'inclinar', 'dobrar');
  if (lombarDesce(d)) a.push('impacto');
  if (d.reg === 'joelho' && d.cir && d.cir !== 'nao') {
    if (d.cirTempo === '6m') a.push('agachar', 'escada', 'impacto');
    else if (d.cirTempo === '12m') a.push('impacto');
  }
  return a;
}

/** movimentos evitados = os marcados (menos os que já voltaram na volta gradual) + os automáticos da condição */
export function provEf(d: Dor): string[] {
  const v = new Set(d.volta || []);
  return [...new Set([...(d.provoca || []).filter((k) => !v.has(k)), ...provAuto(d)])];
}

/* joelho que dói ao agachar, sem dor forte: saem agachamentos livres e avanços; ficam máquinas com costas apoiadas e amplitude controlada.
   hérnia: também saem os exercícios com barra ou apoio nos ombros (carga em cima da coluna) */
export function exclDe(d: Dor): Exclusao {
  const R = REG[d.reg], o: Exclusao = { pd: new Set(), id: new Set(), tag: '', ok: new Set() };
  if (!R) return o;
  const total = d.carga === 'sempre' || (d.int ?? 0) >= 7, au = provAuto(d), prov = provEf(d);
  for (const [k, , r] of R.mov) {
    if (!prov.includes(k)) continue;
    if (d.reg === 'joelho' && k === 'agachar' && !au.includes(k) && !total) {
      o.pd.add('ag'); o.pd.add('un'); (r.id || []).forEach((i) => o.id.add(i)); J_OK.forEach((i) => o.ok.add(i));
      continue;
    }
    if (!au.includes(k) && !total && d.carga === 'carga' && !r.tag && (r.pd || []).some((p) => ['eh', 'ph', 'pv', 'ag', 'qd', 'un'].includes(p))) {
      (r.id || []).forEach((i) => o.id.add(i));
      continue;
    }
    (r.pd || []).forEach((p) => o.pd.add(p)); (r.id || []).forEach((i) => o.id.add(i));
    if (r.tag) o.tag += r.tag;
    if (k === 'impacto') IMPACTO.forEach((i) => o.id.add(i));
  }
  if (d.reg === 'lombar' && d.cond === 'hernia') { o.tag += 'L'; HERNIA_X.forEach((i) => o.id.add(i)); }
  if (cirRecente(d)) o.tag += 'J';
  return o;
}

/** sinais de alerta: procurar avaliação antes de treinar a região */
export const dorAlerta = (d: Dor): boolean => (d.alertas || []).length > 0 || (d.int ?? 0) >= 8 || /Desce/.test(d.ponto || '') || cirRecente(d);

export const dores = (c: CtxTreino): Dor[] => (c.cfg.dores || []).filter((d) => REG[d.reg]);
export const letrasDor = (c: CtxTreino): string => [...new Set(dores(c).map((d) => REG[d.reg]!.letra).filter(Boolean))].join('');

// mesma memória do original (EXCLD/EXCLK): recalcula só quando a lista de dores muda
let EXCLD: Exclusao | null = null, EXCLK = '';
export function exclDor(c: CtxTreino): Exclusao {
  const k = COMPAT.original + JSON.stringify(c.cfg.dores || []);
  if (k === EXCLK && EXCLD) return EXCLD;
  const o: Exclusao = { pd: new Set(), id: new Set(), tag: '', ok: new Set() };
  for (const d of dores(c)) {
    const e = exclDe(d);
    e.pd.forEach((p) => o.pd.add(p)); e.id.forEach((i) => o.id.add(i)); e.ok.forEach((i) => o.ok.add(i)); o.tag += e.tag;
  }
  EXCLD = o; EXCLK = k;
  return o;
}

export function dorBloqueia(c: CtxTreino, ex: Exercicio): boolean {
  const o = exclDor(c);
  if (o.ok.has(ex.id) && !o.id.has(ex.id) && ![...o.tag].some((t) => ex.lim.includes(t))) return false;
  return o.pd.has(ex.pd) || o.id.has(ex.id) || [...o.tag].some((t) => ex.lim.includes(t));
}
