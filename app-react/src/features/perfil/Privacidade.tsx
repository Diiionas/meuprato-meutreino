import { useState, type FormEvent } from 'react';
import { COMPAT } from '../../domain/treino/compat';
import { CampoSenha } from '../../shared/ui/CampoSenha';
import { useSessao } from '../../app/sessao';
import { limparCopiaLocal } from '../../services/firebase/cliente';
import { TERMOS_HTML } from '../../domain/conta/termos';
import { apagarUsuario, codigoErro, contaTemSenha, googleCancelado, mensagemErro, reautenticar } from '../conta/autenticacao';
import type { Banco } from '../../services/dados/banco';
import { cancelarCobrancas } from '../../services/pagamentos/cancelarCobrancas';
import { br, hoje } from '../../shared/lib/format';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';

const PRIV_COLS = ['registros', 'dias', 'dietas', 'avaliacoes', 'fotos', 'sessoes', 'treinos', 'aerobio', 'prontidao'];
const PRIV_DOCS = [['dados', 'plano'], ['treino', 'config'], ['treino', 'plano']];

export function Termos() {
  const dlg = useDialogo();
  return (
    <>
      <h3 id="dlgTit">Termos de uso e privacidade</h3>
      <div className="termos" dangerouslySetInnerHTML={{ __html: TERMOS_HTML.replace(/^<div class="termos">/, '').replace(/<\/div>$/, '') }} />
      <div className="dlgbtns"><button className="btn" data-autofocus="" onClick={() => dlg.fechar()}>Fechar</button></div>
    </>
  );
}

/** De qual app e de qual conta: MeuPrato ou MeuTreino. */
export interface FontePrivacidade {
  app: 'prato' | 'treino';
  banco: Banco | null;
  usuario: { uid: string; email?: string; nome?: string } | null;
  demo: boolean;
}

