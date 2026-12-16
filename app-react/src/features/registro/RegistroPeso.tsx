import { useState, type FormEvent } from 'react';
import { useSessao } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { hoje, num } from '../../shared/lib/format';
import { paraKg } from '../../shared/lib/unidades';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { registrarEvento } from '../../services/uso';
import type { Registro } from '../../domain/metas/tipos';

/** "Registrar medidas": peso e cintura do dia (users/{uid}/registros/{data}). */
export function RegistroPeso() {
  const s = useSessao();
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  const [data, setData] = useState(hoje());
  const [peso, setPeso] = useState('');
  const [cint, setCint] = useState('');
  const [nota, setNota] = useState('');
  const [erro, setErro] = useState('');
  const u = c.unid;

  async function salvar(e: FormEvent) {
    e.preventDefault();
    void registrarEvento('peso');
    const d = data;
    const pk = paraKg(num(peso), u);
    const p = pk == null ? null : Math.round(pk * 10) / 10;
    const cc = num(cint);
    const nt = nota.trim();
    const old: Partial<Registro> = c.reg[d] || {};
    let msg = '';
    if (!d) msg = 'Escolha a data.';
    else if (p == null && cc == null) msg = 'Informe o peso, a cintura ou os dois.';
    else if (p != null && (p < 30 || p > 300)) msg = u === 'lb' ? 'Peso entre 66 e 661 lb.' : 'Peso entre 30 e 300 kg.';
    else if (cc != null && (cc < 40 || cc > 200)) msg = 'Cintura entre 40 e 200 cm.';
    else if (p == null && typeof old.peso !== 'number') msg = 'Para um dia novo, informe o peso.';
    if (msg) return setErro(msg);
    const r: Registro = { data: d, peso: p ?? (old.peso as number) };
    if (cc != null) r.cint = cc;
    else if (typeof old.cint === 'number') r.cint = old.cint;
    if (nt) r.nota = nt;
    else if (old.nota) r.nota = old.nota;
    s.mudar({ reg: { ...c.reg, [d]: r } });
    dlg.fechar();
    const ok = s.repo ? await s.repo.salvarRegistro(d, r) : false;
    toast(ok ? 'Registro salvo.' : 'Não consegui salvar. Tente de novo.', !ok);
  }

  return (
    <>
      <h3 id="dlgTit">Registrar medidas</h3>
      <p className="note">Pese-se ao acordar, depois de ir ao banheiro.</p>
      <form id="fReg" noValidate onSubmit={salvar}>
        <label className="f">Data<input type="date" id="rData" value={data} max={hoje()} required onChange={(e) => setData(e.target.value)} /></label>
        <div className="grid2f">
          <label className="f">{`Peso (${u})`}<input type="text" id="rPeso" inputMode="decimal" data-autofocus="" value={peso} onChange={(e) => setPeso(e.target.value)} /></label>
          <label className="f">Cintura (cm) <span className="help">opcional</span><input type="text" id="rCint" min="40" max="200" inputMode="decimal" value={cint} onChange={(e) => setCint(e.target.value)} /></label>
        </div>
        <label className="f">Observação <span className="help">opcional</span><input type="text" id="rNota" maxLength={140} placeholder="Ex.: dormi mal, treino puxado" value={nota} onChange={(e) => setNota(e.target.value)} /></label>
        <span className="err" id="rErr">{erro}</span>
        <div className="dlgbtns">
          <button type="button" className="btn sec" onClick={() => dlg.fechar()}>Cancelar</button>
          <button className="btn" type="submit">Salvar registro</button>
        </div>
      </form>
    </>
  );
}
