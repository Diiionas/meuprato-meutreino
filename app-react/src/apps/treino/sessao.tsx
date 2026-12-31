/**
 * Sessão do MeuTreino: conta, modo demonstração e dados do usuário (cadastro compartilhado com o MeuPrato, configuração
 * e plano do treino, sessões, aeróbios, histórico de treinos, dias e dieta). Substitui o objeto global S do original
 * (iniciar() e ouvintes); as telas leem por hooks e gravam pelo banco.
 */
import { treinoVencido } from '../../domain/treino/treinoAtivo';
import { ADMIN_UID } from '../../services/firebase/config';
import { configurarUso, registrarConta } from '../../services/uso';
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { autenticacao, type UsuarioSessao } from '../../features/conta/autenticacao';
import type { PlanoGerado } from '../../domain/treino/montagem';
import type { CadTreino, CfgTreino } from '../../domain/treino/tipos';
import type { RespostaProntidao } from '../../domain/contexto';
import type { Banco } from '../../services/dados/banco';
import { limpa } from '../../services/dados/banco';
import { criarBancoFirestore } from '../../services/dados/firestore';
import { criarBancoMemoria } from '../../services/dados/memoria';
import { clienteFirebase } from '../../services/firebase/cliente';
import { hoje } from '../../shared/lib/format';
import { useToast } from '../../shared/ui/Toasts';
import { UID_DEMO_TREINO } from './demo-id';

/** Caminhos no Firestore (iguais aos do MeuTreino original). */
export const caminhosTreino = (uid: string) => ({
  perfil: `users/${uid}`,
  cfg: `users/${uid}/treino/config`,
  plano: `users/${uid}/treino/plano`,
  sess: `users/${uid}/sessoes`,
  dias: `users/${uid}/dias`,
  dieta: `users/${uid}/dados/plano`,
  treinos: `users/${uid}/treinos`,
  aero: `users/${uid}/aerobio`,
});

type Doc = Record<string, unknown> & { id: string };
export interface DadosTreino {
  cad: CadTreino;
  cfg: CfgTreino;
  plano: PlanoGerado | null;
  sess: Record<string, Doc>;
  aero: Record<string, Doc>;
  treinos: Doc[];
  dias: Record<string, Record<string, unknown>>;
  dieta: Record<string, unknown> | null;
  consent: unknown;
  /** o perfil foi lido (S.consentLido do original): só então pede o consentimento */
  consentLido: boolean;
  /** administrador (S.admin do original: o UID do dono ou admins/{uid}; nunca na demonstração) */
  admin: boolean;
  integra: Record<string, boolean>;
  unid?: 'kg' | 'lb';
  sessOk: boolean;
  aeroOk: boolean;
  /** prontidão diária (users/{uid}/prontidao), pesagens e avaliações do MeuPrato (com a integração ligada) */
  pront: Record<string, RespostaProntidao>;
  regT: Record<string, Record<string, unknown>>;
  avalT: Doc[];
}
export interface EstadoSessaoTreino {
  modo: 'carregando' | 'fora' | 'app';
  demo: boolean;
  usuario: UsuarioSessao | null;
  dados: DadosTreino;
}
const VAZIO: DadosTreino = { cad: {}, cfg: {}, plano: null, sess: {}, aero: {}, treinos: [], dias: {}, dieta: null, consent: null, consentLido: false, admin: false, integra: {}, sessOk: false, aeroOk: false, pront: {}, regT: {}, avalT: [] };

type Acao =
  | { t: 'carregando'; usuario: UsuarioSessao; demo: boolean }
  | { t: 'fora' }
  | { t: 'pronto'; parcial: Partial<DadosTreino> }
  | { t: 'dados'; parcial: Partial<DadosTreino> }
  | { t: 'nome'; nome: string };
function redutor(s: EstadoSessaoTreino, a: Acao): EstadoSessaoTreino {
  switch (a.t) {
    case 'carregando': return { modo: 'carregando', demo: a.demo, usuario: a.usuario, dados: { ...VAZIO } };
    case 'fora': return { modo: 'fora', demo: false, usuario: null, dados: { ...VAZIO } };
    case 'pronto': return { ...s, modo: 'app', dados: { ...s.dados, ...a.parcial } };
    case 'dados': return { ...s, dados: { ...s.dados, ...a.parcial } };
    case 'nome': return s.usuario ? { ...s, usuario: { ...s.usuario, nome: a.nome } } : s;
  }
}

