/**
 * Sessão: conta, modo demonstração e dados do usuário (perfil, plano, pesagens, dias, dietas, avaliações, comentários).
 * Substitui o objeto global S do original; as telas leem por hooks e gravam pelo repositório.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { autenticacao, type UsuarioSessao } from '../features/conta/autenticacao';
import { semearDemo, UID_DEMO } from '../features/demo/semente';
import { CATALOGO_BASE } from '../domain/alimentos/catalogo';
import { migrarPlano } from '../domain/alimentos/itens';
import type { Plano } from '../domain/alimentos/tipos';
import type { Cadastro } from '../domain/cadastro/questoes';
import type { AjustesMetas, Avaliacao, Registro } from '../domain/metas/tipos';
import type { RespostaProntidao, TreinoExterno } from '../domain/contexto';
import type { Dia } from '../domain/contexto';
import type { Banco } from '../services/dados/banco';
import { caminhos } from '../services/dados/caminhos';
import { criarBancoFirestore } from '../services/dados/firestore';
import { criarBancoMemoria } from '../services/dados/memoria';
import { criarRepositorio, type Repositorio } from '../services/dados/repositorio';
import { ADMIN_UID } from '../services/firebase/config';
import { clienteFirebase } from '../services/firebase/cliente';
import { useToast } from '../shared/ui/Toasts';
import { configurarUso, registrarConta } from '../services/uso';

export interface ItemComId<T> { id: string; dados: T }

export interface DadosUsuario {
  cad: Cadastro;
  aj: AjustesMetas;
  hist: { d: string; t: string }[];
  livres: { d: string; tipo: string }[];
  plano: Plano | null;
  reg: Record<string, Registro>;
  dias: Record<string, Dia>;
  dietas: (Record<string, unknown> & { id: string; criado?: string })[];
  avals: (Avaliacao & { id: string })[];
  coments: (Record<string, unknown> & { id: string; criado?: string })[];
  admin: boolean;
  unid?: 'kg' | 'lb';
  consent: unknown;
  /** compartilhamento entre os apps (users/{uid}.integra) */
  integra: Record<string, boolean>;
  /** prontidão diária (users/{uid}/prontidao) */
  pront: Record<string, RespostaProntidao>;
  /** treinos e aeróbios do MeuTreino (com o compartilhamento de treinos ligado) */
  sessT: Record<string, TreinoExterno>;
  aeroT: Record<string, TreinoExterno>;
}

export interface EstadoSessao {
  modo: 'carregando' | 'fora' | 'app';
  demo: boolean;
  usuario: UsuarioSessao | null;
  dados: DadosUsuario;
}

const VAZIO: DadosUsuario = { cad: {}, aj: {}, hist: [], livres: [], plano: null, reg: {}, dias: {}, dietas: [], avals: [], coments: [], admin: false, consent: null, integra: {}, pront: {}, sessT: {}, aeroT: {} };

type Acao =
  | { t: 'carregando'; usuario: UsuarioSessao; demo: boolean }
  | { t: 'fora' }
  | { t: 'pronto'; parcial: Partial<DadosUsuario> }
  | { t: 'dados'; parcial: Partial<DadosUsuario> }
  | { t: 'nome'; nome: string };

function redutor(s: EstadoSessao, a: Acao): EstadoSessao {
  switch (a.t) {
    case 'carregando':
      return { modo: 'carregando', demo: a.demo, usuario: a.usuario, dados: { ...VAZIO } };
    case 'fora':
      return { modo: 'fora', demo: false, usuario: null, dados: { ...VAZIO } };
    case 'pronto':
      return { ...s, modo: 'app', dados: { ...s.dados, ...a.parcial } };
    case 'dados':
      return { ...s, dados: { ...s.dados, ...a.parcial } };
    case 'nome':
      return s.usuario ? { ...s, usuario: { ...s.usuario, nome: a.nome } } : s;
  }
}

interface Contexto {
  estado: EstadoSessao;
  repo: Repositorio | null;
  banco: Banco | null;
  /** muda dados na tela na hora (a gravação é feita à parte, pelo repositório) */
  mudar(parcial: Partial<DadosUsuario>): void;
  /** dados mais recentes, mesmo antes de a tela redesenhar (para ações em sequência) */
  dadosAtuais(): DadosUsuario;
  entrar(email: string, senha: string): Promise<void>;
  criar(email: string, senha: string, nome: string): Promise<void>;
  entrarGoogle(): Promise<void>;
  recuperarSenha(email: string): Promise<void>;
  demonstracao(): void;
  sair(): Promise<void>;
  /** liga ou desliga a leitura dos treinos do MeuTreino (integração) */
  ouvirTreinos(ligar: boolean): void;
}

