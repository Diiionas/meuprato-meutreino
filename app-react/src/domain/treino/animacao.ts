/**
 * Animações próprias do MeuTreino: um boneco articulado desenhado em SVG e animado por SMIL (anEsq, anIK, anAplicaIK,
 * anFixa, anSeg, anMusc, anProp, anCena, anQuadros e anSvg do original). Gera exatamente o mesmo SVG do original
 * (texto), que a tela insere no cartão do exercício. Padrão visual: quadro 300x200, chão na altura 180, vista lateral
 * olhando para a direita (frontal quando o movimento acontece de lado), músculo trabalhado em vermelho.
 */
import { esc } from '../../shared/lib/format';

export type Pt = [number, number];
/** pose: ângulos (graus) e posição do quadril; 0 = para a direita, 90 = para cima */
export type Pose = Record<string, number>;
type Juntas = Record<string, Pt>;
export interface RegraIK { m?: string; lado?: string; alvo: Pt; dob?: number }
export interface QuadroChave { q: Pose; d?: number; p?: number; lab?: string; fix?: [string, number, number]; ik?: RegraIK[] }
export interface Destaque { s: string; o?: string; k?: number; inv?: boolean }
export interface Equipamento { t: string; em?: string; a?: number; de?: Pt; ate?: string; atras?: boolean }
export interface Cena { t: string; [k: string]: unknown }
export interface DefAnimacao {
  v?: string;
  base?: Pose;
  k: QuadroChave[];
  fixo?: [string, number, number];
  ik?: RegraIK[];
  m?: Destaque[];
  pr?: Equipamento[];
  c?: Cena[];
  esc?: number;
  atras?: unknown[];
}

const AN_L = { tor: 50, pes: 7, cab: 10, ua: 29, fa: 27, th: 42, sh: 40, ft: 12, omb: 14, qua: 9 };
const AN_BASE: Pose = { x: 150, y: 98, t: 90, h: 0, ua: -93, fa: -93, ua2: -87, fa2: -87, th: -90, sh: -90, ft: 0, th2: -90, sh2: -90, ft2: 0 };
const anR = (a: number) => a * Math.PI / 180;
const anPt = (p: Pt, l: number, a: number): Pt => [p[0] + l * Math.cos(anR(a)), p[1] - l * Math.sin(anR(a))];
const anF = (n: number) => Math.round(n * 10) / 10;

function anEsq(p: Pose, vista: string): Juntas {
  const L = { ...AN_L, tor: AN_L.tor * (p.kt ?? 1), ua: AN_L.ua * (p.ka ?? 1), fa: AN_L.fa * (p.ka ?? 1) * (p.kf ?? 1), th: AN_L.th * (p.kl ?? 1), sh: AN_L.sh * (p.kl ?? 1) },
    H: Pt = [p.x!, p.y!], S = anPt(H, L.tor, p.t!), N = anPt(S, L.pes, p.t! + p.h!), C = anPt(N, L.cab, p.t! + p.h!);
  if (vista === 'frente') {
    const SR = anPt(S, L.omb, p.t! + 90), SL = anPt(S, L.omb, p.t! - 90), HR = anPt(H, L.qua, p.t! + 90), HL = anPt(H, L.qua, p.t! - 90),
      E = anPt(SR, L.ua, p.ua!), W = anPt(E, L.fa, p.fa!), E2 = anPt(SL, L.ua, p.ua2!), W2 = anPt(E2, L.fa, p.fa2!),
      K = anPt(HR, L.th, p.th!), A = anPt(K, L.sh, p.sh!), T = anPt(A, L.ft * 0.6, p.ft!), K2 = anPt(HL, L.th, p.th2!), A2 = anPt(K2, L.sh, p.sh2!), T2 = anPt(A2, L.ft * 0.6, p.ft2!);
    return { H, S, N, C, SR, SL, HR, HL, E, W, E2, W2, K, A, T, K2, A2, T2 };
  }
  const E = anPt(S, L.ua, p.ua!), W = anPt(E, L.fa, p.fa!), E2 = anPt(S, L.ua, p.ua2!), W2 = anPt(E2, L.fa, p.fa2!),
    K = anPt(H, L.th, p.th!), A = anPt(K, L.sh, p.sh!), T = anPt(A, L.ft, p.ft!), K2 = anPt(H, L.th, p.th2!), A2 = anPt(K2, L.sh, p.sh2!), T2 = anPt(A2, L.ft, p.ft2!);
  return { H, S, N, C, E, W, E2, W2, K, A, T, K2, A2, T2 };
}
const anD = (...ps: Pt[]) => 'M' + ps.map((q) => anF(q[0]) + ' ' + anF(q[1])).join('L');

