/** Gera os dados estáticos (base de alimentos) a partir do app original, sem cópia manual. */
import { carregarOriginal } from './oraculo.mjs';
import { writeFileSync } from 'node:fs';
const w = carregarOriginal();
const F = JSON.parse(JSON.stringify(w.__O.F));
const linhas = Object.entries(F).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
writeFileSync(
  'src/domain/alimentos/base.ts',
  `/* Gerado por tools/extrair-dados.mjs a partir do app original (TACO 4ª ed. e USDA; valores por 100 g ou 100 ml). Não edite à mão. */
import type { Alimento } from './tipos';

export const ALIMENTOS: Readonly<Record<string, Alimento>> = {
${linhas.join('\n')}
};
`,
);
const campos = {};
for (const v of Object.values(F)) for (const [c, x] of Object.entries(v)) (campos[c] ??= new Set()).add(typeof x);
console.log(Object.keys(F).length, Object.fromEntries(Object.entries(campos).map(([c, s]) => [c, [...s]])));
process.exit(0);
