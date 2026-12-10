import { useEffect } from 'react';
import { TelaLogin } from '../../features/login/TelaLogin';
import { Carregando } from '../../shared/ui/Carregando';
import { ShellTreino } from './Shell';
import { useViewT } from './rotas';
import { useSessaoTreino } from './sessao';
import { TelaInicioT } from './telas/TelaInicio';
import { hoje } from '../../shared/lib/format';
import type { CtxHist } from '../../domain/treino/sessoes';

/** MeuTreino: entrada, carregamento e moldura. As telas entram nas próximas etapas da migração. */
export function AppTreino() {
  const s = useSessaoTreino();
  const { estado } = s;
  const view = useViewT();
  const emApp = estado.modo === 'app';
  useEffect(() => { window.scrollTo(0, 0); }, [emApp]);

  if (estado.modo === 'carregando') return <Carregando />;
  const d = estado.dados;
  // contexto das regras (o original lia tudo de S)
  const c: CtxHist = { cad: d.cad, cfg: d.cfg, plano: d.plano, hoje: hoje(), sess: d.sess as unknown as CtxHist['sess'], aero: d.aero as unknown as CtxHist['aero'], dias: d.dias, regT: d.regT, avalT: d.avalT, integra: d.integra, dieta: d.dieta };
  if (estado.modo === 'fora') return <TelaLogin acoes={s} app="treino" />;
  return (
    <ShellTreino
      view={view}
      demo={estado.demo}
      nome={estado.usuario?.nome ?? ''}
      email={estado.usuario?.email ?? ''}
      onAcao={(a) => { if (a === 'sair') void s.sair(); }}
      telas={{ inicio: <TelaInicioT c={c} nome={estado.usuario?.nome ?? ''} unid={d.unid} pront={d.pront} /> }}
    />
  );
}
