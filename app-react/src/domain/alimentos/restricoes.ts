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

/** Palavras de alimentos que a pessoa não come ou é alérgica. */
export function evitados(cad: Cadastro): string[] {
  return ((cad.naoGosta || '') + ',' + (cad.alergias || ''))
    .split(/[,;/]|\be\b/)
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
  const t = norm(cad.alergias || '');
  return ALERG.filter((a) => a.padrao.test(t));
};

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
      return ev.some((t) => nm.includes(t));
    },
  };
}
