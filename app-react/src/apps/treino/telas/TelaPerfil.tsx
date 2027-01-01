/**
 * Tela Perfil do MeuTreino (renderPerfil do original) e o questionário (questionario.ts), com a mesma marcação e os
 * mesmos cliques. Criar o treino (novoPlano), guardar o anterior (arquivarPlano) e voltar a um antigo (usarAntigo)
 * ficam aqui porque o assistente, as modalidades e os treinos anteriores usam as mesmas ações.
 */
import { useEffect, useRef, useState } from 'react';
import { caminhoPrivado, cpfOculto, cpfValido, mascaraCpf, soDigitos } from '../../../shared/lib/cpf';
import { dlgConquistasHtml } from '../../../domain/treino/telaProgresso';
import { depoisTela } from '../../../domain/treino/dobra';
import { pdfHtml } from '../../../domain/treino/fichaPdf';
import { gerarPlano, cardioPlano } from '../../../domain/treino/montagem';
import { letrasDor } from '../../../domain/treino/dor';
import { cfgEstilo, coletaPasso, diasHtml, estiloDe, PASSO, primeiroPasso, questionarioHtml } from '../../../domain/treino/questionario';
import { modalidadeTxt, perfilHtml, dlgCpfHtml, prepararNovo, verTreinoHtml, dorListaHtml, migrarLims, type TreinoArq } from '../../../domain/treino/telaPerfil';
import { pronto, type CtxHist } from '../../../domain/treino/sessoes';
import { dorTitulo } from '../../../domain/treino/blocos';
import type { Dor } from '../../../domain/treino/tipos';
import { REG } from '../../../domain/treino/dados/regras';
import { dorColeta, dorEtapaHtml, dorNova, type DorQ } from '../../../domain/treino/questionarioDor';
import { dlgLembretesHtml, itensLembreteT, LEMB_KEY_T } from '../../../domain/treino/lembretes';
import { gerarICS } from '../../../domain/conta/lembretes';
import { registrarEvento } from '../../../services/uso';
import { baixarFichaPdf } from '../../../services/pdf/fichaTreinoPdf';
import { limpa } from '../../../services/dados/banco';
import type { UnidadePeso } from '../../../shared/lib/unidades';
import { colabHtml } from '../../../domain/assinaturas/colaborador';
import type { EstadoVendas } from '../../../domain/assinaturas/regras';
import { useColaborador } from '../../../features/assinaturas/Colaborador';
import { useAcoes } from '../../../features/assinaturas/Planos';
import { useVendas } from '../../../features/assinaturas/Vendas';
import { useDialogo } from '../../../shared/ui/Dialogo';
import { useToast } from '../../../shared/ui/Toasts';
import { somMudou } from '../descanso';
import type { TelaHtml } from '../Shell';
import { lerAtivo, useSessaoTreino } from '../sessao';
import { hoje } from '../../../shared/lib/format';
import { enderecoAdmin } from '../../../shared/lib/enderecos';

type Plano = NonNullable<CtxHist['plano']> & { nome?: string; criado?: string; alterado?: string; motivo?: string };

