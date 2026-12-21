/** Mantém os controles montados durante a atualização periódica do relógio. */
const estruturas = new WeakMap<HTMLElement, string>();

export function atualizarTimerDom(
  box: HTMLElement, chave: string, html: () => string,
  valores: { total: string; descanso?: string; progresso?: number; segundos?: number },
  preparar?: (box: HTMLElement) => void,
): void {
  if (estruturas.get(box) !== chave || !box.querySelector('.tb-tot b')) {
    const ativo = box.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.act : undefined;
    box.innerHTML = html();
    estruturas.set(box, chave);
    preparar?.(box);
    if (ativo) {
      const botoes = [...box.querySelectorAll<HTMLElement>('[data-act]')];
      (botoes.find((b) => b.dataset.act === ativo && !b.hasAttribute('disabled')) ||
        botoes.find((b) => b.dataset.act === 'treino-pausa'))?.focus({ preventScroll: true });
    }
  }
  const texto = (seletor: string, valor: string | undefined) => {
    const el = box.querySelector(seletor);
    if (el && valor != null && el.textContent !== valor) el.textContent = valor;
  };
  texto('.tb-tot b', valores.total);
  texto('.tb-dl b', valores.descanso);
  const track = box.querySelector<HTMLElement>('.tb-track');
  if (track && valores.segundos != null) {
    const v = String(valores.segundos);
    if (track.getAttribute('aria-valuenow') !== v) track.setAttribute('aria-valuenow', v);
  }
  const barra = track?.querySelector<HTMLElement>('i');
  if (barra && valores.progresso != null) {
    const w = valores.progresso.toFixed(1) + '%';
    if (barra.style.width !== w) barra.style.width = w;
  }
}
