import { useRef, useState, type FormEvent } from 'react';
import { useSessao } from '../../app/sessao';
import { mudarTela } from '../../app/estadoTela';
import { useContexto } from '../../app/useContexto';
import { CATALOGO_BASE, catalogoComProdutos } from '../../domain/alimentos/catalogo';
import { criarRestricoes } from '../../domain/alimentos/restricoes';
import { essOk, QS, type Cadastro, type CampoCadastro } from '../../domain/cadastro/questoes';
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

/** Assistente do cadastro em 3 etapas (S.wiz no original). */
export function AssistenteCadastro({ s: etapa }: { s: number }) {
  const sess = useSessao();
  const c = useContexto();
  const toast = useToast();
  const pl = usePlano();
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

  /** Lê a etapa da tela para o cadastro (coletaEtapa no original); registra o que mudou. */
  function coletaEtapa() {
    const d = sess.dadosAtuais();
    const cad = { ...d.cad };
    const mud: string[] = [];
    for (const [k, l, t] of Q.f) {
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
      const old = String(d.cad[k] ?? '');
      if (v !== old) { if (old !== '') mud.push(`${l}: ${old} → ${v || '—'}`); cad[k] = v; }
    }
    const hist = mud.length ? comHist(d.hist, 'Perfil: ' + mud.join('; ')) : d.hist;
    sess.mudar({ cad, hist });
    return { cad, hist };
  }

  const topo = () => window.scrollTo(0, 0);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!validaEtapa()) { toast('Confira os campos destacados.', true); return; }
    const { cad, hist } = coletaEtapa();
    if (etapa < 2) { mudarTela({ wiz: etapa + 1 }); setErros(null); topo(); void pl.salvarPerfil({ cad, hist }); return; }
    mudarTela({ wiz: null });
    let ok = await pl.salvarPerfil({ cad, hist });
    const d = sess.dadosAtuais();
    if (essOk(d.cad) && !d.plano) {
      const m = metas(d);
      if (m && !bloqueioPlano(d.cad) && !(situacaoPeso(m, d.cad) || { bloq: null }).bloq) {
        const F = catalogoComProdutos(CATALOGO_BASE, undefined);
        const plano = gerarPlano({ F, R: criarRestricoes(d.cad, F), cad: d.cad, metas: m, planoAtual: null });
        const h2 = comHist(d.hist, 'Perfil concluído e primeiro plano gerado');
        sess.mudar({ plano, hist: h2 });
        ok = (sess.repo ? await sess.repo.salvarPlano(limpa(plano) as Record<string, unknown>) : false) && ok;
        await pl.salvarPerfil({ hist: h2 });
        toast('Perfil concluído! Seu plano está pronto.');
        location.hash = '#dieta';
        return;
      }
    }
    toast(ok ? 'Perfil salvo.' : 'Não consegui salvar.', !ok);
  }

  return (
    <>
      <Cabecalho id="perfil" titulo="Seu perfil" sub={`Etapa ${etapa + 1} de 3 · ${Q.t}`} />
      <div className="card wiz">
        <div className="prog" aria-hidden="true">{QS.map((q, i) => <div key={i} className={i <= etapa ? 'on' : ''}><div className="bar" /><span>{`${i + 1}. ${q.t}`}</span></div>)}</div>
        <form id="fWiz" ref={form} noValidate onSubmit={(e) => void enviar(e)} key={etapa}>
          <p className="note mt-n0">Campos com <span className="pf-ast">*</span> são necessários para os cálculos. Os outros ajudam a personalizar o plano.</p>
          <div className="grid2f">{Q.f.map((f) => <Campo key={f[0]} f={f} cad={c.cad} u={u} erros={erros} />)}</div>
          <div className="wizbtns">
            <div>{etapa > 0 ? <button type="button" className="btn sec" onClick={() => { const r = coletaEtapa(); mudarTela({ wiz: etapa - 1 }); setErros(null); topo(); void pl.salvarPerfil(r); }}>Voltar</button> : null}</div>
            <div className="pf-wbtns">
              <button type="button" className="btn ghost" onClick={async () => { const r = coletaEtapa(); mudarTela({ wiz: null }); const ok = await pl.salvarPerfil(r); toast(ok ? 'Perfil salvo.' : 'Não consegui salvar.', !ok); }}>Salvar e sair</button>
              <button type="submit" className="btn">{etapa < 2 ? 'Continuar' : 'Concluir perfil'}</button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
