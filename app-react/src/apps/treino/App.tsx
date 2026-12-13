import { useEffect, useMemo } from 'react';
import { TelaLogin } from '../../features/login/TelaLogin';
import { Carregando } from '../../shared/ui/Carregando';
import { ShellTreino } from './Shell';
import { useViewT } from './rotas';
import { useSessaoTreino, type DadosTreino } from './sessao';
import { TelaInicioT } from './telas/TelaInicio';
import { useTelaTreino } from './telas/TelaTreino';
import { useTelaCardio } from './telas/TelaCardio';
import { useTelaProgresso } from './telas/TelaProgresso';
import { useTelaPerfil } from './telas/TelaPerfil';
import { useTelaMontar } from './telas/TelaMontar';
import { useVendas, VendasProviderBase } from '../../features/assinaturas/Vendas';
import { useEstadoExAl, useTelaAlongamentos, useTelaExercicios } from './telas/TelaExercicios';
import { resolverUnidade } from '../../shared/lib/unidades';
import { hoje } from '../../shared/lib/format';
import type { CtxHist } from '../../domain/treino/sessoes';

/** MeuTreino: entrada, carregamento e moldura com as telas já migradas. */
export function AppTreino() {
  const s = useSessaoTreino();
  const { estado } = s;
  const emApp = estado.modo === 'app';
  useEffect(() => { window.scrollTo(0, 0); }, [emApp]);
  if (estado.modo === 'carregando') return <Carregando />;
  if (estado.modo === 'fora') return <TelaLogin acoes={s} app="treino" />;
  return (
    <VendasProviderBase fonte={{ usuario: estado.usuario, demo: estado.demo, admin: false, banco: s.banco }}>
      <Telas d={estado.dados} />
    </VendasProviderBase>
  );
}

function Telas({ d }: { d: DadosTreino }) {
  const s = useSessaoTreino();
  const { estado } = s;
  const view = useViewT();
  // contexto das regras (o original lia tudo de S)
  const c = useMemo<CtxHist>(() => ({ cad: d.cad, cfg: d.cfg, plano: d.plano, hoje: hoje(), sess: d.sess as unknown as CtxHist['sess'], aero: d.aero as unknown as CtxHist['aero'], dias: d.dias, regT: d.regT, avalT: d.avalT, integra: d.integra, dieta: d.dieta }), [d]);
  const u = resolverUnidade(d.unid ?? (d.cfg.unid as string | undefined));
  const exal = useEstadoExAl();
  const treino = useTelaTreino(c, u, { setAlDia: exal.setAlDia });
  const exercicios = useTelaExercicios(c, u, exal);
  const alongamentos = useTelaAlongamentos(c, exal, treino.dia);
  const aerobio = useTelaCardio(c, treino.local);
  const progresso = useTelaProgresso(c, u, d.pront as never);
  const vendas = useVendas();
  const perfil = useTelaPerfil(c, u, treino.local, vendas.E);
  const montar = useTelaMontar(c, perfil);
  return (
    <ShellTreino
      view={view}
      demo={estado.demo}
      nome={estado.usuario?.nome ?? ''}
      email={estado.usuario?.email ?? ''}
      onAcao={(a) => { if (a === 'sair') void s.sair(); }}
      telas={{ inicio: <TelaInicioT c={c} nome={estado.usuario?.nome ?? ''} unid={d.unid} pront={d.pront} /> }}
      telasHtml={{ treino, exercicios, alongamentos, aerobio, progresso, perfil, montar }}
    />
  );
}
