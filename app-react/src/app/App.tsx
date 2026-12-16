import { useEffect } from 'react';
import { TelaLogin } from '../features/login/TelaLogin';
import { Carregando } from '../shared/ui/Carregando';
import { jaEntrou, marcarEntrou, parte, quandoLivre, telaEmParte } from '../shared/ui/Partes';
import { useSessao } from './sessao';
import { useView } from './rotas';
import { configurarUso } from '../services/uso';

/** telas do app num arquivo à parte (ver shared/ui/Partes) */
export const carregarConta = parte(() => import('./AppConta'));
const AppConta = telaEmParte(() => carregarConta().then((m) => m.AppConta));
// quem já entrou neste aparelho precisa das telas: o download começa já, junto com o resto
if (jaEntrou()) void carregarConta().catch(() => {});

export function App() {
  const s = useSessao();
  const { estado } = s;
  const view = useView(estado.dados.admin);
  useEffect(() => { configurarUso({ view }); }, [view]);
  const emApp = estado.modo === 'app';

  // ao trocar entre entrada e app, volta ao topo (como mostra() no original)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [emApp]);
  // lembra que este aparelho tem conta (adianta o download das telas na próxima abertura)
  useEffect(() => { if (estado.modo === 'app' && !estado.demo) marcarEntrou(true); else if (estado.modo === 'fora') marcarEntrou(false); }, [estado.modo, estado.demo]);
  // visitante: baixa as telas quando o navegador estiver livre, para "Entrar" e a demonstração abrirem sem espera
  useEffect(() => (estado.modo === 'fora' ? quandoLivre(() => void carregarConta().catch(() => {}), 150) : undefined), [estado.modo]);
  // administrador: o painel vem num arquivo próprio, baixado assim que se sabe que é administrador
  useEffect(() => (estado.dados.admin ? quandoLivre(() => void carregarConta().then((m) => m.carregarAdmin()).catch(() => {}), 2000) : undefined), [estado.dados.admin]);

  if (estado.modo === 'carregando') return <Carregando />;
  if (estado.modo === 'fora') return <TelaLogin acoes={s} />;
  return <AppConta />;
}
