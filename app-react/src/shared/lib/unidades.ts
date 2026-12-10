/**
 * Unidade de peso escolhida no Perfil. Os dados ficam sempre em kg; lb só na tela e na digitação.
 * A escolha é compartilhada com o MeuTreino (users/{uid}.unid e localStorage "unid_peso").
 */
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
