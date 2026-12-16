import { useEffect, type ReactNode } from 'react';
import { TelaLogin } from '../../features/login/TelaLogin';
import { Carregando } from '../../shared/ui/Carregando';
import { jaEntrou, marcarEntrou, parte, quandoLivre, telaEmParte } from '../../shared/ui/Partes';
import { useSessaoTreino } from './sessao';
import { VendasProviderBase } from '../../features/assinaturas/Vendas';

/** telas do app num arquivo à parte (ver shared/ui/Partes) */
export const carregarTelas = parte(() => import('./Telas'));
const Telas = telaEmParte(() => carregarTelas().then((m) => m.Telas));
// quem já entrou neste aparelho precisa das telas: o download começa já, junto com o resto
if (jaEntrou()) void carregarTelas().catch(() => {});

/** MeuTreino: entrada, carregamento e moldura com as telas já migradas. */
export function AppTreino() {
  const s = useSessaoTreino();
  const { estado } = s;
  const emApp = estado.modo === 'app';
  useEffect(() => { window.scrollTo(0, 0); }, [emApp]);
  // lembra que este aparelho tem conta (adianta o download das telas na próxima abertura)
  useEffect(() => { if (estado.modo === 'app' && !estado.demo) marcarEntrou(true); else if (estado.modo === 'fora') marcarEntrou(false); }, [estado.modo, estado.demo]);
  // visitante: baixa as telas quando o navegador estiver livre, para "Entrar" e a demonstração abrirem sem espera
  useEffect(() => (estado.modo === 'fora' ? quandoLivre(() => void carregarTelas().catch(() => {}), 150) : undefined), [estado.modo]);
  if (estado.modo === 'carregando') return <Carregando />;
  if (estado.modo === 'fora') return <TelaLogin acoes={s} app="treino" />;
  return <Telas d={estado.dados} />;
}

/** assinaturas do MeuTreino (como no MeuPrato, por fora do diálogo, para os planos abrirem nele) */
export function VendasTreino({ children }: { children: ReactNode }) {
  const s = useSessaoTreino();
  const { estado } = s;
  return <VendasProviderBase app="treino" fonte={{ usuario: estado.modo === 'app' ? estado.usuario : null, demo: estado.demo, admin: estado.dados.admin, banco: s.banco }}>{children}</VendasProviderBase>;
}

