import { useState, type FormEvent } from 'react';
import { useSessao } from '../../app/sessao';
import { biCalc, biDemo, diaDe, pct, planoDe, RS, somaDias, statusAss, type AssBI, type DadosBI, type PagBI, type PlanoBI } from '../../domain/admin/bi';
import { diasPlano, enderecoServidor, mesesPlano, type Vendas, type Vendedor } from '../../domain/assinaturas/regras';
import { chamarFn } from '../../services/pagamentos/funcoes';
import { br, hoje, num } from '../../shared/lib/format';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { useVendas } from '../assinaturas/Vendas';
import { lerAdmin, mudarAdmin, redesenharAdmin } from './estado';

/** planos recomendados (tabela aprovada em 17/12/2026): cada app sozinho e os dois juntos, em 1, 3, 6 e 12 meses */
const PLANOS_RECOMENDADOS: PlanoBI[] = [
  { id: 'prato_mensal', nome: 'MeuPrato', preco: 39.9, periodo: 'mensal', meses: 1, apps: ['prato'], recursos: 'Plano alimentar, trocas de alimentos, revisões e relatórios' },
  { id: 'prato_trimestral', nome: 'MeuPrato', preco: 111, periodo: 'trimestral', meses: 3, apps: ['prato'], recursos: 'Plano alimentar, trocas de alimentos, revisões e relatórios' },
  { id: 'prato_semestral', nome: 'MeuPrato', preco: 210, periodo: 'semestral', meses: 6, apps: ['prato'], recursos: 'Plano alimentar, trocas de alimentos, revisões e relatórios' },
  { id: 'prato_anual', nome: 'MeuPrato', preco: 379, periodo: 'anual', meses: 12, apps: ['prato'], recursos: 'Plano alimentar, trocas de alimentos, revisões e relatórios' },
  { id: 'treino_mensal', nome: 'MeuTreino', preco: 39.9, periodo: 'mensal', meses: 1, apps: ['treino'], recursos: 'Treino montado por objetivo, progressão de carga, histórico e relatórios' },
  { id: 'treino_trimestral', nome: 'MeuTreino', preco: 111, periodo: 'trimestral', meses: 3, apps: ['treino'], recursos: 'Treino montado por objetivo, progressão de carga, histórico e relatórios' },
  { id: 'treino_semestral', nome: 'MeuTreino', preco: 210, periodo: 'semestral', meses: 6, apps: ['treino'], recursos: 'Treino montado por objetivo, progressão de carga, histórico e relatórios' },
  { id: 'treino_anual', nome: 'MeuTreino', preco: 379, periodo: 'anual', meses: 12, apps: ['treino'], recursos: 'Treino montado por objetivo, progressão de carga, histórico e relatórios' },
  { id: 'combo_mensal', nome: 'MeuPrato + MeuTreino', preco: 59.9, periodo: 'mensal', meses: 1, apps: ['prato', 'treino'], recursos: 'Os dois apps integrados: o treino ajusta a dieta' },
  { id: 'combo_trimestral', nome: 'MeuPrato + MeuTreino', preco: 167, periodo: 'trimestral', meses: 3, apps: ['prato', 'treino'], recursos: 'Os dois apps integrados: o treino ajusta a dieta' },
  { id: 'combo_semestral', nome: 'MeuPrato + MeuTreino', preco: 316, periodo: 'semestral', meses: 6, apps: ['prato', 'treino'], recursos: 'Os dois apps integrados: o treino ajusta a dieta' },
  { id: 'combo_anual', nome: 'MeuPrato + MeuTreino', preco: 569, periodo: 'anual', meses: 12, apps: ['prato', 'treino'], recursos: 'Os dois apps integrados: o treino ajusta a dieta' },
];

