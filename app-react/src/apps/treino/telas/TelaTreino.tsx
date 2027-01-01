/**
 * Tela Treino do MeuTreino: a marcação vem de `treinoHtml` (igual à do original) e as ações são tratadas aqui,
 * inclusive o treino em andamento (séries, foco, descanso, dor, técnica, WOD, cancelar). Como no original, digitar
 * numa série só guarda o valor (não redesenha a tela). Concluir, Trocar, Anilhas, ficha em PDF e o "como fazer" dos
 * alongamentos entram com os diálogos que abrem (próximas etapas).
 */
import { abrirTelaCheia } from '../telaCheia';
import { COMPAT } from '../../../domain/treino/compat';
import { dlgEmBrancoHtml, exerciciosEmBranco } from '../../../domain/treino/exerciciosEmBranco';
import { validarRegistroManual } from '../registroManual';
import { registrarEvento } from '../../../services/uso';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EX, LOCAIS } from '../../../domain/treino/dados/biblioteca';
import { lerWodV, wodTxt } from '../../../domain/treino/blocos';
import { exsDoDia, type DiaPlano } from '../../../domain/treino/nota';
import { espacoEx, trocarNoEspaco } from '../../../domain/treino/troca';
import { ehTempo, rdAj, sugestao } from '../../../domain/treino/progressao';
import { cautela, type CtxHist } from '../../../domain/treino/sessoes';
import { ciclo } from '../../../domain/treino/prescricao';
import { respostaDor } from '../../../domain/treino/perguntasDor';
import { depoisTreino, montarSessao, tecDe, tecPresc, treinoHtml, unEx, type TreinoAtivo } from '../../../domain/treino/telaTreino';
import { descansoApos, grupoDe, rotuloGrupo, tecInfoHtml, TECNICAS, type TecK } from '../../../domain/treino/tecnicas';
import { dlgResumoHtml, resumoTreino } from '../../../domain/treino/conquistas';
import { abrirComo as abrirComoFazer } from '../comoFazer';
import { dlgTrocar, swLista } from '../../../domain/treino/dialogosExercicio';
import { integ } from '../../../domain/treino/sessoes';
import { anilhasHtml, dlgAnilhasHtml } from '../../../domain/treino/anilhas';
import { pdfHtml } from '../../../domain/treino/fichaPdf';
import { baixarFichaPdf } from '../../../services/pdf/fichaTreinoPdf';
import { limpa } from '../../../services/dados/banco';
import { addD, br, num } from '../../../shared/lib/format';
import { dcv, type UnidadePeso } from '../../../shared/lib/unidades';
import { useDialogo } from '../../../shared/ui/Dialogo';
import { useToast } from '../../../shared/ui/Toasts';
import { ajustarDescanso, configurarDescanso, encerrarRelogio, iniciaTimer, ligarDescanso, ligarRelogio, pausado, pausar, pularDescanso, retomar, tickTimer, volumeApito, type PausaTreino } from '../descanso';
import { conferirTecladoTreino, ligarTecladoTreino } from '../tecladoTreino';
import type { TelaHtml } from '../Shell';
import { lerAtivo, useSessaoTreino } from '../sessao';
import { treinoVencido } from '../../../domain/treino/treinoAtivo';

/** local escolhido para hoje (fica guardado no aparelho só para hoje, como no original) */
function lerLocalHoje(h: string): string | null {
  try { const o = JSON.parse(localStorage.getItem('treino_local') || 'null'); return o && o.d === h && LOCAIS[o.l] ? o.l : null; } catch { return null; }
}

