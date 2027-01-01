import { useSessao } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { ALERG, alergAtivas, alergBloq, alergNaoReconhecidas, alternarAlergia } from '../../domain/alimentos/restricoes';
import { OBJ } from '../../domain/cadastro/questoes';
import { metas } from '../../domain/metas/calculo';
import { situacaoPeso } from '../../domain/metas/situacao';
import { n0 } from '../../shared/lib/format';
import { Mps } from '../../shared/ui/Macros';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { AvisoSituacao, textoBloqueio } from '../metas/AvisoSituacao';
import { comHist, usePlano } from '../plano/usePlano';
import { alergNoPlano } from './TelaDieta';

/**
 * "Trocar ou criar dieta" (dez/2026): janela aberta pelo cartão da aba Plano, no lugar do antigo cartão
 * "Ajustes: refeições, alergias e novo plano" (mesmo conteúdo e mesmas ações). Como no MeuTreino, as opções da nova
 * dieta ficam junto do botão que a cria.
 */
export function AjustesDieta() {
  const s = useSessao();
  const c = useContexto();
  const pl = usePlano();
  const dlg = useDialogo();
  const toast = useToast();
  const p = c.plano;
  const m = metas(c, c.agora);
  const sp = m ? situacaoPeso(m, c.cad) : null;
  const bloqueio = !!(sp && sp.bloq);
  const algFora = alergNaoReconhecidas(c.cad, pl.F);
  const algPlano = alergNoPlano(p, alergBloq(c.cad));

  async function salvarCad(cad: typeof c.cad, txt: string) {
    const h = comHist(s.dadosAtuais().hist, txt);
    s.mudar({ cad, hist: h });
    return pl.salvarPerfil({ cad, hist: h });
  }
  async function mudarObjetivo(v: string) {
    const old = c.cad.objetivo;
    if (!(await pl.guarda('mudar o objetivo'))) return;
    await salvarCad({ ...s.dadosAtuais().cad, objetivo: v }, `Objetivo: ${old} → ${v}`);
    toast('Objetivo atualizado. Gere um novo plano para aplicar.');
  }
  async function mudarRefeicoes(v: string) {
    const old = c.cad.refeicoes;
    await salvarCad({ ...s.dadosAtuais().cad, refeicoes: v }, `Refeições por dia: ${old} → ${v}`);
    if (s.dadosAtuais().plano) void pl.gerar(true);
    else toast('Número de refeições salvo.');
  }
  async function alergia(id: string) {
    const d = s.dadosAtuais();
    const alergias = alternarAlergia(d.cad.alergias, id);
    await salvarCad({ ...d.cad, alergias }, 'Alergias: ' + alergias);
    const d2 = s.dadosAtuais();
    if (d2.plano && alergNoPlano(d2.plano, alergBloq(d2.cad)).length) void pl.gerar(true);
  }

  return (
    <div className="ajdieta">
      <h3 id="dlgTit">{p ? 'Trocar ou criar dieta' : 'Criar minha dieta'}</h3>
      <p className="note">{p ? 'O plano atual fica no histórico e pode ser restaurado.' : 'Confira e gere o seu plano.'}</p>
      <div className="cfg">
        <label className="f">Objetivo<select value={OBJ.includes(c.cad.objetivo as (typeof OBJ)[number]) ? c.cad.objetivo : OBJ[0]} onChange={(e) => void mudarObjetivo(e.target.value)}>{OBJ.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>
        <label className="f">Refeições por dia<select value={['3', '4', '5', '6'].includes(String(c.cad.refeicoes)) ? String(c.cad.refeicoes) : '3'} onChange={(e) => void mudarRefeicoes(e.target.value)}>{['3', '4', '5', '6'].map((o) => <option key={o}>{o}</option>)}</select></label>
        <div>
          <span className="note">Meta diária <span className="pill est">estimativa</span></span>
          <div className="dt-meta">{m ? n0(m.meta) + ' kcal' : '—'}</div>
          {m ? <div className="mps dt-mps"><Mps o={{ p: m.prot, c: m.carb, g: m.gord }} /></div> : null}
        </div>
      </div>
      {sp ? <div className="alert">{sp.bloq ? textoBloqueio(sp) : <AvisoSituacao s={sp} />}</div> : null}
      <div className="algbox">
        <span className="note">Alergias e intolerâncias: o que você marcar sai do plano.</span>
        <div className="chips">
          {ALERG.map((a) => {
            const on = alergAtivas(c.cad).some((x) => x.id === a.id);
            return <button key={a.id} type="button" className="chip" aria-pressed={on} onClick={() => void alergia(a.id)}>{`${on ? '✓ ' : ''}${a.rotulo}`}</button>;
          })}
        </div>
      </div>
      {algFora.length ? <div className="alert"><b>Não reconheci esta alergia:</b>{` ${algFora.join(', ')}. `}<span>O plano não consegue evitá-la sozinho. Confira os alimentos e os rótulos.</span></div> : null}
      {algPlano.length ? <div className="alert"><b>Seu plano atual tem alimentos que você marcou:</b>{` ${algPlano.join(', ')}.`}</div> : null}
      <p className="note dt-edu"><b>É uma sugestão educativa, não uma prescrição.</b> Se você tem alguma doença, está gestante ou amamentando, muito abaixo do peso ou tem dúvidas, mostre o plano a um nutricionista. O plano automático usa suas metas, preferências, restrições e horários. Ao mudar as refeições ou as alergias, o app oferece atualizar o plano na hora; o anterior fica no histórico.</p>
      <div className="dlgbtns">
        <button type="button" className="btn sec" onClick={() => dlg.fechar()}>Fechar</button>
        <button type="button" className="btn" disabled={bloqueio} onClick={() => void pl.gerar()}>{p ? 'Gerar novo plano' : 'Gerar meu plano'}</button>
      </div>
    </div>
  );
}
