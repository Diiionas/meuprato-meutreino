/** Gera src/shared/ui/icones-lucide.ts a partir do original (ícones Lucide, licença ISC, e mapa emoji → ícone). */
import { readFileSync, writeFileSync } from 'node:fs';
const s = readFileSync('../docs/prato/index.html', 'utf8');
const i = s.indexOf('/* <icones> */');
const c = s.slice(i, s.indexOf('</script>', i));
const pega = (nome) => {
  let a = c.indexOf('const ' + nome + '=');
  if (a < 0) a = c.indexOf(',' + nome + '=');
  if (a < 0) throw new Error('não achei ' + nome);
  const ini = c.indexOf('{', a);
  let d = 0, j = ini;
  for (; j < c.length; j++) { if (c[j] === '{') d++; else if (c[j] === '}' && --d === 0) break; }
  return Function('return ' + c.slice(ini, j + 1))();
};
const LUC = pega('LUC'), EMO_I = pega('EMO_I');
writeFileSync('src/shared/ui/icones-lucide.ts',
`/* Gerado por tools/extrair-icones.mjs a partir do original. Ícones: Lucide (licença ISC). Não edite à mão. */
export const LUC: Readonly<Record<string, string>> = ${JSON.stringify(LUC)};
/** Emoji usado no texto → ícone de traço que aparece no lugar (igual em qualquer celular). */
export const EMO_I: Readonly<Record<string, string>> = ${JSON.stringify(EMO_I)};
`);
console.log(Object.keys(LUC).length, Object.keys(EMO_I).length);