function DlgFolga({ fechar }: { fechar(): void }) {
  return (
    <>
      <h3 id="dlgTit">O que é "folga"?</h3>
      <p><b>Folga é quantas repetições você ainda conseguiria fazer</b> ao terminar a série, com boa técnica. Também é chamada de repetições em reserva.</p>
      <ul className="refs"><li><b>Folga 2:</b> você parou, mas ainda faria mais 2.</li><li><b>Folga 0:</b> não sairia nem mais uma.</li></ul>
      <p>O treino indica a folga ideal. Marcar a folga de cada série ajusta a carga da próxima vez: se sobrou mais do que a meta, a carga sobe; se sobrou menos, ela se mantém ou desce.</p>
      <p className="note"><b>Não é o dia de folga.</b> Os dias sem treino também fazem parte do plano: é no descanso que o músculo se recupera e fica mais forte. Por isso o app deixa intervalos entre treinos do mesmo grupo.</p>
      <div className="dlgbtns"><button type="button" className="btn" data-act="dlg-no" data-autofocus="" onClick={fechar}>Entendi</button></div>
    </>
  );
}
/** "Antes de começar" (dlgParq): resolve com 'lib', 'leve' ou null */
function DlgParq({ fim }: { fim(v: 'lib' | 'leve' | null): void }) {
  return (
    <>
      <h3 id="dlgTit">Antes de começar</h3>
      <p>Você respondeu "sim" em alguma pergunta de saúde. O ideal é conversar com um médico antes de treinar com intensidade.</p>
      <p className="note">Sem liberação, o treino fica mais leve: uma série a menos em cada exercício e folga de 3 ou mais repetições no fim de cada série. Pare se sentir dor no peito, falta de ar fora do normal ou tontura.</p>
      <div className="dlgbtns dlgbtns-wrap"><button className="btn sec" data-act="dlg-no" onClick={() => fim(null)}>Agora não</button><button className="btn sec" data-act="parq-lib" onClick={() => fim('lib')}>Já tenho liberação médica</button><button className="btn" data-act="parq-leve" data-autofocus="" onClick={() => fim('leve')}>Treinar leve</button></div>
    </>
  );
}

/** estado que a tela Treino divide com Alongamentos (S.dia e S.alDia no original) */
export interface CompartilhadoTreino {
  setAlDia(k: string): void;
  /** registrar e preferências do cardio que aparece junto ao treino (tratados pela tela Cardio) */
  cardio?(e: Event): void;
  /** dorAplicar do original (vem do Perfil): volta gradual e lado mais fraco mudam as limitações e refazem o treino */
  dorAplicar?(mudou: Record<string, unknown>, msg: string): Promise<void>;
}
/* modo foco: a foto do próximo exercício já fica baixada (e guardada para uso sem internet) quando ele chegar */
const imgsBaixadas = new Set<string>();
function baixarProxImg(el: Element) {
  const L = el.querySelector<HTMLElement>('.exl[data-prox-img]')?.dataset.proxImg;
  if (!L) return;
  for (const src of L.split(' ')) if (src && !imgsBaixadas.has(src)) { imgsBaixadas.add(src); const im = new Image(); im.decoding = 'async'; im.src = src; }
}