/** criar e guardar treinos (novoPlano, arquivarPlano e usarAntigo do original) */
export function useAcoesPlano() {
  const s = useSessaoTreino();
  const toast = useToast();
  const uid = s.estado.usuario?.uid ?? '';
  async function arquivar(velho: Plano | null, motivo: string) {
    if (!velho || !velho.dias) return;
    const id = 't' + Date.now();
    try { await s.gravar(`users/${uid}/treinos/${id}`, limpa({ plano: velho, nome: velho.nome, criado: velho.criado || '', ate: hoje(), motivo: motivo || '', arquivado: new Date().toISOString() } as Record<string, unknown>)); } catch { /* segue */ }
  }
  /** c: o contexto já com o cadastro e as preferências novas */
  async function novoPlano(c: CtxHist, msg: string, motivo = '') {
    const velho = c.plano as Plano | null;
    if (velho) await arquivar(velho, motivo); else void registrarEvento('treino_gerado');
    const P = prepararNovo(gerarPlano(c) as unknown as Plano, velho, motivo, c.hoje);
    if (velho) void registrarEvento('treino_novo', { motivo });
    s.mudar({ plano: P as never });
    const ok = await s.gravar(`users/${uid}/treino/plano`, limpa(P as unknown as Record<string, unknown>));
    toast(ok ? msg : 'Não consegui salvar. Tente de novo.', !ok);
  }
  async function usarAntigo(c: CtxHist, t: TreinoArq, confirmar: (a: string, b: string, c: string) => Promise<boolean>) {
    if (!(await confirmar('Voltar a usar este treino?', 'O treino atual vai para o histórico e pode ser recuperado depois.', 'Usar este'))) return;
    await arquivar(c.plano as Plano | null, 'restaurado');
    const p = { ...t.plano, alterado: c.hoje, motivo: 'restaurado' } as Plano;
    s.mudar({ plano: p as never });
    try { await s.banco?.apagar(`users/${uid}/treinos/${t.id}`); } catch { /* segue */ }
    const ok = await s.gravar(`users/${uid}/treino/plano`, limpa(p as unknown as Record<string, unknown>));
    toast(ok ? 'Treino restaurado.' : 'Não consegui salvar.', !ok);
  }
  return { novoPlano, arquivar, usarAntigo };
}

