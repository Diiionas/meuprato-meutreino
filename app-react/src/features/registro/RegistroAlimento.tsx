import { lazy, Suspense } from 'react';
import { useSessao } from '../../app/sessao';
import { CATALOGO_BASE, catalogoComProdutos } from '../../domain/alimentos/catalogo';
import { criarRestricoes } from '../../domain/alimentos/restricoes';
import { useDialogo } from '../../shared/ui/Dialogo';
import { hoje, n0 } from '../../shared/lib/format';
import { Icone } from '../../shared/ui/Icone';
import { AdicionarAlimento } from '../dieta/AdicionarAlimento';
import { useVendas } from '../assinaturas/Vendas';
import { useAcoesDia } from '../dia/useAcoesDia';

// calorias por foto: só é baixada se estiver ligada (config/vendas.fotoPrato) e a pessoa abrir
const FotoDoPrato = lazy(() => import('./FotoDoPrato').then((m) => ({ default: m.FotoDoPrato })));

export function BarraRegistroAlimento({ antesDeAbrir }: { antesDeAbrir?: () => void }) {
  const s = useSessao();
  const dlg = useDialogo();
  const { registrarAlimento, registrarAlimentos } = useAcoesDia();
  const comFoto = useVendas().E.vendas?.fotoPrato === true && !s.estado.demo && Number(s.estado.dados.cad.idade) >= 18;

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

  function abrirFoto() {
    const { plano, fotoAceite } = s.dadosAtuais();
    antesDeAbrir?.();
    dlg.abrir(
      <Suspense fallback={<p className="note">Carregando…</p>}>
        <FotoDoPrato F={catalogoComProdutos(CATALOGO_BASE, plano?.prod)} aceitou={!!fotoAceite}
          aceitar={async () => {
            const em = new Date().toISOString();
            if (!(await s.repo?.salvarAceiteFoto(em))) return false;
            s.mudar({ fotoAceite: em });
            return true;
          }}
          registrar={registrarAlimentos} />
      </Suspense>,
    );
  }

  return (
    <div className="mx-busca">
      <button type="button" className="mx-busca-c" onClick={() => abrir(false)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <span>Buscar alimento</span>
      </button>
      {comFoto ? <button type="button" className="mx-busca-cod" aria-label="Calorias por foto" onClick={abrirFoto}><Icone nome="camera" /></button> : null}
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
