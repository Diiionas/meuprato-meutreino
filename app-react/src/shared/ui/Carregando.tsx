/** Esqueleto de carregamento (mesmo desenho do HTML original). */
export function Carregando() {
  return (
    <div className="loading" id="loading" role="status" aria-live="polite">
      <div className="esq esq-tela" aria-hidden="true">
        <i className="esq-titulo" />
        <i className="esq-sub" />
        <i className="esq-grafico" />
        <div className="esq-grade">
          <i className="esq-mini" />
          <i className="esq-mini" />
          <i className="esq-mini" />
        </div>
        <i className="esq-bloco" />
      </div>
      <p className="sr">Carregando…</p>
    </div>
  );
}
