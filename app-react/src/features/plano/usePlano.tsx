/**
 * Mudanças no plano alimentar (o que no original eram planoMudou, guardarVersao, guarda e gerar):
 * atualiza a tela na hora, registra no histórico e grava com um pequeno atraso (600 ms), como antes.
 */
import { useCallback, useRef } from 'react';
import { useSessao, type DadosUsuario } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { CATALOGO_BASE, catalogoComProdutos } from '../../domain/alimentos/catalogo';
import { tot } from '../../domain/alimentos/itens';
import { criarRestricoes } from '../../domain/alimentos/restricoes';
import type { Plano } from '../../domain/alimentos/tipos';
import { adesao } from '../../domain/metas/acompanhamento';
import { metas } from '../../domain/metas/calculo';
import { bloqueioPlano, situacaoPeso } from '../../domain/metas/situacao';
import { gerarPlano } from '../../domain/plano/gerar';
import { useAcoes } from '../assinaturas/Planos';
import { DIAS_ADAPT } from '../../domain/rotina/calendario';
import { limpa } from '../../services/dados/banco';
import { registrarEvento } from '../../services/uso';
import { br, dt, hoje, iso, n0 } from '../../shared/lib/format';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { AvisoGuarda } from './AvisoGuarda';
import { textoBloqueio } from '../metas/AvisoSituacao';

export type Hist = DadosUsuario['hist'];
export const comHist = (h: Hist, t: string): Hist => [...h, { d: hoje(), t: String(t).slice(0, 240) }];

/** Dias desde que o plano foi gerado (null sem plano). */
export const diasDoPlano = (p: Plano | null): number | null => (!p || !p.criado ? null : Math.max(0, Math.floor((dt(hoje()).getTime() - dt(p.criado).getTime()) / 864e5)));
/** Mudanças grandes no plano nos últimos 30 dias. */
export const mudancasRecentes = (h: Hist): number => {
  const lim = iso(new Date(Date.now() - 30 * 864e5));
  return h.filter((x) => x.d >= lim && /^(Novo plano|Dieta restaurada|Ajuste manual|Objetivo:)/.test(x.t)).length;
};

let tPlano: ReturnType<typeof setTimeout> | undefined;

