/**
 * Troca os emojis do texto já desenhado pelos ícones de traço (a varredura que o original fazia depois de cada
 * desenho). Usado nas telas montadas a partir de marcação em texto; nas telas em JSX o componente Emo faz o mesmo.
 */
import { EMO_I, LUC } from '../ui/icones-lucide';

const chaves = Object.keys(EMO_I).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const RE = new RegExp('(?:' + chaves.join('|') + ')(?:️)?(?:‍[♀♂]️?)?', 'gu');
const PULA = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'TITLE', 'svg', 'SVG', 'CODE', 'PRE']);
const base = (s: string) => s.replace(/️|‍[♀♂]/g, '');
const icoL = (n: string | undefined, cls = '') => (n && LUC[n] ? `<svg class="li ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LUC[n]}</svg>` : '');

function trocaNo(t: Text): void {
  const v = t.nodeValue || '';
  RE.lastIndex = 0;
  if (!RE.test(v)) return;
  const p = t.parentNode as Element | null;
  if (!p || PULA.has(p.nodeName) || (p.closest && p.closest('[data-emoji]'))) return;
  if (p.nodeName === 'OPTION' || (p.closest && p.closest('select'))) { t.nodeValue = v.replace(RE, '').replace(/^\s+/, ''); return; }
  const d = t.ownerDocument, f = d.createDocumentFragment();
  let i = 0, m: RegExpExecArray | null;
  RE.lastIndex = 0;
  while ((m = RE.exec(v))) {
    if (m.index > i) f.appendChild(d.createTextNode(v.slice(i, m.index)));
    const s = d.createElement('span');
    s.className = 'emo';
    s.innerHTML = icoL(EMO_I[base(m[0])]);
    f.appendChild(s);
    i = m.index + m[0].length;
  }
  if (i < v.length) f.appendChild(d.createTextNode(v.slice(i)));
  p.replaceChild(f, t);
}
export function trocarEmojis(r: Node | null): void {
  if (!r) return;
  if (r.nodeType === 3) { trocaNo(r as Text); return; }
  if (r.nodeType !== 1 || PULA.has(r.nodeName)) return;
  const w = (r.ownerDocument || document).createTreeWalker(r, 4 /* NodeFilter.SHOW_TEXT */);
  const l: Text[] = [];
  let n: Node | null;
  while ((n = w.nextNode())) l.push(n as Text);
  l.forEach(trocaNo);
}
