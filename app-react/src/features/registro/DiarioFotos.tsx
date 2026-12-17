import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useSessao } from '../../app/sessao';
import { useDialogo } from '../../shared/ui/Dialogo';
import { Icone } from '../../shared/ui/Icone';
import { apagarFoto, guardarFoto, lerFotos, MAX_FOTOS, prepararFoto, type FotoDiario } from './fotosLocais';
import './diario-fotos.css';

export function DiarioFotos({ uid }: { uid: string }) {
  const { estado } = useSessao();
  const dlg = useDialogo();
  const camera = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const [fotos, setFotos] = useState<FotoDiario[]>([]);
  const [imagem, setImagem] = useState('');
  const [nota, setNota] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const ativo = estado.usuario?.uid === uid && estado.modo === 'app';

  useEffect(() => {
    if (!ativo) return;
    try { setFotos(lerFotos(uid)); }
    catch { setErro('Nao foi poss�vel abrir o di�rio neste dispositivo.'); }
  }, [uid, ativo]);

  async function selecionar(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo || ocupado) return;
    setErro(''); setAviso(''); setImagem(''); setOcupado(true);
    try { setImagem(await prepararFoto(arquivo)); }
    catch { setErro('Nao foi poss�vel abrir a foto. Escolha uma imagem JPG, PNG ou WEBP menor.'); }
    finally { setOcupado(false); }
  }

  function salvar() {
    if (!imagem || ocupado || !ativo) return;
    setErro(''); setAviso('');
    try {
      const nova: FotoDiario = { id: crypto.randomUUID(), criada: new Date().toISOString(), imagem, nota };
      setFotos(guardarFoto(uid, nova));
      setImagem(''); setNota(''); setAviso('Foto salva neste dispositivo.');
    } catch { setErro('Nao foi poss�vel salvar. Verifique o espa�o dispon�vel ou remova uma foto antiga.'); }
  }

  function remover(id: string) {
    setErro(''); setAviso('');
    try { setFotos(apagarFoto(uid, id)); setAviso('Foto removida.'); }
    catch { setErro('Nao foi poss�vel remover a foto.'); }
  }

  if (!ativo) return null;
  return (
    <section className="diario-fotos">
      <h3 id="dlgTit">Di�rio fotogr�fico</h3>
      <p className="note">As fotos ficam somente neste navegador. Nao sao enviadas � internet e podem ser perdidas ao limpar os dados do site.</p>
      <input ref={camera} hidden type="file" accept="image/*" capture="environment" onChange={selecionar} />
      <input ref={galeria} hidden type="file" accept="image/*" onChange={selecionar} />
      <div className="diario-fotos-acoes">
        <button className="btn" type="button" data-autofocus="" disabled={ocupado || fotos.length >= MAX_FOTOS} onClick={() => camera.current?.click()}><Icone nome="camera" /> Fotografar refei�ao</button>
        <button className="btn sec" type="button" disabled={ocupado || fotos.length >= MAX_FOTOS} onClick={() => galeria.current?.click()}>Escolher da galeria</button>
      </div>
      {ocupado && <p role="status">Preparando foto...</p>}
      {fotos.length >= MAX_FOTOS && <p className="note">Limite de fotos deste di�rio atingido. Remova uma foto para adicionar outra.</p>}
      {imagem && <div className="diario-fotos-previa">
        <img src={imagem} alt="Pr�via da fotografia escolhida" />
        <label className="f">Observa�ao (opcional)<input value={nota} maxLength={200} onChange={e => setNota(e.target.value)} /></label>
        <div className="dlgbtns">
          <button className="btn sec" type="button" onClick={() => { setImagem(''); setNota(''); }}>Descartar</button>
          <button className="btn" type="button" onClick={salvar}>Salvar foto</button>
        </div>
      </div>}
      {erro && <p role="alert" className="err">{erro}</p>}
      {aviso && <p role="status">{aviso}</p>}
      {fotos.length > 0 && <div className="diario-fotos-historico">
        <h4>Minhas fotos</h4>
        <ul>{fotos.map(f => <li key={f.id}>
          <img loading="lazy" src={f.imagem} alt="Fotografia salva" />
          <div>
            <time dateTime={f.criada}>{new Date(f.criada).toLocaleString()}</time>
            {f.nota && <p>{f.nota}</p>}
            <button type="button" className="btn ghost sm" onClick={() => remover(f.id)}>Remover foto</button>
          </div>
        </li>)}</ul>
      </div>}
      <button className="btn sec" type="button" onClick={dlg.fechar}>Fechar</button>
    </section>
  );
}