const Ctx = createContext<Contexto | null>(null);
/** Só para testes de componentes: fornece uma sessão falsa. */
export const SessaoCtxTeste = Ctx;


/** Mais recente primeiro, pelo campo de data (texto ISO), como no original. */
const porData = (campo: 'criado' | 'data') => (a: Record<string, unknown>, b: Record<string, unknown>) => (String(a[campo] ?? '') < String(b[campo] ?? '') ? 1 : -1);

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [estado, despachar0] = useReducer(redutor, { modo: 'carregando', demo: false, usuario: null, dados: VAZIO });
  const atual = useRef<DadosUsuario>(VAZIO);
  const despachar = useCallback((a: Acao) => {
    if (a.t === 'carregando' || a.t === 'fora') atual.current = { ...VAZIO };
    else if (a.t === 'pronto' || a.t === 'dados') atual.current = { ...atual.current, ...a.parcial };
    despachar0(a);
  }, []);
  const toast = useToast();
  const banco = useRef<Banco | null>(null);
  const parar = useRef<(() => void)[]>([]);
  const treinosParar = useRef<(() => void)[]>([]);
  const ligarTreinos = useRef<(ligar: boolean) => void>(() => {});
  const demoRef = useRef(false);

  const encerrarOuvintes = () => {
    treinosParar.current.forEach((f) => f());
    treinosParar.current = [];
    parar.current.forEach((f) => f());
    parar.current = [];
  };

  /** Carrega a conta (igual ao iniciar() original). */
  const iniciar = useCallback(
    async (u: UsuarioSessao | null, b: Banco | null) => {
      encerrarOuvintes();
      if (!u || !b) {
        banco.current = null;
        configurarUso({ uid: null, db: null });
        despachar({ t: 'fora' });
        return;
      }
      banco.current = b;
      despachar({ t: 'carregando', usuario: u, demo: demoRef.current });
      const c = caminhos(u.uid);
      let admin = demoRef.current || u.uid === ADMIN_UID;
      if (!admin && !demoRef.current) {
        try {
          admin = (await b.ler(c.admin)) != null;
        } catch {
          /* sem permissão: não é admin */
        }
      }
      const parcial: Partial<DadosUsuario> = { admin };
      try {
        const [p, pl] = await Promise.all([b.ler<Record<string, unknown>>(c.perfil), b.ler<Plano>(c.plano)]);
        if (p) {
          parcial.consent = p.consent || null;
          parcial.integra = (p.integra as Record<string, boolean>) || {};
          try {
            const I = window.I18N as unknown as { daConta?: (l: unknown, temCad: boolean, salvar: (l: string) => void) => void } | undefined;
            const cadP = p.cad as Record<string, unknown> | undefined;
            I?.daConta?.(p.idioma, !demoRef.current && !!(cadP && Object.keys(cadP).length), (l) => void b.gravar(c.perfil, { idioma: l }, { merge: true }).catch(() => {}));
          } catch {
            /* idioma: segue o do aparelho */
          }
          parcial.cad = { ...((p.cad as Cadastro) || {}) };
          parcial.aj = { ...((p.aj as AjustesMetas) || {}) };
          parcial.hist = Array.isArray(p.hist) ? (p.hist as DadosUsuario['hist']) : [];
          parcial.livres = Array.isArray(p.livres) ? (p.livres as DadosUsuario['livres']) : [];
          if (p.unid === 'kg' || p.unid === 'lb') {
            parcial.unid = p.unid;
            try {
              localStorage.setItem('unid_peso', p.unid);
            } catch {
              /* armazenamento indisponível */
            }
          }
        }
        if (pl) {
          parcial.plano = pl;
          if (migrarPlano(CATALOGO_BASE, pl)) void criarRepositorio(b, c).salvarPlano(pl as unknown as Record<string, unknown>);
        }
      } catch {
        toast('Não consegui ler seus dados. Verifique a internet e recarregue a página.', true);
      }
      despachar({ t: 'pronto', parcial });
      configurarUso({ uid: u.uid, demo: demoRef.current, db: demoRef.current ? null : clienteFirebase().db, nome: u.nome });
      void registrarConta(u);
      const ouvir = <T,>(col: string, f: (docs: { id: string; data: T }[]) => Partial<DadosUsuario>, filtro?: { campo: string; valor: unknown }) =>
        parar.current.push(b.observar<T>(col, (d) => despachar({ t: 'dados', parcial: f(d) }), filtro));
      ouvir<Registro>(c.registros, (d) => ({ reg: Object.fromEntries(d.map((x) => [x.id, x.data])) }));
      ouvir<Dia>(c.dias, (d) => ({ dias: Object.fromEntries(d.map((x) => [x.id, x.data])) }));
      ouvir<Avaliacao>(c.avaliacoes, (d) => ({ avals: d.map((x) => ({ id: x.id, ...x.data })).sort(porData('data')) }));
      ouvir<Record<string, unknown>>(c.comentarios, (d) => ({ coments: d.map((x) => ({ id: x.id, ...x.data }) as Record<string, unknown> & { id: string }).sort(porData('criado')) }), admin ? undefined : { campo: 'uid', valor: u.uid });
      ouvir<RespostaProntidao>(`users/${u.uid}/prontidao`, (d) => ({ pront: Object.fromEntries(d.map((x) => [x.id, x.data])) }));
      // treinos do MeuTreino: ligados conforme a integração (aoMudarIntegra no original)
      ligarTreinos.current = (ligar: boolean) => {
        treinosParar.current.forEach((f) => f());
        treinosParar.current = [];
        if (!ligar) { despachar({ t: 'dados', parcial: { sessT: {}, aeroT: {} } }); return; }
        treinosParar.current.push(b.observar<TreinoExterno>(`users/${u.uid}/sessoes`, (d) => despachar({ t: 'dados', parcial: { sessT: Object.fromEntries(d.map((x) => [x.id, x.data])) } })));
        treinosParar.current.push(b.observar<TreinoExterno>(`users/${u.uid}/aerobio`, (d) => despachar({ t: 'dados', parcial: { aeroT: Object.fromEntries(d.map((x) => [x.id, x.data])) } })));
      };
      if ((parcial.integra || {}).treino !== false) ligarTreinos.current(true);
      ouvir<Record<string, unknown>>(c.dietas, (d) => ({ dietas: d.map((x) => ({ id: x.id, ...x.data }) as Record<string, unknown> & { id: string }).sort(porData('criado')) }));
    },
    [toast],
  );

  useEffect(() => {
    const { db } = clienteFirebase();
    const real = criarBancoFirestore(db);
    const sair = autenticacao.observar((u) => {
      if (!demoRef.current) void iniciar(u, u ? real : null);
    });
    return () => {
      sair();
      encerrarOuvintes();
    };
  }, [iniciar]);

  const valor = useMemo<Contexto>(() => {
    const u = estado.usuario;
    return {
      estado,
      repo: u && banco.current ? criarRepositorio(banco.current, caminhos(u.uid)) : null,
      banco: banco.current,
      mudar: (parcial) => despachar({ t: 'dados', parcial }),
      dadosAtuais: () => atual.current,
      entrar: (e, s) => autenticacao.entrar(e, s),
      async criar(e, s, n) {
        const nome = await autenticacao.criar(e, s, n);
        if (nome) despachar({ t: 'nome', nome });
      },
      entrarGoogle: () => autenticacao.entrarGoogle(),
      recuperarSenha: (e) => autenticacao.recuperarSenha(e),
      demonstracao() {
        demoRef.current = true;
        location.hash = '#inicio';
        void iniciar({ uid: UID_DEMO, email: 'demonstracao@exemplo.com', nome: 'Visitante' }, criarBancoMemoria(semearDemo()));
        toast('Bem-vindo à demonstração! Explore à vontade.');
      },
      ouvirTreinos: (l) => ligarTreinos.current(l),
      async sair() {
        if (demoRef.current) {
          // como no original: sai da demonstração recarregando a página (nada fica salvo)
          location.hash = '';
          location.reload();
          return;
        }
        await autenticacao.sair();
      },
    };
  }, [estado, iniciar, toast, despachar]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useSessao(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error('useSessao fora do SessaoProvider');
  return c;
}
