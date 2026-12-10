/**
 * Tela Treino do MeuTreino: a marcação vem de `treinoHtml` (igual à do original) e as ações são tratadas aqui,
 * inclusive o treino em andamento (séries, foco, descanso, dor, técnica, WOD, cancelar). Como no original, digitar
 * numa série só guarda o valor (não redesenha a tela). Concluir, Trocar, Anilhas, ficha em PDF e o "como fazer" dos
 * alongamentos entram com os diálogos que abrem (próximas etapas).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ISO, LOCAIS } from '../../../domain/treino/dados/biblioteca';
import { lerWodV, wodTxt } from '../../../domain/treino/blocos';
import { exsDoDia, type DiaPlano } from '../../../domain/treino/nota';
import { rdAj, sugestao } from '../../../domain/treino/progressao';
import { cautela, type CtxHist } from '../../../domain/treino/sessoes';
import { depoisTreino, tecDe, treinoHtml, type TreinoAtivo } from '../../../domain/treino/telaTreino';
import { addD, br, num } from '../../../shared/lib/format';
import { dcv, type UnidadePeso } from '../../../shared/lib/unidades';
import { useDialogo } from '../../../shared/ui/Dialogo';
import { useToast } from '../../../shared/ui/Toasts';
import { configurarDescanso, iniciaTimer, ligarDescanso, pularDescanso, somMudou, tickTimer } from '../descanso';
import type { TelaHtml } from '../Shell';
import { lerAtivo, useSessaoTreino } from '../sessao';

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

export function useTelaTreino(c: CtxHist, u: UnidadePeso): TelaHtml {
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
  const [versao, setVersao] = useState(0);
  const redesenhar = () => setVersao((v) => v + 1);
  const guardaAtivo = () => { try { if (ativo.current) localStorage.setItem(LS, JSON.stringify(ativo.current)); else localStorage.removeItem(LS); } catch { /* sem armazenamento */ } };
  const cfgRef = useRef(c.cfg);
  cfgRef.current = c.cfg;
  useEffect(() => {
    ligarDescanso();
    configurarDescanso({ som: () => cfgRef.current.som !== false, toast: (t) => toast(t), ativo: () => !!ativo.current });
  }, [toast]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => treinoHtml(c, { dia, local, u, ativo: ativo.current, exFoco, alFeito }).html, [c, dia, local, u, exFoco, alFeito, versao]);
  const mudarCfg = (cfg: typeof c.cfg, msg?: string) => { s.mudar({ cfg }); void s.salvarCfg(cfg); if (msg) toast(msg); };
  const diaAtivo = (): DiaPlano | undefined => ((c.plano?.dias || []) as DiaPlano[]).find((d) => d.k === ativo.current?.dia);

  async function iniciar() {
    if (ativo.current) return;
    if (cautela(c) && !c.cfg.parqOk) {
      const r = await new Promise<'lib' | 'leve' | null>((ok) => dlg.abrir(<DlgParq fim={(v) => { ok(v); dlg.fechar(); }} />, () => ok(null)));
      if (!r) return;
      mudarCfg(r === 'lib' ? { ...c.cfg, parqLib: c.hoje } : { ...c.cfg, parqOk: true });
    }
    const l = local || ((c.cfg.locais as string[] | undefined) || [])[0]!;
    const k = treinoHtml(c, { dia, local, u }).dia!;
    ativo.current = { dia: k, local: l, ini: Date.now(), data: c.hoje, itens: [] };
    guardaAtivo();
    redesenhar();
    window.scrollTo(0, 0);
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

  async function onClick(e: Event) {
    const b = (e.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const a = b.dataset.act, A = ativo.current;
    if (a === 'dia') setDia(b.dataset.k!);
    else if (a === 'folga-info') dlg.abrir(<DlgFolga fechar={() => dlg.fechar()} />);
    else if (a === 'leve-on') { const ate = addD(c.hoje, 6); mudarCfg({ ...c.cfg, leveIni: c.hoje, leveAte: ate }, 'Semana leve ativada até ' + br(ate) + '.'); }
    else if (a === 'leve-off') mudarCfg({ ...c.cfg, leveAte: null }, 'Semana leve encerrada.');
    else if (a === 'rd-desfaz') { const cfg = { ...c.cfg }; delete cfg.rdAj; mudarCfg(cfg); }
    else if (a === 'iniciar') await iniciar();
    else if (a === 'unid-tg') { e.preventDefault(); unidade(u === 'lb' ? 'kg' : 'lb'); }
    else if (a === 'al-ok') { const kk = b.dataset.k! + b.dataset.t!; setAlFeito((f) => ({ ...f, [kk]: { ...(f[kk] || {}), [b.dataset.id!]: !(f[kk] || {})[b.dataset.id!] } })); }
    else if (a === 'ex-foco') {
      const i = Number(b.dataset.i);
      setExFoco(i);
      requestAnimationFrame(() => { const el = document.querySelectorAll('#v-treino .exc')[i]; if (el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 90), behavior: 'smooth' }); });
    }
    else if (a === 'timer-x') pularDescanso();
    else if (a === 'som') { const lig = c.cfg.som === false; const cfg = { ...c.cfg, som: lig }; cfgRef.current = cfg; somMudou(lig); mudarCfg(cfg, lig ? 'Apito ligado.' : 'Apito desligado.'); }
    else if (a === 'set-ok' && A) {
      const i = Number(b.dataset.i), j = Number(b.dataset.j);
      const it = (A.itens[i] = A.itens[i] || { ser: [] }), ser = (it.ser = it.ser || []), r = (ser[j] = ser[j] || {});
      r.ok = !r.ok;
      if (b.dataset.x) { r.x = 1; if (r.ok) iniciaTimer(15); guardaAtivo(); redesenhar(); return; }
      if (r.ok) {
        const d = diaAtivo()!, sl = d.slots[i]!, ex = exsDoDia(c, d, A.local)[i], sg = ex && sugestao(c, ex, sl, u, A.data);
        if (r.kg == null || r.kg === '') r.kg = sg && sg.kg ? String(sg.kg) : '';
        if (r.r == null || r.r === '') r.r = String(ISO.has(ex?.id ?? '') ? 30 : sl.hi);
        const tc = ex && i < d.slots.length - 1 ? tecDe(c, A, i, ex, sl) : '';
        iniciaTimer(tc === 'biset' ? 15 : tc === 'super' ? 30 : sl.d + (rdAj(c) ? 30 : 0));
      }
      guardaAtivo();
      redesenhar();
    }
    else if (a === 'cancelar' && A) {
      if (!(await dlg.confirmar('Cancelar o treino?', 'As séries marcadas não serão salvas.', 'Cancelar treino', true))) return;
      ativo.current = null;
      pularDescanso();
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
    if (t.dataset.set === 'kg') { const x = num(vv); r.kg = x == null ? vv : String(Math.round(dcv(x, u)! * 1000) / 1000); r.u = u; r.uv = vv; }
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
    } else if (t.dataset.ch === 'tec' && A) {
      const i = Number(t.dataset.i);
      A.itens[i] = A.itens[i] || { ser: [] };
      A.itens[i]!.tec = t.value;
      guardaAtivo();
      redesenhar();
    } else if (t.dataset.dor != null && A) {
      const i = Number(t.dataset.dor), v = t.value;
      A.itens[i] = A.itens[i] || { ser: [] };
      A.itens[i]!.dor = v === '' ? null : Number(v);
      guardaAtivo();
      redesenhar();
    }
  }
  return { html, depois: (el) => { depoisTreino(el); tickTimer(); }, onClick: (e) => void onClick(e), onChange, onInput };
}
