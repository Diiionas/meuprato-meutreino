import { useRef, useState, type FormEvent } from 'react';
import { useSessao } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { AV_ETAPAS, avValida, indic, MED, POSES, type AvaliacaoFisica, type Pose } from '../../domain/avaliacao/avaliacao';
import { GUIA } from '../../domain/avaliacao/guias';
import { MET_PRECISO } from '../../domain/metas/calculo';
import type { Registro } from '../../domain/metas/tipos';
import { registrarEvento } from '../../services/uso';
import { br, hoje, nf, num } from '../../shared/lib/format';
import { dcv, pesoIn } from '../../shared/lib/unidades';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { comHist, usePlano } from '../plano/usePlano';
import { comprimir, Foto, fotoCache } from './fotos';
import { GuiaMedida } from './Guias';

function CampoMed({ k, x, dica, u }: { k: string; x: Record<string, unknown> | null; dica?: string; u: 'kg' | 'lb' }) {
  const g = GUIA[k];
  const v = x && x[k] != null ? (k === 'peso' ? pesoIn(x[k], u) : String(x[k])) : '';
  const mx = k === 'peso' ? 300 : k === 'altura' ? 230 : k === 'gordura' ? 70 : 250;
  return (
    <div className="mcampo">
      <label className="f">
        {`${g ? g.t : MED.find((m) => m[0] === k)![1]} (${k === 'peso' ? u : k === 'gordura' ? '%' : 'cm'})`}
        {dica ? <span className="help">{dica}</span> : null}
        <input type="text" id={`av_${k}`} defaultValue={v} min="0" max={mx} inputMode="decimal" />
      </label>
      {g ? <GuiaMedida k={k} /> : null}
    </div>
  );
}

type Previa = { estado: 'prep' | 'ok' | 'erro'; url?: string };

