import { useEffect } from 'react';
import { TelaLogin } from '../features/login/TelaLogin';
import { Carregando } from '../shared/ui/Carregando';
import { useSessao } from './sessao';
import { useView } from './rotas';
import { configurarUso } from '../services/uso';
import { Shell } from './shell/Shell';
import { TelaInicio } from '../features/inicio/TelaInicio';
import { TelaDieta } from '../features/dieta/TelaDieta';
import { TelaAvaliacao } from '../features/avaliacao/TelaAvaliacao';
import { TelaPerfil } from '../features/perfil/TelaPerfil';
import { TelaAdmin } from '../features/admin/TelaAdmin';
import { TelaMetas } from '../features/metas/TelaMetas';
import { TelaProgresso } from '../features/progresso/TelaProgresso';
import { FolhaRegistro } from '../features/registro/FolhaRegistro';
import { AoEntrar } from '../features/consentimento/Consentimento';
import { useNovidades } from '../features/novidades/Novidades';
import { AvisoPlano, AvisoTeste, Bloqueio, useAcoes } from '../features/assinaturas/Planos';

export function App() {
  const s = useSessao();
  const { estado } = s;
  const view = useView(estado.dados.admin);
  useEffect(() => { configurarUso({ view }); }, [view]);
  const nov = useNovidades();
  const ass = useAcoes();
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
        else if (a === 'meu-plano') ass.abrirMeuPlano();
      }}
      bloqueio={<Bloqueio view={view} />}
      telas={{
        // avisos de plano e de teste ficam no começo da tela (o original os inseria depois de desenhar)
        inicio: <><AvisoPlano view="inicio" /><AvisoTeste /><TelaInicio /></>,
        dieta: <><AvisoPlano view="dieta" /><TelaDieta /></>,
        progresso: <><AvisoPlano view="progresso" /><TelaProgresso /></>,
        metas: <><AvisoPlano view="metas" /><TelaMetas /></>,
        avaliacao: <><AvisoPlano view="avaliacao" /><TelaAvaliacao /></>,
        perfil: <TelaPerfil />,
        admin: <TelaAdmin />,
      }}
    />
    <FolhaRegistro />
    <AoEntrar />
    </>
  );
}
