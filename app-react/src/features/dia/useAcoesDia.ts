import { useCallback } from 'react';
import { useSessao } from '../../app/sessao';
import { aguaMeta } from '../../domain/rotina/agua';
import type { Dia } from '../../domain/contexto';
import { hoje } from '../../shared/lib/format';
import { useToast } from '../../shared/ui/Toasts';
import { registrarEvento } from '../../services/uso';
import { useContexto } from '../../app/useContexto';

/** Ações do dia: marcar refeições e somar água (atualiza a tela na hora e grava em users/{uid}/dias/{data}). */
export function useAcoesDia() {
  const s = useSessao();
  const c = useContexto();
  const toast = useToast();

  const gravarDia = useCallback(
    async (d: string, novo: Dia) => {
      s.mudar({ dias: { ...s.estado.dados.dias, [d]: novo } });
      return s.repo ? s.repo.salvarDia(d, novo) : false;
    },
    [s],
  );

  /** Marca (ou desmarca) a refeição i de hoje. */
  const marcarRefeicao = useCallback(
    async (i: number, feita: boolean, aviso?: string) => {
      const p = c.plano;
      if (!p) return;
      void registrarEvento('registro_dia');
      const d = hoje();
      const n = p.refeicoes.length;
      const atual = c.dias[d];
      const cur = atual && Array.isArray(atual.ref) ? atual.ref.slice(0, n) : [];
      while (cur.length < n) cur.push(false);
      cur[i] = feita;
      if (aviso) toast(aviso);
      if (!(await gravarDia(d, { ...(atual || {}), data: d, ref: cur }))) toast('Não consegui salvar.', true);
    },
    [c, gravarDia, toast],
  );

  /** Soma (ou tira) água de hoje, entre 0 e 8000 ml. */
  const agua = useCallback(
    async (ml: number) => {
      const d = hoje();
      const cur = +((c.dias[d] || {}).agua || 0);
      const v = Math.max(0, Math.min(8000, cur + ml));
      const ok = await gravarDia(d, { ...(c.dias[d] || {}), data: d, agua: v });
      const meta = aguaMeta(c, d).total;
      if (!ok) toast('Não consegui salvar.', true);
      else if (cur < meta && v >= meta) toast('Meta de água batida! 💧');
    },
    [c, gravarDia, toast],
  );

  return { marcarRefeicao, agua, gravarDia };
}
