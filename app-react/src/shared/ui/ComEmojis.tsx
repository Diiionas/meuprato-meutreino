import { Fragment } from 'react';
import { EMO_I } from './icones-lucide';
import { Emo } from './Emo';

/* mesma expressão do original: emoji conhecido + seletor de variação + sinal de gênero opcional */
const chaves = Object.keys(EMO_I).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const RE = new RegExp('(?:' + chaves.join('|') + ')(?:\\uFE0F)?(?:\\u200D[\\u2640\\u2642]\\uFE0F?)?', 'gu');

/** Texto com os emojis conhecidos desenhados como ícones (como o original fazia em toda a página). */
export function ComEmojis({ texto }: { texto: string }) {
  const partes: (string | { e: string })[] = [];
  let i = 0;
  RE.lastIndex = 0;
  for (let m = RE.exec(texto); m; m = RE.exec(texto)) {
    if (m.index > i) partes.push(texto.slice(i, m.index));
    partes.push({ e: m[0] });
    i = m.index + m[0].length;
  }
  if (i < texto.length) partes.push(texto.slice(i));
  return <>{partes.map((p, k) => (typeof p === 'string' ? <Fragment key={k}>{p}</Fragment> : <Emo key={k} e={p.e} />))}</>;
}

/** Em <option> o original tirava o emoji (não dá para pôr ícone ali). */
export const semEmojis = (t: string): string => t.replace(RE, '').replace(/^\s+/, '');
