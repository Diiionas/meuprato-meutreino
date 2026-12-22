/**
 * Botões − e + da carga logo acima do teclado do celular (dez/2026). Uma página web não consegue pôr teclas no teclado do
 * aparelho: esta barra aparece quando o campo de carga está em foco e acompanha o topo do teclado (visualViewport).
 * No computador, sem teclado na tela, os botões continuam dentro do campo.
 */
/** telas de toque ou estreitas; o CSS esconde os botões do campo com esta mesma regra */
export const TELA_BARRA = '(max-width:600px),(pointer:coarse)';
let barra: HTMLDivElement | null = null, campo: HTMLInputElement | null = null;

function posicionar(): void {
  if (!barra || !campo) return;
  // a tela foi redesenhada (série concluída, por exemplo) e o campo saiu da página
  if (!campo.isConnected) { esconder(); return; }
  const v = window.visualViewport, fim = v ? v.offsetTop + v.height : window.innerHeight;
  barra.style.transform = `translateY(${Math.round(fim - barra.offsetHeight)}px)`;
}
/** o teclado abriu ou mudou de tamanho: além de acompanhar, não deixa a barra cobrir o campo */
function teclado(): void {
  posicionar();
  if (!barra || !campo) return;
  const falta = campo.getBoundingClientRect().bottom + 8 - barra.getBoundingClientRect().top;
  if (falta > 0) window.scrollBy(0, falta);
}
function esconder(): void { campo = null; if (barra) barra.hidden = true; }
function mostrar(el: HTMLInputElement): void {
  campo = el;
  const passo = Number(el.dataset.passo), un = el.dataset.u || 'kg';
  barra!.querySelectorAll('button').forEach((b, k) => {
    const txt = `${String(passo).replace('.', ',')}\u00a0${un}`;
    b.textContent = `${k ? '+' : '−'}\u00a0${txt}`;
    b.setAttribute('aria-label', `${k ? 'Aumentar' : 'Diminuir'} ${txt}`);
  });
  barra!.hidden = false;
  teclado();
}

/** liga a barra aos campos de carga do treino; devolve a função que desliga */
export function ligarBarraCarga(mudar: (campo: HTMLInputElement, passo: number) => void): () => void {
  const b = (barra = document.createElement('div'));
  b.className = 'barra-carga';
  b.hidden = true;
  b.setAttribute('role', 'group');
  b.setAttribute('aria-label', 'Ajustar a carga');
  for (const sinal of [-1, 1]) {
    const bt = document.createElement('button');
    bt.type = 'button';
    bt.addEventListener('click', () => { if (campo?.isConnected) mudar(campo, sinal * Number(campo.dataset.passo)); else esconder(); });
    b.append(bt);
  }
  // tocar na barra não tira o foco do campo: o teclado continua aberto
  b.addEventListener('mousedown', (e) => e.preventDefault());
  document.body.append(b);
  const entrou = (e: FocusEvent) => {
    const t = e.target;
    if (t instanceof HTMLInputElement && t.dataset.passo && t.closest('#v-treino') && matchMedia(TELA_BARRA).matches) mostrar(t);
    else if (!(t instanceof Node && b.contains(t))) esconder();
  };
  const saiu = (e: FocusEvent) => { if (e.target === campo && !(e.relatedTarget instanceof Node && b.contains(e.relatedTarget))) esconder(); };
  const v = window.visualViewport;
  document.addEventListener('focusin', entrou);
  document.addEventListener('focusout', saiu);
  v?.addEventListener('resize', teclado);
  v?.addEventListener('scroll', posicionar);
  return () => {
    document.removeEventListener('focusin', entrou);
    document.removeEventListener('focusout', saiu);
    v?.removeEventListener('resize', teclado);
    v?.removeEventListener('scroll', posicionar);
    b.remove();
    if (barra === b) { barra = null; campo = null; }
  };
}
/** depois de redesenhar a tela: some se o campo em edição não existe mais */
export const conferirBarraCarga = posicionar;
