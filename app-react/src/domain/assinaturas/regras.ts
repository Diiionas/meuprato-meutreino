/**
 * Assinaturas: acesso, teste grátis, oferta e avisos (mesmas regras do original).
 * Funções puras sobre o estado de vendas; `hj` é a data de hoje (AAAA-MM-DD) e `agoraMs` o instante atual.
 */
import { COMPAT } from '../treino/compat';
import { dt } from '../../shared/lib/format';

export type App = 'prato' | 'treino';
export const NOME_APP: Record<App, string> = { prato: 'MeuPrato', treino: 'MeuTreino' };

export interface Vendas { teste?: boolean; bloquear?: boolean; diasTeste?: number; gateway?: string; pix?: boolean; promo?: Promo | null;
  /** dia em que as vendas abrem (AAAA-MM-DD); antes dele ninguém começa um plano novo. Vazio = abertas (dez/2026) */ abreEm?: string;
  /** calorias por foto (functions/foto-prato). Ausente = desligada e invisível (dez/2026) */ fotoPrato?: boolean;
  /** quem vende, mostrado na tela de planos (Decreto 7.962/2013). Preenchido no painel, nunca no código */ vendedor?: Vendedor | null }
export interface Vendedor { nome?: string; doc?: string; endereco?: string; email?: string }
export interface Promo { plano: string; preco: number; meses?: number; validade?: number; /** oferta de lançamento: só para as primeiras N pessoas que pagarem (dez/2026) */ vagas?: number }

/** Planos de 1, 3, 6 ou 12 meses (dez/2026); os antigos só têm periodo 'mensal' ou 'anual'. Mesma regra do servidor. */
export const mesesPlano = (p: { meses?: number; periodo?: string } | null | undefined): number => ([1, 3, 6, 12].includes(+(p?.meses ?? 0)) ? +p!.meses! : ({ anual: 12, semestral: 6, trimestral: 3 } as Record<string, number>)[p?.periodo ?? ''] ?? 1);
/** quanto vale o preço: Pix paga um período (" por 3 meses"); cartão se repete ("/3 meses") */
export const textoPeriodo = (p: { meses?: number; periodo?: string }, px: boolean, en: boolean): string => {
  const m = mesesPlano(p);
  if (px) return en ? ` for ${({ 1: '1 month', 3: '3 months', 6: '6 months', 12: '1 year' } as Record<number, string>)[m]}` : ` por ${({ 1: '1 mês', 3: '3 meses', 6: '6 meses', 12: '1 ano' } as Record<number, string>)[m]}`;
  return `/${({ 1: 'mês', 3: '3 meses', 6: '6 meses', 12: 'ano' } as Record<number, string>)[m]}`;
};
export const diasPlano = (p: { meses?: number; periodo?: string } | null | undefined): number => ({ 1: 30, 3: 91, 6: 182, 12: 365 } as Record<number, number>)[mesesPlano(p)]!;
/** assinatura que já usou a oferta (teve pagamento aprovado) */
export const promoPaga = (a: Assinatura): boolean => !!(a.promo && !a.simulada && (a.ultimoPagamento || (a.status === 'ativa' && a.vencimento)));
export interface Assinatura {
  id: string; uid?: string; plano?: string; planoNome?: string; apps?: App[]; periodo?: string;
  status?: string; inicio?: string; vencimento?: string; proximaCobranca?: string; criado?: string;
  tipo?: string; gateway?: string; simulada?: boolean; por?: string; valor?: number; promo?: boolean; promoAte?: string | null;
  pixCodigo?: string; pixImg?: string; pixExpira?: string;
  [k: string]: unknown;
}
export interface EstadoVendas { vendas: Vendas | null; minhas: Assinatura[]; testeIni: string | null; admin: boolean; demo: boolean; demoBloq?: boolean }

