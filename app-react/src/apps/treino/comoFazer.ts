/** "Como fazer" de um exercício (dlgComo do original): usado no treino, na biblioteca e nos alongamentos. */
import { dlgComoHtml } from '../../domain/treino/dialogosExercicio';
import type { useDialogo } from '../../shared/ui/Dialogo';

export function abrirComo(dlg: ReturnType<typeof useDialogo>, id: string): void {
  dlg.abrirHtml(dlgComoHtml(id), (ev) => { const b = (ev.target as Element).closest<HTMLElement>('[data-act="como"]'); if (b) abrirComo(dlg, b.dataset.id!); });
  requestAnimationFrame(() => { const d = document.getElementById('dlgBody'); if (d) d.scrollTop = 0; });
}
