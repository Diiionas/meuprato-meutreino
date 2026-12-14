// @vitest-environment node
/**
 * MeuTreino: os estilos em src/styles/treino são exatamente o CSS original (docs/treino/index.html), na mesma ordem.
 * As únicas regras novas ficam nos blocos "Antes em atributos style".
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = join(__dirname, '..');
const ORIGINAL = join(__dirname, '../../../../../docs/treino/index-antigo.html');
const semEspaco = (s: string) => s.replace(/\s/g, '');
const tiraNovos = (s: string) => s.replace(/\/\* Antes em atributos style[\s\S]*$/, '');
const importados = () => [...readFileSync(join(RAIZ, 'index.css'), 'utf8').matchAll(/@import '\.\/([^']+)';/g)].map((m) => m[1]!);
function todos(dir: string, pre = ''): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (f === '__tests__') return [];
    return statSync(p).isDirectory() ? todos(p, pre + f + '/') : f.endsWith('.css') && f !== 'index.css' ? [pre + f] : [];
  });
}

describe('estilos do MeuTreino', () => {
  it('todo arquivo de estilo está importado', () => {
    expect(new Set(importados())).toEqual(new Set(todos(RAIZ)));
  });
  it('o CSS principal e o de reserva são os originais, na mesma ordem', () => {
    const html = readFileSync(ORIGINAL, 'utf8');
    const a = html.indexOf('<style>');
    const principal = html.slice(a + 7, html.indexOf('</style>', a));
    const r = html.match(/<style id="ld-reserva">([\s\S]*?)<\/style>/)![1]!;
    const L = importados();
    const fim = L.indexOf('themes/modelo-a.css');
    const montado = L.slice(0, fim + 1).map((f) => tiraNovos(readFileSync(join(RAIZ, f), 'utf8'))).join('');
    expect(semEspaco(montado)).toBe(semEspaco(principal));
    expect(semEspaco(tiraNovos(readFileSync(join(RAIZ, 'global/carregamento.css'), 'utf8')))).toBe(semEspaco(r));
  });
});
