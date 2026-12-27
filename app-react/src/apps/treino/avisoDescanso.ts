/**
 * Aviso do fim do descanso por notificação (Web Push). Uma página não consegue tocar som com a tela apagada nem com outro
 * app aberto; por isso o app pede a um servidor (teste-notificacao/) que mande a notificação na hora certa, e o celular a
 * mostra com o som dele. O servidor recebe só o endereço de avisos do aparelho e quanto falta.
 * O endereço do servidor vem de config/vendas.servidorAviso (Admin); sem ele, o recurso não aparece.
 */
import { enderecoServidor } from '../../domain/assinaturas/regras';

/** ligado neste aparelho: a permissão de notificação também é de cada aparelho */
const LS = 'mt_aviso_descanso', LS_CONVITE = 'mt_aviso_convite', TEXTOS = 'mt-aviso-textos';
let servidor = '', inscricao: PushSubscription | null = null;
/** fim do descanso que já está agendado no servidor */
let agendado = 0, ultimaVez = 0;

export function configurarAviso(endereco: unknown): void { servidor = enderecoServidor(endereco); }

export type SituacaoAviso = 'indisponivel' | 'instalar' | 'semSuporte' | 'bloqueado' | 'ligado' | 'desligado';
const lido = (k: string) => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
const anotar = (k: string, v: boolean) => { try { if (v) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch { /* sem armazenamento */ } };
export function situacaoAviso(): SituacaoAviso {
  if (!servidor) return 'indisponivel';
  // no iPhone, só recebe notificação o app aberto pelo ícone da Tela de Início
  if ('standalone' in navigator && navigator.maxTouchPoints > 0 && !(navigator as { standalone?: boolean }).standalone) return 'instalar';
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return 'semSuporte';
  if (Notification.permission === 'denied') return 'bloqueado';
  return Notification.permission === 'granted' && lido(LS) ? 'ligado' : 'desligado';
}

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function pedir(rota: 'agendar' | 'cancelar', corpo: Record<string, unknown>): Promise<boolean> {
  // sem content-type json: o navegador manda direto, sem consulta prévia; keepalive: termina mesmo se a tela apagar agora
  try { return (await fetch(`${servidor}/api/${rota}`, { method: 'POST', body: JSON.stringify(corpo), keepalive: true })).ok; } catch { return false; }
}
const vez = () => (ultimaVez = Math.max(Date.now(), ultimaVez + 1));

async function inscrever(reg: ServiceWorkerRegistration): Promise<PushSubscription> {
  const atual = await reg.pushManager.getSubscription();
  if (atual) return atual;
  const r = await fetch(servidor + '/api/chave');
  if (!r.ok) throw new Error('chave');
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(((await r.json()) as { chave: string }).chave) });
}
async function obterInscricao(): Promise<PushSubscription | null> {
  if (inscricao) return inscricao;
  const reg = await navigator.serviceWorker.getRegistration();
  return (inscricao = reg ? await inscrever(reg) : null);
}
/** o texto da notificação fica guardado no idioma do app, porque quem a mostra é o sw.js, com a página fechada */
async function guardarTextos(): Promise<void> {
  const t = (s: string) => window.I18N?.t(s) ?? s;
  const c = await caches.open(TEXTOS);
  await c.put('./aviso-textos', Response.json({ titulo: t('Descanso terminado'), corpo: t('Hora da próxima série.') }));
}

/** Liga o aviso (tem de ser chamado num toque). Devolve '' se deu certo ou a mensagem para a pessoa. */
export async function ligarAviso(): Promise<string> {
  try {
    if ((await Notification.requestPermission()) !== 'granted') return 'As notificações não foram permitidas.';
    const reg = await navigator.serviceWorker.getRegistration();
    // a versão anterior do app, ainda aberta, não sabe mostrar o aviso
    if (!reg?.active || reg.installing || reg.waiting) return 'O app acabou de atualizar. Feche o MeuTreino por completo, abra de novo e ligue o aviso.';
    inscricao = await inscrever(reg);
    await guardarTextos();
    anotar(LS, true);
    return '';
  } catch { return 'Não deu para ligar o aviso. Confira a internet e tente de novo.'; }
}
export async function desligarAviso(): Promise<void> {
  cancelarAviso();
  anotar(LS, false);
  const s = inscricao;
  inscricao = null;
  try { await (s ?? (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()))?.unsubscribe(); } catch { /* o servidor já não vai avisar */ }
}

/** Agenda (ou muda) o aviso para `fim`. Sem internet, fica só o cronômetro na tela. */
export function agendarAviso(fim: number): void {
  if (situacaoAviso() !== 'ligado') return;
  if (fim - Date.now() < 1000) { cancelarAviso(); return; }
  void enviarAgendamento(fim);
}
async function enviarAgendamento(fim: number): Promise<boolean> {
  agendado = fim;
  const n = vez();
  try {
    const s = await obterInscricao();
    if (!s || agendado !== fim) return false;
    void guardarTextos().catch(() => { /* fica o texto anterior */ });
    return await pedir('agendar', { endereco: s.endpoint, segundos: Math.max(1, (fim - Date.now()) / 1000), vez: n });
  } catch { return false; }
}
/** a página recarregou no meio do descanso: o servidor já tem este horário */
export function avisoJaAgendado(fim: number): void { agendado = fim; }
export function cancelarAviso(): void {
  const havia = agendado > Date.now();
  agendado = 0;
  if (!havia || situacaoAviso() !== 'ligado') return;
  const n = vez();
  void obterInscricao().then((s) => s && pedir('cancelar', { endereco: s.endpoint, vez: n })).catch(() => { /* sem internet: o aviso ainda pode chegar */ });
}
/** "Testar": manda um aviso daqui a 10 segundos */
export const testarAviso = (): Promise<boolean> => enviarAgendamento(Date.now() + 10_000);

/** convite único, no começo do treino, para quem ainda não ligou o aviso */
export function convidarAviso(toast: (t: string) => void): void {
  if (!['desligado', 'instalar'].includes(situacaoAviso()) || lido(LS_CONVITE)) return;
  anotar(LS_CONVITE, true);
  toast('Quer ser avisado no fim do descanso, até com a tela apagada? Ligue em Configurações.');
}
