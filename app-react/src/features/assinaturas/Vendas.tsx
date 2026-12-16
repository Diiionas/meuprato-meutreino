import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSessao } from '../../app/sessao';
import { diasDepois, temAcesso, type App, type Assinatura, type EstadoVendas, type Vendas } from '../../domain/assinaturas/regras';
import { chamarFn } from '../../services/pagamentos/funcoes';
import { registrarEvento } from '../../services/uso';
import { hoje } from '../../shared/lib/format';
import { useToast } from '../../shared/ui/Toasts';
import type { Banco } from '../../services/dados/banco';

export interface PlanoPub { id: string; nome?: string; preco?: number; periodo?: string; meses?: number; apps?: App[]; recursos?: string; ativo?: boolean }
export const ST_ASS: Record<string, string> = { ativa: 'ativo', pendente: 'aguardando a confirmação do pagamento', recusado: 'pagamento recusado', pausada: 'pausada no Mercado Pago', cancelada: 'cancelada', cancelada_acesso: 'cancelada', expirada: 'vencida' };

interface Ctx {
  E: EstadoVendas;
  hj: string;
  /** planos ativos à venda (lidos de planos/) */
  carregarPlanos(): Promise<PlanoPub[]>;
  planoPub(id: string): Promise<PlanoPub | null>;
  temAcesso(app?: App): boolean;
  /** atualiza uma assinatura na tela (depois de consultar ou cancelar) */
  mudarAss(id: string, mud: Partial<Assinatura>): void;
  /** inclui a assinatura de teste na lista (só na demonstração, como o original) */
  incluirAss(a: Assinatura): void;
  consultar(id: string, silencioso?: boolean): Promise<void>;
  /** muda a configuração de vendas na tela (painel do admin; na conta real o Firestore também avisa) */
  definirVendas(v: Vendas): void;
  /** app desta tela (MeuPrato ou MeuTreino: APP_ID no original) e de onde vêm a conta e o banco */
  app: App;
  fonte: FonteVendas;
}
const C = createContext<Ctx | null>(null);
/** Só para testes de componentes. */
export const VendasCtxTeste = C;
export type CtxVendas = Ctx;