function useDados(fonte: FontePrivacidade) {
  const toast = useToast();
  async function coletar() {
    const b = fonte.banco!, u = fonte.usuario!, uid = u.uid;
    const o: Record<string, unknown> & { documentos: Record<string, unknown>; colecoes: Record<string, unknown> } = { exportado: new Date().toISOString(), conta: { uid, email: u.email, nome: u.nome }, perfil: null, documentos: {}, colecoes: {}, assinaturas: [], resumo_conta: null };
    o.perfil = await b.ler(`users/${uid}`);
    for (const [a, c] of PRIV_DOCS) { const d = await b.ler(`users/${uid}/${a}/${c}`); if (d) o.documentos[a + '/' + c] = d; }
    for (const c of PRIV_COLS) { const L = await b.listar(`users/${uid}/${c}`); if (L.length) o.colecoes[c] = Object.fromEntries(L.map((d) => [d.id, d.data])); }
    if (!fonte.demo) {
      try { o.assinaturas = (await b.listar('assinaturas', { campo: 'uid', valor: uid })).map((d) => ({ id: d.id, ...d.data })); } catch { /* sem permissão */ }
      try { const r = await b.ler(`contas/${uid}`); if (r) o.resumo_conta = r; } catch { /* sem permissão */ }
      try { const r = await b.ler(`privado/${uid}`); if (r) o.dados_pagamento = r; } catch { /* sem dados de pagamento */ }
    }
    return o;
  }
  async function exportar() {
    toast('Juntando seus dados…');
    try {
      const o = await coletar();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(o, null, 2)], { type: 'application/json' }));
      a.download = `meus-dados-${hoje()}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast('Arquivo baixado.');
    } catch {
      toast('Não consegui juntar os dados. Verifique a internet e tente de novo.', true);
    }
  }
  async function apagarTudo() {
    const b = fonte.banco!, uid = fonte.usuario!.uid;
    for (const c of PRIV_COLS) for (const d of await b.listar(`users/${uid}/${c}`)) await b.apagar(`users/${uid}/${c}/${d.id}`);
    for (const [a, c] of PRIV_DOCS) await b.apagar(`users/${uid}/${a}/${c}`);
    try { await b.apagar(`contas/${uid}`); } catch { /* sem permissão */ }
    try { await b.apagar(`privado/${uid}`); } catch { /* sem CPF */ }
    await b.apagar(`users/${uid}`);
  }
  return { exportar, apagarTudo };
}

function ApagarConta({ fonte }: { fonte: FontePrivacidade }) {
  const dlg = useDialogo();
  const toast = useToast();
  const { exportar, apagarTudo } = useDados(fonte);
  const [erro, setErro] = useState('');
  const [bt, setBt] = useState<{ t: string; off: boolean }>({ t: 'Apagar tudo', off: false });
  // conta criada com o Google não tem senha: a confirmação é pela janela do Google (dez/2026)
  const temSenha = COMPAT.original || contaTemSenha();
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro('');
    const f = e.currentTarget;
    const conf = (f.querySelector('#apConf') as HTMLInputElement).value;
    const senha = (f.querySelector('#apSenha') as HTMLInputElement | null)?.value ?? '';
    if (conf.trim().toUpperCase() !== 'APAGAR') { setErro('Digite APAGAR para confirmar.'); return; }
    if (temSenha && !senha) { setErro('Digite sua senha.'); return; }
    setBt({ t: 'Apagando…', off: true });
    let u;
    try { u = await reautenticar(senha); } catch (x) {
      setBt({ t: 'Apagar tudo', off: false });
      const c = codigoErro(x);
      if (googleCancelado(x)) return;
      setErro(c === 'sem-usuario' ? 'Entre na sua conta de novo e tente outra vez.' : /wrong-password|invalid-credential|invalid-login/.test(c) ? 'Senha incorreta.' : mensagemErro(x, fonte.app));
      return;
    }
    // sem isto, o Mercado Pago continuaria cobrando o cartão de uma conta que não existe mais
    try { await cancelarCobrancas(fonte.banco!, fonte.usuario!.uid); } catch {
      setBt({ t: 'Tentar de novo', off: false });
      setErro('Não consegui cancelar sua assinatura do cartão, então nada foi apagado. Tente de novo em instantes.');
      return;
    }
    try { await apagarTudo(); await apagarUsuario(u); } catch {
      setBt({ t: 'Tentar de novo', off: false });
      setErro('Não consegui apagar tudo. Verifique a internet e tente de novo.');
      return;
    }
    try { localStorage.clear(); } catch { /* armazenamento indisponível */ }
    void limparCopiaLocal(); // apaga também a cópia offline guardada no navegador
    dlg.fechar();
    toast('Sua conta foi apagada.');
    setTimeout(() => location.reload(), 1500);
  }
  return (
    <>
      <h3 id="dlgTit">Apagar minha conta</h3>
      <p>Isto apaga <b>de vez</b> sua conta e todos os seus dados nos dois apps (MeuPrato e MeuTreino): perfil, planos, registros, treinos, avaliações e fotos. Não dá para desfazer.</p>
      <p className="note">Ficam guardados só os registros de assinatura e pagamento, pelo tempo que a lei exige, e os registros de uso, que não têm nome, e-mail nem dados de saúde. Se quiser, <a href="#" onClick={(e) => { e.preventDefault(); void exportar(); }}>baixe uma cópia dos seus dados</a> antes.</p>
      <form id="fApagar" noValidate onSubmit={(e) => void enviar(e)}>
        <label className="f">Digite APAGAR para confirmar<input type="text" id="apConf" autoComplete="off" autoCapitalize="characters" /></label>
        {temSenha
          ? <label className="f">Sua senha{COMPAT.original ? <input type="password" id="apSenha" autoComplete="current-password" /> : <CampoSenha id="apSenha" autoComplete="current-password" />}</label>
          : <p className="note">Ao confirmar, o Google vai pedir para você escolher sua conta de novo.</p>}
        <span className="err" id="apErr" role="alert">{erro}</span>
        <div className="dlgbtns"><button type="button" className="btn sec" onClick={() => dlg.fechar()}>Cancelar</button><button className="btn danger" type="submit" id="bApagar" disabled={bt.off}>{bt.t}</button></div>
      </form>
    </>
  );
}

/** Ações de "Privacidade e dados" para qualquer um dos apps: termos, baixar meus dados, apagar a conta. */
export function usePrivacidade(fonte: FontePrivacidade) {
  const dlg = useDialogo();
  const toast = useToast();
  const { exportar } = useDados(fonte);
  return {
    termos: () => dlg.abrir(<Termos />),
    exportar,
    apagar: () => { if (fonte.demo) { toast('Indisponível na demonstração.', true); return; } dlg.abrir(<ApagarConta fonte={fonte} />); },
  };
}

/** "Privacidade e dados": termos, baixar meus dados, apagar a conta. */
export function CardPrivacidade() {
  const s = useSessao();
  const pv = usePrivacidade({ app: 'prato', banco: s.banco, usuario: s.estado.usuario, demo: s.estado.demo });
  const cs = s.estado.dados.consent as { em?: string } | null;
  return (
    <div className="card" id="cardPrivacidade" tabIndex={-1}>
      <div className="chead"><h3>Privacidade e dados</h3></div>
      <p className="note mt-n0">O MeuPrato é uma ferramenta educativa e não substitui o acompanhamento de um profissional. Seus dados são seus: veja os termos, baixe uma cópia ou apague sua conta.</p>
      {cs && cs.em ? <p className="note">{`Consentimento dado em ${br(cs.em.slice(0, 10))}.`}</p> : null}
      <div className="pf-btns">
        <button className="btn ghost sm" onClick={pv.termos}>Termos e privacidade</button>
        <button className="btn sec sm" onClick={() => void pv.exportar()}>Baixar meus dados</button>
        <button className="btn danger sec sm" data-act="apagar-conta" onClick={pv.apagar}>Apagar minha conta</button>
      </div>
    </div>
  );
}
