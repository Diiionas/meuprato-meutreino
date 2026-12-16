/**
 * Tema visual em avaliação (dez/2026). O index.html põe data-tema no <html> antes do app carregar,
 * então o valor é fixo durante a visita. "mistura" troca o layout de algumas telas pelo da prévia aprovada.
 */
export const temaAtual = (): string => {
  try {
    return document.documentElement.getAttribute('data-tema') || '';
  } catch {
    return '';
  }
};
export const temaMistura = (): boolean => temaAtual() === 'mistura';
