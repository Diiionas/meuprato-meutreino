import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DiarioFotos } from './DiarioFotos';
import '../src/styles/tokens/identidade.css';
import '../src/styles/components/botoes.css';
import '../src/styles/components/formularios.css';
import '../src/styles/components/toast-dialogo.css';
import './preview.css';

function Preview() {
  const [aberto, abrir] = useState(false);
  useEffect(() => {
    const fechar = () => abrir(false);
    window.addEventListener('diario-fechar', fechar);
    return () => window.removeEventListener('diario-fechar', fechar);
  }, []);
  return <main className="preview">
    <header><b>MeuPrato</b><small>Teste do diário fotográfico</small></header>
    <section className="preview-card">
      {aberto ? <DiarioFotos uid="teste-diario" /> : <>
        <h1>Teste a câmera</h1>
        <p>Fotografe um prato ou escolha uma imagem da galeria, salve e confira o histórico. Use uma foto de teste.</p>
        <button className="btn" type="button" onClick={() => abrir(true)}>Abrir diário fotográfico</button>
      </>}
    </section>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Preview />);
