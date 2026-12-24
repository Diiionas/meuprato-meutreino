/**
 * Tela Cardio do MeuTreino (renderAerobio do original) montada com a mesma marcação e os mesmos cliques:
 * registro rápido, sugestão do dia, outras ideias, plano de corrida, evolução, semana e histórico, e os diálogos.
 */
import { registrarEvento } from '../../../services/uso';
import { useRef, useState } from 'react';
import { aerobioHtml, aqForm, dlgAeroPrefHtml, dlgAeroRegHtml, dlgCardioHtml, dlgCorridaHtml, ESTADO_CARDIO0, intDoMetodo, lerAeroReg, lerCorrida, lerRapido, nomeMod, type EstadoCardio } from '../../../domain/treino/cardio';
import { aeroL, integ, type Aerobio, type CtxHist } from '../../../domain/treino/sessoes';
import { depoisTela } from '../../../domain/treino/dobra';
import { trocarEmojis } from '../../../shared/lib/emojisDom';
import { br } from '../../../shared/lib/format';
import { useDialogo } from '../../../shared/ui/Dialogo';
import { useToast } from '../../../shared/ui/Toasts';
import type { TelaHtml } from '../Shell';
import { useSessaoTreino } from '../sessao';

const val = (id: string): string => (document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null)?.value ?? '';

