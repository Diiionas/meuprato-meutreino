/**
 * Painel do administrador: indicadores de usuários, uso, conversão, retenção, planos e finanças (mesmos critérios do
 * original). Usuário ativo = abriu o MeuPrato ou o MeuTreino no período (evento "acesso"). Retenção em N dias = conta
 * criada há pelo menos N dias que voltou no dia N ou depois. Pagamentos simulados nunca entram como receita recebida.
 */
import { COMPAT } from '../treino/compat';
import { diasPlano, mesesPlano } from '../assinaturas/regras';
import { dt, iso } from '../../shared/lib/format';

export interface Conta { id: string; uid: string; email?: string; nome?: string; criado?: string; ultimo?: string; minutos?: number }
export interface Evento { uid: string; app?: string; tipo: string; dia: string; em?: string }
export interface PlanoBI { id: string; nome: string; preco: number; periodo: string; meses?: number; ativo?: boolean; apps?: string[]; recursos?: string; criado?: string; alterado?: string }
export interface AssBI { id: string; uid: string; email?: string; plano: string; status: string; inicio: string; vencimento?: string; canceladaEm?: string | null; motivoCancel?: string; simulada?: boolean; criado?: string; valor?: number; promo?: boolean; promoAte?: string | null; gateway?: string; por?: string }
export interface PagBI { id: string; uid: string; assinatura?: string; plano: string; valor: number; status: string; data: string; simulado?: boolean; gateway?: string; criado?: string }
export interface LogBI { acao: string; det?: string; por?: string; uid?: string; em: string }
export interface DadosBI { contas: Conta[]; eventos: Evento[]; planos: PlanoBI[]; assin: AssBI[]; pag: PagBI[]; log: LogBI[]; cfg: Record<string, unknown>; em: string; demo?: boolean; erro?: string }
export interface PeriodoBI { dias?: number; ini?: string; fim?: string }

export const MOTIVOS_CANC = ['Preço alto', 'Não estou usando', 'Não atendeu o que eu esperava', 'Encontrei outro app', 'Problemas técnicos', 'Vou dar um tempo', 'Outro'];
export const BI_ABAS = [['geral', 'Visão geral'], ['usuarios', 'Usuários'], ['uso', 'Uso dos apps'], ['conversao', 'Conversão'], ['retencao', 'Retenção'], ['churn', 'Cancelamentos'], ['planos', 'Planos e pagamentos'], ['financeiro', 'Financeiro'], ['comentarios', 'Comentários'], ['log', 'Registro de ações']] as const;
export const TIPO_EV: Record<string, string> = { acesso: 'acessos', dieta_gerada: 'dietas criadas', dieta_editada: 'edição de dieta', registro_dia: 'registro de refeições', avaliacao: 'avaliações', peso: 'pesagens', treino_gerado: 'treinos criados', treino_novo: 'troca de treino', sessao_concluida: 'treinos concluídos', biblioteca: 'biblioteca', aerobio_registrado: 'aeróbio', aerobio_visto: 'área de aeróbio', conta_criada: 'cadastro', erro_js: 'erros no app' };

