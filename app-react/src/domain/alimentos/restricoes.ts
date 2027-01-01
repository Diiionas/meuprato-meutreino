import { PERFIS, type Cadastro, type ChavePerfil } from '../cadastro/questoes';
import { COMPAT } from '../treino/compat';
import { norm } from './normalizar';
import type { Catalogo } from './tipos';

export type PerfilAlimentar = Record<ChavePerfil, boolean>;

/** Perfil alimentar e situações de saúde marcados no cadastro. */
export function perf(cad: Cadastro): PerfilAlimentar {
  const s = String(cad.perfis || '');
  const r = cad.restricoes || '';
  const o = {} as PerfilAlimentar;
  for (const [k, l] of PERFIS) o[k] = s.includes(l);
  if (r === 'Vegetariano') o.veg = true;
  if (r === 'Sem lactose') o.lac = true;
  if (r === 'Sem glúten') o.cel = true;
  if (o.vegano) o.veg = true;
  return o;
}

/** Singular de cada palavra já normalizada ("camaroes" → "camarao"), para o plural que a pessoa escreve achar o alimento. */
export const singular = (t: string): string => t.replace(/-/g, ' ').split(' ').map((w) => (w.length < 4 ? w : w.replace(/(oes|aes)$/, 'ao').replace(/ns$/, 'm').replace(/([aeo])is$/, '$1l').replace(/s$/, ''))).join(' ');
const VAZIO = /^(nenhum|nenhuma|nada|nao|sem|-)$/;

/** Palavras de alimentos que a pessoa não come ou é alérgica. */
export function evitados(cad: Cadastro): string[] {
  return ((cad.naoGosta || '') + ',' + (cad.alergias || ''))
    .split(COMPAT.original ? /[,;/]|\be\b/ : /[,;/\n]|\be\b/)
    .map((t) => norm(t))
    .filter((t) => t.length >= 3 && !/^(nenhum|nenhuma|nada|nao|sem)$/.test(t));
}

/* Alérgenos: cada um bloqueia todos os alimentos que o contêm, mesmo sem a palavra no nome. */
const LEITE_K = ['leite', 'leitesl', 'iogurte', 'queijo', 'cottage', 'minas', 'ricota', 'iogdesn', 'ioglac', 'desnatado', 'omelete', 'prato', 'parmesao', 'meiacura', 'requeijao', 'leitepo', 'leitecabra', 'paoqueijo', 'manteiga', 'chocolate', 'docedeleite', 'condensado'];

export interface Alergeno {
  id: string;
  rotulo: string;
  alimentos: readonly string[];
  padrao: RegExp;
}

/* 1º/1/2027: outros nomes do mesmo alérgeno, como aparecem no rótulo ou como a pessoa costuma escrever. */
const TAMBEM: Readonly<Record<string, RegExp>> = {
  leite: /(casein|whey|lactoalbumina|lactoglobulina)/,
  ovo: /(\balbumina|\bgemas?\b|\bclaras?\b|maionese)/,
  gluten: /(cevada|malte|centeio|semolina)/,
  soja: /(edamame|\bmisso\b|shoyu|\btofu\b)/,
  castanhas: /\bnoze?\b/,
  mar: /(lagost|mexilh|\bostra|vieira)/,
  gergelim: /(tahin|sesamo)/,
};
/** o texto escrito fala deste alérgeno? (vale plural e outros nomes) */
export function falaDe(a: Alergeno, texto: string): boolean {
  const t = norm(texto);
  if (a.padrao.test(t)) return true;
  if (COMPAT.original) return false;
  const s = singular(t);
  return a.padrao.test(s) || !!TAMBEM[a.id]?.test(t) || !!TAMBEM[a.id]?.test(s);
}

export const ALERG: readonly Alergeno[] = [
  { id: 'leite', rotulo: 'Leite e derivados', alimentos: LEITE_K, padrao: /(leite|lacteo|laticinio|aplv|derivados do leite)/ },
  { id: 'lactose', rotulo: 'Lactose (intolerância)', alimentos: LEITE_K.filter((k) => !['leitesl', 'ioglac', 'parmesao'].includes(k)), padrao: /lactose/ },
  { id: 'ovo', rotulo: 'Ovo', alimentos: ['ovo', 'clara', 'codorna', 'ovofrito', 'omelete', 'paoqueijo'], padrao: /\bovos?\b/ },
  { id: 'gluten', rotulo: 'Glúten e trigo', alimentos: ['macarrao', 'pao', 'aveia', 'painteg', 'macint', 'quibe', 'torrada', 'cracker'], padrao: /(gluten|trigo|celiac)/ },
  { id: 'amendoim', rotulo: 'Amendoim', alimentos: ['amendoim', 'pastaamend'], padrao: /amendoim/ },
  { id: 'castanhas', rotulo: 'Castanhas e nozes', alimentos: ['castanha', 'caju', 'nozes'], padrao: /(castanha|nozes|\bnoz\b|amendoa|oleaginosa|caju|avela|macadamia|pistache)/ },
  { id: 'soja', rotulo: 'Soja', alimentos: ['pts', 'tofu', 'bebsoja', 'soja', 'farsoja'], padrao: /soja/ },
  { id: 'peixe', rotulo: 'Peixe', alimentos: ['tilapia', 'atum', 'sardinha', 'salmao', 'merluza', 'abadejo', 'pescada', 'corvina', 'pintado', 'cacao', 'sardassada', 'atumfresco', 'atumoleo', 'sardoleo', 'bacalhau'], padrao: /peix/ },
  { id: 'mar', rotulo: 'Frutos do mar', alimentos: ['camarao', 'caranguejo'], padrao: /(frutos do mar|camarao|crustace|marisco|caranguejo|siri|lula|polvo)/ },
  { id: 'gergelim', rotulo: 'Gergelim', alimentos: ['gergelim'], padrao: /gergelim/ },
];

