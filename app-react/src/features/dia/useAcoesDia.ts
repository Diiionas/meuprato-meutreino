import { useCallback } from 'react';
import { useSessao } from '../../app/sessao';
import { aguaMeta } from '../../domain/rotina/agua';
import type { Dia } from '../../domain/contexto';
import type { ItemRefeicao } from '../../domain/alimentos/tipos';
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
    async (d: string, campos: Dia) => {
      const dias = s.dadosAtuais().dias;
      const alteracoes = { ...campos, data: d };
      s.mudar({ dias: { ...dias, [d]: { ...dias[d], ...alteracoes } } });
      return s.repo ? s.repo.salvarDia(d, alteracoes) : false;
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
      const atual = s.dadosAtuais().dias[d];
      const cur = atual && Array.isArray(atual.ref) ? atual.ref.slice(0, n) : [];
      while (cur.length < n) cur.push(false);
      cur[i] = feita;
      if (aviso) toast(aviso);
      if (!(await gravarDia(d, { ref: cur }))) toast('Não consegui salvar.', true);
    },
    [c, s, gravarDia, toast],
  );

  /** Soma (ou tira) água de hoje, entre 0 e 8000 ml. */
  const agua = useCallback(
    async (ml: number) => {
      const d = hoje();
      const atual = s.dadosAtuais().dias[d];
      const cur = +(atual?.agua || 0);
      const v = Math.max(0, Math.min(8000, cur + ml));
      const ok = await gravarDia(d, { agua: v });
      const meta = aguaMeta(c, d).total;
      if (!ok) toast('Não consegui salvar.', true);
      else if (cur < meta && v >= meta) toast('Meta de água batida! 💧');
    },
    [c, s, gravarDia, toast],
  );

  const registrarAlimento = (item: ItemRefeicao) => registrarAlimentos([item]);
  async function registrarAlimentos(itens: readonly ItemRefeicao[]) {
    const d = hoje();
    const dia = s.dadosAtuais().dias[d];
    const alimentos = [...(dia?.alimentos ?? []), ...itens.map((item) => ({ ...item, id: crypto.randomUUID() }))];
    const ok = await gravarDia(d, { alimentos });
    if (ok) toast(itens.length > 1 ? 'Alimentos registrados.' : 'Alimento registrado.');
    else toast('Não consegui salvar o alimento.', true);
    return ok;
  }

  async function removerAlimento(id: string) {
    const d = hoje();
    const dia = s.dadosAtuais().dias[d];
    if (!dia?.alimentos?.some((it) => it.id === id)) return;
    const alimentos = dia.alimentos.filter((it) => it.id !== id);
    if (!(await gravarDia(d, { alimentos }))) toast('Não consegui salvar a remoção.', true);
  }

  return { marcarRefeicao, agua, gravarDia, registrarAlimento, registrarAlimentos, removerAlimento };
}
