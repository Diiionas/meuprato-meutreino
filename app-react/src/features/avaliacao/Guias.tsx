import { useRef, useState } from 'react';
import { useContexto } from '../../app/useContexto';
import { GUIA } from '../../domain/avaliacao/guias';
import { useDobra } from '../../shared/ui/Dobra';
import { Icone } from '../../shared/ui/Icone';
import { svgGuia } from './svgGuia';
import { abrir3D, visorDe } from './visor3d';

/** "Como medir …": material, posição, ponto, passo a passo e erros; com o ponto em 3D quando existe. */
export function GuiaMedida({ k }: { k: string }) {
  const c = useContexto();
  const g = GUIA[k]!;
  const box = useRef<HTMLDivElement>(null);
  const [aberto3d, setAberto3d] = useState(false);
  return (
    <details className="guia" data-k={k}>
      <summary><Icone nome="info" />{`Como medir ${g.t.toLowerCase()}`}</summary>
      <div className="gbox">
        <div className="gvis" dangerouslySetInnerHTML={{ __html: svgGuia(k, c.unid) }} />
        <div className="gtxt">
          <p>{g.o}</p>
          <dl>
            <dt>Material</dt><dd>{g.mat}</dd>
            <dt>Posição do corpo</dt><dd>{g.pos}</dd>
            {g.ponto ? <><dt>Onde medir</dt><dd>{g.ponto}</dd></> : null}
            <dt>Como fazer</dt><dd>{g.como}</dd>
            <dt>Quantas vezes</dt><dd>{g.vezes}</dd>
            <dt>Evite</dt><dd><ul>{g.erros.map((e) => <li key={e}>{e}</li>)}</ul></dd>
          </dl>
          {g.y3 ? (
            <>
              <button type="button" className="btn sec sm" hidden={aberto3d} onClick={() => { setAberto3d(true); if (box.current) void abrir3D(k, box.current, (v) => visorDe(box.current!)?.vista(v)); }}>Ver o ponto em 3D (girar e ampliar)</button>
              <div className="v3d" ref={box} hidden />
            </>
          ) : null}
        </div>
      </div>
    </details>
  );
}

/** Cartão "Como medir" com todas as guias. */
export function CardGuias() {
  const db = useDobra('Como medir');
  return (
    <div {...db.card('card')}>
      <div className="chead" onClick={db.onClickTitulo}><h3>Como medir</h3>{db.botao}</div>
      <p className="note">Veja antes de começar. Cada guia tem o material, a posição, o ponto exato e os erros mais comuns.</p>
      {['peso', 'altura', 'cintura', 'abdomen', 'quadril', 'pescoco', 'braco', 'coxa'].map((k) => <GuiaMedida key={k} k={k} />)}
    </div>
  );
}
