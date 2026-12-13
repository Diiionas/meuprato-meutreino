import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FolhaRegistroT } from './FolhaRegistro';
import { folhaRegistroHtml } from '../../domain/treino/folhaRegistro';
import { configurarUso, registrarEvento } from '../../services/uso';
import { useNovidadesBase } from '../../features/novidades/Novidades';
import { consentOk, usePedirConsentimento } from '../../features/consentimento/Consentimento';
import { usePrivacidade } from '../../features/perfil/Privacidade';
import { TelaLogin } from '../../features/login/TelaLogin';
import { Carregando } from '../../shared/ui/Carregando';
import { ShellTreino } from './Shell';
import { useViewT } from './rotas';
import { useSessaoTreino, type DadosTreino } from './sessao';
import { TelaInicioT, useSalvarPesoT } from './telas/TelaInicio';
import { useTelaTreino } from './telas/TelaTreino';
import { useTelaCardio } from './telas/TelaCardio';
import { useTelaProgresso } from './telas/TelaProgresso';
import { useTelaPerfil } from './telas/TelaPerfil';
import { useTelaMontar } from './telas/TelaMontar';
import { useVendas, VendasProviderBase } from '../../features/assinaturas/Vendas';
import { AvisoPlano, AvisoTeste, Bloqueio, useAcoes } from '../../features/assinaturas/Planos';
import { avisoPlanoHtml } from './avisoPlano';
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
  return <Telas d={estado.dados} />;
}

/** assinaturas do MeuTreino (como no MeuPrato, por fora do diálogo, para os planos abrirem nele) */
export function VendasTreino({ children }: { children: ReactNode }) {
  const s = useSessaoTreino();
  const { estado } = s;
  return <VendasProviderBase app="treino" fonte={{ usuario: estado.modo === 'app' ? estado.usuario : null, demo: estado.demo, admin: estado.dados.admin, banco: s.banco }}>{children}</VendasProviderBase>;
}

function Telas({ d }: { d: DadosTreino }) {
  const s = useSessaoTreino();
  const { estado } = s;
  const view = useViewT();
  useEffect(() => { configurarUso({ view }); if (view === 'aerobio') void registrarEvento('aerobio_visto'); }, [view]);
  // contexto das regras (o original lia tudo de S)
  const c = useMemo<CtxHist>(() => ({ cad: d.cad, cfg: d.cfg, plano: d.plano, hoje: hoje(), sess: d.sess as unknown as CtxHist['sess'], aero: d.aero as unknown as CtxHist['aero'], dias: d.dias, regT: d.regT, avalT: d.avalT, integra: d.integra, dieta: d.dieta }), [d]);
  const u = resolverUnidade(d.unid ?? (d.cfg.unid as string | undefined));
  const exal = useEstadoExAl();
  const dorRef = useRef<((m: Record<string, unknown>, msg: string) => Promise<void>) | null>(null);
  const treino = useTelaTreino(c, u, { setAlDia: exal.setAlDia, dorAplicar: (m, msg) => dorRef.current ? dorRef.current(m, msg) : Promise.resolve() });
  const exercicios = useTelaExercicios(c, u, exal);
  const alongamentos = useTelaAlongamentos(c, exal, treino.dia);
  const aerobio = useTelaCardio(c, treino.local);
  const progresso = useTelaProgresso(c, u, d.pront as never);
  const vendas = useVendas();
  const ac = useAcoes();
  const nov = useNovidadesBase({ app: 'treino', usuario: estado.usuario, demo: estado.demo, banco: s.banco, temDados: () => !!s.estado.dados.plano });
  // ao entrar na conta, como no original: novidades da versão, comentário periódico ou convite para instalar
  const novFeito = useRef(false);
  const pedirConsent = usePedirConsentimento();
  useEffect(() => {
    if (novFeito.current || estado.demo) return;
    novFeito.current = true;
    nov.talvezNovidades();
    const uid = estado.usuario?.uid;
    if (uid && estado.dados.consentLido && !consentOk(estado.dados.consent)) setTimeout(() => pedirConsent({ app: 'treino', banco: s.banco, uid, aoGravar: (c) => s.mudar({ consent: c }) }, () => void s.sair()), 400);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // o exigir da sessão passa a verificar a assinatura (abre os planos quando não há acesso)
  s.definirExigir((r) => ac.exigir(r, 'treino'));
  const priv = usePrivacidade({ app: 'treino', banco: s.banco, usuario: estado.usuario, demo: estado.demo });
  const perfil = useTelaPerfil(c, u, treino.local, vendas.E, nov, priv);
  dorRef.current = perfil.dorAplicarCfg;
  const montar = useTelaMontar(c, perfil);
  // folha "O que você quer registrar?" (botão Registrar das sub-abas)
  const [folha, setFolha] = useState<string | null>(null);
  const salvarPesoT = useSalvarPesoT(c, u);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      const b = (e.target as Element).closest('[data-act="b-reg"]');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      setFolha(null);
      setTimeout(() => setFolha(folhaRegistroHtml(c, treino.ativoDia(), u)), 0);
    };
    document.addEventListener('click', h, true);
    return () => document.removeEventListener('click', h, true);
  });
  useEffect(() => {
    const h = (e: MouseEvent) => {
      const b = (e.target as Element).closest<HTMLElement>('section[id^="v-"] [data-act]');
      if (!b || !b.closest('.avplano') || b.closest('#v-inicio')) return;
      e.preventDefault();
      if (b.dataset.act === 'meu-plano') { ac.abrirMeuPlano(); return; }
      if (b.dataset.act === 'avpl-x') { try { localStorage.setItem('avpl', b.dataset.k + '|' + vendas.hj); } catch { /* sem armazenamento */ } b.closest('.avplano')?.remove(); }
    };
    document.addEventListener('click', h, true);
    return () => document.removeEventListener('click', h, true);
  });
  return (
    <ShellTreino
      view={view}
      demo={estado.demo}
      nome={estado.usuario?.nome ?? ''}
      email={estado.usuario?.email ?? ''}
      onAcao={(a) => { if (a === 'sair') void s.sair(); else if (a === 'meu-plano') ac.abrirMeuPlano(); else if (a === 'novidades') nov.mostraNovidades(); }}
      bloqueio={<><Bloqueio view={view} /><FolhaRegistroT html={folha} fechar={() => setFolha(null)} acoes={{
        comecar: treino.comecar, irTreino: () => { location.hash = '#treino'; }, aeReg: () => aerobio.abrirReg('', '', '', ''),
        dor: () => perfil.abrirDor(null), salvarPeso: (id, fecharFolha) => void salvarPesoT(id, fecharFolha),
      }} /></>}
      avisoHtml={(k) => avisoPlanoHtml(vendas.E, 'treino', vendas.hj, k)}
      telas={{ inicio: <><AvisoPlano view="inicio" /><AvisoTeste /><TelaInicioT c={c} nome={estado.usuario?.nome ?? ''} unid={d.unid} pront={d.pront} comecar={treino.comecar} aqAbrir={aerobio.abrirAqRapido} verSaude={() => perfil.abrirWiz(2)} /></> }}
      telasHtml={{ treino, exercicios, alongamentos, aerobio, progresso, perfil, montar }}
    />
  );
}
