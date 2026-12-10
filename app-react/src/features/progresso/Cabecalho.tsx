import type { ReactNode } from 'react';
import { mudarTela } from '../../app/estadoTela';
import { Icone } from '../../shared/ui/Icone';

const GRUPO = [['progresso', 'Progresso'], ['avaliacao', 'Avaliação'], ['metas', 'Metas']] as const;

/** Sub-abas do grupo Progresso (Progresso, Avaliação, Metas) e o botão "Registrar". */
export function SubAbas({ v }: { v: string }) {
  if (!GRUPO.some(([k]) => k === v)) return null;
  return (
    <div className="subrow">
      <nav className="subtabs" aria-label="Seções de progresso">
        {GRUPO.map(([k, n]) => <a key={k} href={`#${k}`} aria-current={k === v ? 'page' : undefined}>{n}</a>)}
      </nav>
      <button type="button" className="btn sec sm subreg" aria-label="Registrar peso, medidas ou refeição" onClick={(e) => abrirRegistro(e.currentTarget)}><Icone nome="mais" /><span>Registrar</span></button>
    </div>
  );
}

let volta: HTMLElement | null = null;
export function abrirRegistro(origem?: HTMLElement | null) {
  volta = origem ?? (document.activeElement as HTMLElement | null);
  mudarTela({ registro: true });
}
export function fecharRegistro() {
  mudarTela({ registro: false });
  const v = volta;
  volta = null;
  if (v && v.focus && document.contains(v)) v.focus();
}

/** Cabeçalho da tela (vhead no original), com as sub-abas quando a tela é do grupo Progresso. */
export function Cabecalho({ id, titulo, sub, acoes }: { id: string; titulo: string; sub?: string; acoes?: ReactNode }) {
  return (
    <>
      <SubAbas v={id} />
      <div className="vhead"><div><h1 id={`h-${id}`}>{titulo}</h1>{sub ? <p>{sub}</p> : null}</div>{acoes}</div>
    </>
  );
}
