import { useRef, useState, type FormEvent } from 'react';
import { useSessao } from '../../app/sessao';
import { mudarTela } from '../../app/estadoTela';
import { useContexto } from '../../app/useContexto';
import { CATALOGO_BASE, catalogoComProdutos } from '../../domain/alimentos/catalogo';
import { criarRestricoes } from '../../domain/alimentos/restricoes';
import { essOk, LABEL, QS, type Cadastro, type CampoCadastro } from '../../domain/cadastro/questoes';
import { metas } from '../../domain/metas/calculo';
import { bloqueioPlano, situacaoPeso } from '../../domain/metas/situacao';
import { gerarPlano } from '../../domain/plano/gerar';
import { limpa } from '../../services/dados/banco';
import { num } from '../../shared/lib/format';
import { dcv, pesoIn, type UnidadePeso } from '../../shared/lib/unidades';
import { useToast } from '../../shared/ui/Toasts';
import { comHist, usePlano } from '../plano/usePlano';
import { Cabecalho } from '../progresso/Cabecalho';

type Erros = Record<string, string> | null;

/** Um campo do cadastro (campo() no original). */
function Campo({ f, cad, u, erros }: { f: CampoCadastro; cad: Cadastro; u: UnidadePeso; erros: Erros }) {
  let [k, l, t, req, ex, lim] = f;
  const help = f[7];
  if (k === 'peso' && u === 'lb') { l = l.replace('(kg)', '(lb)'); lim = [66, 661]; ex = 'Ex.: 187'; }
  const v = k === 'peso' ? pesoIn(cad[k], u) : (cad[k] ?? '');
  const lab = req ? <>{`${l} `}<span className="req" aria-hidden="true">*</span></> : <>{l}</>;
  const hp = help ? <span className="help" id={`h_${k}`}>{help}</span> : null;
  const er = erros ? erros[k] ?? '' : '';
  const aria = {
    required: req ? true : undefined, 'aria-required': req ? true : undefined,
    'aria-describedby': help ? `h_${k} e_${k}` : `e_${k}`,
    'aria-invalid': erros && t !== 'chk' ? (er ? 'true' as const : 'false' as const) : undefined,
  };
  if (t === 'chk') {
    const sel = String(v).split('; ');
    return (
      <fieldset className="f wide chkset" id={`q_${k}`} aria-describedby={help ? `h_${k}` : undefined}>
        <legend>{lab}</legend>
        <div className="chks">{(ex as readonly string[]).map((o) => <label key={o} className="chk"><input type="checkbox" name={`q_${k}`} value={o} defaultChecked={sel.includes(o)} /><span>{o}</span></label>)}</div>
        {hp}<span className="err" id={`e_${k}`} />
      </fieldset>
    );
  }
  let inp;
  if (t === 'sel') {
    const ops = ex as readonly string[];
    inp = <select id={`q_${k}`} defaultValue={ops.includes(String(v)) ? String(v) : ops[0]} {...aria}>{ops.map((o) => <option key={o} value={o}>{o || 'Selecione'}</option>)}</select>;
  } else if (t === 'area') inp = <textarea id={`q_${k}`} maxLength={400} placeholder={ex as string} defaultValue={v} {...aria} />;
  else if (t === 'num') inp = <input type="text" id={`q_${k}`} defaultValue={v} min={(lim as [number, number])[0]} max={(lim as [number, number])[1]} placeholder={ex as string} inputMode="decimal" {...aria} />;
  else if (t === 'time') inp = <input type="time" id={`q_${k}`} defaultValue={v} {...aria} />;
  else inp = <input type="text" id={`q_${k}`} defaultValue={v} maxLength={200} placeholder={ex as string} {...aria} />;
  return <label className={`f${t === 'area' ? ' wide' : ''}`} htmlFor={`q_${k}`}>{lab}{inp}{hp}<span className="err" id={`e_${k}`}>{er}</span></label>;
}

