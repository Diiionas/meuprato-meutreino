/** Gera a lista de alimentos (chave e nome) usada pela função foto-prato, a partir de src/domain/alimentos/base.ts.
 *  Uso, dentro de app-react/: node tools/gerar-alimentos-foto.mjs   (um teste avisa quando a lista ficar velha) */
import { readFile, writeFile } from 'node:fs/promises';
const fonte = await readFile(new URL('../src/domain/alimentos/base.ts', import.meta.url), 'utf8');
const itens = [...fonte.matchAll(/^ {2}"(\w+)": (\{.*\}),?$/gm)].map(([, k, o]) => [k, JSON.parse(o).n]);
if (itens.length < 50) throw new Error('base.ts mudou de formato');
await writeFile(new URL('../../pronto-para-publicar/meuprato/netlify/lib/alimentos-foto.mjs', import.meta.url),
  '// Gerado por app-react/tools/gerar-alimentos-foto.mjs. Não edite à mão.\nexport const ALIMENTOS_FOTO = {\n' + itens.map(([k, n]) => `  ${JSON.stringify(k)}: ${JSON.stringify(n)},`).join('\n') + '\n};\n');
console.log(itens.length + ' alimentos');
