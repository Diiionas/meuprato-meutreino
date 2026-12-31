/** MeuPrato: telas do app depois de entrar (parte baixada à parte do arquivo principal; ver shared/ui/Partes). */
import { useSessao } from './sessao';
import { useView } from './rotas';
import { useContexto } from './useContexto';
import { temPonto } from '../features/metas/Revisoes';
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
import { AvisoPlano, AvisoTeste, Bloqueio, useAcoes } from '../features/assinaturas/Planos';
import { parte, telaEmParte } from '../shared/ui/Partes';

/** painel do administrador: arquivo próprio, só baixado por quem é administrador */
export const carregarAdmin = parte(() => import('../features/admin/TelaAdmin'));
const TelaAdmin = telaEmParte(() => carregarAdmin().then((m) => m.TelaAdmin));

export function AppConta() {
  const s = useSessao();
  const { estado } = s;
  const view = useView(estado.dados.admin);
  const nov = useNovidades();
  const ass = useAcoes();
  const ponto = temPonto(useContexto());
  return (
    <>
    <Shell
      ponto={ponto}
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
      podeRegistrar={() => ass.exigir('Registrar', 'prato')}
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
