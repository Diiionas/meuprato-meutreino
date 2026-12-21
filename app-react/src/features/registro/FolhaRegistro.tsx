import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTela } from '../../app/estadoTela';
import { useContexto } from '../../app/useContexto';
import { useSessao } from '../../app/sessao';
import { hoje, n0 } from '../../shared/lib/format';
import { Icone, type NomeIcone } from '../../shared/ui/Icone';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useAcoesDia } from '../dia/useAcoesDia';
import { proximaRefeicao } from '../inicio/TelaInicio';
import { fecharRegistro } from '../progresso/Cabecalho';
import { RegistroPeso } from './RegistroPeso';
import { BarraRegistroAlimento } from './RegistroAlimento';
import { DiarioFotos } from './DiarioFotos';

/** Folha "O que você quer registrar?" (abre pelo botão Registrar das sub-abas). */
export function FolhaRegistro() {
  const t = useTela();
  useEffect(() => {
    if (!t.registro) return;
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') fecharRegistro(); };
    document.addEventListener('keydown', f);
    return () => document.removeEventListener('keydown', f);
  }, [t.registro]);
  if (!t.registro) return null;
  return createPortal(<Folha />, document.body);
}

function Folha() {
  const c = useContexto();
  const uid = useSessao().estado.usuario?.uid;
  const dlg = useDialogo();
  const { marcarRefeicao, agua } = useAcoesDia();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.querySelector<HTMLElement>('button,a')?.focus(); }, []);
  const p = c.plano;
  const d = hoje();
  const mk = (c.dias[d] || {}).ref || [];
  const k = proximaRefeicao(p, mk);
  const ml = +((c.dias[d] || {}).agua || 0);
  // a folha fecha depois da ação escolhida (como no original)
  const fim = () => setTimeout(fecharRegistro, 0);
  const op = (ic: NomeIcone, tt: string, sub: string, acao: () => void) => (
    <button type="button" onClick={() => { acao(); fim(); }}><span className="rs-i"><Icone nome={ic} /></span><span className="grow"><b>{tt}</b><small>{sub}</small></span></button>
  );
  const r = p && k >= 0 ? p.refeicoes[k]! : null;
  return (
    <>
      <div className="rs-veu" id="rsVeu" onClick={fecharRegistro} />
      <div className="rsheet rsheet-com-fotos" id="rsSheet" role="dialog" aria-modal="true" aria-labelledby="rsTit" ref={ref}>
        <div className="pega" />
        <h3 id="rsTit">O que você quer registrar?</h3>
        <BarraRegistroAlimento antesDeAbrir={fecharRegistro} />
        <div className="rs-op">
          {uid && op('camera', 'Diário fotográfico', 'Fotografar refeição ou escolher da galeria', () => dlg.abrir(<DiarioFotos key={crypto.randomUUID()} uid={uid} />))}
          {op('balanca', 'Peso de hoje', 'Leva poucos segundos', () => dlg.abrir(<RegistroPeso />))}
          {r ? op('ok', 'Segui a próxima refeição', `${r.nome}${r.hora ? ' · ' + r.hora : ''}`, () => void marcarRefeicao(k, true, `${r.nome} marcada como seguida.`)) : null}
          {op('agua', 'Um copo de água', '+250 ml · hoje: ' + n0(ml) + ' ml', () => void agua(250))}
          <a href="#dieta" onClick={fim}><span className="rs-i"><Icone nome="dieta" /></span><span className="grow"><b>Ver ou trocar alimentos</b><small>Abre sua dieta</small></span></a>
        </div>
        <button type="button" className="btn sec rs-fim" onClick={fecharRegistro}>Fechar</button>
      </div>
    </>
  );
}