export const RS = (v: unknown): string => 'R$ ' + (Math.round((+(v as number) || 0) * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pct = (a: number, b: number): string => (b ? String(Math.round((a / b) * 1000) / 10).replace('.', ',') + '%' : '—');
export const diaDe = (s: unknown): string => String(s || '').slice(0, 10);
export const somaDias = (d: string, n: number): string => iso(new Date(dt(d).getTime() + n * 864e5));
export const mesBr = (m: string): string => ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+m.slice(5, 7) - 1] + '/' + m.slice(2, 4);
export const normBusca = (s: unknown): string => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
export function varTxt(a: number, b: number): string { if (!b) return a ? 'sem base anterior' : ''; const d = ((a - b) / b) * 100; return `${d >= 0 ? '+' : ''}${Math.round(d)}% vs. período anterior`; }

export function biPeriodo(p: PeriodoBI | undefined, hj: string): [string, string, number] {
  const q = p || { dias: 30 };
  if (q.dias) return [somaDias(hj, -(q.dias - 1)), hj, q.dias];
  const ini = q.ini || somaDias(hj, -29), fim = q.fim || hj;
  return [ini, fim, Math.round((dt(fim).getTime() - dt(ini).getTime()) / 864e5) + 1];
}
const dentro = (d: unknown, ini: string, fim: string) => { const x = diaDe(d); return x >= ini && x <= fim; };

/** Conjunto fictício da demonstração (mesmos números do original: gerador com a mesma semente). */
export function biDemo(hj: string): DadosBI {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const contas: Conta[] = [], eventos: Evento[] = [], assin: AssBI[] = [], pag: PagBI[] = [];
  const planos: PlanoBI[] = [{ id: 'p1', nome: 'Mensal Prato + Treino', preco: COMPAT.original ? 29.9 : 59.9, periodo: 'mensal', ativo: true, apps: ['prato', 'treino'], recursos: 'Dieta, treino, aeróbio e avaliações', criado: somaDias(hj, -120) }, { id: 'p2', nome: 'Anual Prato + Treino', preco: COMPAT.original ? 239.9 : 569, periodo: 'anual', ativo: true, apps: ['prato', 'treino'], recursos: COMPAT.original ? 'Tudo do mensal com 33% de desconto' : 'Tudo do mensal com 21% de desconto', criado: somaDias(hj, -120) }, { id: 'p3', nome: 'Só MeuPrato', preco: COMPAT.original ? 19.9 : 39.9, periodo: 'mensal', ativo: true, apps: ['prato'], recursos: 'Dieta e avaliações', criado: somaDias(hj, -90) }];
  for (let i = 0; i < 140; i++) {
    const c = Math.floor(r() * 180), cri = somaDias(hj, -c), uid = 'u' + i, dur = Math.floor(r() * c);
    contas.push({ id: uid, uid, email: `pessoa${i}@exemplo.com`, nome: 'Pessoa ' + i, criado: cri + 'T10:00:00', ultimo: somaDias(cri, dur) + 'T10:00:00', minutos: Math.floor(r() * 400) });
    for (let d = 0; d <= dur; d += 1 + Math.floor(r() * 5)) {
      const dia = somaDias(cri, d);
      eventos.push({ uid, app: r() < 0.6 ? 'prato' : 'treino', tipo: 'acesso', dia, em: dia + 'T10:00:00' });
      if (r() < 0.15) eventos.push({ uid, app: 'prato', tipo: r() < 0.5 ? 'dieta_gerada' : 'dieta_editada', dia, em: dia + 'T10:01:00' });
      if (r() < 0.2) eventos.push({ uid, app: 'treino', tipo: ['treino_gerado', 'sessao_concluida', 'biblioteca', 'aerobio_registrado'][Math.floor(r() * 4)]!, dia, em: dia + 'T10:02:00' });
      if (r() < 0.25) eventos.push({ uid, app: 'prato', tipo: 'registro_dia', dia, em: dia + 'T10:03:00' });
    }
    if (r() < 0.3 && c > 5) {
      const p = planos[Math.floor(r() * 3)]!, ini = somaDias(cri, Math.floor(r() * 5)), canc = r() < 0.3 ? somaDias(ini, Math.floor(r() * 60) + 5) : null;
      const venc = somaDias(ini, diasPlano(p));
      assin.push({ id: 's' + i, uid, email: `pessoa${i}@exemplo.com`, plano: p.id, status: canc && canc <= hj ? 'cancelada' : 'ativa', inicio: ini, vencimento: venc, canceladaEm: canc && canc <= hj ? canc : null, motivoCancel: canc ? MOTIVOS_CANC[Math.floor(r() * 7)]! : '', simulada: true, criado: ini });
      pag.push({ id: 'g' + i, uid, assinatura: 's' + i, plano: p.id, valor: p.preco, status: 'aprovado', data: ini, simulado: true, gateway: 'simulado' });
    }
  }
  return { contas, eventos, planos, assin, pag, log: [], cfg: {}, em: new Date().toISOString(), demo: true };
}

export const statusAss = (a: AssBI, hj: string): string => (a.status === 'ativa' && a.vencimento && a.vencimento < hj ? 'expirada' : a.status);
export function precoMes(p: PlanoBI | undefined, a: AssBI | undefined, hj: string): number {
  const v = a && a.valor != null && (!a.promoAte || a.promoAte >= hj) ? +a.valor : p ? +p.preco || 0 : 0;
  return !p ? v : v / mesesPlano(p);
}
export const planoDe = (B: DadosBI, id: string): PlanoBI | undefined => (B.planos || []).find((p) => p.id === id);
/** chegou a valer: uma tentativa de compra (Pix aguardando, cartão em análise ou recusado) não conta como plano contratado */
export const contratou = (a: AssBI): boolean => (a.gateway === 'mercadopago' ? !!a.vencimento && a.vencimento >= a.inicio : !['pendente', 'recusado'].includes(a.status));
export const ativosNoDia = (B: DadosBI, d: string): AssBI[] => B.assin.filter((a) => contratou(a) && !['pendente', 'recusado'].includes(a.status) && a.inicio <= d && (!a.canceladaEm || a.canceladaEm > d) && (!a.vencimento || a.vencimento >= d));

/** Indicadores do período (biCalc no original). */
export function biCalc(B: DadosBI, per: PeriodoBI | undefined, hj: string) {
  const [ini, fim, nd] = biPeriodo(per, hj), iniA = somaDias(ini, -nd), fimA = somaDias(ini, -1);
  const acessos = B.eventos.filter((e) => e.tipo === 'acesso'), ac = acessos.filter((e) => dentro(e.dia, ini, fim)), acA = acessos.filter((e) => dentro(e.dia, iniA, fimA));
  const ativos = new Set(ac.map((e) => e.uid)), ativosA = new Set(acA.map((e) => e.uid));
  const novos = B.contas.filter((c) => dentro(c.criado, ini, fim)), novosA = B.contas.filter((c) => dentro(c.criado, iniA, fimA));
  const lim30 = somaDias(hj, -30), inativos = B.contas.filter((c) => diaDe(c.ultimo || c.criado) < lim30);
  const diasAc: Record<string, Set<string>> = {};
  for (const e of acessos) (diasAc[e.uid] = diasAc[e.uid] || new Set()).add(e.dia);
  const freq = ativos.size ? ac.length / ativos.size : 0, totDias = Object.values(diasAc).reduce((s, x) => s + x.size, 0), totMin = B.contas.reduce((s, c) => s + (+(c.minutos ?? 0) || 0), 0);
  const atv = ativosNoDia(B, hj), porPlano: Record<string, number> = {};
  for (const a of atv) porPlano[a.plano] = (porPlano[a.plano] || 0) + 1;
  const usaram = new Set(B.eventos.filter((e) => ['dieta_gerada', 'treino_gerado', 'treino_novo', 'sessao_concluida', 'aerobio_registrado'].includes(e.tipo)).map((e) => e.uid));
  const contratadas = B.assin.filter(contratou), assinou = new Set(contratadas.map((a) => a.uid));
  const funil = (L: Conta[]): [number, number, number] => { const u = L.map((c) => c.uid); return [u.length, u.filter((x) => usaram.has(x)).length, u.filter((x) => assinou.has(x)).length]; };
  const ret = [7, 30, 60, 90].map((N) => { const coh = B.contas.filter((c) => diaDe(c.criado) <= somaDias(hj, -N)); const ok = coh.filter((c) => [...(diasAc[c.uid] || [])].some((d) => d >= somaDias(diaDe(c.criado), N))); return [N, coh.length, ok.length] as [number, number, number]; });
  const canc = B.assin.filter((a) => a.canceladaEm && dentro(a.canceladaEm, ini, fim)), baseIni = ativosNoDia(B, ini).length;
  const motivos: Record<string, number> = {};
  for (const a of B.assin.filter((x) => x.canceladaEm)) motivos[a.motivoCancel || 'Não informado'] = (motivos[a.motivoCancel || 'Não informado'] || 0) + 1;
  const meses = [...Array(12)].map((_, i) => { const d = new Date(dt(hj)); d.setDate(1); d.setMonth(d.getMonth() - 11 + i); return iso(d).slice(0, 7); });
  const porMes = <T,>(f: (m: string) => T): [string, T][] => meses.map((m) => [m, f(m)]);
  const real = (p: PagBI) => !p.simulado, aprov = B.pag.filter((p) => p.status === 'aprovado'), aprovP = aprov.filter((p) => dentro(p.data, ini, fim));
  const mrrSim = atv.filter((a) => a.simulada).reduce((s, a) => s + precoMes(planoDe(B, a.plano), a, hj), 0), mrrReal = atv.filter((a) => !a.simulada).reduce((s, a) => s + precoMes(planoDe(B, a.plano), a, hj), 0);
  const prev30 = atv.filter((a) => a.vencimento && a.vencimento >= hj && a.vencimento <= somaDias(hj, 30)).reduce((s, a) => s + (+(planoDe(B, a.plano) || { preco: 0 }).preco || 0), 0);
  const permanencia = contratadas.length ? contratadas.reduce((s, a) => s + Math.max(0, (dt(a.canceladaEm || (statusAss(a, hj) === 'expirada' ? a.vencimento! : hj)).getTime() - dt(a.inicio).getTime()) / 864e5), 0) / contratadas.length : null;
  const abandonoMes: Record<string, number> = {};
  for (const c of inativos) { const m = diaDe(c.ultimo || c.criado).slice(0, 7); abandonoMes[m] = (abandonoMes[m] || 0) + 1; }
  const evP = B.eventos.filter((e) => dentro(e.dia, ini, fim)), cont = (t: string) => evP.filter((e) => e.tipo === t).length;
  const contU = (t: string) => new Set(evP.filter((e) => e.tipo === t).map((e) => e.uid)).size;
  return { ini, fim, nd, iniA, fimA, total: B.contas.length, ativos: ativos.size, ativosA: ativosA.size, novos: novos.length, novosA: novosA.length, inativos: inativos.length, freq, minMed: totDias ? totMin / totDias : null, porPlano, atv, funil: funil(novos), funilA: funil(novosA), ret, canc, baseIni, motivos, meses, porMes, aprov, aprovP, real, mrrSim, mrrReal, prev30, permanencia, abandonoMes, evP, cont, contU, diasAc };
}
export type CalcBI = ReturnType<typeof biCalc>;

/** Continuidade no MeuPrato e no MeuTreino (aba Uso). */
export function continuidade(B: DadosBI, C: CalcBI) {
  const contPrato = new Set(B.eventos.filter((e) => e.tipo === 'dieta_gerada').map((e) => e.uid));
  const contPrato30 = [...contPrato].filter((uid) => [...(C.diasAc[uid] || [])].some((d) => { const g = B.eventos.find((e) => e.uid === uid && e.tipo === 'dieta_gerada'); return g && d >= somaDias(g.dia, 30); })).length;
  const contTr = new Set(B.eventos.filter((e) => e.tipo === 'treino_gerado').map((e) => e.uid));
  const contTr30 = [...contTr].filter((uid) => B.eventos.some((e) => e.uid === uid && e.tipo === 'sessao_concluida' && e.dia >= somaDias((B.eventos.find((x) => x.uid === uid && x.tipo === 'treino_gerado') || { dia: '9999' }).dia || '9999', 30))).length;
  return { contPrato: contPrato.size, contPrato30, contTr: contTr.size, contTr30 };
}