/* cinemática inversa de 2 segmentos: ângulos para a mão (ou o pé) chegar ao alvo; dob escolhe o lado da dobra */
function anIK(o: Pt, alvo: Pt, l1: number, l2: number, dob: number): [number, number] {
  const dx = alvo[0] - o[0], dy = o[1] - alvo[1];
  let d = Math.hypot(dx, dy);
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const b = Math.atan2(dy, dx) * 180 / Math.PI, a1 = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * 180 / Math.PI, u = b + dob * a1, e = anPt(o, l1, u),
    f = Math.atan2(e[1] - alvo[1], alvo[0] - e[0]) * 180 / Math.PI;
  return [u, f];
}
function anAplicaIK(p: Pose, vista: string, ik?: RegraIK[]): Pose {
  if (!ik) return p;
  const q = { ...p };
  for (const r of ik) {
    const j = anEsq(q, vista), bra = r.m !== 'perna', far = r.lado === 'far';
    const o = bra ? (vista === 'frente' ? (far ? j.SL! : j.SR!) : j.S!) : (vista === 'frente' ? (far ? j.HL! : j.HR!) : j.H!),
      L1 = bra ? AN_L.ua * (q.ka ?? 1) : AN_L.th * (q.kl ?? 1), L2 = bra ? AN_L.fa * (q.ka ?? 1) : AN_L.sh * (q.kl ?? 1);
    const [u, f] = anIK(o, r.alvo, L1, L2, r.dob ?? 1);
    if (bra) { q[far ? 'ua2' : 'ua'] = u; q[far ? 'fa2' : 'fa'] = f; } else { q[far ? 'th2' : 'th'] = u; q[far ? 'sh2' : 'sh'] = f; }
  }
  return q;
}
function anFixa(p: Pose, vista: string, fx?: [string, number, number]): Pose {
  if (!fx) return p;
  const j = anEsq({ ...p, x: 0, y: 0 }, vista), q = j[fx[0]]!;
  return { ...p, x: fx[1] - q[0], y: fx[2] - q[1] };
}
/* segmentos para o destaque muscular: [ponto inicial, ponto final, ângulo do segmento] */
function anSeg(j: Juntas, p: Pose, s: string): [Pt, Pt, number] {
  const m: Record<string, [string, string, string]> = { ua: ['S', 'E', 'ua'], fa: ['E', 'W', 'fa'], ua2: ['S', 'E2', 'ua2'], fa2: ['E2', 'W2', 'fa2'], th: ['H', 'K', 'th'], sh: ['K', 'A', 'sh'], th2: ['H', 'K2', 'th2'], sh2: ['K2', 'A2', 'sh2'], tor: ['H', 'S', 't'] };
  if (s === 'torSup') { const M: Pt = [(j.H![0] + j.S![0]) / 2, (j.H![1] + j.S![1]) / 2]; return [M, j.S!, p.t!]; }
  if (s === 'torInf') { const M: Pt = [(j.H![0] + j.S![0]) / 2, (j.H![1] + j.S![1]) / 2]; return [j.H!, M, p.t!]; }
  const q = m[s]!;
  let a = j[q[0]]!;
  const b = j[q[1]]!;
  if (j.SR && (s === 'ua' || s === 'th')) a = s === 'ua' ? j.SR : j.HR!;
  if (j.SL && (s === 'ua2' || s === 'th2')) a = s === 'ua2' ? j.SL : j.HL!;
  return [a, b, p[q[2]]!];
}
function anMusc(j: Juntas, p: Pose, h: Destaque, vista: string): string {
  if (h.s === 'gl') { const c = anPt(j.H!, 7, p.t! + (vista === 'frente' ? 0 : 90) + (h.inv ? 180 : 0)); return anD(anPt(c, 4, p.t!), anPt(c, 4, p.t! + 180)); }
  if (h.s === 'omb' || h.s === 'omb2') { const base = j.SR ? (h.s === 'omb' ? j.SR : j.SL!) : j.S!; return anD(anPt(base, 5, p.t! + 90), anPt(base, 5, p.t! - 90)); }
  if (h.s === 'lat') return anD(anPt(j.SR!, 3, p.t! - 90), anPt(j.HR!, 3, p.t! - 90)) + anD(anPt(j.SL!, 3, p.t! + 90), anPt(j.HL!, 3, p.t! + 90));
  const [a, b, ang] = anSeg(j, p, h.s);
  const off = h.o === 't' ? -1 : h.o === 'c' ? 0 : 1, isT = h.s.startsWith('tor'), dir = isT ? p.t! + (h.o === 't' ? 90 : -90) : ang + 90 * off, k = h.o === 'c' ? 0 : (h.k ?? (isT ? 5 : 3.2));
  const a2 = anPt(a, k, dir), b2 = anPt(b, k, dir);
  const enc = 0.18;
  return anD([a2[0] + (b2[0] - a2[0]) * enc, a2[1] + (b2[1] - a2[1]) * enc], [b2[0] + (a2[0] - b2[0]) * enc, b2[1] + (a2[1] - b2[1]) * enc]);
}
/* equipamentos que acompanham o corpo */
function anProp(pr: Equipamento, j: Juntas, p: Pose): { d: string; c: string; w?: number } | null {
  const q = (pr.em ? j[pr.em] : null) as Pt;
  switch (pr.t) {
    case 'halter': { const a = (p[pr.em === 'W' ? 'fa' : 'fa2'] ?? 0) + 90, c = q, u = anPt(c, 7, a), v = anPt(c, 7, a + 180); return { d: anD(u, v) + anD(anPt(u, 3, a - 90), anPt(u, 3, a + 90)) + anD(anPt(v, 3, a - 90), anPt(v, 3, a + 90)), c: 'an-pe', w: 4 }; }
    case 'kb': { const c = anPt(q, 9, pr.a ?? -90); return { d: `M${anF(c[0] - 7.5)} ${anF(c[1])}a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0`, c: 'an-pf' }; }
    case 'cabo': return { d: anD(pr.de!, q), c: 'an-cb' };
    case 'elastico': return { d: anD(pr.de!, q), c: 'an-el' };
    case 'toalha': return { d: anD(q, pr.ate ? j[pr.ate]! : pr.de!), c: 'an-tw' };
    case 'barraM': { const a = (p.fa ?? 0) + 90; return { d: anD(anPt(q, 22, a), anPt(q, 22, a + 180)), c: 'an-pe', w: 4 }; }
  }
  return null;
}
/* cenário fixo */
function anCena(c?: Cena[]): string {
  /* os valores do cenário são números (ou textos de classe), como no original */
  return (c || []).map((o0) => {
    const o = o0 as Record<string, number> & { t: string; cl?: string; um?: unknown };
    switch (o.t) {
      case 'chao': return `<line x1="-200" y1="${o.y ?? 180}" x2="500" y2="${o.y ?? 180}" class="an-ch"/>`;
      case 'banco': return `<path d="M${o.x} ${o.y}h${o.w}" class="an-bn"/><path d="M${o.x! + 6} ${o.y}V${o.y2 ?? 180}M${o.x! + o.w! - 6} ${o.y}V${o.y2 ?? 180}" class="an-pr"/>`;
      case 'bancoInc': return `<path d="M${o.x1} ${o.y1}L${o.x2} ${o.y2}" class="an-bn"/><path d="M${o.x1! + 4} ${o.y1}V180M${(o.x1! + o.x2!) / 2} ${(o.y1! + o.y2!) / 2}V180" class="an-pr"/>`;
      case 'caixa': return `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${180 - o.y!}" rx="3" class="an-cx"/>`;
      case 'parede': return `<rect x="${o.x}" y="0" width="${o.w ?? 10}" height="180" class="an-cx"/>`;
      case 'barra': return `<line x1="${o.x! - 16}" y1="${o.y}" x2="${o.x! + 16}" y2="${o.y}" class="an-pr"/><circle cx="${o.x}" cy="${o.y}" r="3.5" class="an-pf"/>`;
      case 'poste': return `<rect x="${o.x}" y="${o.y ?? 20}" width="7" height="${180 - (o.y ?? 20)}" rx="2" class="an-cx"/>`;
      case 'polia': return `<rect x="${o.x! - 5}" y="${o.y0 ?? 10}" width="10" height="${180 - (o.y0 ?? 10)}" rx="2" class="an-cx"/><circle cx="${o.x}" cy="${o.y}" r="4.5" class="an-pf"/>`;
      case 'tapete': return `<rect x="${o.x}" y="${(o.y ?? 180) - 3}" width="${o.w}" height="4" rx="2" class="an-tp"/>`;
      case 'cadeira': return `<path d="M${o.x} 140h34M${o.x! + 3} 140V180M${o.x! + 31} 140V180M${o.x! + (o.dir! < 0 ? 31 : 3)} 140V100" class="an-pr"/>`;
      case 'mesa': return `<path d="M${o.x} ${o.y}h${o.w}M${o.x! + 6} ${o.y}V180${o.um ? '' : `M${o.x! + o.w! - 6} ${o.y}V180`}" class="an-pr"/>`;
      case 'porta': return `<rect x="${o.x}" y="20" width="9" height="160" class="an-cx"/><circle cx="${o.x! - 3}" cy="${o.y}" r="3" class="an-pf"/>`;
      case 'ret': return `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="${o.r ?? 3}" class="${o.cl || 'an-cx'}"/>`;
      case 'seta': return `<path d="M${o.x1} ${o.y1}L${o.x2} ${o.y2}" class="an-st" marker-end="url(#anSeta)"/>`;
    }
    return '';
  }).join('');
}
/* linha do tempo: quadros-chave com duração até chegar (d), pausa (p) e etiqueta (lab) */
function anQuadros(K: QuadroChave[], fps: number): { out: Pose[]; labs: string[]; tot: number } {
  const seg: { a: Pose; b: Pose; t0: number; t1: number }[] = [];
  let t = 0;
  K.forEach((k, i) => {
    if (i > 0) { seg.push({ a: K[i - 1]!.q, b: k.q, t0: t, t1: t + k.d! }); t += k.d!; }
    if (k.p) { seg.push({ a: k.q, b: k.q, t0: t, t1: t + k.p }); t += k.p; }
  });
  const tot = t, n = Math.max(12, Math.round(tot * fps)), out: Pose[] = [], labs: string[] = [];
  for (let f = 0; f <= n; f++) {
    const tt = tot * f / n, s = seg.find((x) => tt <= x.t1 + 1e-9) || seg[seg.length - 1]!, u = s.t1 > s.t0 ? (tt - s.t0) / (s.t1 - s.t0) : 0,
      e = (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2, q: Pose = {};
    for (const k in s.a) q[k] = typeof s.a[k] === 'number' ? s.a[k]! + ((s.b[k] ?? s.a[k]!) - s.a[k]!) * e : s.a[k]!;
    out.push(q);
  }
  /* etiquetas: vale a do último quadro-chave já alcançado */
  const marcas: { t: number; lab?: string }[] = [];
  t = 0;
  K.forEach((k, i) => { if (i > 0) t += k.d!; marcas.push({ t: i === 0 ? 0 : t - k.d! * 0.5, lab: k.lab }); if (k.p) t += k.p; });
  for (let f = 0; f <= n; f++) { const tt = tot * f / n; let l = ''; for (const m of marcas) if (m.t <= tt + 1e-9 && m.lab) l = m.lab; labs.push(l); }
  return { out, labs, tot };
}

/** SVG animado de uma definição (texto igual ao do original) */
export function anSvg(def: DefAnimacao, animar = true): string {
  const vista = def.v || 'lado', fps = 12, K: QuadroChave[] = def.k.map((k) => ({ ...k, q: { ...AN_BASE, ...(def.base || {}), ...k.q } }));
  K.forEach((k) => { k.q = anFixa(k.q, vista, k.fix); if (k.ik) k.q = anAplicaIK(k.q, vista, k.ik); });
  const qd = anQuadros(K, fps), labs = qd.labs, tot = qd.tot;
  const out = qd.out.map((p) => anAplicaIK(anFixa(p, vista, def.fixo), vista, def.ik));
  const J = out.map((p) => anEsq(p, vista)), kt = out.map((_, i) => (i / (out.length - 1)).toFixed(4)).join(';');
  const anim = (attr: string, vals: (string | number)[]) => (animar ? `<animate attributeName="${attr}" values="${vals.join(';')}" keyTimes="${kt}" dur="${anF(tot)}s" repeatCount="indefinite" calcMode="linear"/>` : '');
  const path = (fn: (j: Juntas, p: Pose) => string, cls: string, w?: number) => { const v = J.map((j, i) => fn(j, out[i]!)); return `<path d="${v[0]}" class="${cls}"${w ? ` style="stroke-width:${w}"` : ''}>${anim('d', v)}</path>`; };
  const parts: string[] = [];
  /* corpo */
  if (vista === 'frente') {
    parts.push(path((j) => anD(j.HL!, j.K2!, j.A2!, j.T2!), 'an-b'), path((j) => anD(j.HR!, j.K!, j.A!, j.T!), 'an-b'));
    parts.push(path((j) => `M${anF(j.SR![0])} ${anF(j.SR![1])}L${anF(j.SL![0])} ${anF(j.SL![1])}L${anF(j.HL![0])} ${anF(j.HL![1])}L${anF(j.HR![0])} ${anF(j.HR![1])}Z`, 'an-tf'));
    parts.push(path((j) => anD(j.SL!, j.E2!, j.W2!), 'an-b'), path((j) => anD(j.SR!, j.E!, j.W!), 'an-b'));
  } else {
    parts.push(path((j) => anD(j.S!, j.E2!, j.W2!), 'an-f'), path((j) => anD(j.H!, j.K2!, j.A2!, j.T2!), 'an-f'));
    parts.push(path((j) => anD(j.H!, j.S!), 'an-t'));
    parts.push(path((j) => anD(j.H!, j.K!, j.A!, j.T!), 'an-b'), path((j) => anD(j.S!, j.E!, j.W!), 'an-b'));
  }
  const cab = J.map((j) => j.C!);
  parts.push(`<circle cx="${anF(cab[0]![0])}" cy="${anF(cab[0]![1])}" r="${AN_L.cab}" class="an-c">${anim('cx', cab.map((c) => anF(c[0])))}${anim('cy', cab.map((c) => anF(c[1])))}</circle>`);
  /* músculos */
  for (const h of def.m || []) parts.push(path((j, p) => anMusc(j, p, h, vista), 'an-m'));
  /* equipamentos móveis */
  const props = (def.pr || []).map((pr) => { const v = J.map((j, i) => anProp(pr, j, out[i]!)!); return `<path d="${v[0]!.d}" class="${v[0]!.c}"${v[0]!.w ? ` style="stroke-width:${v[0]!.w}"` : ''}>${anim('d', v.map((x) => x.d))}</path>`; });
  const props0 = props.filter((_, i) => def.pr![i]!.atras), props1 = props.filter((_, i) => !def.pr![i]!.atras);
  /* etiquetas */
  const ul = [...new Set(labs.filter(Boolean))];
  const txt = ul.map((l) => { const v = labs.map((x) => (x === l ? 1 : 0)); return `<text x="12" y="22" class="an-lb" opacity="${v[0]}">${esc(l)}${animar ? `<animate attributeName="opacity" values="${v.join(';')}" keyTimes="${kt}" dur="${anF(tot)}s" repeatCount="indefinite" calcMode="discrete"/>` : ''}</text>`; }).join('');
  return `<svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true"><defs><marker id="anSeta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" class="an-sf"/></marker></defs><g${def.esc ? ` transform="translate(${anF(150 * (1 - def.esc))} ${anF(180 * (1 - def.esc))}) scale(${def.esc})"` : ''}>${anCena(def.c)}${props0.join('')}${parts.join('')}${props1.join('')}</g>${txt}</svg>`;
}

/** animação desenhada a partir de quadros de traço (FIG do original: [duração, quadros, svg com «atributo|valores»]) */
export function figSvg(fig: readonly [number, number, string], anim = true): string {
  const [d, n, s] = fig, kt = Array.from({ length: n }, (_, i) => (i / (n - 1)).toFixed(3)).join(';'), ks = Array(n - 1).fill('.45 0 .55 1').join(';');
  return s.replace(/«(\w+)\|([^»]+)»/g, (_m, a, v) => (anim ? `<animate attributeName="${a}" values="${v}" keyTimes="${kt}" calcMode="spline" keySplines="${ks}" dur="${d}s" repeatCount="indefinite"/>` : ''));
}
