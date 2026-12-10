/** Código de barras: busca no Open Food Facts (base aberta, licença ODbL). */
import type { ProdutoUsuario } from '../../domain/alimentos/tipos';

export const codigoValido = (c: string): boolean => /^\d{8,14}$/.test(c);

export type ResultadoCodigo =
  | { tipo: 'ok'; chave: string; produto: ProdutoUsuario & { cod: string }; codigo: string; porcao: number | null }
  | { tipo: 'erro'; texto: string };

export async function buscarProduto(c: string): Promise<ResultadoCodigo> {
  let j: { status?: number; product?: Record<string, unknown> };
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${c}.json?fields=product_name,product_name_pt,brands,nutriments,serving_quantity`);
    if (!r.ok && r.status !== 404) throw new Error('rede');
    j = await r.json();
  } catch {
    return { tipo: 'erro', texto: 'Não consegui buscar agora. Confira a internet e tente de novo.' };
  }
  const P = j && j.status === 1 ? j.product : undefined;
  if (!P) return { tipo: 'erro', texto: 'Produto não encontrado na base aberta. Escolha um alimento parecido na lista abaixo.' };
  const N = (P.nutriments || {}) as Record<string, number | undefined>;
  const kcal = N['energy-kcal_100g'] != null ? +N['energy-kcal_100g']! : N.energy_100g != null ? +N.energy_100g / 4.184 : null;
  const pr = +(N.proteins_100g as number);
  const ca = +(N.carbohydrates_100g as number);
  const go = +(N.fat_100g as number);
  const nome = String(P.product_name_pt || P.product_name || '').trim().slice(0, 60);
  const marca = String(P.brands || '').split(',')[0]!.trim().slice(0, 30);
  if (!nome || kcal == null || !Number.isFinite(kcal) || [pr, ca, go].some((x) => !Number.isFinite(x)) || kcal < 0 || kcal > 950)
    return { tipo: 'erro', texto: 'O produto está na base, mas sem tabela nutricional completa. Escolha um alimento parecido na lista.' };
  const d = { n: nome + (marca ? ' (' + marca + ')' : ''), k: Math.round(kcal), p: +pr.toFixed(1), c: +ca.toFixed(1), g: +go.toFixed(1), m: marca, cod: c };
  const q = +(P.serving_quantity as number);
  return { tipo: 'ok', chave: 'cb' + c, produto: d, codigo: c, porcao: Number.isFinite(q) ? q : null };
}