interface Contexto {
  estado: EstadoSessaoTreino;
  banco: Banco | null;
  mudar(parcial: Partial<DadosTreino>): void;
  entrar(email: string, senha: string): Promise<void>;
  criar(email: string, senha: string, nome: string): Promise<void>;
  entrarGoogle(): Promise<void>;
  recuperarSenha(email: string): Promise<void>;
  demonstracao(): void;
  sair(): Promise<void>;
  /** grava a configuração do treino inteira (salvarCfg do original); false se não deu certo */
  salvarCfg(cfg: CfgTreino): Promise<boolean>;
  /** grava um documento com 2 tentativas (put do original); false se não deu certo */
  gravar(caminho: string, dados: Record<string, unknown>, merge?: boolean): Promise<boolean>;
  /**
   * Recurso pago (exigir('treino', recurso) do original): verifica a assinatura e, sem acesso, abre os planos.
   */
  exigir(recurso: string): boolean;
  /** quem verifica a assinatura (as telas registram o exigir das assinaturas; antes disso, libera) */
  definirExigir(f: ((recurso: string) => boolean) | null): void;
  /** liga ou desliga um compartilhamento com o MeuPrato (salvarIntegra e aoMudarIntegra do original) */
  salvarIntegra(k: string, v: boolean): Promise<void>;
}
const Ctx = createContext<Contexto | null>(null);
/** Só para testes de componentes. */
export const SessaoTreinoCtxTeste = Ctx;

/** Treino em andamento guardado no aparelho (lerAtivo do original). */
const LS = 'mt_ativo_';
export function lerAtivo(uid: string): { dia: string; ini: number; data?: string } | null {
  try {
    const x = JSON.parse(localStorage.getItem(LS + uid) || 'null');
    return x && x.dia && x.ini ? x : null;
  } catch {
    return null;
  }
}

/** grava com uma segunda tentativa depois de 0,8 s, como o put() do original */
async function put(b: Banco | null, caminho: string, dados: Record<string, unknown>, merge?: boolean): Promise<boolean> {
  if (!b) return false;
  for (let i = 0; i < 2; i++) {
    try { await b.gravar(caminho, dados, merge ? { merge: true } : undefined); return true; } catch { if (i) return false; await new Promise((r) => setTimeout(r, 800)); }
  }
  return false;
}