/** CSV que abre no Excel: separador ";" e acentos preservados (BOM). */
function csv(nome: string, cab: string[], linhas: unknown[][]) {
  const q = (v: unknown) => { const s = v == null ? '' : String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const txt = '﻿' + [cab, ...linhas].map((l) => l.map(q).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
  a.download = nome + '_' + hoje() + '.csv';
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/** Leitura, gravação e ações do painel (carregarBI, biGravar, biLogar, planos, simulações, CSV). */
export function useAcoesAdmin() {
  const s = useSessao();
  const vd = useVendas();
  const dlg = useDialogo();
  const toast = useToast();
  const demo = s.estado.demo;
  const B = () => lerAdmin().bi!;

  async function carregar(forcar = false) {
    if (lerAdmin().bi && !forcar) return;
    if (demo) {
      const d = biDemo(hoje());
      mudarAdmin({ bi: d });
      // como no original: os planos fictícios passam a existir no banco da demonstração (aparecem em "Ver planos")
      setTimeout(() => { for (const p of d.planos) { const { id, ...o } = p; void s.banco!.gravar(`planos/${id}`, o); } }, 0);
      return;
    }
    mudarAdmin({ carregando: true });
    const b = s.banco!;
    const ini = somaDias(hoje(), -400) + 'T00:00:00';
    const lst = async <T,>(c: string, f?: { campo: string; valor: unknown; op?: '>=' }) => (await b.listar<T>(c, f)).map((d) => ({ id: d.id, ...d.data }) as T & { id: string });
    try {
      const [contas, eventos, planos, assin, pag, log, cfg] = await Promise.all([lst<DadosBI['contas'][number]>('contas'), lst<DadosBI['eventos'][number]>('eventos', { campo: 'em', valor: ini, op: '>=' }), lst<PlanoBI>('planos'), lst<AssBI>('assinaturas'), lst<PagBI>('pagamentos'), lst<DadosBI['log'][number]>('adminlog'), lst<Record<string, unknown>>('config')]);
      mudarAdmin({ bi: { contas, eventos, planos, assin, pag, log, cfg: Object.fromEntries(cfg.map((c) => [c.id, c])), em: new Date().toISOString() }, carregando: false });
    } catch (e) {
      mudarAdmin({ bi: { erro: String((e as { code?: string }).code || e), contas: [], eventos: [], planos: [], assin: [], pag: [], log: [], cfg: {}, em: '' }, carregando: false });
    }
  }
  async function logar(acao: string, det: string) {
    const x = { acao, det: String(det || '').slice(0, 300), por: s.estado.usuario?.email || '', uid: s.estado.usuario?.uid || '', em: new Date().toISOString() };
    B().log.push(x);
    redesenharAdmin();
    if (!demo) try { await s.banco!.gravar(`adminlog/l${Date.now()}`, x); } catch { /* sem registro */ }
  }
  async function gravar(col: string, id: string, obj: Record<string, unknown>) {
    if (demo) return true;
    try {
      await s.banco!.gravar(`${col}/${id}`, obj);
      if (col === 'assinaturas' && obj && obj.uid) void sincronizar(String(obj.uid));
      return true;
    } catch (e) { toast('Não consegui salvar (' + ((e as { code?: string }).code || 'erro') + ').', true); return false; }
  }
  async function sincronizar(uid: string, tentativa = 0) {
    try { await chamarFn('acesso-sincronizar', { uid }, true); } catch { if (tentativa < 2) setTimeout(() => void sincronizar(uid, tentativa + 1), 15000 * (tentativa + 1)); }
  }

  async function vendasMudou(k: 'bloquear' | 'teste' | 'gw', on: boolean): Promise<boolean> {
    if (k === 'gw' && on && !(await dlg.confirmar('Ligar pagamentos reais?', 'Os usuários passarão a assinar pelo Mercado Pago. Confirme que as chaves estão configuradas no Netlify e que o site com as funções já foi publicado.', 'Ligar'))) return false;
    const atual = vd.E.vendas || {};
    const v: Vendas = k === 'gw' ? { ...atual, gateway: on ? 'mercadopago' : 'simulado' } : { ...atual, [k]: on };
    if (!demo && !(await gravar('config', 'vendas', v as Record<string, unknown>))) return false;
    vd.definirVendas(v);
    B().cfg.vendas = v;
    await logar('Configuração de vendas', `${k === 'teste' ? 'Vendas de teste' : k === 'gw' ? 'Pagamentos reais (Mercado Pago)' : 'Bloquear recursos pagos'}: ${on ? 'ligado' : 'desligado'}`);
    toast('Configuração salva.');
    return true;
  }
  async function salvarVendas(d: number | null, pl: string, pr: number | null, me: number | null, va: number | null, vg: number | null = null, abre = ''): Promise<string> {
    if (abre && !/^\d{4}-\d{2}-\d{2}$/.test(abre)) return 'Confira a data de abertura das vendas.';
    if (vg != null && (vg < 0 || vg > 10000)) return 'Vagas: de 0 a 10000 (0 = sem limite).';
    if (d == null || d < 0 || d > 60) return 'Dias de teste: de 0 a 60.';
    if (pl && (pr == null || pr <= 0)) return 'Informe o preço promocional.';
    const v: Vendas = { ...(vd.E.vendas || {}), abreEm: abre, diasTeste: Math.round(d), promo: pl ? { plano: pl, preco: Math.round(pr! * 100) / 100, meses: Math.round(me || 1), validade: Math.round(va || 7), ...(vg && vg > 0 ? { vagas: Math.round(vg) } : {}) } : null };
    if (!demo && !(await gravar('config', 'vendas', v as Record<string, unknown>))) return '';
    vd.definirVendas(v);
    const pp = planoDe(B(), pl);
    await logar('Teste e oferta salvos', `${abre ? `vendas abrem em ${br(abre)} · ` : ''}${v.diasTeste} dias de teste${pl ? ` · oferta ${pp ? pp.nome : pl} por ${RS(v.promo!.preco)} nos primeiros ${v.promo!.meses} meses${v.promo!.vagas ? `, para as primeiras ${v.promo!.vagas} pessoas que pagarem` : ''}` : ' · sem oferta'}`);
    toast('Teste e oferta salvos.');
    return '';
  }
  async function salvarVendedor(d: Vendedor): Promise<string> {
    if (!d.nome && (d.doc || d.endereco || d.email)) return 'Informe o nome.';
    const v: Vendas = { ...(vd.E.vendas || {}), vendedor: d.nome ? d : null };
    if (!demo && !(await gravar('config', 'vendas', v as Record<string, unknown>))) return '';
    vd.definirVendas(v);
    await logar('Dados de quem vende', d.nome ? 'preenchidos' : 'apagados'); // sem os dados no registro
    toast('Dados de quem vende salvos.');
    return '';
  }
  async function salvarServidorAviso(texto: string): Promise<string> {
    const url = texto ? enderecoServidor(texto) : '';
    if (texto && !url) return 'Cole o endereço completo, começando com https://';
    const v: Vendas = { ...(vd.E.vendas || {}), servidorAviso: url };
    if (!demo && !(await gravar('config', 'vendas', v as Record<string, unknown>))) return '';
    vd.definirVendas(v);
    await logar('Aviso do descanso', url ? 'servidor preenchido' : 'servidor apagado');
    toast('Servidor do aviso salvo.');
    return '';
  }
  async function planosRecomendados() {
    const faltam = PLANOS_RECOMENDADOS.filter((p) => !planoDe(B(), p.id));
    const mudam = PLANOS_RECOMENDADOS.filter((p) => { const o = planoDe(B(), p.id); return !!o && (o.preco !== p.preco || mesesPlano(o) !== p.meses); });
    if (!faltam.length && !mudam.length) { toast('Os planos recomendados já estão em dia.'); return; }
    const txt = (L: PlanoBI[]) => L.map((p) => `${p.nome} ${p.periodo}: ${RS(p.preco)}`).join(' · ');
    if (!(await dlg.confirmar('Aplicar planos recomendados', `${faltam.length ? 'Criar: ' + txt(faltam) + '. ' : ''}${mudam.length ? 'Mudar preço: ' + txt(mudam) + '. ' : ''}Quem já assina continua pagando o valor contratado. Outros planos que você criou não mudam.`, 'Aplicar'))) return;
    for (const p of [...faltam, ...mudam]) {
      const { id, ...o } = p, ant = planoDe(B(), id), d = { ...o, ativo: ant ? ant.ativo !== false : true, criado: ant ? ant.criado : hoje(), alterado: hoje() };
      if (await gravar('planos', id, d)) {
        const i = B().planos.findIndex((x) => x.id === id);
        if (i >= 0) B().planos[i] = { id, ...d }; else B().planos.push({ id, ...d });
        await logar(ant ? 'Plano editado' : 'Plano criado', `${p.nome} · ${RS(p.preco)} ${p.periodo} (recomendado)${ant && ant.preco !== p.preco ? ` (antes ${RS(ant.preco)})` : ''}`);
      }
    }
    redesenharAdmin();
    toast('Planos aplicados.');
  }
  async function pagar(id: string) {
    const a = B().assin.find((x) => x.id === id), p = a && planoDe(B(), a.plano);
    if (!a || !p) return;
    const novo = somaDias(a.vencimento! > hoje() ? a.vencimento! : hoje(), diasPlano(p));
    if (!(await dlg.confirmar('Simular pagamento de renovação?', `${a.email} · ${p.nome} · ${RS(p.preco)}. O vencimento passa para ${br(novo)}. É só um teste.`, 'Simular'))) return;
    const g = { uid: a.uid, assinatura: a.id, plano: p.id, valor: p.preco, status: 'aprovado', data: hoje(), simulado: true, gateway: 'simulado', criado: new Date().toISOString() };
    Object.assign(a, { vencimento: novo, status: 'ativa', canceladaEm: null });
    const { id: _i, ...sa } = a; void _i;
    if (!(await gravar('assinaturas', a.id, sa)) || !(await gravar('pagamentos', 'g' + Date.now(), g))) return;
    B().pag.push({ id: 'g' + Date.now(), ...g });
    await logar('Pagamento simulado', `${a.email} · ${p.nome} · ${RS(p.preco)}`);
    toast('Pagamento simulado registrado.');
    redesenharAdmin();
  }
  async function status(id: string, st: 'cancelada' | 'ativa') {
    const a = B().assin.find((x) => x.id === id);
    if (!a) return;
    if (st === 'cancelada') {
      if (!(await dlg.confirmar('Cancelar esta assinatura?', a.email + '. O motivo fica como "Cancelada pelo administrador".', 'Cancelar assinatura', true))) return;
      Object.assign(a, { status: 'cancelada', canceladaEm: hoje(), motivoCancel: 'Cancelada pelo administrador' });
    } else Object.assign(a, { status: 'ativa', canceladaEm: null, motivoCancel: '' });
    const { id: _i, ...sa } = a; void _i;
    if (!(await gravar('assinaturas', a.id, sa))) return;
    await logar(st === 'cancelada' ? 'Assinatura cancelada' : 'Assinatura reativada', a.email || '');
    redesenharAdmin();
  }
  function exportar(t: string) {
    const b = B(), C = biCalc(b, lerAdmin().per, hoje()), nmP = (id: string) => (planoDe(b, id) || { nome: id }).nome || id || '';
    if (t === 'usuarios') csv('usuarios', ['email', 'nome', 'criada', 'ultimo_acesso', 'dias_de_acesso', 'minutos', 'plano_ativo'], b.contas.map((c) => { const a = C.atv.find((x) => x.uid === c.uid); return [c.email, c.nome, diaDe(c.criado), diaDe(c.ultimo), (C.diasAc[c.uid] || new Set()).size, c.minutos || 0, a ? nmP(a.plano) + (a.simulada ? ' (teste)' : '') : 'Gratuito']; }));
    if (t === 'assinaturas') csv('assinaturas', ['email', 'plano', 'status', 'inicio', 'vencimento', 'cancelada_em', 'motivo', 'simulada'], b.assin.map((a) => [a.email, nmP(a.plano), statusAss(a, hoje()), a.inicio, a.vencimento, a.canceladaEm || '', a.motivoCancel || '', a.simulada ? 'sim' : 'não']));
    if (t === 'pagamentos') csv('pagamentos', ['data', 'email', 'plano', 'valor', 'status', 'simulado', 'gateway'], b.pag.map((g) => [g.data, (b.contas.find((c) => c.uid === g.uid) || { email: g.uid }).email || g.uid, nmP(g.plano), String(g.valor).replace('.', ','), g.status, g.simulado ? 'sim' : 'não', g.gateway || '']));
    if (t === 'eventos') csv('eventos', ['dia', 'app', 'tipo', 'conta'], C.evP.map((e) => [e.dia, e.app, e.tipo, e.uid]));
    if (t === 'resumo') csv('resumo_indicadores', ['indicador', 'valor'], [['periodo', `${C.ini} a ${C.fim}`], ['contas_total', C.total], ['contas_novas', C.novos], ['usuarios_ativos', C.ativos], ['sem_acesso_30_dias', C.inativos], ['assinaturas_ativas', C.atv.length], ['conversao_gratuito_pagante', pct(C.funil[2], C.funil[1])], ...C.ret.map(([N, c, o]) => ['retencao_' + N + '_dias', pct(o, c)]), ['cancelamentos_periodo', C.canc.length], ['mrr_real', C.mrrReal.toFixed(2).replace('.', ',')], ['mrr_simulado', C.mrrSim.toFixed(2).replace('.', ',')], ['previsto_30_dias', C.prev30.toFixed(2).replace('.', ',')]]);
    void logar('Relatório exportado', t);
  }
  return { carregar, logar, gravar, vendasMudou, salvarVendas, salvarVendedor, salvarServidorAviso, planosRecomendados, pagar, status, exportar, abrirPlano: (id: string | null) => dlg.abrir(<FormPlano id={id} />), abrirSimular: () => dlg.abrir(<FormSimular />) };
}

function FormPlano({ id }: { id: string | null }) {
  const dlg = useDialogo();
  const toast = useToast();
  const ac = useAcoesAdmin();
  const p: Partial<PlanoBI> = (id && planoDe(lerAdmin().bi!, id)) || {};
  const [erro, setErro] = useState('');
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget, v = (k: string) => (f.querySelector('#' + k) as HTMLInputElement).value;
    const nome = v('plNome').trim(), preco = num(v('plPreco'));
    if (nome.length < 2) { setErro('Dê um nome ao plano.'); return; }
    if (preco == null || preco < 0) { setErro('Informe um preço válido.'); return; }
    const apps = [...f.querySelectorAll<HTMLInputElement>('input[name=plApps]:checked')].map((x) => x.value);
    if (!apps.length) { setErro('Escolha pelo menos um app.'); return; }
    const B = lerAdmin().bi!, nid = id || 'p' + Date.now(), old = planoDe(B, nid);
    const o = { nome, preco: Math.round(preco * 100) / 100, periodo: v('plPer'), meses: ({ mensal: 1, trimestral: 3, semestral: 6, anual: 12 } as Record<string, number>)[v('plPer')] || 1, recursos: v('plRec').trim(), apps, ativo: (f.querySelector('#plAtivo') as HTMLInputElement).checked, criado: old ? old.criado : hoje(), alterado: hoje() };
    if (!(await ac.gravar('planos', nid, o))) { setErro('Não consegui salvar.'); return; }
    const i = B.planos.findIndex((x) => x.id === nid);
    if (i >= 0) B.planos[i] = { id: nid, ...o }; else B.planos.push({ id: nid, ...o });
    await ac.logar(old ? 'Plano editado' : 'Plano criado', `${nome} · ${RS(o.preco)} ${o.periodo}${old && old.preco !== o.preco ? ` (antes ${RS(old.preco)})` : ''}`);
    dlg.fechar();
    toast('Plano salvo.');
    redesenharAdmin();
  }
  return (
    <>
      <h3 id="dlgTit">{id ? 'Editar plano' : 'Novo plano'}</h3>
      <form id="fPlano" data-id={id || ''} noValidate onSubmit={(e) => void enviar(e)}>
        <div className="grid2f">
          <label className="f wide">Nome<input id="plNome" maxLength={60} defaultValue={p.nome || ''} required /></label>
          <label className="f">Preço de teste (R$)<input type="text" id="plPreco" min="0" max="10000" defaultValue={p.preco ?? ''} inputMode="decimal" /></label>
          <label className="f">Período<select id="plPer" defaultValue={({ 1: 'mensal', 3: 'trimestral', 6: 'semestral', 12: 'anual' } as Record<number, string>)[mesesPlano(p)]}>{['mensal', 'trimestral', 'semestral', 'anual'].map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="f wide">Recursos incluídos<input id="plRec" maxLength={160} defaultValue={p.recursos || ''} placeholder="Ex.: dieta, treino e aeróbio" /></label>
          <fieldset className="chkset wide"><legend>Apps incluídos</legend><div className="chks">{[['prato', 'MeuPrato'], ['treino', 'MeuTreino']].map(([k, n]) => <label key={k} className="chk"><input type="checkbox" name="plApps" value={k} defaultChecked={!p.apps || !p.apps.length || p.apps.includes(k!)} /><span>{n}</span></label>)}</div></fieldset>
          <label className="chk wide"><input type="checkbox" id="plAtivo" defaultChecked={p.ativo !== false} /><span>Plano ativo (disponível para novas assinaturas)</span></label>
        </div>
        <span className="err" id="plErr">{erro}</span>
        <div className="dlgbtns"><button type="button" className="btn sec" data-act="dlg-no" onClick={() => dlg.fechar()}>Cancelar</button><button className="btn" type="submit">Salvar</button></div>
      </form>
    </>
  );
}

function FormSimular() {
  const dlg = useDialogo();
  const toast = useToast();
  const ac = useAcoesAdmin();
  const B = lerAdmin().bi!;
  const [erro, setErro] = useState('');
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget, v = (k: string) => (f.querySelector('#' + k) as HTMLInputElement).value;
    const em = v('smUser').trim().toLowerCase(), c = B.contas.find((x) => (x.email || '').toLowerCase() === em || x.uid === em);
    if (!c) { setErro('Escolha uma conta existente.'); return; }
    const p = planoDe(B, v('smPlano')), ini = v('smIni') || hoje(), st = v('smPag');
    if (!p) { setErro('Escolha um plano.'); return; }
    const id = 's' + Date.now(), venc = somaDias(ini, diasPlano(p));
    const a = { uid: c.uid, email: c.email || '', plano: p.id, status: st === 'aprovado' ? 'ativa' : 'pendente', inicio: ini, vencimento: venc, canceladaEm: null, motivoCancel: '', simulada: true, criado: new Date().toISOString(), gateway: 'simulado', por: 'admin' };
    const g = { uid: c.uid, assinatura: id, plano: p.id, valor: p.preco, status: st, data: ini, simulado: true, gateway: 'simulado', criado: new Date().toISOString() };
    if (!(await ac.gravar('assinaturas', id, a)) || !(await ac.gravar('pagamentos', 'g' + Date.now(), g))) { setErro('Não consegui salvar.'); return; }
    B.assin.push({ id, ...a });
    B.pag.push({ id: 'g' + Date.now(), ...g });
    await ac.logar('Assinatura simulada', `${c.email} · ${p.nome} · pagamento ${st}`);
    dlg.fechar();
    toast('Assinatura simulada criada.');
    redesenharAdmin();
  }
  return (
    <>
      <h3 id="dlgTit">Simular assinatura</h3>
      <p className="note">Cria uma assinatura e um pagamento aprovado marcados como teste. Nenhum valor é cobrado.</p>
      <form id="fSimular" noValidate onSubmit={(e) => void enviar(e)}>
        <label className="f">Usuário<input id="smUser" list="smUsers" placeholder="e-mail da conta" autoComplete="off" /><datalist id="smUsers">{B.contas.slice(0, 500).map((c) => <option key={c.uid} value={c.email || c.uid} />)}</datalist></label>
        <div className="grid2f">
          <label className="f">Plano<select id="smPlano">{B.planos.filter((p) => p.ativo !== false).map((p) => <option key={p.id} value={p.id}>{`${p.nome} · ${RS(p.preco)}`}</option>)}</select></label>
          <label className="f">Início<input type="date" id="smIni" defaultValue={hoje()} /></label>
          <label className="f">Pagamento<select id="smPag"><option value="aprovado">Aprovado</option><option value="pendente">Pendente</option><option value="recusado">Recusado</option></select></label>
        </div>
        <span className="err" id="smErr">{erro}</span>
        <div className="dlgbtns"><button type="button" className="btn sec" data-act="dlg-no" onClick={() => dlg.fechar()}>Cancelar</button><button className="btn" type="submit">Simular</button></div>
      </form>
    </>
  );
}