export function useTelaPerfil(c: CtxHist, u: UnidadePeso, local: string | null, E: EstadoVendas | null, nov?: { mostraNovidades(): void; mostraPromo(): void; feedback(manual: boolean): void }, priv?: { termos(): void; exportar(): Promise<void>; apagar(): void }): TelaHtml & { abrirDor(i: number | null, motivo?: string): void; abrirWiz(etapa: number, motivo?: string): void; /** mostra o Perfil (termos, dados, plano) mesmo a quem ainda não montou o treino */ verPerfil(sim: boolean): void; dorAplicarCfg(mudou: Record<string, unknown>, msg: string): Promise<void> } {
  const s = useSessaoTreino();
  const dlg = useDialogo();
  const toast = useToast();
  const ap = useAcoesPlano();
  const assin = useAcoes();
  const vd = useVendas();
  const colab = useColaborador();
  const uid = s.estado.usuario?.uid ?? '';
  const { treinos, consent } = s.estado.dados as unknown as { treinos: TreinoArq[]; consent: { em?: string } | null };
  // o assistente abre sozinho para quem ainda não montou o treino (S.wiz no original)
  const [wiz0, setWiz] = useState<number | null>(null);
  // sem acesso (cobrança) ou quando a pessoa pediu o Perfil, aparece o Perfil: termos, plano e apagar a conta não podem depender do questionário
  const [soPerfil, setSoPerfil] = useState(false);
  const wiz = wiz0 == null && !pronto(c) && !soPerfil && vd.temAcesso('treino') ? primeiroPasso(c) : wiz0;
  // já passou por todas as perguntas: cada mudança volta para o resumo
  const [completo, setCompleto] = useState(false);
  const ajAberto = useRef(false);
  const [, redesenhar] = useState(0);
  const [modsMudou, setModsMudou] = useState(false);
  // motivo da troca quando o assistente foi aberto pela tela Trocar treino (S.novoMotivo no original)
  const motivoWiz = useRef('');
  const [tema, setTema] = useState(() => document.documentElement.dataset.theme || 'light');
  // o que o assistente já leu das etapas anteriores (o original mexia direto em S.cad e S.cfg)
  const rascunho = useRef<{ cad: Record<string, unknown>; cfg: Record<string, unknown> } | null>(null);
  const cW: CtxHist = rascunho.current ? { ...c, cad: { ...c.cad, ...rascunho.current.cad }, cfg: { ...c.cfg, ...rascunho.current.cfg } } : c;
  // CPF (privado/{uid}): lido só aqui, mostrado só mascarado; na demonstração não aparece
  const [cpf, setCpf] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (!uid || s.estado.demo || !s.banco) return;
    let vivo = true;
    s.banco.ler<{ cpf?: string }>(caminhoPrivado(uid)).then((d) => { if (vivo) setCpf(cpfOculto(d && d.cpf)); }).catch(() => { if (vivo) setCpf(''); });
    return () => { vivo = false; };
  }, [uid, s.estado.demo, s.banco]);
  /** contexto com o que será salvo: respostas, estilo e as letras das dores */
  const comEstilo = (x: CtxHist): CtxHist => { const cfg = { ...x.cfg, ...cfgEstilo(x, estiloDe(x)) } as typeof c.cfg; cfg.lims = letrasDor({ ...x, cfg }); return { ...x, cfg }; };
  const diasCache = useRef<{ k: string; dias: { k: string; nome: string }[] }>({ k: '', dias: [] });
  /** os dias do treino com as respostas atuais (só refaz a conta quando algo muda) */
  function diasDe(x: CtxHist) {
    const cc = comEstilo(x), k = JSON.stringify([cc.cad, cc.cfg]);
    if (diasCache.current.k !== k) diasCache.current = { k, dias: gerarPlano(cc).dias };
    return diasCache.current.dias;
  }
  const htmlBase = () => wiz != null ? questionarioHtml(cW, wiz, { u, dias: wiz === PASSO.resumo ? diasDe(cW) : [], ajustes: ajAberto.current, completo: completo || pronto(c) }) : perfilHtml(c, { email: s.estado.usuario?.email ?? '', u, tema, treinos: treinos || [], consent, modsMudou, vendas: E, agoraMs: Date.now(), cpf, colab: colabHtml(colab) });
  // administrador: atalho para o painel (fica no MeuPrato) no começo do Perfil
  const html = () => wiz == null && s.estado.dados.admin ? htmlBase().replace('<div class="card dorcard">', `<p><a class="btn sec" href="${enderecoAdmin()}" target="_blank" rel="noopener">Painel do admin</a></p>$&`) : htmlBase();
  function editarCpf() {
    dlg.abrirHtml(dlgCpfHtml());
    dlg.aposAbrir(() => {
      const f = document.getElementById('fCpf') as HTMLFormElement | null, i = document.getElementById('cpfIn') as HTMLInputElement | null, er = document.getElementById('cpfErr');
      if (!f || !i) return;
      i.focus();
      i.addEventListener('input', () => { const p = i.selectionStart === i.value.length; i.value = mascaraCpf(i.value); if (p) i.setSelectionRange(i.value.length, i.value.length); if (er) er.textContent = ''; });
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (!cpfValido(i.value)) { if (er) er.textContent = soDigitos(i.value).length < 11 ? 'Digite os 11 números do CPF.' : 'CPF inválido. Confira os números.'; i.focus(); return; }
        const d = soDigitos(i.value);
        try { await s.banco!.gravar(caminhoPrivado(uid), { cpf: d, atualizado: new Date().toISOString() }); setCpf(cpfOculto(d)); dlg.fechar(); toast('CPF salvo.'); }
        catch { if (er) er.textContent = 'Não consegui salvar. Verifique a internet e tente de novo.'; }
      });
    });
  }
  async function apagarCpf() {
    if (!(await dlg.confirmar('Apagar o CPF?', 'Para fazer um novo pagamento, será preciso informar o CPF de novo.', 'Apagar', true))) return;
    try { await s.banco!.apagar(caminhoPrivado(uid)); setCpf(''); toast('CPF apagado.'); } catch { toast('Não consegui apagar. Tente de novo.', true); }
  }

  const mudarCfg = (cfg: typeof c.cfg, msg?: string) => { s.mudar({ cfg }); void s.salvarCfg(cfg); if (msg) toast(msg); };
  function unidade(v: UnidadePeso) {
    if (u === v) return;
    try { localStorage.setItem('unid_peso', v); } catch { /* sem armazenamento */ }
    const cfg = { ...c.cfg, unid: v };
    s.mudar({ unid: v, cfg });
    void (async () => {
      const ok = (await s.salvarCfg(cfg)) && (await s.gravar(`users/${uid}`, { unid: v }, true));
      toast(ok ? (v === 'lb' ? 'Pesos em libras (lb).' : 'Pesos em quilos (kg).') : 'Não consegui salvar a unidade.', !ok);
    })();
  }
  async function baixarPDF() {
    if (!c.plano) return;
    if (!s.exigir('Baixar a ficha em PDF')) return;
    const loc = local || ((c.cfg.locais as string[] | undefined) || [])[0]!;
    toast('Gerando o PDF…');
    const r = await baixarFichaPdf(pdfHtml(c, loc, s.estado.usuario?.nome || '', new Date().toLocaleDateString('pt-BR')), c.hoje);
    toast(r.msg, r.erro);
  }
  /** aplica uma lista de dores nova (dorAplicar do original) */
  const dorAplicar = (dores: unknown[], msg: string) => dorAplicarCfg({ dores }, msg);
  /** dorAplicar do original para qualquer mudança da configuração ligada às dores (volta gradual, lado mais fraco):
   *  refaz as letras de limitação, grava e, havendo treino, cria o treino novo ajustado */
  async function dorAplicarCfg(mudou: Record<string, unknown>, msg: string) {
    const cfg = { ...cW.cfg, ...mudou } as typeof c.cfg;
    cfg.lims = letrasDor({ ...cW, cfg });
    if (wiz != null) { rascunho.current = { cad: rascunho.current?.cad || {}, cfg: { ...(rascunho.current?.cfg || {}), ...mudou, lims: cfg.lims } }; const b = document.getElementById('dorBox'); if (b) b.innerHTML = (cfg.dores as unknown[]).length ? dorListaHtml({ ...cW, cfg }, true) : ''; rotuloGo(); return; }
    s.mudar({ cfg });
    const ok = await s.salvarCfg(cfg);
    if (c.plano) { await ap.novoPlano({ ...c, cfg }, msg + '. O treino foi ajustado. O anterior ficou no histórico.', motivoWiz.current || 'dor'); motivoWiz.current = ''; }
    else toast(ok ? msg + '.' : 'Não consegui salvar.', !ok);
  }
  /** junta ao rascunho o que está na tela; devolve o rascunho novo ou null com o erro já mostrado */
  function lerPasso(toque?: string) {
    const f = document.getElementById('fWiz') as HTMLFormElement;
    const r = coletaPasso(cW, wiz!, { v: (id) => (f.querySelector<HTMLInputElement>('#' + id)?.value ?? '').trim(), chk: (n) => [...f.querySelectorAll<HTMLInputElement>(`input[name="${n}"]:checked`)].map((x) => x.value), toque }, u);
    if (typeof r === 'string') { const e = document.getElementById('wErr'); if (e) e.textContent = r; return null; }
    rascunho.current = { cad: { ...(rascunho.current?.cad || {}), ...r.cad }, cfg: { ...(rascunho.current?.cfg || {}), ...r.cfg } };
    return { ...c, cad: { ...c.cad, ...rascunho.current.cad }, cfg: { ...c.cfg, ...rascunho.current.cfg } } as CtxHist;
  }
  const irPasso = (k: number) => { if (k === PASSO.resumo) setCompleto(true); setWiz(k); window.scrollTo(0, 0); requestAnimationFrame(() => { const h = document.getElementById('h-perfil'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }); };
  const sairWiz = () => { rascunho.current = null; ajAberto.current = false; setCompleto(false); setWiz(null); };
  async function enviarWiz(toque?: string) {
    const x = lerPasso(toque);
    if (!x) return;
    if (wiz! < PASSO.resumo) { irPasso(completo || pronto(c) ? PASSO.resumo : wiz! + 1); return; }
    // resumo: salva e monta o treino
    const novo = !pronto(c), cadF = { ...x.cad } as typeof c.cad;
    const cfgF = { ...comEstilo(x).cfg, criado: c.cfg.criado || c.hoje, parqOk: false } as typeof c.cfg;
    for (const [k, v] of Object.entries(cfgF)) if (v === undefined) delete (cfgF as Record<string, unknown>)[k];
    const cc = { sexo: cadF.sexo, idade: cadF.idade, peso: cadF.peso, altura: cadF.altura, objetivo: cadF.objetivo, treinos: String(((cfgF.diasSem as number[]) || []).length), duracao: cfgF.duracao + ' min', modalidade: 'Musculação' + (cardioPlano({ ...c, cad: cadF, cfg: cfgF }) ? ' e aeróbico' : '') };
    Object.assign(cadF, cc);
    sairWiz();
    s.mudar({ cfg: cfgF, cad: cadF });
    const okC = await s.salvarCfg(cfgF);
    await s.gravar(`users/${uid}`, { cad: limpa(cc as Record<string, unknown>) }, true);
    await ap.novoPlano({ ...c, cad: cadF, cfg: cfgF }, novo ? 'Seu treino está pronto!' : 'Treino atualizado.', motivoWiz.current);
    motivoWiz.current = '';
    if (!okC) toast('Não consegui salvar suas preferências.', true);
    location.hash = novo ? '#treino' : '#perfil';
  }
  /** "Nenhuma dessas" vira "Continuar" quando há algo marcado */
  function rotuloGo() {
    const b = document.getElementById('wGo');
    if (b && b.dataset.nada != null) b.textContent = document.querySelector('#fWiz input:checked, #dorBox li') ? 'Continuar' : 'Nenhuma dessas';
  }

  /** questionário de dor (abrirDor, dorEtapa, dorColeta e dorSalvar do original) */
  function abrirDor(idx: number | null, reg = '') {
    const lista = (migrarLims(cW) || ((cW.cfg.dores as Dor[]) || [])) as DorQ[];
    const Q = { d: (idx != null ? structuredClone(lista[idx]!) : { ...dorNova(), reg }) as DorQ, idx, et: 0 };
    const leitor = () => {
      const F = document.getElementById('fDor') as HTMLFormElement;
      return { val: (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value ?? '', rv: (n: string) => F.querySelector<HTMLInputElement>(`input[name="${n}"]:checked`)?.value ?? '', cv: (n: string) => [...F.querySelectorAll<HTMLInputElement>(`input[name="${n}"]:checked`)].map((x) => x.value) };
    };
    const etapa = () => {
      dlg.abrirHtml(dorEtapaHtml(Q.d, Q.et, Q.idx != null), (ev) => void clique(ev));
      dlg.aposAbrir(() => {
        const b = document.getElementById('dlgBody'); if (b) b.scrollTop = 0;
        const r = document.getElementById('dq_int') as HTMLInputElement | null;
        if (r) r.addEventListener('input', () => { const v = document.getElementById('dq_intv'); if (v) v.textContent = r.value; });
        const rg = document.getElementById('dq_reg') as HTMLSelectElement | null;
        if (rg) rg.addEventListener('change', () => { Q.d.reg = rg.value; if (!REG[rg.value]?.lado) Q.d.lado = ''; etapa(); });
      });
    };
    async function clique(ev: MouseEvent) {
      const b = (ev.target as Element).closest<HTMLElement>('[data-act]');
      if (!b) return;
      const a = b.dataset.act;
      const erro = (t: string) => { const e = document.getElementById('dqErr'); if (e) e.textContent = t; };
      if (a === 'dor-reg') { Q.d.reg = b.dataset.r!; Q.d.lado = b.dataset.l || ''; etapa(); }
      else if (a === 'dq-prox') { const er = dorColeta(Q.d, Q.et, leitor()); if (er) { erro(er); return; } Q.et++; etapa(); }
      else if (a === 'dq-volta') { if (!Q.et) { dlg.fechar(); return; } dorColeta(Q.d, Q.et, leitor()); Q.et--; etapa(); }
      else if (a === 'dq-salvar') {
        const d = Q.d;
        d.atualizado = c.hoje; if (!d.criado) d.criado = c.hoje;
        const L = [...lista];
        if (Q.idx != null) L[Q.idx] = d; else L.push(d);
        dlg.fechar();
        await dorAplicar(L, 'Dor registrada');
      }
    }
    etapa();
  }
  function abrirLembretes() {
    const I = itensLembreteT(c);
    if (!I.length) { toast('Complete seu plano para criar lembretes.', true); return; }
    let cfg: Record<string, { on?: boolean; h?: string }> = {};
    try { cfg = JSON.parse(localStorage.getItem(LEMB_KEY_T) || '{}'); } catch { /* sem armazenamento */ }
    dlg.abrirHtml(dlgLembretesHtml(I, cfg));
    dlg.aposAbrir(() => {
      const f = document.getElementById('fLemb') as HTMLFormElement | null;
      f?.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const on = new Set([...f.querySelectorAll<HTMLInputElement>('input[name=lb]:checked')].map((x) => x.value)), nc: Record<string, { on: boolean; h: string }> = {};
        const evs = I.map((x) => { const h = f.querySelector<HTMLInputElement>(`input[data-lb="${x.id}"]`)?.value || x.h; nc[x.id] = { on: on.has(x.id), h }; return { ...x, h }; }).filter((x) => on.has(x.id) && /^\d{2}:\d{2}$/.test(x.h));
        if (!evs.length) { const e = document.getElementById('lbErr'); if (e) e.textContent = 'Escolha pelo menos um lembrete.'; return; }
        try { localStorage.setItem(LEMB_KEY_T, JSON.stringify(nc)); } catch { /* sem armazenamento */ }
        const url = URL.createObjectURL(new Blob([gerarICS(evs, 'MeuTreino', 'treino')], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
        a.href = url; a.download = 'lembretes-meutreino.ics'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        void registrarEvento('lembretes_baixados', { n: evs.length });
        dlg.fechar();
        toast(`${evs.length} lembrete(s) no arquivo. Abra-o para adicionar ao calendário.`);
      });
    });
  }
  const envRef = useRef(enviarWiz);
  envRef.current = enviarWiz;
  async function onClick(e: Event) {
    const b = (e.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    // o questionário de dor redesenha a tela: guarda antes o que já foi marcado
    if (wiz === PASSO.saude && /^(q-dor|dor-)/.test(a || '')) lerPasso();
    if (a === 'conq-ver') dlg.abrirHtml(dlgConquistasHtml(c, u));
    // assinatura ("Seu plano"): mesmas ações do original
    else if (a === 'novidades') { e.preventDefault(); nov?.mostraNovidades(); }
    else if (a === 'termos') { e.preventDefault(); priv?.termos(); }
    else if (a === 'exportar-dados') { e.preventDefault(); void priv?.exportar(); }
    else if (a === 'apagar-conta') { e.preventDefault(); priv?.apagar(); }
    else if (a === 'cpf-editar') { e.preventDefault(); editarCpf(); }
    else if (a === 'cpf-apagar') { e.preventDefault(); await apagarCpf(); }
    else if (a === 'metodo-ver') {
      // como o original: as referências do cartão "Como seu treino foi montado" vão para o diálogo
      e.preventDefault();
      const cartao = [...document.querySelectorAll('#v-perfil .card')].find((x) => x.querySelector('.refs') && /montado|built/i.test((x.querySelector('h3') || {}).textContent || ''));
      const refs = cartao ? cartao.querySelector('.refs')!.outerHTML : '';
      dlg.abrirHtml(`<h3 id="dlgTit">Ciência e metodologia</h3><p class="note">Como o MeuTreino monta e ajusta seu treino, e de onde vem cada regra. As sugestões são estimativas automáticas baseadas nessas referências: não substituem a avaliação de um profissional de Educação Física, e o app não é certificado pelas entidades citadas.</p><div class="metodo">${refs}</div><div class="dlgbtns"><button type="button" class="btn" data-act="dlg-no">Fechar</button></div>`);
    }
    else if (a === 'promo') { e.preventDefault(); nov?.mostraPromo(); }
    else if (a === 'fb-abrir') { e.preventDefault(); nov?.feedback(true); }
    else if (a === 'ver-planos') { e.preventDefault(); assin.abrirPlanos(); }
    else if (a === 'pagar-pix') { e.preventDefault(); await assin.pagarPix(b.dataset.id!, !!b.dataset.promo); }
    else if (a === 'pix-ver') { e.preventDefault(); assin.verPix(b.dataset.id!); }
    else if (a === 'meu-consultar') { e.preventDefault(); await vd.consultar(b.dataset.id!); }
    else if (a === 'meu-cancelar') { e.preventDefault(); assin.cancelar(b.dataset.id!); }
    else if (a === 'pdf') await baixarPDF();
    else if (a === 'tema') {
      e.preventDefault();
      const v = b.dataset.v!;
      document.documentElement.dataset.theme = v;
      try { localStorage.setItem('tema_treino', v); } catch { /* sem armazenamento */ }
      document.querySelectorAll('[data-act="tema"]').forEach((x) => x.setAttribute('aria-pressed', String((x as HTMLElement).dataset.v === v)));
      setTema(v);
    } else if (a === 'unid') { e.preventDefault(); unidade(b.dataset.v === 'lb' ? 'lb' : 'kg'); }
    else if (a === 'som') { const lig = c.cfg.som === false; somMudou(lig); mudarCfg({ ...c.cfg, som: lig }, lig ? 'Apito ligado.' : 'Apito desligado.'); }
    else if (a === 'mod-tg') {
      const k = b.dataset.v!, M = new Set((c.cfg.mods as string[] | undefined) || []);
      if (M.has(k)) M.delete(k); else M.add(k);
      const mods = [...M], txt = modalidadeTxt(mods);
      b.classList.toggle('on'); b.setAttribute('aria-pressed', String(M.has(k)));
      const cfg = { ...c.cfg, mods };
      s.mudar({ cfg, cad: { ...c.cad, modalidade: txt } });
      void s.salvarCfg(cfg);
      void s.gravar(`users/${uid}`, { cad: { modalidade: txt } }, true);
      setModsMudou(true);
      const bx = document.getElementById('modsRef'); if (bx) bx.hidden = !c.plano;
    } else if (a === 'mods-refazer') {
      if (!c.plano) return;
      if (await dlg.confirmar('Ajustar o treino', 'Refazer o treino com os ajustes para as suas modalidades? O treino atual fica guardado em Treinos anteriores.', 'Refazer o treino')) { setModsMudou(false); await ap.novoPlano(c, 'Treino refeito com os ajustes da modalidade.', 'Modalidades'); }
    } else if (a === 'tr-ver') {
      const t = (treinos || []).find((x) => x.id === b.dataset.id);
      if (t) dlg.abrirHtml(verTreinoHtml(c, t), (ev) => { const u2 = (ev.target as Element).closest<HTMLElement>('[data-act="tr-usar"]'); if (u2) { dlg.fechar(); void ap.usarAntigo(c, t, dlg.confirmar); } });
    } else if (a === 'tr-usar') { const t = (treinos || []).find((x) => x.id === b.dataset.id); if (t) await ap.usarAntigo(c, t, dlg.confirmar); }
    else if (a === 'ir-wiz') { rascunho.current = null; irPasso(pronto(c) ? PASSO.resumo : primeiroPasso(c)); }
    else if (a === 'wiz-volta') irPasso(wiz! < PASSO.resumo && (completo || pronto(c)) ? PASSO.resumo : Math.max(0, wiz! - 1));
    else if (a === 'wiz-sair') { motivoWiz.current = ''; sairWiz(); }
    else if (a === 'q-esc') await enviarWiz(b.dataset.v);
    else if (a === 'q-dor') abrirDor(null, b.dataset.r);
    else if (a === 'q-ir' || a === 'q-estilo') {
      // guarda os ajustes finos que estão na tela antes de redesenhar
      if (!lerPasso()) return;
      ajAberto.current = !!(document.getElementById('wAj') as HTMLDetailsElement | null)?.open;
      if (a === 'q-ir') { irPasso(Number(b.dataset.v)); return; }
      Object.assign(rascunho.current!.cfg, cfgEstilo(cW, b.dataset.v!));
      irPasso(PASSO.resumo); redesenhar((n) => n + 1);
    }
    else if (a === 'dor-add') abrirDor(null);
    else if (a === 'dor-edit') abrirDor(Number(b.dataset.i));
    else if (a === 'lembretes') { e.preventDefault(); abrirLembretes(); }
    else if (a === 'dor-del') {
      const L = [...(migrarLims(cW) || ((cW.cfg.dores as Dor[]) || []))], i = Number(b.dataset.i), d = L[i];
      if (!d || !(await dlg.confirmar('Remover esta dor ou limitação?', dorTitulo(d) + ' deixa de ser considerada no treino.', 'Remover'))) return;
      L.splice(i, 1);
      await dorAplicar(L, 'Dor removida');
    } else if (a === 'sair') {
      if (lerAtivo(uid) && !(await dlg.confirmar('Sair da conta?', 'Você tem um treino em andamento que ainda não foi salvo.', 'Sair'))) return;
      await s.sair();
    }
  }
  function onChange(e: Event) {
    const t = e.target as HTMLInputElement;
    rotuloGo();
    if (t.closest('#wAj')) {
      const as = document.getElementById('wAsBox'), x = lerPasso(), d = document.getElementById('wDias');
      if (as) as.hidden = (document.getElementById('w_as_tipo') as HTMLSelectElement).value === 'nao';
      if (x && d) d.innerHTML = diasHtml(diasDe(x));
    }
    if (t.dataset.ch === 'w-local') { const box = document.getElementById('w_casaBox'); if (box) box.hidden = !document.querySelector('input[name="w_local"][value="casa"]:checked'); }
    else if (t.dataset.ch === 'integra') {
      void (async () => { await s.salvarIntegra(t.value, t.checked); toast(t.checked ? 'Compartilhamento ligado.' : 'Compartilhamento desligado. Os dados já registrados continuam na sua conta.'); })();
    }
  }
  return {
    get html() { return html(); },
    dorAplicarCfg,
    abrirDor: (i, motivo) => { if (motivo) motivoWiz.current = motivo; abrirDor(i); },
    abrirWiz: (k, motivo) => { rascunho.current = null; motivoWiz.current = motivo || ''; setWiz(pronto(c) ? k : primeiroPasso(c)); location.hash = '#perfil'; },
    verPerfil: (sim) => { setSoPerfil(sim); if (sim) setWiz(null); },
    depois: (el) => {
      depoisTela(el);
      const f = el.querySelector<HTMLFormElement>('#fWiz');
      if (f && !f.dataset.ok) { f.dataset.ok = '1'; f.addEventListener('submit', (ev) => { ev.preventDefault(); void envRef.current(); }); }
    },
    onClick: (e) => void onClick(e),
    onChange,
  };
}
