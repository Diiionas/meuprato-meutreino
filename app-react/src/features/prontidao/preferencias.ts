/** Preferências locais da prontidão (iguais às do original). */
export function rdAutoOn(): boolean {
  try {
    return localStorage.getItem('rd_auto') !== '0';
  } catch {
    return true;
  }
}
export function salvarRdAuto(on: boolean): void {
  try {
    localStorage.setItem('rd_auto', on ? '1' : '0');
  } catch {
    /* sem armazenamento */
  }
}
/** Abre sozinha uma vez por dia: marca o dia e diz se pode abrir agora. */
export function podeAbrirSozinha(dia: string): boolean {
  if (!rdAutoOn()) return false;
  const k = 'rd_pop_' + dia;
  try {
    if (localStorage.getItem(k)) return false;
    localStorage.setItem(k, '1');
    return true;
  } catch {
    return false;
  }
}
