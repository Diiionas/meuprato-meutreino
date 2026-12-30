/**
 * Tela "Trocar ou criar treino" do MeuTreino (renderMontar do original) com os mesmos cliques: estilo, equipamentos e
 * divisão, aviso de troca cedo demais, motivo da troca, prévia, outra opção e usar o novo treino (usarNovo).
 */
import { registrarEvento } from '../../../services/uso';
import { useRef, useState } from 'react';
import { depoisTela } from '../../../domain/treino/dobra';
import { avalTroca, divNome, dlgNovoHtml, ESTADO_MONTAR0, estiloHelp, guardaHtml, idsAtuais, idsLocal, montarHtml, montInfo, nvExtra, prevNovoHtml, type EstadoMontar, type NovoTreino } from '../../../domain/treino/telaMontar';
import { estiloT } from '../../../domain/treino/nota';
import type { TreinoArq } from '../../../domain/treino/telaPerfil';
import type { CtxHist } from '../../../domain/treino/sessoes';
import { limpa } from '../../../services/dados/banco';
import { addD, br } from '../../../shared/lib/format';
import { useDialogo } from '../../../shared/ui/Dialogo';
import { useToast } from '../../../shared/ui/Toasts';
import type { TelaHtml } from '../Shell';
import { useSessaoTreino } from '../sessao';
import { useAcoesPlano } from './TelaPerfil';

interface Perfil { abrirDor(i: number | null, motivo?: string): void; abrirWiz(etapa: number, motivo?: string): void }
type Plano = NonNullable<CtxHist['plano']> & { motivo?: string; alterado?: string; motivoTxt?: string };