/** Gravar o cadastro (com o que mudou no histórico) e, com o essencial preenchido, montar o primeiro plano. */
export function useGuardarCadastro() {
  const sess = useSessao();
  const toast = useToast();
  const pl = usePlano();
  function guardar(novo: Cadastro): Promise<boolean> {
    const d = sess.dadosAtuais();
    const mud = Object.keys(novo).filter((k) => String(d.cad[k] ?? '') !== String(novo[k] ?? '') && String(d.cad[k] ?? '') !== '').map((k) => `${LABEL[k] ?? k}: ${d.cad[k]} → ${novo[k] || '—'}`);
    const cad = { ...d.cad, ...novo };
    const hist = mud.length ? comHist(d.hist, 'Perfil: ' + mud.join('; ')) : d.hist;
    sess.mudar({ cad, hist });
    return pl.salvarPerfil({ cad, hist });
  }
  /** verdadeiro quando o plano foi montado agora */
  async function concluir(): Promise<boolean> {
    const d = sess.dadosAtuais();
    if (!essOk(d.cad) || d.plano) return false;
    const m = metas(d);
    if (!m || bloqueioPlano(d.cad) || (situacaoPeso(m, d.cad) || { bloq: null }).bloq) return false;
    const F = catalogoComProdutos(CATALOGO_BASE, undefined);
    const plano = gerarPlano({ F, R: criarRestricoes(d.cad, F), cad: d.cad, metas: m, planoAtual: null });
    const hist = comHist(d.hist, 'Perfil concluído e primeiro plano gerado');
    sess.mudar({ plano, hist });
    const ok = sess.repo ? await sess.repo.salvarPlano(limpa(plano) as Record<string, unknown>) : false;
    await pl.salvarPerfil({ hist });
    toast(ok ? 'Seu plano está pronto.' : 'Plano gerado, mas não consegui salvar.', !ok);
    return true;
  }
  return { guardar, concluir };
}

/** Edição de uma parte do cadastro completo, com os campos opcionais (cartões do Perfil). */
export function EditarCadastro({ s: etapa }: { s: number }) {
  const c = useContexto();
  const sess = useSessao();
  const toast = useToast();
  const { guardar, concluir } = useGuardarCadastro();
  const u = c.unid;
  const Q = QS[etapa]!;
  const form = useRef<HTMLFormElement>(null);
  const [erros, setErros] = useState<Erros>(null);

  const el = (k: string) => form.current?.querySelector<HTMLInputElement>('#q_' + k) ?? null;

  function validaEtapa(): boolean {
    const o: Record<string, string> = {};
    let ok = true, first: HTMLElement | null = null;
    for (let [k, , t, req, , lim] of Q.f) {
      if (k === 'peso' && u === 'lb') lim = [66, 661];
      const e = el(k);
      if (!e || t === 'chk') continue;
      let msg = '';
      const v = e.value.trim();
      if (req && !v) msg = 'Preencha este campo.';
      else if (t === 'num' && v) {
        const x = num(v);
        const L = lim as [number, number];
        if (x == null) msg = 'Digite um número.';
        else if (x < L[0] || x > L[1]) msg = `Use um valor entre ${L[0]} e ${L[1]}.`;
      }
      o[k] = msg;
      if (msg) { ok = false; first = first || e; }
    }
    setErros(o);
    if (first) first.focus();
    return ok;
  }

  /** Lê os campos da tela. */
  function ler(): Cadastro {
    const d = sess.dadosAtuais(), o: Cadastro = {};
    for (const [k, , t] of Q.f) {
      const e = form.current?.querySelector<HTMLElement>('#q_' + k);
      if (!e) continue;
      let v = t === 'chk' ? [...e.querySelectorAll<HTMLInputElement>('input:checked')].map((x) => x.value).join('; ') : (e as HTMLInputElement).value.trim();
      if (t === 'num' && v !== '') {
        let x = num(v);
        if (k === 'peso' && x != null && u === 'lb') {
          if (v === pesoIn(d.cad[k], u)) x = num(d.cad[k]);
          else x = Math.round(dcv(x, u)! * 10) / 10;
        }
        v = x == null ? '' : String(x);
      }
      o[k] = v;
    }
    return o;
  }
  const sair = () => { mudarTela({ wiz: null }); window.scrollTo(0, 0); };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!validaEtapa()) { toast('Confira os campos destacados.', true); return; }
    const gravado = guardar(ler());
    sair();
    const ok = await gravado;
    if (await concluir()) { location.hash = '#dieta'; return; }
    toast(ok ? 'Perfil salvo.' : 'Não consegui salvar.', !ok);
  }

  return (
    <>
      <Cabecalho id="perfil" titulo={Q.t} />
      <div className="card wiz">
        <form id="fWiz" ref={form} noValidate onSubmit={(e) => void enviar(e)}>
          <p className="note mt-n0">Campos com <span className="pf-ast">*</span> são necessários para os cálculos. Os outros ajudam a personalizar o plano.</p>
          <div className="grid2f">{Q.f.map((f) => <Campo key={f[0]} f={f} cad={c.cad} u={u} erros={erros} />)}</div>
          <div className="wizbtns">
            <button type="button" className="btn sec" onClick={sair}>Cancelar</button>
            <button type="submit" className="btn">Salvar</button>
          </div>
        </form>
      </div>
    </>
  );
}
