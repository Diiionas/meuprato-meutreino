// @vitest-environment node
/**
 * Garante que os estilos reorganizados em src/styles são exatamente o CSS original, na mesma ordem
 * (a cascata depende da ordem). As únicas regras novas ficam nos blocos "Antes em atributos style".
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const RAIZ = join(__dirname, '..');
const ORIGINAL = join(__dirname, '../../../../docs/prato/index-antigo.html');
const semEspaco = (s: string) => s.replace(/\s/g, '');
const tiraNovos = (s: string) => s.replace(/\/\* Antes em atributos style[\s\S]*$/, '');

const importados = () =>
  [...readFileSync(join(RAIZ, 'index.css'), 'utf8').matchAll(/@import '\.\/([^']+)';/g)].map((m) => m[1]!);

function todos(dir: string, pre = ''): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (f === '__tests__' || f === 'treino') return [];
    return statSync(p).isDirectory() ? todos(p, pre + f + '/') : f.endsWith('.css') && f !== 'index.css' ? [pre + f] : [];
  });
}

describe('estilos', () => {
  it('todo arquivo de estilo está importado', () => {
    expect(new Set(importados())).toEqual(new Set(todos(RAIZ)));
  });

  it('o CSS principal é o original, na mesma ordem', () => {
    const html = readFileSync(ORIGINAL, 'utf8');
    const a = html.indexOf('<style>', 17000);
    const original = html.slice(a + 7, html.indexOf('</style>', a));
    const L = importados();
    const fim = L.indexOf('themes/modelo-a.css');
    const montado = L.slice(0, fim + 1).map((f) => tiraNovos(readFileSync(join(RAIZ, f), 'utf8'))).join('');
    expect(semEspaco(montado)).toBe(semEspaco(original));
  });
});
