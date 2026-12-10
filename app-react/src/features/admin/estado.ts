/** Estado do painel enquanto o app está aberto (S.bi, S.biAba, S.biPer, S.biBusca e S.admFiltro no original). */
import { useSyncExternalStore } from 'react';
import type { DadosBI, PeriodoBI } from '../../domain/admin/bi';

export interface EstadoAdmin { bi: DadosBI | null; aba: string; per: PeriodoBI; busca: string; filtro: string; carregando: boolean }
let est: EstadoAdmin = { bi: null, aba: 'geral', per: { dias: 30 }, busca: '', filtro: 'todos', carregando: false };
const ouv = new Set<() => void>();
export const lerAdmin = () => est;
export function mudarAdmin(p: Partial<EstadoAdmin>) { est = { ...est, ...p }; ouv.forEach((f) => f()); }
/** Depois de mudar os dados do painel no lugar (planos, assinaturas), pede para redesenhar. */
export const redesenharAdmin = () => mudarAdmin({});
export function useAdmin(): EstadoAdmin {
  return useSyncExternalStore((f) => { ouv.add(f); return () => ouv.delete(f); }, lerAdmin);
}