export function useTelaMontar(c: CtxHist, perfil: Perfil): TelaHtml {
  const s = useSessaoTreino();
  const dlg = useDialogo();
  const toast = useToast();
  const ap = useAcoesPlano();
  const uid = s.estado.usuario?.uid ?? '';
  const treinos = ((s.estado.dados as unknown as { treinos?: TreinoArq[] }).treinos) || [];
  // estilo escolhido redesenha a tela; equipamentos e divisão só mudam os botões (como no original)
  const [montEst, setMontEst] = useState<string | null>(null);
  const M = useRef<EstadoMontar>(ESTADO_MONTAR0);
  const est: EstadoMontar = { ...M.current, montEst };
  const html = () => montarHtml(c, est);
  const nv = useRef<NovoTreino | null>(null);

  const mudarCfg = (cfg: typeof c.cfg, msg?: string) => { s.mudar({ cfg }); void s.salvarCfg(cfg); if (msg) toast(msg); };
  /** aviso de troca cedo demais (guardaT): segue, ou devolve o motivo escolhido */
  function guardaT(acao: string): Promise<{ ok: boolean; m?: string; txt?: string }> {
    const h = guardaHtml(c, treinos, acao);
    if (!h) return Promise.resolve({ ok: true });
    return new Promise((fim) => {
      let mot: string | null = null, txt = '', feito = false;
      const acabar = (v: { ok: boolean; m?: string; txt?: string }) => { if (feito) return; feito = true; fim(v); };
      dlg.abrirHtml(h, (ev) => {
        const b = (ev.target as Element).closest<HTMLElement>('[data-act]');
        if (!b) return;
        const a = b.dataset.act;
        if (a === 'dlg-ok') { ev.preventDefault(); acabar({ ok: true, m: mot || undefined, txt }); dlg.fechar(); }
        else if (a === 'gt-facil') {
          ev.preventDefault();
          let n = 0;
          const P = structuredClone(c.plano) as Plano;
          (P.dias as { slots: { rir: number }[] }[]).forEach((d) => d.slots.forEach((x) => { if (x.rir > 0) { x.rir--; n++; } }));
          acabar({ ok: false }); dlg.fechar();
          s.mudar({ plano: P as never });
          void s.gravar(`users/${uid}/treino/plano`, limpa(P as unknown as Record<string, unknown>));
          toast(n ? 'Pronto: as séries agora terminam 1 repetição mais perto do limite. Suba a carga quando bater o topo da faixa.' : 'Seu treino já está no limite de intensidade recomendado.');
        } else if (a === 'leve-on') { acabar({ ok: false }); dlg.fechar(); const ate = addD(c.hoje, 6); mudarCfg({ ...c.cfg, leveIni: c.hoje, leveAte: ate }, 'Semana leve ativada até ' + br(ate) + '.'); }
        else if (a === 'dor-add') { acabar({ ok: false }); dlg.fechar(); perfil.abrirDor(null); }
        else if (a === 'refazer-ok') { acabar({ ok: false }); dlg.fechar(); setTimeout(() => { const x = document.querySelector<HTMLElement>('[data-act="refazer"]'); x?.click(); }, 50); }
      }, () => acabar({ ok: false }));
      dlg.aposAbrir(() => {
        const box = document.getElementById('dlgBody');
        box?.addEventListener('change', (ev) => {
          const t = ev.target as HTMLInputElement;
          if (t.dataset.ch !== 'gt-m') return;
          mot = t.value;
          const r = avalTroca(t.value), ok = document.getElementById('gtOk') as HTMLButtonElement | null, av = document.getElementById('gtAval');
          if (ok) { ok.disabled = r.desligado; ok.textContent = r.ok; }
          if (av) av.innerHTML = r.html;
        });
        box?.addEventListener('input', (ev) => {
          const t = ev.target as HTMLInputElement;
          if (t.dataset.ch !== 'gt-txt') return;
          txt = t.value;
          const ok = document.getElementById('gtOk') as HTMLButtonElement | null;
          if (ok) ok.disabled = t.value.trim().length < 3;
        });
      });
    });
  }
  function abrirPrevia() {
    const N = nv.current!;
    dlg.abrirHtml(prevNovoHtml(c, N), (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'novo-outra') { N.off++; abrirPrevia(); }
      else if (b.dataset.act === 'novo-usar') void usarNovo();
    });
    dlg.aposAbrir(() => { const d = document.getElementById('dlgBody'); if (d) d.scrollTop = 0; });
  }
  async function usarNovo() {
    const N = nv.current!, cand = N.cand as Plano, m = N.m, mudouEst = N.estilo != null || N.estiloT != null || N.eqPref != null || N.conj != null;
    const cfg = { ...c.cfg } as Record<string, unknown>;
    for (const k of ['conj', 'foco', 'estilo', 'estiloT', 'eqPref'] as const) if (N[k] != null) cfg[k] = N[k];
    setMontEst(null); M.current = ESTADO_MONTAR0;
    await ap.arquivar(c.plano as Plano, m);
    cand.motivo = m; cand.alterado = c.hoje;
    if (N.txt) cand.motivoTxt = N.txt;
    nv.current = null;
    dlg.fechar();
    s.mudar({ plano: cand as never, cfg: cfg as typeof c.cfg });
    if (cfg.foco !== undefined || mudouEst) await s.salvarCfg(cfg as typeof c.cfg);
    const ok = await s.gravar(`users/${uid}/treino/plano`, limpa(cand as unknown as Record<string, unknown>));
    void registrarEvento('treino_novo', { motivo: m });
    toast(ok ? 'Novo treino salvo. O anterior ficou no histórico.' : 'Não consegui salvar. Tente de novo.', !ok);
  }
  function abrirNovo() {
    dlg.abrirHtml(dlgNovoHtml(), (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-act="novo-cont"]');
      if (!b) return;
      const m = (document.querySelector<HTMLInputElement>('input[name=nv_m]:checked') || { value: '' }).value;
      if (!m) { const e = document.getElementById('nvErr'); if (e) e.textContent = 'Escolha um motivo.'; return; }
      if (m === 'freq' || m === 'horario' || m === 'objetivo') { dlg.fechar(); perfil.abrirWiz(m === 'objetivo' ? 0 : 1, m); return; }
      if (m === 'desconforto') { perfil.abrirDor(null, m); return; }
      const v = (id: string) => (document.getElementById(id) as HTMLInputElement | null);
      nv.current = { m, off: 1, atuais: idsAtuais(c), evitar: m === 'estilo' ? [] : idsAtuais(c), estilo: v('nv_estilo') ? v('nv_estilo')!.value : null, foco: v('nv_foco') ? v('nv_foco')!.value : null, txt: v('nv_txt') ? v('nv_txt')!.value.trim() : '' };
      abrirPrevia();
    });
    dlg.aposAbrir(() => {
      const box = document.getElementById('dlgBody');
      box?.addEventListener('change', (ev) => {
        const t = ev.target as HTMLInputElement;
        if (t.dataset.ch === 'nv-m') { const x = document.getElementById('nvExtra'); if (x) x.innerHTML = nvExtra(c, t.value); }
        else if (t.dataset.ch === 'nv-estilo') { const hl = document.getElementById('nvEstHelp'); if (hl) hl.innerHTML = estiloHelp(t.value, ((c.cfg.diasSem as number[]) || []).length); }
      });
    });
  }
  async function onClick(e: Event) {
    const b = (e.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const a = b.dataset.act, n = ((c.cfg.diasSem as number[]) || []).length;
    if (a === 'mont-est') { e.preventDefault(); setMontEst(b.dataset.v!); requestAnimationFrame(() => { document.querySelector('.montini')?.scrollIntoView({ block: 'nearest' }); }); }
    else if (a === 'mont-eq') {
      e.preventDefault();
      const pf = new Set((M.current.montEq != null ? M.current.montEq : ((c.cfg.eqPref as string) || '')).split('').filter(Boolean)), k = b.dataset.v!;
      if (pf.has(k)) pf.delete(k); else pf.add(k);
      M.current = { ...M.current, montEq: [...pf].join(''), montEqAb: true };
      b.setAttribute('aria-pressed', String(pf.has(k)));
    } else if (a === 'mont-tipo') {
      e.preventDefault();
      M.current = { ...M.current, montSel: b.dataset.v! };
      document.querySelectorAll('[data-act="mont-tipo"]').forEach((x) => x.setAttribute('aria-checked', String((x as HTMLElement).dataset.v === b.dataset.v)));
      const av = document.getElementById('montAviso'); if (av) av.innerHTML = montInfo(c, b.dataset.v!, n);
      const nm = document.getElementById('montDivNome'); if (nm) nm.textContent = divNome(c, b.dataset.v!);
    } else if (a === 'mont-prev') {
      e.preventDefault();
      if (c.plano && !s.exigir('Criar um novo treino')) return;
      const g = await guardaT('trocar de treino');
      if (!g.ok) return;
      const st = montEst || estiloT(c), div = st === 'func' ? 'func' : (M.current.montSel || (c.cfg.estilo === 'func' ? 'auto' : ((c.cfg.estilo as string) || 'auto'))), eq = M.current.montEq != null ? M.current.montEq : ((c.cfg.eqPref as string) || ''), igual = div === ((c.cfg.estilo as string) || 'auto') && st === estiloT(c) && eq === ((c.cfg.eqPref as string) || '');
      nv.current = { m: g.m || 'estilo', off: igual ? 1 : 0, atuais: idsLocal(c), evitar: [], estilo: div, estiloT: st, eqPref: eq, conj: 'auto', foco: null, txt: g.txt || '' };
      abrirPrevia();
    } else if (a === 'refazer') {
      e.preventDefault();
      if (c.plano && !s.exigir('Criar um novo treino')) return;
      const g = await guardaT('criar um novo treino');
      if (!g.ok) return;
      abrirNovo();
    } else if (a === 'ir-wiz') perfil.abrirWiz(0);
  }
  return { get html() { return html(); }, depois: (el) => depoisTela(el), onClick: (e) => void onClick(e) };
}