export function usePlano() {
  const s = useSessao();
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  const sRef = useRef(s);
  sRef.current = s;

  const F = catalogoComProdutos(CATALOGO_BASE, c.plano?.prod);

  const salvarPerfil = useCallback(async (p?: Partial<DadosUsuario>) => {
    const d = { ...sRef.current.dadosAtuais(), ...p };
    return sRef.current.repo ? sRef.current.repo.salvarPerfil({ cad: d.cad, aj: d.aj, hist: d.hist, livres: d.livres }) : false;
  }, []);

  /** Grava a mudança do plano (com histórico quando há texto). */
  const planoMudou = useCallback(
    (plano: Plano, txt?: string) => {
      const d = sRef.current.dadosAtuais();
      const hist = txt ? comHist(d.hist, txt) : d.hist;
      const novo = { ...plano, editado: hoje() };
      sRef.current.mudar({ plano: novo, hist });
      void registrarEvento('dieta_editada');
      clearTimeout(tPlano);
      tPlano = setTimeout(async () => {
        const r = sRef.current.repo;
        if (!r) return;
        const ok = await r.salvarPlano(limpa(novo) as Record<string, unknown>);
        if (txt) void salvarPerfil({ hist });
        if (!ok) toast('Não consegui salvar a alteração. Verifique a internet.', true);
      }, 600);
    },
    [salvarPerfil, toast],
  );

  /** Guarda o plano atual no histórico de dietas. */
  const guardarVersao = useCallback(
    async (nome?: string) => {
      const p = sRef.current.dadosAtuais().plano;
      const b = sRef.current.banco;
      const u = sRef.current.estado.usuario;
      if (!p || !b || !u) return false;
      const t = tot(p);
      try {
        await b.adicionar(`users/${u.uid}/dietas`, limpa({ nome: nome || 'Plano de ' + br(hoje()), criado: new Date().toISOString(), kcal: Math.round(t.kcal), p: Math.round(t.p), c: Math.round(t.c), g: Math.round(t.g), plano: p }));
        return true;
      } catch {
        toast('Não consegui guardar a versão.', true);
        return false;
      }
    },
    [toast],
  );

  /** Antes de mudanças grandes cedo demais: mostra os argumentos e pede o motivo (não bloqueia). */
  const guarda = useCallback(
    async (acao: string): Promise<boolean> => {
      const d0 = sRef.current.dadosAtuais();
      if (!d0.plano) return true;
      const d = diasDoPlano(d0.plano);
      const a = adesao(d0.plano, d0.dias);
      const n = mudancasRecentes(d0.hist);
      if (d != null && d >= DIAS_ADAPT && (a == null || a >= 0.7) && n < 2) return true;
      const r = await new Promise<{ ok: boolean; motivo: string }>((res) =>
        dlg.abrir(<AvisoGuarda acao={acao} dias={d} adesao={a} mudancas={n} onFim={(x) => { res(x); dlg.fechar(); }} />, () => res({ ok: false, motivo: '' })),
      );
      if (r.ok) {
        const hist = comHist(sRef.current.dadosAtuais().hist, `Mudança antecipada: ${acao} (plano com ${d ?? '?'} dias) · motivo: ${r.motivo}`);
        sRef.current.mudar({ hist });
      } else toast('Boa escolha! Siga o plano e reavalie depois.');
      return r.ok;
    },
    [dlg, toast],
  );

  /** Gera um plano novo (guardando o atual no histórico). `urg`: sem o aviso de mudança antecipada. */
  const acoesAss = useAcoes();
  const exigirRef = useRef(acoesAss.exigir);
  exigirRef.current = acoesAss.exigir;
  const gerar = useCallback(
    async (urg?: boolean) => {
      const d0 = sRef.current.dadosAtuais();
      if (d0.plano && !exigirRef.current('Gerar uma nova dieta')) return;
      const m = metas({ cad: d0.cad, aj: d0.aj, reg: d0.reg, avals: d0.avals });
      if (!m) return;
      const sp0 = situacaoPeso(m, d0.cad);
      const bq = bloqueioPlano(d0.cad) || (sp0 && sp0.bloq ? textoBloqueio(sp0) : null);
      if (bq) {
        dlg.abrir(
          <>
            <h3 id="dlgTit">Plano automático desativado</h3>
            <p>{bq}</p>
            <div className="dlgbtns"><button type="button" className="btn" data-autofocus="" onClick={() => dlg.fechar()}>Entendi</button></div>
          </>,
        );
        return;
      }
      if (d0.plano) {
        if (!urg && !(await guarda('gerar um novo plano'))) return;
        if (!(await dlg.confirmar('Gerar um novo plano?', 'O plano atual será guardado no histórico de dietas e poderá ser restaurado depois.', 'Gerar novo plano'))) return;
        await guardarVersao('Plano até ' + br(hoje()));
      }
      const d1 = sRef.current.dadosAtuais();
      const Fc = catalogoComProdutos(CATALOGO_BASE, d1.plano?.prod);
      const plano = gerarPlano({ F: Fc, R: criarRestricoes(d1.cad, Fc), cad: d1.cad, metas: m, planoAtual: d1.plano });
      void registrarEvento('dieta_gerada');
      const hist = comHist(d1.hist, `Novo plano gerado (${n0(m.meta)} kcal, ${plano.refeicoes.length} refeições)`);
      sRef.current.mudar({ plano, hist });
      const ok = sRef.current.repo ? await sRef.current.repo.salvarPlano(limpa(plano) as Record<string, unknown>) : false;
      await salvarPerfil({ hist });
      toast(ok ? 'Plano gerado. Ajuste o que quiser.' : 'Plano gerado, mas não consegui salvar.', !ok);
    },
    [dlg, guarda, guardarVersao, salvarPerfil, toast],
  );

  return { F, planoMudou, guardarVersao, guarda, gerar, salvarPerfil };
}
