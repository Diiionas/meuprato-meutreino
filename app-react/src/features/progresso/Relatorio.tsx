import { useSessao } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { metas, regs } from '../../domain/metas/calculo';
import { painelDados } from '../../domain/progresso/painel';
import { rdAdd, rdHist } from '../../domain/prontidao/prontidao';
import { br, hoje, n0, nf } from '../../shared/lib/format';
import { paraTela } from '../../shared/lib/unidades';
import { useDialogo } from '../../shared/ui/Dialogo';

/** Relatório dos últimos 30 dias (diálogo que pode ser impresso ou salvo em PDF). */
export function Relatorio() {
  const s = useSessao();
  const c = useContexto();
  const dlg = useDialogo();
  const m = metas(c, c.agora);
  const R = regs(c.reg);
  const i30 = rdAdd(hoje(), -29);
  const r30 = R.filter((x) => x.data >= i30);
  const D = painelDados(c);
  const rd = rdHist(c, 30).filter((x) => x.s != null);
  const n = c.plano ? c.plano.refeicoes.length : 0;
  let ok = 0, tt = 0;
  for (let i = 0; i < 30; i++) {
    const r = c.dias[rdAdd(hoje(), -i)];
    if (n && r && Array.isArray(r.ref)) { tt += n; ok += r.ref.slice(0, n).filter(Boolean).length; }
  }
  const u = s.estado.usuario;
  const imprimir = () => {
    document.body.classList.add('imprimindo');
    window.print();
    setTimeout(() => document.body.classList.remove('imprimindo'), 500);
  };
  return (
    <>
      <div className="relat">
        <h3 id="dlgTit">Relatório dos últimos 30 dias</h3>
        <p className="note">{`${u?.nome || u?.email || ''} · gerado em ${br(hoje())} · MeuPrato${D ? ' + MeuTreino' : ''}`}</p>
        <table>
          <tbody>
            {m ? <><tr><td>Objetivo</td><td className="n">{m.obj}</td></tr><tr><td>Meta diária estimada</td><td className="n">{`${n0(m.meta)} kcal · ${n0(m.prot)} g de proteína`}</td></tr></> : null}
            <tr><td>Pesagens</td><td className="n">{r30.length}</td></tr>
            {r30.length > 1 ? <tr><td>Variação do peso</td><td className="n">{`${(r30.at(-1)!.peso - r30[0]!.peso > 0 ? '+' : '') + nf(paraTela(r30.at(-1)!.peso - r30[0]!.peso, c.unid))} ${c.unid}`}</td></tr> : null}
            <tr><td>Refeições do plano seguidas</td><td className="n">{tt ? Math.round((ok / tt) * 100) + '%' : '–'}</td></tr>
            <tr><td>Prontidão média</td><td className="n">{rd.length ? Math.round(rd.reduce((a, x) => a + x.s!, 0) / rd.length) + ` (${rd.length} dias)` : '–'}</td></tr>
            {D ? <tr><td>Treinos (MeuTreino)</td><td className="n">{D.t30}</td></tr> : null}
          </tbody>
        </table>
        <p className="note">Relatório educativo, com estimativas. Leve a um nutricionista se quiser discutir os números.</p>
      </div>
      <div className="dlgbtns noprint"><button className="btn sec" onClick={() => dlg.fechar()}>Fechar</button><button className="btn" onClick={imprimir}>Imprimir ou salvar PDF</button></div>
    </>
  );
}
