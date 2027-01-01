/**
 * "Cuidados no seu treino" pode ser fechado (pedido de 30/12/2026), mas nunca some: o título fica na tela. Volta aberto
 * a cada 14 dias e sempre que a saúde informada ou o treino mudarem. A escolha fica só no aparelho, sem dados de saúde
 * (só um número calculado a partir deles).
 */
import { addD } from '../../shared/lib/format';
import { idoso, jovem } from './perfil';
import type { CtxHist } from './sessoes';

const K = 'cuidados_fechado', DIAS = 14;
export function marcaCuidados(c: CtxHist): string {
  const t = JSON.stringify([c.cfg.esp, c.cad.perfis, c.cfg.lims, c.cfg.dores, c.cfg.assim, jovem(c), idoso(c), (c.plano as { criado?: string } | null)?.criado]);
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
export function cuidadosAberto(marca: string, hoje: string): boolean {
  try {
    const [m, em] = (localStorage.getItem(K) || '').split('|');
    return !(m === marca && em && em <= hoje && addD(em, DIAS) > hoje);
  } catch { return true; }
}
export function salvarCuidados(marca: string, hoje: string, aberto: boolean): void {
  try { if (aberto) localStorage.removeItem(K); else localStorage.setItem(K, marca + '|' + hoje); } catch { /* sem armazenamento: volta aberto */ }
}