export function useTelaCardio(c: CtxHist, local: string | null): TelaHtml & { abrirAqRapido(d: string): void; abrirReg(mod: string, met: string, min: string, km: string): void } {
  const s = useSessaoTreino();
  const dlg = useDialogo();
  const toast = useToast();
  const uid = s.estado.usuario?.uid ?? '';
  const [st0, setSt] = useState<EstadoCardio>(ESTADO_CARDIO0);
  // o formulário rápido muda sem redesenhar (o original só trocava aria-checked); o redesenho lê daqui
  const aq = useRef(st0.aq);
  const st: EstadoCardio = { ...st0, aq: aq.current, local };
  const html = () => aerobioHtml(c, st);

  /** guarda o que foi digitado no registro rápido (aqLer do original) */
  function aqLer() { const mi = document.getElementById('aq_min') as HTMLInputElement | null, km = document.getElementById('aq_km') as HTMLInputElement | null; if (mi) aq.current = { ...aq.current, min: mi.value }; if (km) aq.current = { ...aq.current, km: km.value }; }
  const muda = (f: (x: EstadoCardio) => EstadoCardio) => setSt((x) => f({ ...x, aq: aq.current }));

  async function salvarAeroObj(x: Aerobio): Promise<boolean> {
    const aero = { ...c.aero, [x.id!]: x };
    s.mudar({ aero: aero as never });
    const ok = await s.gravar(`users/${uid}/aerobio/${x.id}`, x as Record<string, unknown>);
    const doDia = aeroL({ aero }).filter((y) => y.data === x.data).reduce((t, y) => t + (+(y.min ?? 0) || 0), 0);
    try { if (integ(c, 'treino')) await s.gravar(`users/${uid}/dias/${x.data}`, { aerobio: true, aerobioMin: doDia }, true); } catch { /* segue */ }
    void registrarEvento('aerobio_registrado', { mod: x.mod, met: x.met });
    return ok;
  }
  async function aqSalvar(box: Element) {
    aqLer();
    const data = (box.querySelector('#aq_data') as HTMLInputElement | null)?.value || c.hoje, e = box.querySelector('#aqErr');
    const r = lerRapido(aq.current, data);
    if (typeof r === 'string') { if (e) e.textContent = r; return; }
    const x = { id: 'a' + Date.now(), ...r } as Aerobio;
    const ok = await salvarAeroObj(x);
    aq.current = { mod: aq.current.mod, int: aq.current.int };
    if (document.querySelector('dialog[open] #aqBox')) dlg.fechar();
    toast(ok ? `Aeróbio salvo: ${x.min} min de ${nomeMod(x.mod).toLowerCase()}.` : 'Não consegui salvar. Verifique a internet.', !ok);
    muda((y) => y);
  }
  function abrirReg(mod: string, met: string, min: string, km: string) {
    if (!s.exigir('Registrar treinos aeróbios')) return;
    let aeInt = intDoMetodo(met), sens: string | null = null;
    dlg.abrirHtml(dlgAeroRegHtml(mod, met, min, km, aeInt, c.hoje), (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-act="ae-int"],[data-act="ae-sens"]');
      if (!b) return;
      ev.preventDefault();
      if (b.dataset.act === 'ae-int') { aeInt = b.dataset.v!; b.parentElement!.querySelectorAll('.aq-i').forEach((x) => x.setAttribute('aria-checked', String(x === b))); }
      else { const on = b.getAttribute('aria-pressed') !== 'true'; b.parentElement!.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', String(on)); sens = on ? b.dataset.v! : null; }
    });
    dlg.aposAbrir(() => document.getElementById('fAero')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = lerAeroReg({ min: val('ae_min'), km: val('ae_km'), data: val('ae_data'), fc: val('ae_fc'), mod: val('ae_mod'), met: val('ae_met') }, aeInt, sens);
      if (typeof r === 'string') { const er = document.getElementById('aeErr'); if (er) er.textContent = r; return; }
      const ok = await salvarAeroObj({ id: 'a' + Date.now(), ...r } as Aerobio);
      if (!ok) { const er = document.getElementById('aeErr'); if (er) er.textContent = 'Não consegui salvar. Verifique a internet.'; return; }
      dlg.fechar();
      toast('Aeróbio registrado.');
    }));
  }
  function abrirCardio(id: string, stAtual: EstadoCardio) {
    dlg.abrirHtml(dlgCardioHtml(c, stAtual, id), (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'ae-nv') { const n = { ...stAtual, aeNv: { ...stAtual.aeNv, [b.dataset.id!]: +b.dataset.v! } }; muda(() => n); abrirCardio(id, n); }
      else if (b.dataset.act === 'ae-reg') abrirReg(b.dataset.mod || '', b.dataset.met || '', b.dataset.min || '', b.dataset.km || '');
    });
  }
  function abrirPref() {
    dlg.abrirHtml(dlgAeroPrefHtml(c));
    dlg.aposAbrir(() => {
      const f = document.getElementById('fAeroPref') as HTMLFormElement | null;
      f?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const cv = (n: string) => [...f.querySelectorAll<HTMLInputElement>(`input[name="${n}"]:checked`)].map((x) => x.value);
        const cfg = { ...c.cfg, aero: { ...((c.cfg.aero as object) || {}), locais: cv('ap_loc'), gosta: cv('ap_g'), evita: cv('ap_e') } };
        dlg.fechar();
        s.mudar({ cfg });
        const ok = await s.salvarCfg(cfg);
        toast(ok ? 'Preferências salvas.' : 'Não consegui salvar.', !ok);
      });
    });
  }
  function abrirCorrida() {
    dlg.abrirHtml(dlgCorridaHtml(c), (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-act="cr-off"]');
      if (!b) return;
      ev.preventDefault();
      const cfg = { ...c.cfg };
      delete cfg.corrida;
      s.mudar({ cfg });
      void s.salvarCfg(cfg);
      dlg.fechar();
    });
    dlg.aposAbrir(() => document.getElementById('fCor')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const r = lerCorrida({ meta: val('crMeta'), nivel: val('crNiv'), dias: val('crDias'), fc: val('crFc'), ini: val('crIni') }, c.hoje);
      if (typeof r === 'string') { const er = document.getElementById('crErr'); if (er) er.textContent = r; return; }
      const cfg = { ...c.cfg, corrida: r };
      s.mudar({ cfg });
      void s.salvarCfg(cfg);
      dlg.fechar();
      toast('Plano de corrida salvo.');
    }));
  }

  async function onClick(e: Event) {
    const b = (e.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'aq-mod') { aqLer(); aq.current = { ...aq.current, mod: b.dataset.v! }; const bx = b.closest('#aqBox'); if (bx) bx.innerHTML = aqForm(aq.current, (bx.querySelector('#aq_data') as HTMLInputElement | null)?.value || c.hoje); trocarEmojis(bx); }
    else if (a === 'aq-int') { aqLer(); aq.current = { ...aq.current, int: b.dataset.v! }; b.parentElement!.querySelectorAll('.aq-i').forEach((x) => x.setAttribute('aria-checked', String(x === b))); }
    else if (a === 'aq-salvar') await aqSalvar(b.closest('.aqcard') || document.body);
    else if (a === 'ae-reg') abrirReg(b.dataset.mod || '', b.dataset.met || '', b.dataset.min || '', b.dataset.km || '');
    else if (a === 'ae-outra') { aqLer(); muda((x) => ({ ...x, aeroOff: (x.aeroOff || 0) + 1 })); }
    else if (a === 'ae-pref') abrirPref();
    else if (a === 'ae-nv') { aqLer(); muda((x) => ({ ...x, aeNv: { ...x.aeNv, [b.dataset.id!]: +b.dataset.v! } })); }
    else if (a === 'cd-abrir') abrirCardio(b.dataset.id!, st);
    else if (a === 'cr-est') { aqLer(); muda((x) => ({ ...x, crEst: b.dataset.v === '1' })); }
    else if (a === 'cr-cfg') { e.preventDefault(); abrirCorrida(); }
    else if (a === 'ae-del') {
      const x = c.aero[b.dataset.id!] as Aerobio | undefined;
      if (!x || !(await dlg.confirmar('Apagar este registro?', nomeMod(x.mod) + ' de ' + br(x.data) + '.', 'Apagar', true))) return;
      const aero = { ...c.aero };
      delete aero[x.id!];
      s.mudar({ aero: aero as never });
      await s.banco?.apagar(`users/${uid}/aerobio/${x.id}`);
    }
  }
  /** "Registrar aeróbio" do dia no calendário (dlgAqRapido do original): o mesmo formulário rápido, num diálogo */
  function abrirAqRapido(d: string) {
    dlg.abrirHtml(`<h3 id="dlgTit">Registrar aeróbio</h3><p class="note">${br(d || c.hoje)}</p><div id="aqBox">${aqForm(aq.current, d || c.hoje)}</div><div class="dlgbtns"><button type="button" class="btn sec" data-act="dlg-no">Cancelar</button><button type="button" class="btn" data-act="aq-salvar">Salvar</button></div>`, (e) => void onClick(e));
  }
  return { get html() { return html(); }, depois: (el) => depoisTela(el), onClick: (e) => void onClick(e), abrirAqRapido, abrirReg };
}
