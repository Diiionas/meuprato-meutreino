/**
 * Unidade de peso escolhida no Perfil. Os dados ficam sempre em kg; lb só na tela e na digitação.
 * A escolha é compartilhada com o MeuTreino (users/{uid}.unid e localStorage "unid_peso").
 */
import { num } from './format';
export type UnidadePeso = 'kg' | 'lb';
export const LB = 2.2046226218;

/** Resolve a unidade: a da conta, senão a guardada no aparelho, senão kg. */
export function resolverUnidade(daConta: string | null | undefined): UnidadePeso {
  let u: string | null | undefined = daConta;
  if (!u) {
    try {
      u = localStorage.getItem('unid_peso');
    } catch {
      u = null;
    }
  }
  return u === 'lb' ? 'lb' : 'kg';
}

export const paraTela = (kg: number, u: UnidadePeso): number => (u === 'lb' ? Number(kg) * LB : Number(kg));

/** Valor digitado na unidade da tela → kg (2 casas, como no original). */
export const paraKg = (v: number | null, u: UnidadePeso): number | null =>
  v == null ? null : u === 'lb' ? Math.round((v / LB) * 100) / 100 : v;

/** Valor guardado (kg) como aparece no campo de texto na unidade da tela (pesoIn no original). */
export function pesoIn(v: unknown, u: UnidadePeso): string {
  if (v == null || v === '') return '';
  const x = num(v);
  return x == null ? String(v) : u === 'lb' ? String(Math.round(x * LB * 10) / 10).replace('.', ',') : String(v);
}

/** Valor digitado na unidade da tela → kg com 2 casas (dcv no original). */
export const dcv = (n: number | null, u: UnidadePeso): number | null => (n == null ? null : u === 'lb' ? Math.round((n / LB) * 100) / 100 : n);