export const diasDepois = (d: string, n: number): string => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); };
export const pixVelho = (a: Assinatura | null | undefined, agoraMs: number): boolean => !!a && a.tipo === 'pix' && a.status === 'pendente' && Date.parse(String(a.pixExpira || 0)) < agoraMs;

export function stAss(a: Assinatura, hj: string): string {
  const v = a.vencimento;
  if (a.status === 'ativa' && v && v < hj) return 'expirada';
  if (a.status === 'cancelada' && v && v >= hj) return 'cancelada_acesso';
  return a.status || '';
}

/** Assinatura de teste criada pela própria pessoa (só vale com as vendas de teste ligadas). */
export const testeProprio = (a: Assinatura | null | undefined): boolean => !!a && !!a.simulada && a.gateway === 'simulado' && a.por !== 'admin' && 'valor' in a;
const appsDe = (a: Assinatura): App[] => (a.apps && a.apps.length ? a.apps : ['prato', 'treino']);

export function assAtiva(E: EstadoVendas, app: App | null, hj: string): Assinatura | undefined {
  return (E.minhas || [])
    .filter((a) => !testeProprio(a) || (E.vendas && E.vendas.teste) || E.demo)
    .find((a) => { const st = stAss(a, hj); return (['ativa', 'cancelada_acesso'].includes(st) || (st === 'pausada' && !!a.vencimento && a.vencimento >= hj)) && (!app || appsDe(a).includes(app)); });
}

export const cobranca = (E: EstadoVendas): boolean => !!(E.vendas && E.vendas.bloquear);
/** dias de teste grátis (desde dez/2026, sem teste por padrão: o administrador pode ligar em Planos e pagamentos) */
export const diasTeste = (E: EstadoVendas): number => Math.max(0, +((E.vendas || {}).diasTeste ?? (COMPAT.original ? 7 : 0)));
export const fimTeste = (E: EstadoVendas): string | null => (E.testeIni ? diasDepois(E.testeIni, diasTeste(E)) : null);
export const emTeste = (E: EstadoVendas, hj: string): boolean => { const f = fimTeste(E); return !!f && hj < f; };
export function diasRestantes(E: EstadoVendas, hj: string): number {
  const f = fimTeste(E);
  return f ? Math.max(0, Math.round((new Date(f + 'T12:00:00').getTime() - new Date(hj + 'T12:00:00').getTime()) / 864e5)) : 0;
}
export function temAcesso(E: EstadoVendas, app: App, hj: string): boolean {
  if (!cobranca(E) || E.admin || (E.demo && !E.demoBloq)) return true;
  return !!assAtiva(E, app, hj) || emTeste(E, hj);
}
export function promoAtiva(E: EstadoVendas, hj: string): Promo | null {
  const pr = (E.vendas || {}).promo;
  if (!pr || !pr.plano || !(+pr.preco > 0)) return null;
  // oferta com vagas: sem prazo; acaba quando as vagas acabam (o servidor conta) ou quando a pessoa já pagou com ela
  if (+(pr.vagas ?? 0) > 0) return (E.minhas || []).some(promoPaga) ? null : pr;
  if ((E.minhas || []).some((a) => a.promo)) return null;
  const f = fimTeste(E);
  if (f && hj > diasDepois(f, +(pr.validade ?? 0) || 7)) return null;
  return pr;
}
export const fmtRS = (v: unknown): string => 'R$ ' + (+(v as number) || 0).toFixed(2).replace('.', ',');
/** Vendas pausadas até o dia da abertura. Mesma regra do servidor (vendasPausadas em lib/pagamentos.mjs). */
export const vendasPausadas = (E: EstadoVendas, hj: string): boolean => { const d = E.vendas?.abreEm; return !!d && /^\d{4}-\d{2}-\d{2}$/.test(d) && hj < d; };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** "2027-01-03" vira "3 de janeiro" */
export const diaPorExtenso = (d: string): string => `${+d.slice(8, 10)} de ${MESES[+d.slice(5, 7) - 1]}`;
export const gatewayMP = (E: EstadoVendas): boolean => !!(E.vendas && E.vendas.gateway === 'mercadopago');

