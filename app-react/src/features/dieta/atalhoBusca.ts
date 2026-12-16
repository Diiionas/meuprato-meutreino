/**
 * Atalho "Buscar alimento" (dez/2026): o botão do rodapé da tela Hoje leva ao Plano e abre a busca de alimentos
 * já na refeição da vez. A tela do Plano consome o pedido quando abre (ou na hora, se já estiver aberta).
 */
let pendente: { mi: number; camera: boolean } | null = null;
const EVENTO = 'mp:buscar-alimento';

export function pedirBusca(refeicao: number, camera = false) {
  pendente = { mi: Math.max(0, refeicao), camera };
  if (location.hash !== '#dieta') location.hash = '#dieta';
  else dispatchEvent(new Event(EVENTO));
}

/** Devolve a refeição pedida (uma vez só) e se é para abrir a câmera, ou null. */
export function consumirBusca(): { mi: number; camera: boolean } | null {
  const r = pendente;
  pendente = null;
  return r;
}

export function ouvirBusca(f: () => void): () => void {
  addEventListener(EVENTO, f);
  return () => removeEventListener(EVENTO, f);
}
