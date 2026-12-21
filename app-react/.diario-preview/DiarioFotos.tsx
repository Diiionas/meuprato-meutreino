import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useSessao } from './ambiente';
import { useDialogo } from './ambiente';
import { Icone } from '../src/shared/ui/Icone';
import { apagarFoto, editarNotaFoto, guardarFoto, lerFotos, MAX_FOTOS, prepararFoto, type FotoDiario } from '../src/features/registro/fotosLocais';
import '../src/features/registro/diario-fotos.css';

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
  const [editando, setEditando] = useState('');
  const [notaEditada, setNotaEditada] = useState('');
  const [confirmarRemocao, setConfirmarRemocao] = useState('');
  const ativo = estado.usuario?.uid === uid && estado.modo === 'app';

  useEffect(() => {
    if (!ativo) return;
    try { setFotos(lerFotos(uid)); }
    catch { setErro('Não foi possível abrir o diário neste dispositivo.'); }
  }, [uid, ativo]);

  async function selecionar(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo || ocupado) return;
    setErro(''); setAviso(''); setImagem(''); setOcupado(true);
    try { setImagem(await prepararFoto(arquivo)); }
    catch { setErro('Não foi possível abrir a foto. Escolha uma imagem JPG, PNG ou WEBP menor.'); }
    finally { setOcupado(false); }
  }

  function salvar() {
    if (!imagem || ocupado || !ativo) return;
    setErro(''); setAviso('');
    try {
      const nova: FotoDiario = { id: crypto.randomUUID(), criada: new Date().toISOString(), imagem, nota };
      setFotos(guardarFoto(uid, nova));
      setImagem(''); setNota(''); setAviso('Foto salva neste dispositivo.');
    } catch { setErro('Não foi possível salvar. Verifique o espaço disponível ou remova uma foto antiga.'); }
  }

  function remover(id: string) {
    setErro(''); setAviso('');
    try { setFotos(apagarFoto(uid, id)); setAviso('Foto removida.'); setConfirmarRemocao(''); }
    catch { setErro('Não foi possível remover a foto.'); }
  }

  function salvarNota(id: string) {
    setErro(''); setAviso('');
    try {
      setFotos(editarNotaFoto(uid, id, notaEditada));
      setEditando(''); setNotaEditada(''); setAviso('Observação atualizada.');
    } catch { setErro('Não foi possível atualizar a observação.'); }
  }

  if (!ativo) return null;
  return (
    <section className="diario-fotos">
      <h3 id="dlgTit">Diário fotográfico</h3>
      <p className="note">As fotos ficam somente neste navegador. Não são enviadas à internet e podem ser perdidas ao limpar os dados do site.</p>
      <input ref={camera} hidden type="file" accept="image/*" capture="environment" onChange={selecionar} />
      <input ref={galeria} hidden type="file" accept="image/*" onChange={selecionar} />
      <div className="diario-fotos-acoes">
        <button className="btn" type="button" data-autofocus="" disabled={ocupado || fotos.length >= MAX_FOTOS} onClick={() => camera.current?.click()}><Icone nome="camera" /> Fotografar refeição</button>
        <button className="btn sec" type="button" disabled={ocupado || fotos.length >= MAX_FOTOS} onClick={() => galeria.current?.click()}>Escolher da galeria</button>
      </div>
      {ocupado && <p role="status">Preparando foto...</p>}
      {fotos.length >= MAX_FOTOS && <p className="note">Limite de fotos deste diário atingido. Remova uma foto para adicionar outra.</p>}
      {imagem && <div className="diario-fotos-previa">
        <img src={imagem} alt="Prévia da fotografia escolhida" />
        <label className="f">Observação (opcional)<input value={nota} maxLength={200} onChange={e => setNota(e.target.value)} /></label>
        <div className="dlgbtns">
          <button className="btn sec" type="button" onClick={() => { setImagem(''); setNota(''); }}>Descartar</button>
          <button className="btn" type="button" onClick={salvar}>Salvar foto</button>
        </div>
      </div>}
      {erro && <p role="alert" className="err">{erro}</p>}
      {aviso && <p role="status">{aviso}</p>}
      {fotos.length > 0 && <div className="diario-fotos-historico">
        <h4>Minhas fotos <small className="diario-fotos-contagem">{fotos.length}/{MAX_FOTOS}</small></h4>
        <ul>{fotos.map(f => <li key={f.id}>
          <img loading="lazy" src={f.imagem} alt="Fotografia salva" />
          <div>
            <time dateTime={f.criada}>{new Date(f.criada).toLocaleString()}</time>
            {editando === f.id ? (
              <div className="diario-fotos-editar">
                <label className="f">Editar observação<input value={notaEditada} maxLength={200} onChange={e => setNotaEditada(e.target.value)} /></label>
                <div className="diario-fotos-botoes">
                  <button className="btn sec sm" type="button" onClick={() => { setEditando(''); setNotaEditada(''); }}>Cancelar</button>
                  <button className="btn sm" type="button" onClick={() => salvarNota(f.id)}>Salvar observação</button>
                </div>
              </div>
            ) : <>
              {f.nota && <p>{f.nota}</p>}
              <div className="diario-fotos-botoes">
                <button type="button" className="btn ghost sm" onClick={() => { setEditando(f.id); setNotaEditada(f.nota); setConfirmarRemocao(''); }}>Editar observação</button>
                <a className="btn ghost sm" href={f.imagem} download={`meuprato-foto-${f.id}.jpg`}>Baixar foto</a>
                <button type="button" className="btn ghost sm" onClick={() => setConfirmarRemocao(f.id)}>Remover foto</button>
              </div>
              {confirmarRemocao === f.id && <div className="diario-fotos-confirmacao">
                <p>Remover esta foto deste dispositivo?</p>
                <div className="diario-fotos-botoes">
                  <button className="btn sec sm" type="button" onClick={() => setConfirmarRemocao('')}>Cancelar</button>
                  <button className="btn danger sm" type="button" onClick={() => remover(f.id)}>Confirmar remoção</button>
                </div>
              </div>}
            </>}
          </div>
        </li>)}</ul>
      </div>}
      <button className="btn sec" type="button" onClick={dlg.fechar}>Fechar</button>
    </section>
  );
}

