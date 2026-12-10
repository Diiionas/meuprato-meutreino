import { useEffect } from 'react';
import { TelaLogin } from '../features/login/TelaLogin';
import { Carregando } from '../shared/ui/Carregando';
import { useSessao } from './sessao';
import { useView } from './rotas';
import { Shell } from './shell/Shell';
import { TelaInicio } from '../features/inicio/TelaInicio';
import { TelaDieta } from '../features/dieta/TelaDieta';
import { TelaAvaliacao } from '../features/avaliacao/TelaAvaliacao';
import { TelaPerfil } from '../features/perfil/TelaPerfil';
import { TelaMetas } from '../features/metas/TelaMetas';
import { TelaProgresso } from '../features/progresso/TelaProgresso';
import { FolhaRegistro } from '../features/registro/FolhaRegistro';
import { AoEntrar } from '../features/consentimento/Consentimento';
import { useNovidades } from '../features/novidades/Novidades';

export function App() {
  const s = useSessao();
  const { estado } = s;
  const view = useView(estado.dados.admin);
  const nov = useNovidades();
  const emApp = estado.modo === 'app';

  // ao trocar entre entrada e app, volta ao topo (como mostra() no original)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [emApp]);

  if (estado.modo === 'carregando') return <Carregando />;
  if (estado.modo === 'fora') return <TelaLogin acoes={s} />;
  return (
    <>
    <Shell
      view={view}
      admin={estado.dados.admin}
      demo={estado.demo}
      nome={estado.usuario?.nome ?? ''}
      email={estado.usuario?.email ?? ''}
      onAcao={(a) => {
        if (a === 'sair') void s.sair();
        else if (a === 'novidades') nov.mostraNovidades();
      }}
      telas={{ inicio: <TelaInicio />, dieta: <TelaDieta />, progresso: <TelaProgresso />, metas: <TelaMetas />, avaliacao: <TelaAvaliacao />, perfil: <TelaPerfil /> }}
    />
    <FolhaRegistro />
    <AoEntrar />
    </>
  );
}