export function useTelaTreino(c: CtxHist, u: UnidadePeso, comp?: CompartilhadoTreino): TelaHtml & { dia: string | null; local: string | null; comecar(k: string): void; ativoDia(): string | null } {
  const s = useSessaoTreino();
  const dlg = useDialogo();
  const toast = useToast();
  const uid = s.estado.usuario?.uid ?? '';
  const LS = 'mt_ativo_' + uid;
  const [dia, setDia] = useState<string | null>(null);
  const [local, setLocal] = useState<string | null>(() => lerLocalHoje(c.hoje));
  // treino em andamento: guardado numa referência (digitar não redesenha) e a versão força o redesenho quando o original redesenhava
  const ativo = useRef<TreinoAtivo | null>(lerAtivo(uid) as TreinoAtivo | null);
  const [exFoco, setExFoco] = useState<number | null>(null);
  const [alFeito, setAlFeito] = useState<Record<string, Record<string, boolean>>>({});
  const [cardioOff, setCardioOff] = useState(0);
  const [versao, setVersao] = useState(0);
  const redesenhar = () => setVersao((v) => v + 1);
  const guardaAtivo = () => { try { if (ativo.current) localStorage.setItem(LS, JSON.stringify(ativo.current)); else localStorage.removeItem(LS); } catch { /* sem armazenamento */ } };
  const cfgRef = useRef(c.cfg);
  cfgRef.current = c.cfg;
  useEffect(() => {
    ligarDescanso();
    configurarDescanso({
      som: () => cfgRef.current.som !== false, volume: () => volumeApito((cfgRef.current as Record<string, unknown>).somVol), toast: (t) => toast(t), ativo: () => !!ativo.current,
      sessao: () => (ativo.current ? { ini: ativo.current.ini, pausa: ativo.current.pausa as PausaTreino | undefined } : null),
      salvarPausa: (p) => { if (ativo.current) { ativo.current.pausa = p; guardaAtivo(); } },
    });
    if (ativo.current) ligarRelogio();
  }, [toast]); // eslint-disable-line react-hooks/exhaustive-deps
  const tecladoRef = useRef({ passoCarga, onInput });
  tecladoRef.current = { passoCarga, onInput };
  useEffect(() => ligarTecladoTreino({
    carga: (inp, d) => tecladoRef.current.passoCarga(inp, d),
    mudou: (inp) => tecladoRef.current.onInput({ target: inp } as unknown as Event),
  }), []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => { let h: string | undefined; return () => (h ??= treinoHtml(c, { dia, local, u, ativo: ativo.current, exFoco, alFeito, cardioOff }).html); }, [c, dia, local, u, exFoco, alFeito, cardioOff, versao]);
  const mudarCfg = (cfg: typeof c.cfg, msg?: string) => { s.mudar({ cfg }); void s.salvarCfg(cfg); if (msg) toast(msg); };
  const diaAtivo = (): DiaPlano | undefined => ((c.plano?.dias || []) as DiaPlano[]).find((d) => d.k === ativo.current?.dia);

  /** iniciarSessao(rolar) do original; `diaK` é o dia escolhido no Início (S.dia), antes de o estado mudar */
  async function iniciar(rolar = false, diaK?: string) {
    if (ativo.current) return;
    if (cautela(c) && !c.cfg.parqOk) {
      const r = await new Promise<'lib' | 'leve' | null>((ok) => dlg.abrir(<DlgParq fim={(v) => { ok(v); dlg.fechar(); }} />, () => ok(null)));
      if (!r) return;
      mudarCfg(r === 'lib' ? { ...c.cfg, parqLib: c.hoje } : { ...c.cfg, parqOk: true });
    }
    const l = local || ((c.cfg.locais as string[] | undefined) || [])[0]!;
    const k = treinoHtml(c, { dia: diaK ?? dia, local, u }).dia!;
    ativo.current = { dia: k, local: l, ini: Date.now(), data: c.hoje, itens: [] };
    guardaAtivo();
    ligarRelogio(); // o tempo do treino começa a contar sozinho
    void registrarEvento('treino_iniciado', { dia: k, local: l });
    redesenhar();
    if (!rolar) { window.scrollTo(0, 0); return; }
    // "Começar treino" no Início: rola até o primeiro exercício e foca o primeiro campo/botão dele
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const e = document.querySelector('#v-treino .exc');
    if (e) { const y = e.getBoundingClientRect().top + window.scrollY - 80; window.scrollTo({ top: Math.max(0, y) }); e.querySelector<HTMLElement>('input,button')?.focus({ preventScroll: true }); }
  }
  /** "Começar treino" do Início (data-act="comecar" do original) */
  async function comecar(k: string) {
    // treino esquecido de outro dia: pergunta antes, em vez de abrir o antigo com dias no relógio
    const velho = ativo.current;
    if (velho && treinoVencido(velho, c.hoje)) {
      const d = new Date(velho.ini), p2 = (n: number) => String(n).padStart(2, '0');
      const novo = await dlg.confirmar('Treino antigo em aberto', `O Treino ${velho.dia} de ${p2(d.getDate())}/${p2(d.getMonth() + 1)} não foi concluído. Se começar um novo, as séries marcadas nele serão descartadas. Para guardar, toque em Cancelar e conclua o treino antigo na aba Treino.`, 'Começar novo', true);
      if (!novo) return;
      ativo.current = null;
      encerrarRelogio();
      guardaAtivo();
      redesenhar();
    }
    if (!ativo.current) setDia(k);
    location.hash = '#treino';
    if (ativo.current) return;
    await new Promise((r) => setTimeout(r, 0));
    await iniciar(true, k);
  }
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

  /** unidade de um exercício só (kg ⇄ lb): a carga guardada continua em kg; muda só a forma de mostrar e digitar.
      Se ficar igual à unidade geral, a preferência do exercício é apagada e ele volta a seguir a geral. */
  function unidadeEx(id: string, atual: UnidadePeso) {
    const v: UnidadePeso = atual === 'lb' ? 'kg' : 'lb', m = { ...((c.cfg.unidEx as Record<string, UnidadePeso> | undefined) || {}) };
    if (v === u) delete m[id]; else m[id] = v;
    const cfg = { ...c.cfg, unidEx: m };
    if (!Object.keys(m).length) delete (cfg as Record<string, unknown>).unidEx;
    cfgRef.current = cfg;
    s.mudar({ cfg });
    void s.salvarCfg(cfg).then((ok) => toast(ok ? `${EX[id]?.n || 'Exercício'}: cargas em ${v}.` : 'Não consegui salvar a unidade.', !ok));
  }
  /** "como fazer" (também pelas substituições dentro do próprio diálogo) */
  const abrirComo = (id: string) => abrirComoFazer(dlg, id);
  function abrirAnilhas(id: string, kg: number | null) {
    dlg.abrirHtml(dlgAnilhasHtml(id, kg, u));
    dlg.aposAbrir(() => {
      const k = document.getElementById('anKg') as HTMLInputElement | null, br2 = document.getElementById('anBar') as HTMLSelectElement | null;
      const up = () => { const o = document.getElementById('anOut'); if (o && k && br2) o.innerHTML = anilhasHtml(num(k.value), +br2.value, u); };
      k?.addEventListener('input', up);
      br2?.addEventListener('change', up);
    });
  }
  async function baixarPDF() {
    if (!c.plano) return;
    if (!s.exigir('Baixar a ficha em PDF')) return;
    const loc = local || ((c.cfg.locais as string[] | undefined) || [])[0]!;
    toast('Gerando o PDF…');
    const r = await baixarFichaPdf(pdfHtml(c, loc, s.estado.usuario?.nome || '', new Date().toLocaleDateString('pt-BR')), c.hoje);
    toast(r.msg, r.erro);
  }
  function abrirTroca(i: number) {
    const A = ativo.current, P = c.plano!, d = ((P.dias || []) as DiaPlano[]).find((x) => x.k === treinoHtml(c, { dia, local, u, ativo: A }).dia)!;
    const loc = A ? A.local : (local || ((c.cfg.locais as string[] | undefined) || [])[0]!);
    const t = dlgTrocar(c, d, i, loc);
    dlg.abrirHtml(t.html, (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-act="troca-ok"]');
      if (!b) return;
      // a escolha vale para os próximos treinos neste local
      const plano = structuredClone(P) as typeof P;
      const sl = ((plano.dias || []) as DiaPlano[]).find((x) => x.k === d.k)!.slots[Number(b.dataset.i)]!;
      const faixa = trocarNoEspaco(c, sl, EX[b.dataset.id!]!, loc, t.SW.atual);
      dlg.fechar();
      s.mudar({ plano: plano as never });
      void s.gravar(`users/${uid}/treino/plano`, limpa(plano as Record<string, unknown>)).then((ok) => toast(ok ? (faixa ? `Exercício trocado. Repetições: de ${faixa.de} para ${faixa.para}.` : 'Exercício trocado. Vale para os próximos treinos neste local.') : 'Não consegui salvar a troca.', !ok));
    });
    dlg.aposAbrir(() => {
      const q = document.getElementById('swBusca') as HTMLInputElement | null;
      q?.addEventListener('input', () => { t.SW.q = q.value; const r = document.getElementById('swRes'); if (r) { r.innerHTML = swLista(c, t.SW); const l = r.querySelector('.sw-list'); if (l) l.scrollTop = 0; } });
    });
  }
  async function concluir(rpe: string) {
    const A = ativo.current!, sess = montarSessao(c, A, rpe), res = resumoTreino(c, sess);
    ativo.current = null;
    encerrarRelogio();
    guardaAtivo();
    dlg.fechar();
    s.mudar({ sess: { ...s.estado.dados.sess, [sess.id]: sess } as never });
    const ok = await s.gravar(`users/${uid}/sessoes/${sess.id}`, limpa(sess as unknown as Record<string, unknown>));
    if (integ(c, 'treino')) await s.gravar(`users/${uid}/dias/${sess.data}`, { treino: true, treinoMin: sess.min, treinoNome: 'Treino ' + sess.dia }, true);
    void registrarEvento('sessao_concluida', { recordes: res.prs.length });
    // vai para o Início e só abre o resumo depois que a tela trocou (a troca de tela leva o foco para o conteúdo;
    // no original o desenho era imediato e o resumo, aberto em seguida, ficava com o foco)
    const trocou = new Promise<void>((ok2) => { if (location.hash === '#inicio') ok2(); else addEventListener('hashchange', () => ok2(), { once: true }); });
    location.hash = '#inicio';
    redesenhar();
    await trocou;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (!ok) { toast('Não consegui salvar. Verifique a internet.', true); return; }
    if (!navigator.onLine) toast('Sem internet: o treino ficou guardado neste aparelho e será enviado quando a conexão voltar.');
    dlg.abrirHtml(dlgResumoHtml(sess, res, u));
  }

  /** cartões "Como está a dor hoje?", volta gradual, dor que piorou e diferença entre os lados (como o original) */
  async function perguntasDor(a: string, b: HTMLElement) {
    const r = respostaDor(c, a, { v: b.dataset.v, i: b.dataset.i, k: b.dataset.k });
    if (!r) return;
    if ('aplicar' in r) { await comp?.dorAplicar?.(r.aplicar, r.msg); return; }
    s.mudar({ cfg: r.salvar as typeof c.cfg });
    await s.salvarCfg(r.salvar as typeof c.cfg);
    if (r.toast) toast(r.toast);
  }

  const diaDe = (): DiaPlano | undefined => ((c.plano?.dias || []) as DiaPlano[]).find((d) => d.k === (ativo.current ? ativo.current.dia : treinoHtml(c, { dia, local, u }).dia));
  /** troca a técnica do exercício hoje: '' = séries normais; null = volta à sugerida */
  function mudaTec(i: number, v: '' | null) {
    const A = ativo.current;
    if (!A) return;
    A.itens[i] = A.itens[i] || { ser: [] };
    if (v === null) delete A.itens[i]!.tec; else A.itens[i]!.tec = v;
    guardaAtivo();
    redesenhar();
  }
  const rolarExercicio = (el: Element | undefined | null, focar = false) => {
    if (!el) return;
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ block: 'start', behavior: suave ? 'smooth' : 'auto' });
    if (focar) {
      const alvo = el.querySelector<HTMLElement>('[data-act="ex-foco"]');
      if (alvo) alvo.focus({ preventScroll: true });
    }
  };
  const rolarPara = (i: number, focar = false) => requestAnimationFrame(() => requestAnimationFrame(() =>
    rolarExercicio(document.querySelectorAll('#v-treino .exc')[i], focar)));
  const rolarFoco = () => requestAnimationFrame(() => requestAnimationFrame(() =>
    rolarExercicio(document.querySelector('#v-treino .exc.foco'))));
  /** botões − e + da carga (modo foco): parte do que está escrito, da sugestão ou da série anterior */
  const campoCarga = (i: string, j: number) => document.querySelector<HTMLInputElement>(`#v-treino input[data-set="kg"][data-i="${i}"][data-j="${j}"]`);
  function passoCarga(inp: HTMLInputElement | null, d: number) {
    if (!inp || !isFinite(d)) return;
    const i = inp.dataset.i!, j = Number(inp.dataset.j);
    let base = num(inp.value) ?? num(inp.placeholder);
    for (let k = j - 1; base == null && k >= 0; k--) base = num(campoCarga(i, k)?.value ?? '');
    const ini = Number(inp.dataset.ini || 0), nv = base == null && d > 0 && ini ? ini : Math.max(0, Math.round(((base ?? 0) + d) * 100) / 100);
    inp.value = (window.I18N?.lang === 'en' ? String(nv) : String(nv).replace('.', ','));
    onInput({ target: inp } as unknown as Event);
  }
  /** última pergunta antes de gravar: a resposta conclui o treino */
  function perguntarEsforco() {
    dlg.abrirHtml(`<h3 id="dlgTit">Como foi o treino?</h3><p class="note">Isso ajuda a ajustar a intensidade das próximas semanas.</p><div class="pdf-ops">${[['Leve', 'Sobrou bastante energia'], ['Na medida', 'Cansativo, mas com folga'], ['Difícil', 'Cheguei perto do limite'], ['Muito difícil', 'Passei do ponto']].map(([t, d]) => `<button class="pdf-op" data-act="rpe" data-v="${t}"><b>${t}</b><span>${d}</span></button>`).join('')}</div><div class="dlgbtns"><button class="btn sec" data-act="dlg-no">Voltar</button></div>`,
      (ev) => { const r = (ev.target as Element).closest<HTMLElement>('[data-act="rpe"]'); if (r) void concluir(r.dataset.v!); });
  }
  async function onClick(e: Event) {
    const b = (e.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const a = b.dataset.act, A = ativo.current;
    if (a === 'dia') setDia(b.dataset.k!);
    else if (['dor-resp', 'dor-volta', 'dor-volta-nao', 'dor-desvolta', 'dor-desvolta-nao', 'assim-on', 'assim-nao'].includes(a!)) await perguntasDor(a!, b);
    else if (a === 'cdt-outra') setCardioOff((n) => n + 1);
    else if (a === 'ae-reg' || a === 'ae-pref') comp?.cardio?.(e);
    else if (a === 'al-ir') comp?.setAlDia(b.dataset.k!); // o link segue para #alongamentos
    else if (a === 'folga-info') dlg.abrir(<DlgFolga fechar={() => dlg.fechar()} />);
    else if (a === 'leve-on') { const ate = addD(c.hoje, 6); mudarCfg({ ...c.cfg, leveIni: c.hoje, leveAte: ate }, 'Semana leve ativada até ' + br(ate) + '.'); }
    else if (a === 'leve-off') mudarCfg({ ...c.cfg, leveAte: null }, 'Semana leve encerrada.');
    else if (a === 'rd-desfaz') { const cfg = { ...c.cfg }; delete cfg.rdAj; mudarCfg(cfg); }
    else if (a === 'iniciar') await iniciar();
    else if (a === 'unid-tg') { e.preventDefault(); unidade(u === 'lb' ? 'kg' : 'lb'); }
    else if (a === 'al-ok') { const kk = b.dataset.k! + b.dataset.t!; setAlFeito((f) => ({ ...f, [kk]: { ...(f[kk] || {}), [b.dataset.id!]: !(f[kk] || {})[b.dataset.id!] } })); }
    else if (a === 'ex-tela') abrirTelaCheia(b.dataset.id!, b);
    else if (a === 'ex-foco') {
      const i = Number(b.dataset.i);
      if (!Number.isInteger(i) || i < 0 || i >= document.querySelectorAll('#v-treino .exc').length) return;
      const lista = b.closest<HTMLDetailsElement>('.mt15-ex-list');
      if (lista) lista.open = false;
      setExFoco(i);
      rolarPara(i, !!lista);
    }
    else if (a === 'kg-passo') { e.preventDefault(); passoCarga(campoCarga(b.dataset.i!, Number(b.dataset.j)), Number(b.dataset.d)); }
    else if (a === 'timer-x') pularDescanso();
    else if (a === 'timer-mais') ajustarDescanso(15);
    else if (a === 'timer-menos') ajustarDescanso(-15);
    else if (a === 'treino-pausa') { if (pausado()) retomar(); else pausar(); }
    else if (a === 'unid-ex') { e.preventDefault(); unidadeEx(b.dataset.id!, b.dataset.u as UnidadePeso); }
    else if (a === 'tec-info') {
      const i = Number(b.dataset.i), k = b.dataset.k as TecK, d = diaDe(), ex = d && exsDoDia(c, d, A ? A.local : (local || ((c.cfg.locais as string[] | undefined) || [])[0]!))[i];
      const auto = d && ex ? tecPresc(c, A, i, ex, d.slots[i]!, d.k) : '';
      dlg.abrirHtml(tecInfoHtml(k, i, A ? auto : ''), (ev) => {
        const x = (ev.target as Element).closest<HTMLElement>('[data-act="tec-normal"],[data-act="tec-auto"]');
        if (!x || !ativo.current) return;
        mudaTec(i, x.dataset.act === 'tec-normal' ? '' : null);
        dlg.fechar();
      });
    }
    else if (a === 'tec-auto' && A) mudaTec(Number(b.dataset.i), null);
    else if (a === 'set-ok' && A) {
      const i = Number(b.dataset.i), j = Number(b.dataset.j);
      const d = diaAtivo();
      if (!d || !Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || !d.slots[i]) return;
      const exs = exsDoDia(c, d, A.local), ex = exs[i], sl = espacoEx(c, d.slots[i]!, ex, A.local);
      if (!ex) return;
      const it = (A.itens[i] = A.itens[i] || { ser: [] }), ser = (it.ser = it.ser || []), r = (ser[j] = ser[j] || {});
      // campo em branco ao tocar no ✓: repete a carga da série anterior ou usa a sugestão, que é o que aparece no campo
      if (!r.ok && !b.dataset.x) {
        const sg = sugestao(c, ex, sl, unEx(c, ex.id, u), A.data);
        const ant = COMPAT.original ? undefined : ser.slice(0, j).reverse().find((z) => z && !z.x && z.kg != null && z.kg !== '');
        if ((r.kg == null || r.kg === '') && ant) { r.kg = ant.kg; if (ant.u) r.u = ant.u; if (ant.uv != null) r.uv = ant.uv; }
        if (r.kg == null || r.kg === '') r.kg = sg && sg.kg ? String(sg.kg) : '';
        if (r.r == null || r.r === '') r.r = String(ehTempo(ex.id) ? 30 : sl.hi);
      }
      if (!r.ok && (!b.dataset.x || (r.r != null && r.r !== ''))) {
        const erro = validarRegistroManual(r);
        if (erro) { toast(erro, true); b.closest('.set')?.querySelector<HTMLInputElement>('[data-set="r"]')?.focus(); return; }
      }
      r.ok = !r.ok;
      if (b.dataset.x) {
        // minissérie da técnica: guarda o rótulo; com a mesma carga, copia a carga da última série
        const tc = ex ? tecDe(c, A, i, ex, sl, d.k) : '', E = tc ? TECNICAS[tc as Exclude<TecK, ''>].extras : [], k = Number(b.dataset.k || 0), et = E[k];
        r.x = 1; if (et) r.lab = et.lab;
        if (r.ok && et && et.mesmaCarga && (r.kg == null || r.kg === '')) { const base = ser.slice(0, j).reverse().find((z) => z && !z.x && z.kg != null && z.kg !== ''); if (base) r.kg = base.kg; }
        const prox = E[k + 1];
        if (r.ok && prox && prox.pausa) iniciaTimer(prox.pausa, 'Pausa');
        guardaAtivo(); redesenhar(); return;
      }
      if (r.ok) {
        const g = grupoDe(d, i), base = sl.d + (rdAj(c) ? 30 : 0);
        if (g) {
          // grupo: depois de A1 vem A2 (só a troca); depois do último, o descanso e de volta ao A1
          const okDe = (x: number) => (((A.itens[x] || {}).ser) || []).filter((z) => z && z.ok && !z.x).length;
          const L = Array.from({ length: g.n }, (_, k2) => (exs[g.ini + k2] ? okDe(g.ini + k2) : 99)), m = Math.min(...L), prox = g.ini + L.indexOf(m);
          const fimRodada = L.every((v) => v === L[0]);
          if (fimRodada) { const dr = descansoApos(d, g.ini + g.n - 1, d.slots[g.ini + g.n - 1]!.d + (rdAj(c) ? 30 : 0)).seg; iniciaTimer(dr, 'Descanso'); setExFoco(g.ini); }
          else { iniciaTimer(descansoApos(d, i, base).seg, 'Troca para ' + rotuloGrupo(grupoDe(d, prox)!)); setExFoco(prox); rolarPara(prox); }
        } else {
          const tc = ex ? tecDe(c, A, i, ex, sl, d.k) : '', E = tc ? TECNICAS[tc as Exclude<TecK, ''>].extras : [];
          const ultima = (((A.itens[i] || {}).ser) || []).filter((z) => z && z.ok && !z.x).length >= Math.max(1, sl.s - (ciclo(c).leve || cautela(c) ? 1 : 0));
          if (ultima && E.length) { const p0 = E[0]!.pausa; if (p0) iniciaTimer(p0, 'Pausa'); else pularDescanso(); } // drop-set: sem pausa
          else iniciaTimer(base, 'Descanso');
          // modo foco: terminou o exercício, a tela desce até o próximo
          if (ultima && !E.length) rolarFoco();
        }
      }
      guardaAtivo();
      redesenhar();
    }
    else if (a === 'como') abrirComo(b.dataset.id!);
    else if (a === 'trocar') abrirTroca(Number(b.dataset.i));
    else if (a === 'anilhas') abrirAnilhas(b.dataset.id!, num(b.dataset.kg));
    else if (a === 'pdf') await baixarPDF();
    else if (a === 'concluir' && A) {
      const n = A.itens.reduce((t, x) => t + ((x && x.ser) || []).filter((z) => z && z.ok).length, 0);
      if (!n) { toast('Marque pelo menos uma série como feita.', true); return; }
      const branco = exerciciosEmBranco(c, A);
      if (!branco.length) { perguntarEsforco(); return; }
      dlg.abrirHtml(dlgEmBrancoHtml(branco), (ev) => {
        const x = (ev.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act;
        if (x === 'branco-seguir') perguntarEsforco();
        else if (x === 'branco-voltar') { const i = branco[0]!.i; dlg.fechar(); setExFoco(i); rolarPara(i, true); }
      });
    }
    else if (a === 'cancelar' && A) {
      if (!(await dlg.confirmar('Cancelar o treino?', 'As séries marcadas não serão salvas.', 'Cancelar treino', true))) return;
      ativo.current = null;
      encerrarRelogio();
      guardaAtivo();
      redesenhar();
    }
  }
  function onInput(e: Event) {
    const t = e.target as HTMLInputElement, A = ativo.current;
    if (!t.dataset.set || !A) return;
    const i = Number(t.dataset.i), j = Number(t.dataset.j);
    const it = (A.itens[i] = A.itens[i] || { ser: [] }), ser = (it.ser = it.ser || []), r = (ser[j] = ser[j] || {});
    const vv = t.value.replace(/[^\d.,]/g, '').slice(0, 6);
    if (t.dataset.set === 'kg') { const ue = (t.dataset.u === 'lb' || t.dataset.u === 'kg' ? t.dataset.u : u) as UnidadePeso, x = num(vv); r.kg = x == null ? vv : String(Math.round(dcv(x, ue)! * 1000) / 1000); r.u = ue; r.uv = vv; }
    else r[t.dataset.set] = vv;
    if (t.dataset.x) r.x = 1;
    guardaAtivo();
  }
  function onChange(e: Event) {
    const t = e.target as HTMLSelectElement, A = ativo.current;
    if (t.dataset.ch === 'local-hoje') {
      const l = t.value;
      setLocal(l);
      try { localStorage.setItem('treino_local', JSON.stringify({ l, d: c.hoje })); } catch { /* sem armazenamento */ }
      toast('Local de hoje: ' + LOCAIS[l]![0] + '. Os exercícios foram adaptados.');
    } else if (t.dataset.ch === 'wod-v' && A) {
      const w = diaAtivo()?.wod;
      if (!w) return;
      const v = lerWodV(w.fmt, t.value);
      if (v == null && t.value.trim()) { toast(w.fmt === 'Por tempo' ? 'Use minutos e segundos, ex.: 8:45.' : 'Digite um número.', true); return; }
      A.wod = v == null ? null : { fmt: w.fmt, min: w.min, v };
      guardaAtivo();
      if (v != null) toast('Resultado anotado: ' + wodTxt(A.wod!));
    } else if (t.dataset.dor != null && A) {
      const i = Number(t.dataset.dor), v = t.value;
      A.itens[i] = A.itens[i] || { ser: [] };
      A.itens[i]!.dor = v === '' ? null : Number(v);
      guardaAtivo();
      redesenhar();
    }
  }
  return { get html() { return html(); }, dia, local, comecar: (k: string) => void comecar(k), ativoDia: () => ativo.current?.dia ?? null, depois: (el) => { depoisTreino(el); tickTimer(); conferirTecladoTreino(); baixarProxImg(el); }, onClick: (e) => void onClick(e), onChange, onInput };
}
