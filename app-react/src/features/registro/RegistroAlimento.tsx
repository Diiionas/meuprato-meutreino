import { useSessao } from '../../app/sessao';
import { CATALOGO_BASE, catalogoComProdutos } from '../../domain/alimentos/catalogo';
import { criarRestricoes } from '../../domain/alimentos/restricoes';
import { useDialogo } from '../../shared/ui/Dialogo';
import { hoje, n0 } from '../../shared/lib/format';
import { AdicionarAlimento } from '../dieta/AdicionarAlimento';
import { useAcoesDia } from '../dia/useAcoesDia';

export function BarraRegistroAlimento({ antesDeAbrir }: { antesDeAbrir?: () => void }) {
  const s = useSessao();
  const dlg = useDialogo();
  const { registrarAlimento } = useAcoesDia();

  function abrir(camera: boolean) {
    const { cad, plano } = s.dadosAtuais();
    const F = catalogoComProdutos(CATALOGO_BASE, plano?.prod);
    antesDeAbrir?.();
    dlg.abrir(
      <AdicionarAlimento F={F} R={criarRestricoes(cad, F)} nomeRef="" camera={camera} registro
        onAdicionar={(item) => {
          dlg.fechar();
          void registrarAlimento(item);
        }}
      />,
    );
    // com a câmera, o foco fica no botão: num campo, o teclado do celular cobriria a imagem
    if (!camera) dlg.aposAbrir(() => document.getElementById('aBusca')?.focus());
  }

  return (
    <div className="mx-busca">
      <button type="button" className="mx-busca-c" onClick={() => abrir(false)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <span>Buscar alimento</span>
      </button>
      <button type="button" className="mx-busca-cod" aria-label="Ler código de barras" onClick={() => abrir(true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6v12M7 6v12M11 6v12M14 6v12M18 6v12M20 6v12" /></svg>
      </button>
    </div>
  );
}

export function AlimentosRegistrados() {
  const s = useSessao();
  const { removerAlimento } = useAcoesDia();
  const itens = s.estado.dados.dias[hoje()]?.alimentos ?? [];
  if (!itens.length) return null;
  return (
    <section className="card registro-alimentos" aria-labelledby="alimentos-registrados">
      <h2 id="alimentos-registrados">Alimentos registrados hoje</h2>
      <ul>
        {itens.map((it) => (
          <li key={it.id}>
            {it.a} · {it.q} · {n0(it.kcal)} kcal{' '}
            <button type="button" className="btn ghost sm" aria-label={`Remover ${it.a}`} onClick={() => void removerAlimento(it.id)}>Remover</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
