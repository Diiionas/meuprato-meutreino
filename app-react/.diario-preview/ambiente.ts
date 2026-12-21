export function useSessao() {
  return { estado: { modo: 'app', usuario: { uid: 'teste-diario' } } };
}
export function useDialogo() {
  return { fechar: () => window.dispatchEvent(new Event('diario-fechar')) };
}
