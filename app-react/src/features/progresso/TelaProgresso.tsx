import { useSessao } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { adesao, conselho, tendencia } from '../../domain/metas/acompanhamento';
import { metas, regs } from '../../domain/metas/calculo';
import { painelDados } from '../../domain/progresso/painel';
import { br, nf } from '../../shared/lib/format';
import { paraTela } from '../../shared/lib/unidades';
import { useDobra } from '../../shared/ui/Dobra';
import { Icone } from '../../shared/ui/Icone';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { CardPlanejamento } from '../calendario/CardPlanejamento';
import { RegistroPeso } from '../registro/RegistroPeso';
import { Cabecalho } from './Cabecalho';
import { CardIntegrado } from './CardIntegrado';
import { GraficoPeso } from './GraficoPeso';
import { HistProntidao } from './HistProntidao';
import { Relatorio } from './Relatorio';

export function TelaProgresso() {
  const s = useSessao();
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  // regras de dobra (DOBRA_REGRAS.progresso): tudo recolhido menos o gráfico do peso; CORTES: planejamento e "Como medir"
  const dbReg = useDobra('Registros');
  const dbRes = useDobra('Resumo');
  const L = regs(c.reg).slice().reverse();
  const t = tendencia(c.reg);
  const m = metas(c, c.agora);
  const cs = conselho(m, t, adesao(c.plano, c.dias, c.agora), c.unid);
  const U = c.unid;
  const uC = (v: number) => paraTela(v, U);

  async function apagar(d: string) {
    if (!(await dlg.confirmar('Apagar registro?', `O registro de ${br(d)} será apagado.`, 'Apagar', true))) return;
    const reg = { ...s.dadosAtuais().reg };
    delete reg[d];
    s.mudar({ reg });
    try {
      await s.banco!.apagar(`users/${s.estado.usuario!.uid}/registros/${d}`);
    } catch {
      toast('Não consegui apagar.', true);
    }
  }

  return (
    <>
      <Cabecalho
        id="progresso"
        titulo="Progresso"
        sub="Registre peso e cintura e acompanhe a tendência real, não as oscilações do dia a dia."
        acoes={<div className="pg-acoes"><button className="btn" data-act="peso-modal" onClick={() => dlg.abrir(<RegistroPeso />)}><Icone nome="mais" />Registrar medidas</button><button className="btn sec" onClick={() => dlg.abrir(<Relatorio />)}><Icone nome="pdf" />Relatório</button></div>}
      />
      <CardIntegrado D={painelDados(c)} dobra />
      <div className="pg-cal"><CardPlanejamento cortado /></div>
      <div className="grid gmain">
        <div className="grid pg-col">
          <HistProntidao dobra />
          <div className="card">
            <div className="chead"><h3>Peso</h3><span className="note">linha verde: suas pesagens · tracejado laranja: média de 7 dias</span></div>
            <div className="fig"><GraficoPeso id="bigChart" label="Gráfico do peso ao longo do tempo" /></div>
          </div>
          <div {...dbReg.card('card')}>
            <div className="chead" onClick={dbReg.onClickTitulo}><h3>Registros</h3>{dbReg.botao}</div>
            {L.length ? (
              <div className="pg-tab">
                <table>
                  <thead><tr><th>Data</th><th className="n">Peso</th><th className="n">Cintura</th><th>Obs.</th><th><span className="sr">Ações</span></th></tr></thead>
                  <tbody>
                    {L.map((r) => (
                      <tr key={r.data}>
                        <td>{br(r.data)}</td>
                        <td className="n">{`${nf(uC(r.peso))} ${U}`}</td>
                        <td className="n">{typeof r.cint === 'number' ? nf(r.cint) + ' cm' : '—'}</td>
                        <td>{r.nota || ''}</td>
                        <td className="n"><button className="btn ghost sm" aria-label={`Apagar registro de ${br(r.data)}`} onClick={() => void apagar(r.data)}><Icone nome="lixo" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="note">Nenhum registro ainda.</p>}
          </div>
        </div>
        <div className="grid pg-col">
          <div className="advice"><b>{cs.t}</b><p>{cs.p}</p></div>
          <div {...dbRes.card('card')}>
            <div className="chead" onClick={dbRes.onClickTitulo}><h3>Resumo</h3>{dbRes.botao}</div>
            <div className="mcards pg-mc">
              <div><b>{t ? nf(uC(t.ult.peso)) + ' ' + U : '—'}</b><span>último peso</span></div>
              <div><b>{t && t.m7 ? nf(uC(t.m7)) + ' ' + U : '—'}</b><span>média 7 dias</span></div>
              <div><b>{t && t.n > 1 ? (t.ult.peso - t.ini.peso > 0 ? '+' : '') + nf(uC(t.ult.peso - t.ini.peso)) + ' ' + U : '—'}</b><span>desde o início</span></div>
              <div><b>{t ? t.n : 0}</b><span>pesagens</span></div>
            </div>
          </div>
          <div className="card" data-cortado="" data-dobra="">
            <div className="chead"><h3>Como medir</h3></div>
            <p className="note">Pese-se 2 ou 3 vezes por semana, ao acordar e depois de ir ao banheiro. A cintura deve ser medida a cada 2 semanas, com a fita na altura do umbigo e sem encolher a barriga.</p>
          </div>
        </div>
      </div>
    </>
  );
}
