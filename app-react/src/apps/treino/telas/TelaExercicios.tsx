/**
 * Aba Exercícios (biblioteca, recordes) e Alongamentos do MeuTreino, montadas com a mesma marcação do original
 * (renderExercicios, renderAlongamentos) e os mesmos cliques.
 */
import { useRef, useState } from 'react';
import { alDiaEfetivo, alLimpar, alongamentosHtml, alSugerir, alToggle, exerciciosHtml, FILTROS_EX0, RM_INFO, type FiltrosEx, type SecaoEx } from '../../../domain/treino/telaExercicios';
import { limpa } from '../../../services/dados/banco';
import { trocarEmojis } from '../../../shared/lib/emojisDom';
import type { UnidadePeso } from '../../../shared/lib/unidades';
import { useDialogo } from '../../../shared/ui/Dialogo';
import { useToast } from '../../../shared/ui/Toasts';
import type { CtxHist } from '../../../domain/treino/sessoes';
import { abrirComo } from '../comoFazer';
import type { TelaHtml } from '../Shell';
import { useSessaoTreino } from '../sessao';

/** estado das duas telas (S.exSec, S.alDia e S.alFil no original), guardado em quem monta as telas */
export interface EstadoExAl { exSec: SecaoEx; setExSec(v: SecaoEx): void; alDia: string | null; setAlDia(k: string | null): void }
export function useEstadoExAl(): EstadoExAl {
  const [exSec, setExSec] = useState<SecaoEx>('lib');
  const [alDia, setAlDia] = useState<string | null>(null);
  return { exSec, setExSec, alDia, setAlDia };
}
const alvo = (e: Event) => (e.target as Element).closest<HTMLElement>('[data-act]');

/** troca de parte (Biblioteca, Alongamentos, Recordes): Alongamentos é um link; as outras ficam em #exercicios */
function cliqueSecao(e: Event, b: HTMLElement, st: EstadoExAl, naBiblioteca: boolean): boolean {
  if (b.dataset.act !== 'exsec') return false;
  const v = b.dataset.v as SecaoEx;
  if (v === 'along') return true;
  st.setExSec(v);
  if (naBiblioteca) { e.preventDefault(); window.scrollTo(0, 0); }
  return true;
}

export function useTelaExercicios(c: CtxHist, u: UnidadePeso, st: EstadoExAl): TelaHtml {
  const dlg = useDialogo();
  const [F, setF] = useState<FiltrosEx>(FILTROS_EX0);
  // posição do cursor na busca: o original redesenha a tela a cada letra e devolve o foco ao campo
  const cursor = useRef<number | null>(null);
  const html = () => exerciciosHtml(c, st.exSec, F, u);
  return {
    get html() { return html(); },
    depois: (el) => {
      trocarEmojis(el);
      if (cursor.current != null) { const n = document.getElementById('exBusca') as HTMLInputElement | null; if (n) { n.focus(); n.setSelectionRange(cursor.current, cursor.current); } cursor.current = null; }
    },
    onClick: (e) => {
      const b = alvo(e);
      if (!b) return;
      if (cliqueSecao(e, b, st, true)) return;
      const a = b.dataset.act, v = b.dataset.v ?? '';
      if (a === 'como') abrirComo(dlg, b.dataset.id!);
      else if (a === 'rm-info') dlg.abrirHtml(RM_INFO);
      else if (a === 'ex-mais') setF((f) => ({ ...f, exLim: (f.exLim || 24) + 24 }));
      else if (a === 'f-grupo') setF((f) => ({ ...f, fGrupo: v, exLim: 24 }));
      else if (a === 'f-tipo') setF((f) => ({ ...f, fTipo: v }));
      else if (a === 'f-obj') setF((f) => ({ ...f, fObj: v }));
      else if (a === 'f-nivel') setF((f) => ({ ...f, fNivel: +v }));
      else if (a === 'f-local') setF((f) => ({ ...f, fLocal: v }));
    },
    onInput: (e) => {
      const t = e.target as HTMLInputElement;
      if (t.id !== 'exBusca') return;
      cursor.current = t.selectionStart;
      setF((f) => ({ ...f, busca: t.value, exLim: 24 }));
    },
  };
}

export function useTelaAlongamentos(c: CtxHist, st: EstadoExAl, diaTreino: string | null): TelaHtml {
  const s = useSessaoTreino();
  const dlg = useDialogo();
  const toast = useToast();
  const [alFil, setAlFil] = useState<string | null>(null);
  const uid = s.estado.usuario?.uid ?? '';
  const html = () => alongamentosHtml(c, { alDia: st.alDia, dia: diaTreino, alFil });
  const k = alDiaEfetivo(c, st.alDia, diaTreino);
  async function guardar(r: ReturnType<typeof alToggle>) {
    if (!r) return;
    s.mudar({ plano: r.plano as never });
    const ok = await s.gravar(`users/${uid}/treino/plano`, limpa(r.plano as Record<string, unknown>));
    if (ok !== false) toast(r.msg);
  }
  async function onClick(e: Event) {
    const b = alvo(e);
    if (!b) return;
    if (cliqueSecao(e, b, st, false)) return;
    const a = b.dataset.act, t = b.dataset.t as 'aq' | 'pos';
    if (a === 'como') abrirComo(dlg, b.dataset.id!);
    else if (a === 'al-dia') st.setAlDia(b.dataset.k!);
    else if (a === 'al-fil') setAlFil(b.dataset.v ?? '');
    else if (a === 'al-add') await guardar(alToggle(c, k, t, b.dataset.id!));
    else if (a === 'al-del') await guardar(alToggle(c, b.dataset.k!, t, b.dataset.id!));
    else if (a === 'al-sug') await guardar(alSugerir(c, k, t));
    else if (a === 'al-limpar') {
      if (await dlg.confirmar('Apagar esta lista?', 'Os exercícios saem do ' + (t === 'aq' ? 'aquecimento' : 'pós-treino') + ' deste treino.', 'Apagar')) await guardar(alLimpar(c, b.dataset.k!, t));
    }
  }
  return { get html() { return html(); }, depois: (el) => trocarEmojis(el), onClick: (e) => void onClick(e) };
}