/** Estado de vendas da conta (iniciarVendas no original): config/vendas, teste grátis e assinaturas. */
export function VendasProvider({ children }: { children: ReactNode }) {
  const s = useSessao();
  const fonte: FonteVendas = { usuario: s.estado.modo === 'app' ? s.estado.usuario : null, demo: s.estado.demo, admin: s.estado.dados.admin, banco: s.banco };
  return <VendasProviderBase fonte={fonte}>{children}</VendasProviderBase>;
}
/** de onde vêm a conta, o modo e o banco (MeuPrato ou MeuTreino) */
export interface FonteVendas { usuario: { uid: string; email?: string } | null; demo: boolean; admin: boolean; banco: Banco | null }
export function VendasProviderBase({ fonte, app = 'prato', children }: { fonte: FonteVendas; app?: App; children: ReactNode }) {
  const toast = useToast();
  const [vendas, setVendas] = useState<Vendas | null>(null);
  const [minhas, setMinhas] = useState<Assinatura[]>([]);
  const [testeIni, setTesteIni] = useState<string | null>(null);
  const planos = useRef<PlanoPub[]>([]);
  const sinc = useRef(false);
  const u = fonte.usuario;
  const demo = fonte.demo;
  const admin = fonte.admin;
  const b = fonte.banco;

  async function planoPub(id: string): Promise<PlanoPub | null> {
    let p = planos.current.find((x) => x.id === id);
    if (p) return p;
    try { const d = await b!.ler<PlanoPub>(`planos/${id}`); if (d) { p = { ...d, id }; planos.current.push(p); return p; } } catch { /* sem permissão */ }
    return null;
  }

  useEffect(() => {
    if (!u || !b) return;
    const parar: (() => void)[] = [];
    let vivo = true;
    void (async () => {
      if (demo) { setVendas({ teste: true, bloquear: false, diasTeste: 0 }); setTesteIni(diasDepois(hoje(), -2)); }
      else {
        // início do teste grátis: testes/{uid} (não pode ser apagado nem alterado pelo navegador); contas antigas são migradas
        let ini: string | null = null, temT = false;
        try { const t = await b.ler<{ ini?: string }>(`testes/${u.uid}`); if (t) { ini = t.ini || null; temT = true; } } catch { /* sem permissão */ }
        if (!temT) {
          try { const c = await b.ler<{ testeIni?: string }>(`contas/${u.uid}`); ini = c ? c.testeIni || null : null; } catch { /* sem permissão */ }
          if (ini) try { await b.gravar(`testes/${u.uid}`, { uid: u.uid, ini }); } catch { /* sem permissão */ }
        }
        if (!vivo) return;
        setTesteIni(ini);
        let iniAtual = ini;
        parar.push(b.observarDoc<Vendas>('config/vendas', async (v) => {
          const V = v || {};
          setVendas(V);
          if (V.bloquear && !iniAtual && !admin) {
            iniAtual = hoje();
            setTesteIni(iniAtual);
            try { await b.gravar(`testes/${u.uid}`, { uid: u.uid, ini: iniAtual }); await b.gravar(`contas/${u.uid}`, { uid: u.uid, testeIni: iniAtual }, { merge: true }); void registrarEvento('teste_iniciado'); } catch { /* sem permissão */ }
          }
          if (V.bloquear && !sinc.current) { sinc.current = true; void sincronizarAcesso(); }
        }));
      }
      parar.push(b.observar<Assinatura>('assinaturas', async (docs) => {
        const L = docs.map((d) => ({ ...d.data, id: d.id }) as Assinatura);
        for (const a of L) { const p = a.plano ? await planoPub(a.plano) : null; a.planoNome = p ? p.nome || '' : ''; a.apps = p && p.apps ? p.apps : ['prato', 'treino']; a.periodo = (p && p.periodo) || 'mensal'; }
        if (vivo) setMinhas(L);
      }, { campo: 'uid', valor: u.uid }));
    })();
    return () => { vivo = false; parar.forEach((f) => f()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [u?.uid, b, demo]);

  async function sincronizarAcesso(tentativa = 0) {
    try { await chamarFn('acesso-sincronizar', {}); } catch { if (tentativa < 2) setTimeout(() => void sincronizarAcesso(tentativa + 1), 15000 * (tentativa + 1)); }
  }

  const E: EstadoVendas = useMemo(() => ({ vendas, minhas, testeIni, admin, demo }), [vendas, minhas, testeIni, admin, demo]);
  const hj = hoje();
  const mudarAss = (id: string, mud: Partial<Assinatura>) => setMinhas((L) => L.map((a) => (a.id === id ? { ...a, ...mud } : a)));
  const v: Ctx = {
    E, hj, planoPub, app, fonte,
    async carregarPlanos() {
      try { planos.current = (await b!.listar<PlanoPub>('planos')).map((d) => ({ ...d.data, id: d.id })); } catch { /* sem permissão */ }
      return planos.current.filter((p) => p.ativo !== false);
    },
    temAcesso: (ap = app) => temAcesso(E, ap, hj),
    mudarAss,
    incluirAss: (a) => setMinhas((L) => [...L.filter((x) => x.id !== a.id), a]),
    definirVendas: (x) => setVendas(x),
    async consultar(id, silencioso) {
      if (!minhas.some((x) => x.id === id)) return;
      try {
        const j = await chamarFn<{ status: string; vencimento?: string; proximaCobranca?: string }>('mp-consultar', { id }, admin);
        mudarAss(id, { status: j.status, vencimento: j.vencimento, proximaCobranca: j.proximaCobranca });
        if (!silencioso) toast(j.status === 'ativa' ? 'Plano ativo.' : 'Status atualizado: ' + (ST_ASS[j.status] || j.status) + '.');
      } catch (e) { if (!silencioso) toast((e as Error).message, true); }
    },
  };
  // ao voltar do checkout com assinatura pendente, consulta o Mercado Pago (no máximo a cada 2 minutos, na tela Perfil)
  const ultConsulta = useRef(0);
  useEffect(() => {
    const t = setInterval(() => {
      if (location.hash.replace('#', '') !== 'perfil' || Date.now() - ultConsulta.current < 120000) return;
      const a = minhas.find((x) => x.gateway === 'mercadopago' && x.status === 'pendente' && Date.now() - Date.parse(x.criado || '0') < 36e5);
      if (a) { ultConsulta.current = Date.now(); void v.consultar(a.id, true); }
    }, 5000);
    return () => clearInterval(t);
  });
  return <C.Provider value={v}>{children}</C.Provider>;
}

export function useVendas(): Ctx {
  const c = useContext(C);
  if (!c) throw new Error('useVendas fora do VendasProvider');
  return c;
}
