/** Seção "Som do descanso" das Configurações do MeuTreino: volume do apito e apito com a tela bloqueada. */
import { flushSync } from 'react-dom';
import { apito, bloqMudou, somMudou, volumeApito } from './descanso';
import { useSessaoTreino } from './sessao';

const VOLUMES = [['alto', 'Alto'], ['normal', 'Normal'], ['baixo', 'Baixo'], ['off', 'Desligado']] as const;

export function SomDescanso() {
  const s = useSessaoTreino(), cfg = s.estado.dados.cfg;
  const ligado = cfg.som !== false, bloq = cfg.somBloq === true;
  const atual = ligado ? volumeApito(cfg.somVol) : 'off';
  // a tela é atualizada na hora: o apito de exemplo já toca com a escolha nova, ainda dentro do toque
  const mudar = (parcial: Record<string, unknown>) => {
    const nova = { ...cfg, ...parcial };
    flushSync(() => s.mudar({ cfg: nova }));
    void s.salvarCfg(nova);
  };
  const escolher = (v: (typeof VOLUMES)[number][0]) => {
    if (v === 'off') { mudar({ som: false }); somMudou(false); return; }
    mudar({ som: true, somVol: v });
    if (ligado) apito(true); else somMudou(true);
  };
  return (
    <section className="sd" aria-labelledby="sdTitulo">
      <h3 id="sdTitulo">Som do descanso</h3>
      <div className="mt-settings-group">
        <div className="mt-settings-row">
          <div className="mt-settings-seg sd-vol" role="group" aria-label="Volume do apito">
            {VOLUMES.map(([k, n]) => <button key={k} type="button" aria-pressed={atual === k} onClick={() => escolher(k)}>{n}</button>)}
          </div>
          <small>O apito toca junto com a sua música. No iPhone em modo silencioso, ele não faz som.</small>
        </div>
        <button type="button" className="sd-bloq" role="switch" aria-checked={bloq} disabled={!ligado} onClick={() => { mudar({ somBloq: !bloq }); bloqMudou(!bloq); }}>
          <span><b>Apitar com a tela bloqueada</b><small>Pausa a música de outros apps durante o descanso.</small></span><i aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