export function SessaoTreinoProvider({ children }: { children: ReactNode }) {
  const [estado, despachar] = useReducer(redutor, { modo: 'carregando', demo: false, usuario: null, dados: VAZIO });
  const toast = useToast();
  const banco = useRef<Banco | null>(null);
  const parar = useRef<(() => void)[]>([]);
  const demoRef = useRef(false);

  const pararRegT = useRef<(() => void)[]>([]);
  const exigirRef = useRef<((recurso: string) => boolean) | null>(null);
  const encerrar = () => { parar.current.forEach((f) => f()); parar.current = []; pararRegT.current.forEach((f) => f()); pararRegT.current = []; };
  const ouvirRegT = (uid: string, b: Banco) => {
    pararRegT.current.forEach((f) => f());
    pararRegT.current = [
      b.observar<Record<string, unknown>>(`users/${uid}/registros`, (d) => despachar({ t: 'dados', parcial: { regT: Object.fromEntries(d.map((x) => [x.id, x.data])) } })),
      b.observar<Record<string, unknown>>(`users/${uid}/avaliacoes`, (d) => despachar({ t: 'dados', parcial: { avalT: d.map((x) => ({ id: x.id, ...x.data })) } })),
    ];
  };

  const iniciar = useCallback(async (u: UsuarioSessao | null, b: Banco | null) => {
    encerrar();
    if (!u || !b) { banco.current = null; configurarUso({ uid: null, db: null }); despachar({ t: 'fora' }); return; }
    banco.current = b;
    despachar({ t: 'carregando', usuario: u, demo: demoRef.current });
    const c = caminhosTreino(u.uid), parcial: Partial<DadosTreino> = {};
    // regras do treino (arquivo das telas, baixado à parte): o download corre junto com a leitura dos dados
    const montagemP = import('../../domain/treino/montagem');
    const ouvir = (col: string, f: (d: Doc[]) => Partial<DadosTreino>) => parar.current.push(b.observar<Record<string, unknown>>(col, (d) => despachar({ t: 'dados', parcial: f(d.map((x) => ({ id: x.id, ...x.data }))) })));
    let ligados = false;
    const ligarBase = () => {
      if (ligados) return;
      ligados = true;
      ouvir(c.sess, (d) => ({ sess: Object.fromEntries(d.map((x) => [x.id, x])), sessOk: true }));
      ouvir(c.aero, (d) => ({ aero: Object.fromEntries(d.map((x) => [x.id, x])), aeroOk: true }));
      ouvir(c.treinos, (d) => ({ treinos: d }));
      ouvir(c.dias, (d) => ({ dias: Object.fromEntries(d.map(({ id, ...x }) => [id, x])) }));
      ouvir(`users/${u.uid}/prontidao`, (d) => ({ pront: Object.fromEntries(d.map(({ id, ...x }) => [id, x as RespostaProntidao])) }));
    };
    // abertura rápida: a cópia guardada no aparelho aparece na hora, e a leitura do servidor (que já está em andamento) confirma em seguida
    const servidor = Promise.all([b.ler<Record<string, unknown>>(c.perfil), b.ler<CfgTreino>(c.cfg), b.ler<PlanoGerado>(c.plano), b.ler<Record<string, unknown>>(c.dieta)]);
    servidor.catch(() => {});
    const [pL, cfL, plL] = b.lerLocal ? await Promise.all([b.lerLocal<Record<string, unknown>>(c.perfil), b.lerLocal<CfgTreino>(c.cfg), b.lerLocal<PlanoGerado>(c.plano)]) : [null, null, null];
    if (pL && cfL && plL && pL.consent && Object.keys((pL.cad as object) || {}).length) {
      await montagemP;
      if (banco.current !== b) return;
      despachar({ t: 'pronto', parcial: { consent: pL.consent, consentLido: true, integra: (pL.integra as Record<string, boolean>) || {}, cad: { ...(pL.cad as CadTreino) }, cfg: cfL, plano: plL, ...(pL.unid === 'kg' || pL.unid === 'lb' ? { unid: pL.unid } : {}) } });
      ligarBase();
    }
    try {
      const [p, cf, pl, di] = await servidor;
      if (p) {
        try {
          const I = window.I18N as unknown as { daConta?: (l: unknown, temCad: boolean, salvar: (l: string) => void) => void } | undefined;
          const cadP = p.cad as Record<string, unknown> | undefined;
          I?.daConta?.(p.idioma, !demoRef.current && !!(cadP && Object.keys(cadP).length), (l) => void b.gravar(c.perfil, { idioma: l }, { merge: true }).catch(() => {}));
        } catch {
          /* idioma: segue o do aparelho */
        }
      }
      parcial.consent = p ? p.consent || null : null;
      parcial.consentLido = true;
      parcial.integra = p ? (p.integra as Record<string, boolean>) || {} : {};
      if (p) parcial.cad = { ...((p.cad as CadTreino) || {}) };
      if (cf) parcial.cfg = cf;
      if (p && (p.unid === 'kg' || p.unid === 'lb')) {
        parcial.unid = p.unid;
        try { localStorage.setItem('unid_peso', p.unid); } catch { /* armazenamento indisponível */ }
      }
      if (pl) parcial.plano = pl;
      if (di && (parcial.integra || {}).nutricao !== false) parcial.dieta = di;
    } catch {
      toast('Não consegui ler seus dados. Verifique a internet e recarregue a página.', true);
    }
    if (banco.current !== b) return; // saiu da conta enquanto carregava
    // dias de superiores sem tríceps (planos antigos): ajusta ao entrar, se não houver treino em andamento
    const ativo = lerAtivo(u.uid);
    const emAndamento = ativo && !treinoVencido(ativo, hoje());
    const { repararBracos } = await montagemP;
    if (!emAndamento && parcial.plano && repararBracos({ cad: parcial.cad || {}, cfg: parcial.cfg || {}, plano: parcial.plano, hoje: hoje() }, parcial.plano)) {
      parcial.plano.alterado = hoje();
      b.gravar(c.plano, limpa(parcial.plano)).catch(() => {});
      setTimeout(() => toast('Seu treino foi ajustado: os dias de superiores agora incluem tríceps, dentro do tempo que você escolheu.'), 1600);
    }
    despachar({ t: 'pronto', parcial });
    // registro de uso (para o painel do administrador), como o registrarConta do original
    configurarUso({ app: 'treino', uid: u.uid, demo: demoRef.current, db: demoRef.current ? null : clienteFirebase().db, nome: u.nome });
    void registrarConta(u);
    // administrador: acesso liberado e detalhes de erro nos pagamentos (iniciarVendas do original)
    if (!demoRef.current) {
      if (u.uid === ADMIN_UID) despachar({ t: 'dados', parcial: { admin: true } });
      else b.ler(`admins/${u.uid}`).then((d) => { if (d) despachar({ t: 'dados', parcial: { admin: true } }); }).catch(() => {});
    }
    ligarBase();
    // pesagens e avaliações do MeuPrato (ouvirRegT do original), só com "Alimentação e peso" compartilhado
    if ((parcial.integra || {}).nutricao !== false) ouvirRegT(u.uid, b);
  }, [toast]);

  useEffect(() => {
    const real = criarBancoFirestore(clienteFirebase().db);
    const sair = autenticacao.observar((u) => { if (!demoRef.current) void iniciar(u, u ? real : null); });
    return () => { sair(); encerrar(); };
  }, [iniciar]);

  const valor = useMemo<Contexto>(() => ({
    estado,
    banco: banco.current,
    mudar: (parcial) => despachar({ t: 'dados', parcial }),
    entrar: (e, s) => autenticacao.entrar(e, s),
    async criar(e, s, n) { const nome = await autenticacao.criar(e, s, n); if (nome) despachar({ t: 'nome', nome }); },
    entrarGoogle: () => autenticacao.entrarGoogle(),
      recuperarSenha: (e) => autenticacao.recuperarSenha(e),
    demonstracao() {
      demoRef.current = true;
      location.hash = '#inicio';
      void import('./demo').then(({ semearDemoTreino }) => iniciar({ uid: UID_DEMO_TREINO, email: 'demonstracao@exemplo.com', nome: 'Visitante' }, criarBancoMemoria(semearDemoTreino())));
      toast('Bem-vindo à demonstração! Explore à vontade.');
    },
    async sair() {
      if (demoRef.current) { location.hash = ''; location.reload(); return; }
      await autenticacao.sair();
    },
    gravar: (caminho, dados, merge) => put(banco.current, caminho, dados, merge),
    exigir: (r) => (exigirRef.current ? exigirRef.current(r) : true),
    definirExigir: (f) => { exigirRef.current = f; },
    async salvarIntegra(k, v) {
      const u = estado.usuario, b = banco.current;
      if (!u || !b) return;
      const integra = { ...estado.dados.integra, [k]: v };
      despachar({ t: 'dados', parcial: { integra } });
      try { await b.gravar(`users/${u.uid}`, { integra }, { merge: true }); } catch { toast('Não consegui salvar. Verifique a internet.', true); }
      if (k !== 'nutricao') return;
      if (v) { let dieta: Record<string, unknown> | null = null; try { dieta = await b.ler<Record<string, unknown>>(caminhosTreino(u.uid).dieta); } catch { /* sem dieta */ } despachar({ t: 'dados', parcial: { dieta } }); ouvirRegT(u.uid, b); }
      else { pararRegT.current.forEach((f) => f()); pararRegT.current = []; despachar({ t: 'dados', parcial: { dieta: null, regT: {}, avalT: [] } }); }
    },
    salvarCfg: (cfg) => (estado.usuario ? put(banco.current, caminhosTreino(estado.usuario.uid).cfg, limpa(cfg as Record<string, unknown>)) : Promise.resolve(false)),
  }), [estado, iniciar, toast]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useSessaoTreino(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error('useSessaoTreino fora do SessaoTreinoProvider');
  return c;
}
