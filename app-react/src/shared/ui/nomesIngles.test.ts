/** Todo nome de exercício e de alimento tem tradução quando o idioma é inglês e continua igual em português. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALIMENTOS } from '../../domain/alimentos/base';
import { EX } from '../../domain/treino/dados/biblioteca';

interface Nucleo { lang: string; t(s: string): string }
/** nomes que são iguais nos dois idiomas */
const IGUAIS = new Set(['Dead bug', 'Burpee', 'Cuban press', 'Tate press', 'JM press', 'Dragon flag', 'Sprawl', 'Banana', 'Kiwi', 'Jabuticaba']);

describe.each([
  ['exercícios', 'treino/index.html', 'public-treino', Object.values(EX).map((x) => x.n)],
  ['alimentos', 'index.html', 'public', Object.values(ALIMENTOS).map((a) => a.n)],
] as const)('nomes em inglês: %s', (_, html, pasta, nomes) => {
  localStorage.setItem('idioma', 'en');
  const arquivos = [...readFileSync(resolve(html), 'utf8').matchAll(/'\.\/i18n\/([^?']+)/g)].map((m) => m[1]!);
  for (const f of ['core.js', ...arquivos]) new Function(readFileSync(resolve(pasta, 'i18n', f), 'utf8'))();
  const I = (window as unknown as { I18N: Nucleo }).I18N;

  it('todos têm tradução', () => {
    I.lang = 'en';
    expect(nomes.filter((n) => I.t(n) === n && !IGUAIS.has(n))).toEqual([]);
  });
  it('em português nada muda', () => {
    I.lang = 'pt-BR';
    expect(nomes.filter((n) => I.t(n) !== n)).toEqual([]);
  });
});