export function assRecente(E: EstadoVendas, app: App, agoraMs: number): Assinatura | undefined {
  return (E.minhas || [])
    .filter((x) => !pixVelho(x, agoraMs))
    .filter((x) => !testeProprio(x) || (E.vendas && E.vendas.teste) || E.demo)
    .filter((x) => appsDe(x).includes(app))
    .sort((x, y) => ((x.criado || x.inicio || '') < (y.criado || y.inicio || '') ? 1 : -1))[0];
}
export const diasAte = (v: string | null | undefined, hj: string): number | null => (v ? Math.round((dt(String(v).slice(0, 10)).getTime() - dt(hj).getTime()) / 864e5) : null);

export interface AvisoPlano { k: string; cls?: string; t: string; dt?: string | null; s?: string; so?: string }
/** Aviso do plano no topo das telas (avisoPlanoInfo no original). */
export function avisoPlanoInfo(E: EstadoVendas, app: App, hj: string, agoraMs: number): AvisoPlano | null {
  if (E.demo) return null;
  const a = assRecente(E, app, agoraMs);
  if (!a) return null;
  const st = stAss(a, hj), d = diasAte(a.vencimento, hj), mp = a.gateway === 'mercadopago';
  if (st === 'recusado') return { k: 'rec' + a.id, cls: 'erro', t: 'Pagamento não aprovado.', s: 'Confira o cartão no Mercado Pago ou assine com outro cartão para não perder o acesso.' };
  if (st === 'pendente' && a.tipo === 'pix') return { k: 'pix' + a.id, t: 'Pix aguardando pagamento.', s: 'Abra Meu plano para ver o QR Code.' };
  if (st === 'ativa' && a.tipo === 'pix' && d != null && d <= 5) return { k: 'pxv' + a.id + a.vencimento, cls: d <= 1 ? 'erro' : '', t: 'Seu plano pago com Pix termina em', dt: a.vencimento, s: 'Pague de novo com Pix para continuar.' };
  if (st === 'pendente' && mp) return { k: 'pen' + a.id, t: 'Pagamento em análise.', s: 'O acesso é liberado assim que o Mercado Pago confirmar.' };
  if (st === 'pausada') return { k: 'pau' + a.id, cls: 'erro', t: a.vencimento && d! >= 0 ? 'Assinatura pausada no Mercado Pago. Acesso até' : 'Assinatura pausada no Mercado Pago.', dt: d! >= 0 ? a.vencimento : null, s: 'Não haverá cobranças até ser retomada lá.' };
  if (st === 'cancelada_acesso' && d != null && d <= 7) return { k: 'can' + a.id + a.vencimento, cls: d <= 2 ? 'erro' : '', t: 'Seu plano foi cancelado e termina em', dt: a.vencimento, s: 'Depois disso, o app fica bloqueado até você assinar de novo.' };
  if (st === 'ativa' && !mp && d != null && d <= 5) return { k: 'ven' + a.id + a.vencimento, cls: d <= 1 ? 'erro' : '', t: 'Seu plano vence em', dt: a.vencimento, s: a.simulada ? 'Assinatura de teste: não renova sozinha.' : 'Renove para continuar usando.' };
  if (st === 'ativa' && mp && a.proximaCobranca) { const c = diasAte(a.proximaCobranca, hj); if (c != null && c >= 0 && c <= 3) return { k: 'cob' + a.id + a.proximaCobranca, so: 'inicio', t: 'Próxima cobrança automática em', dt: a.proximaCobranca, s: 'Renovação automática pelo Mercado Pago.' }; }
  if (st === 'expirada' && d != null && d >= -30 && !assAtiva(E, app, hj)) return { k: 'exp' + a.id, cls: 'erro', t: 'Seu plano venceu em', dt: a.vencimento, s: 'Assine de novo para continuar.' };
  return null;
}
