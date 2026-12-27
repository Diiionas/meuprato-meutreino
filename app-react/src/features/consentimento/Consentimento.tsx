import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSessao } from '../../app/sessao';
import { NOME_APP } from '../../domain/assinaturas/regras';
import { TERMOS_HTML } from '../../domain/conta/termos';
import type { Banco } from '../../services/dados/banco';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { useNovidades } from '../novidades/Novidades';

export const CONSENT_V = 2;
export const consentOk = (c: unknown): boolean => !!(c && +((c as { v?: unknown }).v as number) >= CONSENT_V);

/** Onde gravar o consentimento e como avisar o app (MeuPrato ou MeuTreino). */
export interface FonteConsentimento {
  app: 'prato' | 'treino';
  banco: Banco | null;
  uid: string;
  aoGravar(c: Record<string, unknown>): void;
}

function PedidoConsentimento({ onSair, fonte }: { onSair(): void; fonte: FonteConsentimento }) {
  const dlg = useDialogo();
  const toast = useToast();
  const [ok, setOk] = useState(false);
  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!ok) return;
    const c = { v: CONSENT_V, em: new Date().toISOString(), app: fonte.app };
    try { await fonte.banco!.gravar(`users/${fonte.uid}`, { consent: c }, { merge: true }); } catch { toast('Não consegui salvar. Verifique a internet.', true); return; }
    fonte.aoGravar(c);
    dlg.travar(false);
    dlg.fechar();
    toast('Tudo certo. Obrigado!');
  }
  return (
    <>
      <h3 id="dlgTit">Antes de continuar</h3>
      <p>{`Para montar seus planos, o ${NOME_APP[fonte.app]} guarda dados sobre seu corpo, sua saúde, sua alimentação e seus treinos. Pela LGPD, dados de saúde precisam do seu consentimento específico.`}</p>
      <div className="alert info cs-alerta">Os apps são <b>educativos</b> e não substituem nutricionista, profissional de Educação Física ou médico.</div>
      <div className="alert info cs-alerta"><b>Tem de 12 a 17 anos?</b> Quem lê, autoriza e paga a assinatura é o pai, a mãe ou o responsável legal. Menores de 12 anos não podem usar os apps.</div>
      <details className="termosd"><summary>Ler os termos e a política de privacidade</summary><div className="termos" dangerouslySetInnerHTML={{ __html: TERMOS_HTML.replace(/^<div class="termos">/, '').replace(/<\/div>$/, '') }} /></details>
      <form id="fConsent" noValidate onSubmit={(e) => void enviar(e)}>
        <label className="chk one cs-chk"><input type="checkbox" id="ckConsent" checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>Li e concordo com os termos e autorizo o uso dos meus dados de saúde para gerar meus planos. Se a conta for de alguém de 12 a 17 anos, declaro que sou o pai, a mãe ou o responsável legal e autorizo o uso.</span></label>
        <div className="dlgbtns"><button type="button" className="btn sec" data-act="consent-sair" onClick={onSair}>Sair da conta</button><button className="btn" type="submit" id="bConsent" disabled={!ok}>Concordo e continuar</button></div>
      </form>
    </>
  );
}

/** Abre o pedido de consentimento da LGPD, travando o diálogo até a pessoa concordar ou sair da conta. */
export function usePedirConsentimento() {
  const dlg = useDialogo();
  return (fonte: FonteConsentimento, sair: () => void) => {
    dlg.travar(true);
    dlg.abrir(<PedidoConsentimento fonte={fonte} onSair={() => { dlg.travar(false); dlg.fechar(); sair(); }} />, undefined, { forcar: true });
  };
}

/** Ao entrar numa conta de verdade: novidades/instalar e, se faltar, o consentimento da LGPD (trava o diálogo). */
export function AoEntrar() {
  const s = useSessao();
  const pedir = usePedirConsentimento();
  const nov = useNovidades();
  const feito = useRef<string | null>(null);
  const uid = s.estado.modo === 'app' ? s.estado.usuario?.uid : undefined;
  useEffect(() => {
    if (!uid || feito.current === uid || s.estado.demo) return;
    feito.current = uid;
    nov.talvezNovidades();
    if (!consentOk(s.dadosAtuais().consent)) {
      setTimeout(() => pedir({ app: 'prato', banco: s.banco, uid, aoGravar: (c) => s.mudar({ consent: c }) }, () => void s.sair()), 400);
    }
  });
  return null;
}