export const alergAtivas = (cad: Cadastro): Alergeno[] => {
  return ALERG.filter((a) => falaDe(a, cad.alergias || ''));
};

/** Separa as alergias escritas: vírgula, barra, linha ou "e". Os rótulos dos botões ("Leite e derivados") ficam inteiros. */
export const separarAlergias = (t: string | undefined): string[] =>
  String(t || '')
    .split(/[,;/\n]/)
    .flatMap((x) => (ALERG.some((a) => norm(a.rotulo) === norm(x)) ? [x] : x.split(/\s+e\s+/i)))
    .map((x) => x.trim())
    .filter((x) => x && !VAZIO.test(norm(x)));

/** Alergias escritas que não batem com nenhum alérgeno nem alimento: o app não consegue tirar do plano e precisa avisar. */
export function alergNaoReconhecidas(cad: Cadastro, F: Catalogo): string[] {
  const nomes = Object.values(F).map((f) => singular(norm(f.n + ' ' + (f.w || ''))));
  return separarAlergias(cad.alergias).filter((t) => !/^(nenhum|nao|sem|nada)/.test(norm(t)) && !ALERG.some((a) => falaDe(a, t)) && !nomes.some((n) => n.includes(singular(norm(t)))));
}

/* 1º/1/2027: produtos prontos que costumam levar o alérgeno na receita (proteína ou óleo de soja, farinha de trigo). Na dúvida, não sugerir. */
const COSTUMA_TER: Readonly<Record<string, readonly string[]>> = {
  soja: ['oleo', 'hamburguer', 'linguicafr', 'presunto', 'atumoleo', 'sardoleo', 'chocolate'],
  gluten: ['hamburguer', 'linguicafr'],
};
const costumaTer = (id: string): readonly string[] => (!COMPAT.original && COSTUMA_TER[id]) || [];
export const alergBloq = (cad: Cadastro): Set<string> => new Set(alergAtivas(cad).flatMap((a) => [...a.alimentos, ...costumaTer(a.id)]));

/** Liga/desliga uma alergia dos botões sem perder o que a pessoa escreveu à mão. Retorna o novo texto. */
export function alternarAlergia(alergias: string | undefined, id: string): string {
  const a = ALERG.find((x) => x.id === id);
  if (!a) return alergias ?? '';
  const on = alergAtivas({ alergias }).some((x) => x.id === id);
  if (!COMPAT.original) {
    // um trecho pode falar de dois alérgenos ("leite ovo"): ao tirar um, o outro continua
    const P = separarAlergias(alergias);
    const N = on ? P.flatMap((x) => (falaDe(a, x) ? ALERG.filter((o) => o !== a && falaDe(o, x)).map((o) => o.rotulo) : [x])) : [...P, a.rotulo];
    return [...new Set(N)].join(', ') || 'Nenhuma';
  }
  let L = (alergias || '')
    .split(/[,;]/)
    .map((x) => x.trim())
    .filter((x) => x && !/^(nenhum|nenhuma|nada|n[aã]o)$/i.test(x));
  if (on) L = L.filter((x) => !a.padrao.test(norm(x)));
  else L.push(a.rotulo);
  return L.join(', ') || 'Nenhuma';
}

/**
 * Regras de restrição de um cadastro: diz se um alimento fica fora do plano
 * (alergia, vegetariano/vegano, lactose, glúten, sódio ou "não como").
 */
export interface Restricoes {
  perfil: PerfilAlimentar;
  bloqueado(k: string): boolean;
}

export function criarRestricoes(cad: Cadastro, F: Catalogo): Restricoes {
  const p = perf(cad);
  const alg = alergBloq(cad);
  const ev = evitados(cad);
  return {
    perfil: p,
    bloqueado(k) {
      const f = F[k];
      if (!f) return true;
      const x = f.x || '';
      if (alg.has(k)) return true;
      if (p.veg && x.includes('m')) return true;
      if (p.vegano && /[oa]/.test(x)) return true;
      if (p.lac && x.includes('L')) return true;
      if (p.cel && (x.includes('G') || costumaTer('gluten').includes(k))) return true;
      if (p.has && x.includes('S')) return true;
      const nm = norm(f.n + ' ' + (f.w || ''));
      if (ev.some((t) => nm.includes(t))) return true;
      if (COMPAT.original) return false;
      const ns = singular(nm);
      return ev.some((t) => ns.includes(singular(t)));
    },
  };
}
