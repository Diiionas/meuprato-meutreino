/**
 * Questionário do MeuPrato (31/12/2026): uma pergunta por tela, só com o que muda as metas e o plano. Os outros campos do
 * cadastro continuam em Perfil. Aqui ficam as regras puras; a tela está em features/perfil/Questionario.tsx.
 */
import { ALERG, alergAtivas, falaDe, perf, separarAlergias } from '../alimentos/restricoes';
import { norm } from '../alimentos/normalizar';
import { num } from '../../shared/lib/format';
import { FORA, OBJ, PERFIS, type Cadastro, type ChavePerfil } from './questoes';

/** "rotina" é a última de propósito: sem o número de refeições nenhum plano é gerado, então ninguém pula alergias e saúde */
export const PASSOS = ['objetivo', 'voce', 'movimento', 'comida', 'saude', 'rotina'] as const;
export type Passo = (typeof PASSOS)[number];

export const erroVoce = (c: Cadastro, lb = false): string => {
  const i = num(c.idade), p = num(c.peso), a = num(c.altura);
  if (!c.sexo || i == null || p == null || a == null) return 'Preencha todos os campos.';
  if (i < 12 || i > 99) return 'Idade entre 12 e 99 anos.';
  if (p < 30 || p > 300) return lb ? 'Peso entre 66 e 661 lb.' : 'Peso entre 30 e 300 kg.';
  return a < 120 || a > 230 ? 'Altura entre 120 e 230 cm.' : '';
};
/** onde começar: pula o que já foi respondido aqui ou no MeuTreino */
export function primeiroPasso(c: Cadastro): number {
  if (!(OBJ as readonly string[]).includes(c.objetivo || '')) return 0;
  if (erroVoce(c)) return 1;
  return (FORA as readonly string[]).includes(c.fora || '') && num(c.treinos) != null ? 3 : 2;
}

/* ----- alergias, jeito de comer e situações ----- */
const NADA = /^(nenhum|nenhuma|nada|n[aã]o|-)$/i;
export const partes = (t: string | undefined): string[] => String(t || '').split(/[,;]/).map((x) => x.trim()).filter((x) => x && !NADA.test(x));
/** lactose e glúten entram pelo perfil (bloqueiam mais alimentos que a alergia); as outras, pela lista de alergias */
export const ALERGIAS: readonly (readonly [string, string])[] = [['lac', 'Lactose'], ['cel', 'Glúten'], ['leite', 'Leite'], ['ovo', 'Ovo'], ['amendoim', 'Amendoim'], ['castanhas', 'Castanhas'], ['soja', 'Soja'], ['peixe', 'Peixe'], ['mar', 'Frutos do mar'], ['gergelim', 'Gergelim']];
const DUPLA: Record<string, string> = { lactose: 'lac', gluten: 'cel' };
export const NAO_GOSTO = ['Peixe', 'Ovo', 'Leite', 'Queijo', 'Carne', 'Porco', 'Frango', 'Feijão', 'Fígado'] as const;

export function alergiasDe(c: Cadastro): { ids: string[]; outras: string } {
  const p = perf(c), ids = new Set(alergAtivas(c).map((a) => DUPLA[a.id] || a.id));
  if (p.lac) ids.add('lac');
  if (p.cel) ids.add('cel');
  return { ids: [...ids], outras: separarAlergias(c.alergias).filter((t) => !ALERG.some((a) => falaDe(a, t))).join(', ') };
}
export function naoGostaDe(c: Cadastro): { marcados: string[]; outros: string } {
  const L = partes(c.naoGosta), ig = (a: string, b: string) => norm(a) === norm(b);
  return { marcados: NAO_GOSTO.filter((x) => L.some((t) => ig(t, x))), outros: L.filter((t) => !NAO_GOSTO.some((x) => ig(t, x))).join(', ') };
}
export type Jeito = 'tudo' | 'veg' | 'vegano';
export const jeitoDe = (c: Cadastro): Jeito => { const p = perf(c); return p.vegano ? 'vegano' : p.veg ? 'veg' : 'tudo'; };

const rotulo = (k: ChavePerfil): string => PERFIS.find((x) => x[0] === k)![1];
/** liga e desliga perfis sem mexer nos outros */
function comPerfis(c: Cadastro, muda: Partial<Record<ChavePerfil, boolean>>): string {
  const p = perf(c);
  return PERFIS.filter(([k]) => muda[k] ?? (k === 'veg' && p.vegano ? String(c.perfis || '').includes(rotulo('veg')) : p[k])).map((x) => x[1]).join('; ');
}

export interface Comida { jeito: Jeito; alergias: readonly string[]; outras: string; naoGosto: readonly string[]; outros: string }
export function aplicarComida(c: Cadastro, r: Comida): Cadastro {
  const ids = new Set(r.alergias), antes = alergiasDe(c);
  const igual = antes.outras === r.outras.trim() && antes.ids.length === ids.size && antes.ids.every((x) => ids.has(x));
  const alergias = igual ? String(c.alergias || '') : [...ALERG.filter((a) => ids.has(a.id)).map((a) => a.rotulo), ...partes(r.outras)].join(', ');
  return {
    ...c, alergias, naoGosta: [...r.naoGosto, ...partes(r.outros)].join(', '),
    perfis: comPerfis(c, { veg: r.jeito === 'veg', vegano: r.jeito === 'vegano', lac: ids.has('lac'), cel: ids.has('cel') }),
    // o campo antigo virou perfil: já foi lido acima e não pode religar o que a pessoa desmarcou
    ...(c.restricoes ? { restricoes: '' } : {}),
  };
}

export const SITUACOES: readonly (readonly [ChavePerfil, string])[] = [['dm2', 'Diabetes tipo 2'], ['has', 'Pressão alta'], ['gest', 'Gestante ou amamentando'], ['bari', 'Fiz cirurgia bariátrica'], ['glp1', 'Uso Mounjaro, Ozempic ou similar']];
export interface Saude { situacoes: readonly string[]; bariTempo: string; gestFase: string; medicamentos: string | null; condicoes: string | null }
export function aplicarSaude(c: Cadastro, r: Saude): Cadastro | string {
  const on = (k: string) => r.situacoes.includes(k);
  if (on('bari') && !r.bariTempo) return 'Diga há quanto tempo foi a cirurgia.';
  if (on('gest') && !r.gestFase) return 'Escolha a fase da gestação ou da amamentação.';
  return {
    ...c, perfis: comPerfis(c, Object.fromEntries(SITUACOES.map(([k]) => [k, on(k)]))),
    bariTempo: on('bari') ? r.bariTempo : '', gestFase: on('gest') ? r.gestFase : '',
    // marcado sem dizer qual também conta: o aviso de falar com um profissional aparece
    medicamentos: r.medicamentos == null ? '' : r.medicamentos.trim() || 'Sim', condicoes: r.condicoes == null ? '' : r.condicoes.trim() || 'Sim',
  };
}
