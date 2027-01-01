/** MeuTreino: telas do app depois de entrar (parte baixada à parte do arquivo principal; ver shared/ui/Partes). */
import { PASSO } from '../../domain/treino/questionario';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FolhaRegistroT } from './FolhaRegistro';
import { folhaRegistroHtml } from '../../domain/treino/folhaRegistro';
import { configurarUso, registrarEvento } from '../../services/uso';
import { useNovidadesBase } from '../../features/novidades/Novidades';
import { consentOk, usePedirConsentimento } from '../../features/consentimento/Consentimento';
import { usePrivacidade } from '../../features/perfil/Privacidade';
import { ShellTreino } from './Shell';
import { useViewT } from './rotas';
import { useSessaoTreino, type DadosTreino } from './sessao';
import { exAnimLoop } from '../../domain/treino/demonstracao';
import { TelaInicioT, useSalvarPesoT } from './telas/TelaInicio';
import { useTelaTreino } from './telas/TelaTreino';
import { useTelaCardio } from './telas/TelaCardio';
import { useTelaProgresso } from './telas/TelaProgresso';
import { useTelaPerfil } from './telas/TelaPerfil';
import { useTelaMontar } from './telas/TelaMontar';
import { useVendas } from '../../features/assinaturas/Vendas';
import { AvisoPlano, AvisoTeste, Bloqueio, useAcoes } from '../../features/assinaturas/Planos';
import { avisoPlanoHtml } from './avisoPlano';
import { useEstadoExAl, useTelaAlongamentos, useTelaExercicios } from './telas/TelaExercicios';
import { resolverUnidade } from '../../shared/lib/unidades';
import { hoje } from '../../shared/lib/format';
import type { CtxHist } from '../../domain/treino/sessoes';

// demonstrações em 2 quadros: um laço só para a página, como no original (começa quando as telas chegam)
exAnimLoop();

export function Telas({ d }: { d: DadosTreino }) {
  const s = useSessaoTreino();
  const { estado } = s;
  const view = useViewT();
  useEffect(() => { configurarUso({ view }); if (view === 'aerobio') void registrarEvento('aerobio_visto'); }, [view]);
  // contexto das regras (o original lia tudo de S)
  const c = useMemo<CtxHist>(() => ({ cad: d.cad, cfg: d.cfg, plano: d.plano, hoje: hoje(), sess: d.sess as unknown as CtxHist['sess'], aero: d.aero as unknown as CtxHist['aero'], dias: d.dias, regT: d.regT, avalT: d.avalT, integra: d.integra, dieta: d.dieta }), [d]);
  const u = resolverUnidade(d.unid ?? (d.cfg.unid as string | undefined));
  const exal = useEstadoExAl();
  const dorRef = useRef<((m: Record<string, unknown>, msg: string) => Promise<void>) | null>(null);
  const cardioRef = useRef<((e: Event) => void) | null>(null);
  const treino = useTelaTreino(c, u, { setAlDia: exal.setAlDia, cardio: (e) => cardioRef.current?.(e), dorAplicar: (m, msg) => dorRef.current ? dorRef.current(m, msg) : Promise.resolve() });
  const exercicios = useTelaExercicios(c, u, exal);
  const alongamentos = useTelaAlongamentos(c, exal, treino.dia);
  const aerobio = useTelaCardio(c, treino.local);
  cardioRef.current = aerobio.onClick ?? null;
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
  // fora do Perfil, o pedido "só o Perfil" acaba: "Começar agora" volta a abrir o questionário
  // links diretos para o Perfil (menu, Configurações, tela de assinatura) mostram o Perfil, não o questionário
  const perfilRef = useRef(perfil); perfilRef.current = perfil;
  useEffect(() => {
    const h = (e: MouseEvent) => { const a = (e.target as Element).closest('a[href="#perfil"]'); if (a && !a.hasAttribute('data-act')) perfilRef.current.verPerfil(true); };
    document.addEventListener('click', h, true);
    return () => document.removeEventListener('click', h, true);
  }, []);
  useEffect(() => { if (view !== 'perfil') perfil.verPerfil(false); }, [view]); // eslint-disable-line react-hooks/exhaustive-deps
  const montar = useTelaMontar(c, perfil);
  // folha "O que você quer registrar?" (botão Registrar das sub-abas)
  const [folha, setFolha] = useState<string | null>(null);
  const salvarPesoT = useSalvarPesoT(c, u);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      const b = (e.target as Element).closest('[data-act="b-reg"]');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      if (!ac.exigir('Registrar', 'treino')) return;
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
      onAcao={(a) => { if (a === 'sair') void s.sair(); else if (a === 'meu-plano') ac.abrirMeuPlano(); else if (a === 'perfil') perfil.verPerfil(true); else if (a === 'novidades') nov.mostraNovidades(); }}
      bloqueio={<><Bloqueio view={view} /><FolhaRegistroT html={folha} fechar={() => setFolha(null)} acoes={{
        comecar: treino.comecar, irTreino: () => { location.hash = '#treino'; }, aeReg: () => aerobio.abrirReg('', '', '', ''),
        dor: () => perfil.abrirDor(null), salvarPeso: (id, fecharFolha) => void salvarPesoT(id, fecharFolha),
      }} /></>}
      avisoHtml={(k) => avisoPlanoHtml(vendas.E, 'treino', vendas.hj, k)}
      telas={{ inicio: <><AvisoPlano view="inicio" /><AvisoTeste /><TelaInicioT c={c} nome={estado.usuario?.nome ?? ''} unid={d.unid} pront={d.pront} comecar={treino.comecar} aqAbrir={aerobio.abrirAqRapido} verSaude={() => perfil.abrirWiz(PASSO.seguranca)} /></> }}
      telasHtml={{ treino, exercicios, alongamentos, aerobio, progresso, perfil, montar }}
    />
  );
}
