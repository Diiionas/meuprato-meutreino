import { ALIMENTOS } from './base';
import type { Alimento, Catalogo, ProdutoUsuario } from './tipos';

/**
 * Catálogo = base fixa + produtos do usuário (código de barras).
 * Como no original, um produto registrado continua disponível durante a sessão,
 * mesmo que o plano mude depois.
 */
export function catalogoComProdutos(base: Catalogo, prod: Record<string, ProdutoUsuario> | undefined): Catalogo {
  if (!prod) return base;
  let novo: Record<string, Alimento> | null = null;
  for (const [k, d] of Object.entries(prod)) {
    if (d && d.n && !base[k]) {
      novo ??= { ...base };
      novo[k] = { n: d.n, k: +d.k || 0, p: +d.p || 0, c: +d.c || 0, g: +d.g || 0, t: 'u', w: String(d.m || '') };
    }
  }
  return novo ?? base;
}

export const CATALOGO_BASE: Catalogo = ALIMENTOS;
