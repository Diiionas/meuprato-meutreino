import { useEffect } from 'react';
import { TelaLogin } from '../../features/login/TelaLogin';
import { Carregando } from '../../shared/ui/Carregando';
import { ShellTreino } from './Shell';
import { useViewT } from './rotas';
import { useSessaoTreino } from './sessao';

/** MeuTreino: entrada, carregamento e moldura. As telas entram nas próximas etapas da migração. */
export function AppTreino() {
  const s = useSessaoTreino();
  const { estado } = s;
  const view = useViewT();
  const emApp = estado.modo === 'app';
  useEffect(() => { window.scrollTo(0, 0); }, [emApp]);

  if (estado.modo === 'carregando') return <Carregando />;
  if (estado.modo === 'fora') return <TelaLogin acoes={s} app="treino" />;
  return (
    <ShellTreino
      view={view}
      demo={estado.demo}
      nome={estado.usuario?.nome ?? ''}
      email={estado.usuario?.email ?? ''}
      onAcao={(a) => { if (a === 'sair') void s.sair(); }}
      telas={{}}
    />
  );
}
