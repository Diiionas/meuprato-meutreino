import { useContexto } from '../../app/useContexto';
import type { PainelDados } from '../../domain/progresso/painel';
import { n0, nf } from '../../shared/lib/format';
import { paraTela } from '../../shared/lib/unidades';
import { useDobra } from '../../shared/ui/Dobra';

function Kpi({ v, l, s }: { v: string | number; l: string; s?: string }) {
  return <div className="card kpi"><div className="lab">{l}</div><div className="val">{v}</div>{s ? <div className="sub">{s}</div> : null}</div>;
}

/** "Visão integrada" (MeuPrato + MeuTreino). */
export function CardIntegrado({ D, dobra = false }: { D: PainelDados | null; dobra?: boolean }) {
  const c = useContexto();
  const db = useDobra('Visão integrada', dobra);
  if (!D) return null;
  const U = c.unid;
  const uC = (v: number) => paraTela(v, U);
  return (
    <div {...db.card('card integ')}>
      <div className="chead" onClick={db.onClickTitulo}><h3>Visão integrada</h3><span className="pill">MeuPrato + MeuTreino</span>{db.botao}</div>
      <div className="grid g4 ig">
        <Kpi v={D.peso ? nf(uC(D.peso.atual)) + ' ' + U : '–'} l="Peso" s={D.peso && D.peso.var30 != null ? `${D.peso.var30 > 0 ? '+' : ''}${nf(uC(D.peso.var30))} ${U} em 30 dias` : 'registre no MeuPrato'} />
        <Kpi v={D.adesao != null ? Math.round(D.adesao * 100) + '%' : '–'} l="Plano alimentar" s="refeições seguidas, 7 dias" />
        <Kpi v={D.t7 != null ? D.t7 : '–'} l="Treinos" s={D.t30 != null ? `nos últimos 7 dias · ${D.t30} em 30 dias` : ''} />
        <Kpi v={D.min7 != null ? n0(D.min7) + ' min' : '–'} l="Tempo treinando" s="últimos 7 dias" />
        <Kpi v={D.rd7 != null ? Math.round(D.rd7) : '–'} l="Prontidão média" s="últimos 7 dias" />
        <Kpi v={D.sono7 != null ? nf(D.sono7, 1) + ' h' : '–'} l="Sono médio" s="últimos 7 dias" />
        <Kpi v={D.est7 != null ? nf(D.est7, 1) : '–'} l="Estresse médio" s="1 (baixo) a 5 (alto)" />
        <Kpi v={D.vol != null ? n0(D.vol) : '–'} l="Volume na semana" s="kg × repetições" />
      </div>
      <p className="note pg-nota0">Junta o que você registra nos dois apps. Desligue o compartilhamento no Perfil quando quiser.</p>
    </div>
  );
}
