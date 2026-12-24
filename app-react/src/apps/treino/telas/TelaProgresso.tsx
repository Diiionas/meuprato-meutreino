/**
 * Tela Progresso do MeuTreino (renderProgresso do original) com a mesma marcação e os mesmos cliques:
 * conquistas, relatório (imprimir), treino feito (apagar), séries por músculo, prontidão e recordes.
 */
import { useState } from 'react';
import type { RespostaProntidao } from '../../../domain/contexto';
import { depoisTela } from '../../../domain/treino/dobra';
import { sessL, type CtxHist } from '../../../domain/treino/sessoes';
import { RM_INFO } from '../../../domain/treino/telaExercicios';
import { dlgConquistasHtml, dlgSessHtml, progressoHtml, relatorioHtml, VOL_INFO } from '../../../domain/treino/telaProgresso';
import type { UnidadePeso } from '../../../shared/lib/unidades';
import { useDialogo } from '../../../shared/ui/Dialogo';
import { useToast } from '../../../shared/ui/Toasts';
import type { TelaHtml } from '../Shell';
import { useSessaoTreino } from '../sessao';

export function useTelaProgresso(c: CtxHist, u: UnidadePeso, pront: Record<string, RespostaProntidao>): TelaHtml {
  const s = useSessaoTreino();
  const dlg = useDialogo();
  const toast = useToast();
  const uid = s.estado.usuario?.uid ?? '';
  const [rdPer, setRdPer] = useState(7);
  const [volOff, setVolOff] = useState(0);
  const html = () => progressoHtml(c, { pront, rdPer, volOff, u });

  async function apagarSess(id: string) {
    const x = c.sess[id];
    dlg.fechar();
    if (!x || !(await dlg.confirmar('Apagar este treino?', 'Ele sai do seu histórico.', 'Apagar', true))) return;
    const sess = { ...c.sess };
    delete sess[id];
    s.mudar({ sess: sess as never });
    await s.banco?.apagar(`users/${uid}/sessoes/${id}`);
    if (!sessL({ sess }).some((y) => y.data === x.data)) void s.gravar(`users/${uid}/dias/${x.data}`, { treino: false }, true);
    toast('Treino apagado.');
  }
  function onClick(e: Event) {
    const b = (e.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'conq-ver') dlg.abrirHtml(dlgConquistasHtml(c, u));
    else if (a === 'relat') {
      e.preventDefault();
      dlg.abrirHtml(relatorioHtml(c, pront, s.estado.usuario?.nome || s.estado.usuario?.email || '', u), (ev) => {
        if (!(ev.target as Element).closest('[data-act="relat-imprimir"]')) return;
        ev.preventDefault();
        document.body.classList.add('imprimindo');
        window.print();
        setTimeout(() => document.body.classList.remove('imprimindo'), 500);
      });
    } else if (a === 'ver-sess') {
      const h = dlgSessHtml(c, b.dataset.id!, u);
      if (h) dlg.abrirHtml(h, (ev) => { const d = (ev.target as Element).closest<HTMLElement>('[data-act="del-sess"]'); if (d) void apagarSess(d.dataset.id!); });
    } else if (a === 'vol-sem') setVolOff(+b.dataset.o! || 0);
    else if (a === 'vol-info') dlg.abrirHtml(VOL_INFO);
    else if (a === 'rd-per') { e.preventDefault(); setRdPer(+b.dataset.n!); }
    else if (a === 'rm-info') dlg.abrirHtml(RM_INFO);
  }
  return { get html() { return html(); }, depois: (el) => depoisTela(el), onClick };
}
