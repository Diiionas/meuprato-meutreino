/**
 * Tela Treino do MeuTreino antes de começar: a marcação vem de `treinoHtml` (igual à do original) e as ações são
 * tratadas aqui. Iniciar, trocar, anilhas, ficha em PDF, alongamentos e o "como fazer" entram com as telas e
 * diálogos que abrem (próximas etapas).
 */
import { useMemo, useState } from 'react';
import { LOCAIS } from '../../../domain/treino/dados/biblioteca';
import { addD, br } from '../../../shared/lib/format';
import type { CtxHist } from '../../../domain/treino/sessoes';
import { depoisTreino, treinoHtml } from '../../../domain/treino/telaTreino';
import type { UnidadePeso } from '../../../shared/lib/unidades';
import { useDialogo } from '../../../shared/ui/Dialogo';
import { useToast } from '../../../shared/ui/Toasts';
import type { TelaHtml } from '../Shell';
import { useSessaoTreino } from '../sessao';

/** local escolhido para hoje (fica guardado no aparelho só para hoje, como no original) */
function lerLocalHoje(h: string): string | null {
  try { const o = JSON.parse(localStorage.getItem('treino_local') || 'null'); return o && o.d === h && LOCAIS[o.l] ? o.l : null; } catch { return null; }
}

function DlgFolga({ fechar }: { fechar(): void }) {
  return (
    <>
      <h3 id="dlgTit">O que é "folga"?</h3>
      <p><b>Folga é quantas repetições você ainda conseguiria fazer</b> ao terminar a série, com boa técnica. Também é chamada de repetições em reserva.</p>
      <ul className="refs"><li><b>Folga 2:</b> você parou, mas ainda faria mais 2.</li><li><b>Folga 0:</b> não sairia nem mais uma.</li></ul>
      <p>O treino indica a folga ideal. Marcar a folga de cada série ajusta a carga da próxima vez: se sobrou mais do que a meta, a carga sobe; se sobrou menos, ela se mantém ou desce.</p>
      <p className="note"><b>Não é o dia de folga.</b> Os dias sem treino também fazem parte do plano: é no descanso que o músculo se recupera e fica mais forte. Por isso o app deixa intervalos entre treinos do mesmo grupo.</p>
      <div className="dlgbtns"><button type="button" className="btn" data-act="dlg-no" data-autofocus="" onClick={fechar}>Entendi</button></div>
    </>
  );
}

export function useTelaTreino(c: CtxHist, u: UnidadePeso): TelaHtml {
  const s = useSessaoTreino();
  const dlg = useDialogo();
  const toast = useToast();
  const [dia, setDia] = useState<string | null>(null);
  const [local, setLocal] = useState<string | null>(() => lerLocalHoje(c.hoje));
  const html = useMemo(() => treinoHtml(c, { dia, local, u }).html, [c, dia, local, u]);
  const mudarCfg = (cfg: typeof c.cfg, msg?: string) => { s.mudar({ cfg }); void s.salvarCfg(cfg); if (msg) toast(msg); };

  function onClick(e: Event) {
    const b = (e.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'dia') setDia(b.dataset.k!);
    else if (a === 'folga-info') dlg.abrir(<DlgFolga fechar={() => dlg.fechar()} />);
    else if (a === 'leve-on') { const ate = addD(c.hoje, 6); mudarCfg({ ...c.cfg, leveIni: c.hoje, leveAte: ate }, 'Semana leve ativada até ' + br(ate) + '.'); }
    else if (a === 'leve-off') mudarCfg({ ...c.cfg, leveAte: null }, 'Semana leve encerrada.');
    else if (a === 'rd-desfaz') { const cfg = { ...c.cfg }; delete cfg.rdAj; mudarCfg(cfg); }
  }
  function onChange(e: Event) {
    const t = e.target as HTMLSelectElement;
    if (t.dataset.ch === 'local-hoje') {
      const l = t.value;
      setLocal(l);
      try { localStorage.setItem('treino_local', JSON.stringify({ l, d: c.hoje })); } catch { /* sem armazenamento */ }
      toast('Local de hoje: ' + LOCAIS[l]![0] + '. Os exercícios foram adaptados.');
    }
  }
  return { html, depois: depoisTreino, onClick, onChange };
}
