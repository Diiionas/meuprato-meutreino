import { useState, type FormEvent } from 'react';
import { APP_ID, integ, type RespostaProntidao } from '../../domain/contexto';
import { RD_DOR, RD_ESC, rdDia, rdId, rdScore } from '../../domain/prontidao/prontidao';
import { hoje, num } from '../../shared/lib/format';
import { useToast } from '../../shared/ui/Toasts';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useSessao } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { rdAutoOn, salvarRdAuto } from './preferencias';

type Escala = keyof typeof RD_ESC;

function Escala5({ k, valor, onChange }: { k: Escala; valor: number | undefined; onChange(v: number): void }) {
  const [titulo, rotulos] = RD_ESC[k];
  return (
    <fieldset className="rdq">
      <legend>{titulo}</legend>
      <div className="rdesc" role="radiogroup">
        {rotulos.map((t, i) => (
          <label key={t}>
            <input type="radio" name={'rd_' + k} value={i + 1} checked={valor === i + 1} onChange={() => onChange(i + 1)} />
            <span><b>{i + 1}</b><small>{t}</small></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** O que o formulário precisa do app (MeuPrato ou MeuTreino): respostas, compartilhamento e como gravar. */
export interface FonteProntidao {
  integra: Record<string, boolean>;
  pront: Record<string, RespostaProntidao>;
  /** app que responde ('prato' ou 'treino'): vai na resposta e no id quando ela não é compartilhada */
  app: string;
  /** muda a resposta na tela na hora (a gravação vem depois) */
  mudar(pront: Record<string, RespostaProntidao>): void;
  gravar(id: string, o: RespostaProntidao): Promise<void>;
}

/** "Como você está hoje?" no MeuPrato (dados da sessão do MeuPrato). */
export function FormProntidao({ dia }: { dia?: string }) {
  const s = useSessao();
  const c = useContexto();
  return (
    <FormProntidaoBase
      dia={dia}
      fonte={{
        integra: c.integra,
        pront: c.pront,
        app: APP_ID,
        mudar: (pront) => s.mudar({ pront }),
        gravar: (id, o) => s.banco!.gravar(`users/${s.estado.usuario!.uid}/prontidao/${id}`, o),
      }}
    />
  );
}

/** "Como você está hoje?": 7 perguntas, uma resposta por dia (compartilhada entre os apps se a integração estiver ligada). */
export function FormProntidaoBase({ dia, fonte }: { dia?: string; fonte: FonteProntidao }) {
  const d = dia || hoje();
  const c = fonte;
  const toast = useToast();
  const dlg = useDialogo();
  const ant = rdDia(c, d, c.app) || {};
  const [v, setV] = useState<Partial<Record<Escala, number>>>(() => Object.fromEntries((['sq', 'ac', 'es', 'rm', 'di'] as Escala[]).filter((k) => ant[k] != null).map((k) => [k, +(ant[k] as number)])));
  const [sh, setSh] = useState(ant.sh != null ? String(ant.sh) : '');
  const [dor, setDor] = useState<string | undefined>(typeof ant.dor === 'string' ? ant.dor : undefined);
  const [obs, setObs] = useState(typeof ant.obs === 'string' ? ant.obs : '');
  const [auto, setAuto] = useState(rdAutoOn());
  const [erro, setErro] = useState('');
  const set = (k: Escala) => (x: number) => setV((o) => ({ ...o, [k]: x }));

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const o: RespostaProntidao = { data: d, v: 1 };
    for (const k of ['sq', 'ac', 'es', 'rm', 'di'] as Escala[]) if (v[k]) o[k] = v[k];
    if (dor) o.dor = dor;
    const h = num(sh);
    if (h != null) {
      if (h < 0 || h > 16) return setErro('Informe as horas de sono entre 0 e 16.');
      o.sh = Math.round(h * 4) / 4;
    }
    const ob = obs.trim().slice(0, 300);
    if (ob) o.obs = ob;
    if (rdScore(o)!.score == null) return setErro('Responda pelo menos 5 das 7 perguntas para calcular a prontidão.');
    const id = rdId(c, d, c.app);
    const anterior = c.pront[id];
    o.app = c.app;
    o.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    o.atualizado = new Date().toISOString();
    o.criado = (anterior && (anterior.criado as string)) || o.atualizado;
    c.mudar({ ...c.pront, [id]: o });
    dlg.fechar();
    try {
      await c.gravar(id, o);
      toast(anterior ? 'Respostas atualizadas.' : 'Prontidão registrada.');
    } catch {
      toast('Salvo neste aparelho. Será enviado quando a internet voltar.', true);
    }
  }

  return (
    <>
      <h3 id="dlgTit">Como você está hoje?</h3>
      <p className="note">{`É uma autoavaliação rápida (cerca de 1 minuto), não um diagnóstico. ${integ(c, 'prontidao') ? 'A resposta vale para o MeuPrato e o MeuTreino.' : 'A resposta fica só neste app.'}`}</p>
      <form id="fRd" data-d={d} noValidate onSubmit={salvar}>
        <Escala5 k="sq" valor={v.sq} onChange={set('sq')} />
        <label className="f">Quantas horas você dormiu?<input type="text" inputMode="decimal" id="rd_sh" value={sh} placeholder="Ex.: 7,5" onChange={(e) => setSh(e.target.value)} /></label>
        <Escala5 k="ac" valor={v.ac} onChange={set('ac')} />
        <Escala5 k="es" valor={v.es} onChange={set('es')} />
        <Escala5 k="rm" valor={v.rm} onChange={set('rm')} />
        <fieldset className="rdq">
          <legend>Dores ou cansaço acima do normal?</legend>
          <div className="rdesc rd4" role="radiogroup">
            {RD_DOR.map(([val, t]) => (
              <label key={val}><input type="radio" name="rd_dor" value={val} checked={dor === val} onChange={() => setDor(val)} /><span><b>{t}</b></span></label>
            ))}
          </div>
        </fieldset>
        <Escala5 k="di" valor={v.di} onChange={set('di')} />
        <label className="f">Observações (opcional)<textarea id="rd_obs" maxLength={300} rows={2} value={obs} onChange={(e) => setObs(e.target.value)} /></label>
        <label className="rd-auto">
          <input type="checkbox" id="rdAuto" checked={auto} onChange={(e) => { setAuto(e.target.checked); salvarRdAuto(e.target.checked); toast(e.target.checked ? 'A pergunta vai abrir sozinha uma vez por dia.' : 'A pergunta não abre mais sozinha. Responda quando quiser, tocando em Como está hoje?'); }} />
          <span>Abrir esta pergunta sozinha uma vez por dia</span>
        </label>
        <span className="err" id="rdErr" role="alert">{erro}</span>
        <div className="dlgbtns">
          <button type="button" className="btn sec" onClick={() => dlg.fechar()}>Cancelar</button>
          <button className="btn" type="submit">Salvar</button>
        </div>
      </form>
    </>
  );
}
