/**
 * Foto do exercício em tela cheia (dez/2026): tocar na foto do exercício da vez abre a demonstração grande,
 * sobre um fundo escuro. Fecha pelo X, tocando fora da imagem, pela tecla Esc ou pelo "voltar" do Android.
 * Usa um <dialog> nativo, que já prende o foco e devolve o foco à foto ao fechar.
 */
import { animEx } from '../../domain/treino/demonstracao';
import { EX } from '../../domain/treino/dados/biblioteca';
import { esc } from '../../shared/lib/format';

export function abrirTelaCheia(id: string, origem?: HTMLElement | null): void {
  const ex = EX[id], nome = ex ? ex.n : '';
  const conteudo = animEx(id);
  if (!conteudo) return;
  const d = document.createElement('dialog');
  d.className = 'exzoom';
  d.setAttribute('aria-label', `Demonstração de ${nome}`);
  d.innerHTML = `<div class="exzoom-top"><b>${esc(nome)}</b><button type="button" class="exzoom-x" aria-label="Fechar" data-zoom="fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="exzoom-img">${conteudo}</div><p class="exzoom-dica">Toque fora da imagem para fechar</p>`;
  const fechar = () => d.close();
  d.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    // fecha no X ou tocando no fundo (fora da imagem)
    if (t.closest('[data-zoom=fechar]') || !t.closest('.exzoom-img .exanim, .exzoom-img .exfig, .exzoom-img .exdemo3')) fechar();
  });
  d.addEventListener('close', () => {
    d.remove();
    if (origem && document.contains(origem)) origem.focus();
  });
  document.body.appendChild(d);
  if (typeof d.showModal === 'function') d.showModal();
  else d.setAttribute('open', '');
  (d.querySelector('.exzoom-x') as HTMLElement | null)?.focus();
}
