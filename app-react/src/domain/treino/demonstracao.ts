/**
 * Demonstração de cada exercício (animEx do original): animação própria, quadros de traço ou as imagens em 2 quadros
 * (posição inicial e final) de `ex/`. Gera a mesma marcação (texto) do original.
 */
import { esc } from '../../shared/lib/format';
import { anSvg, figSvg } from './animacao';
import { EX } from './dados/biblioteca';
import { ANIMS, DEMOS, FIG, IMG, IMG_AERO, IMG_IA, IMG_NOTA, IMG_SRC, IMG_UNICA } from './dados/midia';

/** imagem emprestada de um exercício igual com outro equipamento */
export const imgId = (id: string): string => IMG_SRC[id] || id;
/** miniatura: ilustração própria (-t) ou o primeiro quadro (-0) */
export const thumbEx = (id: string): string => imgId(id) + (IMG_IA.has(imgId(id)) ? '-t.webp' : '-0.webp');

function demoEx(id: string, cls = ''): string {
  const d = DEMOS[id]!, n = EX[id] ? EX[id]!.n : id;
  return `<div class="exdemo3 ${cls}" role="img" aria-label="Animação de ${esc(n)}" data-seq="${d.seq.join(',')}" data-ms="${Math.round(d.ms * 1.6)}">${Array.from({ length: d.n }, (_, i) => `<img src="demo/f${d.f}-${i}.svg" alt="" loading="lazy" width="300" height="300"${i ? '' : ' class="on"'}>`).join('')}</div>`;
}

/** `reduzir`: o aparelho pede menos movimento (prefers-reduced-motion) */
/** fotos da demonstração (para baixar antes, como a do próximo exercício do treino) */
export function imgsEx(id: string): string[] {
  if (DEMOS[id] || ANIMS[id] || (FIG[id] && !IMG.has(id)) || !(IMG.has(id) || IMG_AERO.has(id))) return [];
  return IMG_UNICA.has(id) ? [`ex/${imgId(id)}-0.webp`] : [`ex/${imgId(id)}-0.webp`, `ex/${imgId(id)}-1.webp`];
}

export function animEx(id: string, cls = '', reduzir = false): string {
  if (DEMOS[id]) return demoEx(id, cls);
  const an = ANIMS[id];
  if (an) return `<div class="exfig anfig ${cls}" role="img" aria-label="Animação de ${esc(EX[id] ? EX[id]!.n : id)}">${anSvg(an)}</div>`;
  const fg = FIG[id];
  if (fg && !IMG.has(id)) return `<div class="exfig ${cls}" role="img" aria-label="Animação ilustrativa${EX[id] ? ` de ${esc(EX[id]!.n)}` : ''}">${figSvg(fg, !reduzir)}</div>`;
  return IMG.has(id) || IMG_AERO.has(id)
    ? `<div class="exanim ${cls}" role="img" aria-label="Demonstração${IMG_UNICA.has(id) ? '' : ': posição inicial e final'}${EX[id] ? ` de ${esc(IMG_NOTA[id] ? 'um movimento parecido com ' + EX[id]!.n : EX[id]!.n)}` : ``}"><img src="ex/${imgId(id)}-0.webp" alt="" loading="lazy" width="420" height="280">${IMG_UNICA.has(id) ? '' : `<img src="ex/${imgId(id)}-1.webp" alt="" loading="lazy" width="420" height="280" class="f2">`}</div>`
    : '';
}

/* Demonstração em 2 quadros: alternada por JavaScript (no iPhone a animação CSS parava). Um laço só para a página. */
let exAnimT: ReturnType<typeof setInterval> | null = null;
export function exAnimLoop(): void {
  if (exAnimT) return;
  const passo = () => { document.querySelectorAll('.exanim').forEach((e) => { if (e.querySelector('.f2')) e.classList.toggle('on'); }); };
  const ms = typeof window.matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 2200 : 1400;
  exAnimT = setInterval(() => { if (document.visibilityState === 'visible') passo(); }, ms);
}