/** "Nova avaliação" / "Editar avaliação" em 4 etapas (peso e altura, medidas, extras, fotos). */
export function FormAvaliacao({ id }: { id: string | null }) {
  const s = useSessao();
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  const pl = usePlano();
  const u = c.unid;
  const x = id ? (c.avals.find((a) => a.id === id) as AvaliacaoFisica | undefined) ?? null : null;
  const f = c.cad.sexo === 'Feminino';
  const alt = x && x.altura != null ? x.altura : c.cad.altura;
  const [etapa, setEtapa] = useState(0);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [previas, setPrevias] = useState<Partial<Record<Pose, Previa>>>({});
  const novas = useRef<Partial<Record<Pose, string>>>({});
  const form = useRef<HTMLFormElement>(null);

  const val = (k: string) => form.current?.querySelector<HTMLInputElement | HTMLSelectElement>('#' + k)?.value;
  const valores = () => Object.fromEntries([...MED.map((m) => m[0]), 'altura'].map((k) => [k, val('av_' + k)]));
  const irPara = (n: number) => { setEtapa(n); setErro(''); const b = document.getElementById('dlgBody'); if (b) b.scrollTop = 0; };
  const valida = (n: number) => avValida(n, valores(), val('avData') || '', u === 'lb');

  async function foto(pose: Pose, label: string, fl: File | undefined) {
    if (!fl) return;
    if (!/^image\//.test(fl.type)) { toast('Escolha um arquivo de imagem.', true); return; }
    setPrevias((p) => ({ ...p, [pose]: { estado: 'prep' } }));
    try {
      const url = await comprimir(fl);
      novas.current[pose] = url;
      setPrevias((p) => ({ ...p, [pose]: { estado: 'ok', url } }));
    } catch {
      toast('Não consegui ler essa imagem.', true);
      setPrevias((p) => ({ ...p, [pose]: { estado: 'erro' } }));
    }
    void label;
  }

  async function salvar(e?: FormEvent) {
    e?.preventDefault();
    const data = val('avData') || '';
    if (!data) { setErro('Escolha a data.'); return; }
    const d0 = s.dadosAtuais();
    const nid = id || 'a' + Date.now();
    const old = d0.avals.find((a) => a.id === nid) as AvaliacaoFisica | undefined;
    const o: AvaliacaoFisica = { id: nid, data, metodo: val('avMetodo') || '', obs: (val('avObs') || '').trim(), fotos: { ...(old?.fotos || {}) } };
    for (let n = 0; n < 3; n++) { const er = valida(n); if (er) { irPara(n); setErro(er); return; } }
    for (const [k] of MED) {
      const t = val('av_' + k);
      const v = t != null ? num(t) : null;
      if (v != null) o[k] = k === 'peso' && u === 'lb' ? Math.round(dcv(v, u)! * 10) / 10 : v;
    }
    const lado = val('av_lado');
    if (lado != null) o.ladoMed = lado;
    const cad = { ...d0.cad };
    let hist = d0.hist;
    const altN = num(val('av_altura'));
    if (altN != null) {
      o.altura = altN;
      if (String(altN) !== String(cad.altura)) { cad.altura = String(altN); hist = comHist(hist, 'Altura atualizada: ' + nf(altN) + ' cm'); }
    }
    setSalvando(true);
    const b = s.banco!;
    const uid = s.estado.usuario!.uid;
    try {
      const fotos = Object.entries(novas.current) as [Pose, string][];
      for (const [pose, url] of fotos) {
        const fid = await b.adicionar(`users/${uid}/fotos`, { img: url, aval: nid, pose, criado: new Date().toISOString() });
        fotoCache[fid] = url;
        if (o.fotos![pose]) await b.apagar(`users/${uid}/fotos/${o.fotos![pose]}`);
        o.fotos![pose] = fid;
      }
      const { id: _i, ...doc } = o;
      void _i;
      await b.gravar(`users/${uid}/avaliacoes/${nid}`, doc);
      void registrarEvento('avaliacao');
      if (typeof o.peso === 'number' && !s.dadosAtuais().reg[data]) {
        const r: Registro = { data, peso: o.peso };
        if (typeof o.cintura === 'number') r.cint = o.cintura;
        s.mudar({ reg: { ...s.dadosAtuais().reg, [data]: r } });
        if (s.repo) void s.repo.salvarRegistro(data, r);
      }
      const isMais = !s.dadosAtuais().avals.some((a) => a.id !== nid && a.data > data);
      if (isMais && o.gordura != null && o.metodo && o.metodo !== 'Fita métrica') { cad.gordura = String(o.gordura); cad.metodo = o.metodo; }
      else if (isMais) {
        const gN = indic(o, cad).gNavy;
        if (gN != null && !MET_PRECISO.includes(cad.metodo || '')) { cad.gordura = String(Math.round(gN * 10) / 10); cad.metodo = 'Fita métrica'; hist = comHist(hist, '% de gordura estimado pela fita: ' + nf(gN) + '%'); }
      }
      const nf0 = fotos.length;
      hist = comHist(hist, `${old ? 'Avaliação editada' : 'Nova avaliação'}: ${br(data)}${nf0 ? ` (${nf0} foto${nf0 > 1 ? 's' : ''})` : ''}`);
      s.mudar({ cad, hist });
      void pl.salvarPerfil({ cad, hist });
      novas.current = {};
      dlg.fechar();
      toast('Avaliação salva.');
    } catch {
      setSalvando(false);
      setErro('Não consegui salvar. Verifique a internet e tente de novo.');
    }
  }

  const prox = () => { const er = valida(etapa); if (er) { setErro(er); return; } irPara(etapa + 1); };
  const volta = () => { if (etapa) irPara(etapa - 1); else dlg.fechar(); };

  const et = [
    <>
      <p className="note">Comece pelo básico. Toque em "Como medir" para ver o passo a passo de cada medida.</p>
      <div className="grid2f"><label className="f wide">Data<input type="date" id="avData" defaultValue={x ? x.data : hoje()} max={hoje()} required /></label></div>
      <CampoMed k="peso" x={x} u={u} />
      <CampoMed k="altura" x={{ altura: alt }} u={u} dica="Em adultos, só muda se a primeira medida estiver errada." />
    </>,
    <>
      <p className="note">Estas medidas calculam seus indicadores de saúde e o % de gordura estimado. Use uma fita métrica de costura.</p>
      <CampoMed k="cintura" x={x} u={u} />
      {f ? null : <CampoMed k="abdomen" x={x} u={u} dica="Usada na estimativa de gordura para homens." />}
      <CampoMed k="quadril" x={x} u={u} />
      <CampoMed k="pescoco" x={x} u={u} />
    </>,
    <>
      <p className="note">Opcional: acompanham o ganho de massa muscular. Pule se não quiser.</p>
      <label className="f">Braço e coxa: qual lado você costuma medir?<select id="av_lado" defaultValue={(x && x.ladoMed) === 'esq' ? 'esq' : 'dir'}><option value="dir">Direito</option><option value="esq">Esquerdo</option></select></label>
      <CampoMed k="braco" x={x} u={u} />
      <CampoMed k="braco_o" x={x} u={u} dica="Opcional: medir o outro lado mostra se há diferença entre eles." />
      <CampoMed k="coxa" x={x} u={u} />
      <CampoMed k="coxa_o" x={x} u={u} dica="Opcional: medir o outro lado mostra se há diferença entre eles." />
      {f ? <CampoMed k="abdomen" x={x} u={u} /> : null}
      <div className="grid2f">
        <label className="f">% de gordura<span className="help">Só se mediu com aparelho ou profissional</span><input type="text" id="av_gordura" defaultValue={x && x.gordura != null ? String(x.gordura) : ''} min="0" max="70" inputMode="decimal" /></label>
        <label className="f">Método<span className="help">Como o % de gordura foi medido</span><select id="avMetodo" defaultValue={x?.metodo && ['', 'Bioimpedância', 'Dobras cutâneas', 'DEXA', 'Fita métrica'].includes(x.metodo) ? x.metodo : ''}>{['', 'Bioimpedância', 'Dobras cutâneas', 'DEXA', 'Fita métrica'].map((o) => <option key={o} value={o}>{o || 'Não medi'}</option>)}</select></label>
      </div>
    </>,
    <>
      <p className="note">Fotos mostram mudanças que a balança não mostra. Mesmo lugar, mesma luz e mesma roupa a cada avaliação.</p>
      <div className="upl">
        {POSES.map(([k, n]) => {
          const pv = previas[k];
          return (
            <label key={k}>
              {pv ? (
                <div className="ph" id={`pv_${k}`}>{pv.estado === 'prep' ? <span>Preparando…</span> : pv.estado === 'erro' ? 'Erro' : <><img src={pv.url} alt="Prévia" /><span className="lb">{n}</span></>}</div>
              ) : <Foto id={x?.fotos?.[k]} label={n} pvId={`pv_${k}`} />}
              <input type="file" accept="image/*" data-pose={k} aria-label={`Foto de ${n}`} onChange={(e) => void foto(k, n, e.target.files?.[0])} />
              <span className="note av-escolher">{`Escolher ${n.toLowerCase()}`}</span>
            </label>
          );
        })}
      </div>
      <label className="f wide av-obs">Observações<input type="text" id="avObs" maxLength={200} defaultValue={x?.obs || ''} placeholder="Ex.: medido pela manhã, em jejum" /></label>
    </>,
  ];

  return (
    <>
      <h3 id="dlgTit">{x ? 'Editar avaliação' : 'Nova avaliação'}</h3>
      <div className="prog avprog">{AV_ETAPAS.map((e, i) => <div key={e} className={i <= etapa ? 'on' : ''} data-pi={i}><div className="bar" /><span>{e}</span></div>)}</div>
      <form id="fAval" ref={form} data-id={x ? x.id : ''} noValidate onSubmit={(e) => void salvar(e)}>
        {et.map((h, i) => <fieldset key={i} className="avstep" data-s={i} hidden={i !== etapa}><legend className="sr">{AV_ETAPAS[i]}</legend>{h}</fieldset>)}
        <span className="err" id="avErr">{erro}</span>
        <div className="dlgbtns">
          <button type="button" className="btn sec" id="avVolta" onClick={volta}>{etapa ? 'Voltar' : 'Cancelar'}</button>
          <button type="button" className="btn sec" id="avAgora" hidden={etapa === 0 || etapa === 3} onClick={() => void salvar()}>Salvar agora</button>
          <button type="button" className="btn" id="avProx" hidden={etapa === 3} onClick={prox}>Próximo</button>
          <button className="btn" type="submit" id="avBtn" hidden={etapa !== 3} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar avaliação'}</button>
        </div>
      </form>
    </>
  );
}
