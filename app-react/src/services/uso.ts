/**
 * Registro de uso (para o painel do administrador). Guarda só o necessário (LGPD): tipo de evento, app, data e o id
 * da conta — nada de saúde, peso ou alimentação. Eventos "por dia" são gravados no máximo uma vez por dia em cada aparelho.
 */
import { doc, getDoc, increment, setDoc, type Firestore } from 'firebase/firestore';
import { hoje } from '../shared/lib/format';
import { APP_ID } from './firebase/config';

const EV_DIA = new Set(['acesso', 'biblioteca', 'aerobio_visto', 'registro_dia', 'dieta_editada']);

interface Alvo { db: Firestore | null; uid: string | null; demo: boolean; view: string; nome: string; app: 'prato' | 'treino' }
/** app: de qual dos dois apps vem o registro (APP_ID do original); o MeuTreino informa 'treino' ao entrar */
const alvo: Alvo = { db: null, uid: null, demo: false, view: '', nome: '', app: APP_ID };
let tAtivo: ReturnType<typeof setInterval> | undefined;

/** A sessão informa quem está usando (null/demonstração: nada é registrado). */
export function configurarUso(a: Partial<Alvo>): void {
  Object.assign(alvo, a);
}

export async function registrarEvento(tipo: string, dados?: Record<string, unknown>): Promise<void> {
  if (alvo.demo || !alvo.uid || !alvo.db) return;
  const d = hoje();
  if (EV_DIA.has(tipo)) {
    const k = 'ev_' + alvo.uid + '_' + alvo.app + '_' + tipo;
    try {
      if (localStorage.getItem(k) === d) return;
      localStorage.setItem(k, d);
    } catch {
      /* sem armazenamento: registra assim mesmo */
    }
  }
  const o: Record<string, unknown> = { uid: alvo.uid, app: alvo.app, tipo: String(tipo).slice(0, 40), em: new Date().toISOString(), dia: d };
  if (dados && typeof dados === 'object') {
    const x: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(dados).slice(0, 4)) if (['string', 'number', 'boolean'].includes(typeof v)) x[k] = typeof v === 'string' ? v.slice(0, 60) : v;
    if (Object.keys(x).length) o.dados = x;
  }
  try {
    await setDoc(doc(alvo.db, 'eventos', alvo.uid + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), o);
  } catch {
    /* uso é opcional */
  }
}

/* Monitoramento de erros: até 3 erros diferentes por sessão, como evento de uso (sem dados pessoais). */
let errN = 0;
const errVistos = new Set<string>();
export function logErro(msg: unknown, onde: string): void {
  try {
    const m = String(msg || '').replace(/\s+/g, ' ').slice(0, 60);
    if (!m || errN >= 3 || errVistos.has(m)) return;
    errVistos.add(m);
    errN++;
    void registrarEvento('erro_js', { msg: m, onde: String(onde || '').slice(0, 60), tela: alvo.view });
  } catch {
    /* nunca quebra o app */
  }
}
export function monitorarErros(): void {
  addEventListener('error', (e) => logErro(e.message, String(e.filename || '').split('/').pop() + ':' + e.lineno));
  addEventListener('unhandledrejection', (e) => {
    const r = e.reason as { code?: string; message?: string } | string | undefined;
    logErro((r && typeof r === 'object' && (r.code || r.message)) || r, 'promessa');
  });
}

/** Conta em contas/{uid} (último acesso, minutos de uso a cada 2 min com a tela visível). */
export async function registrarConta(u: { uid: string; email: string; nome: string }, novo = false): Promise<void> {
  if (alvo.demo || !alvo.db) return;
  const db = alvo.db;
  const ref = doc(db, 'contas', u.uid);
  const agora = new Date().toISOString();
  try {
    const s = await getDoc(ref);
    const o: Record<string, unknown> = { uid: u.uid, email: String(u.email || '').slice(0, 120), nome: String(u.nome || alvo.nome || '').slice(0, 60), ultimo: agora, ['ult_' + alvo.app]: agora };
    if (!s.exists()) {
      o.criado = agora;
      o.minutos = 0;
      o.app_origem = alvo.app;
    }
    await setDoc(ref, o, { merge: true });
    if (!s.exists() || novo) void registrarEvento('conta_criada');
  } catch {
    /* uso é opcional */
  }
  void registrarEvento('acesso');
  clearInterval(tAtivo);
  tAtivo = setInterval(() => {
    if (document.visibilityState === 'visible' && alvo.uid === u.uid && alvo.db) setDoc(ref, { minutos: increment(2), ultimo: new Date().toISOString() }, { merge: true }).catch(() => {});
  }, 120000);
}
