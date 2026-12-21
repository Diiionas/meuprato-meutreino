/**
 * Diálogos abertos pelo Início do MeuTreino: calendário do mês (dlgMesT) e detalhes do dia (dlgDiaI), com a mesma
 * marcação do original.
 */
import { enderecoApp } from '../../../shared/lib/enderecos';
import { ACAD, AERO, MODS } from '../../../domain/treino/dados/aerobio';
import { aeroL, diaInfo, nRefPlano, integ, seriesSess, sessL, volSess, type CtxHist } from '../../../domain/treino/sessoes';
import { dt, iso, n0, nf } from '../../../shared/lib/format';
import { paraTela, type UnidadePeso } from '../../../shared/lib/unidades';
import { Emo } from '../../../shared/ui/Emo';
import { IcoT } from '../icones';
import { BotaoDiaT, LEGENDA_CAL } from './TelaInicio';

const maiuscula = (t: string) => t[0]!.toUpperCase() + t.slice(1);
export const nomeMod = (k: unknown): string => (AERO.find((a) => a.id === k) || ACAD.find((a) => a.id === k) || { n: (MODS.find((m) => m[0] === k) || [, k])[1] }).n as string;
export const intLabel = (pse: unknown): string => (Number(pse) >= 7 ? 'intenso' : Number(pse) >= 4 ? 'moderado' : 'leve');

export interface AcoesCal {
  mes(off: number): void;
  dia(d: string): void;
  fechar(): void;
  /** "Registrar aeróbio" deste dia */
  aq?(d: string): void;
}

/** Calendário do mês (os botões de dia abrem os detalhes; ‹ › trocam o mês). */
export function DlgMesT({ c, off, u, acoes }: { c: CtxHist; off: number; u: UnidadePeso; acoes: AcoesCal }) {
  const b = dt(c.hoje);
  b.setDate(1);
  b.setMonth(b.getMonth() + off);
  const ano = b.getFullYear(), mes = b.getMonth(), pad = (b.getDay() + 6) % 7, nd = new Date(ano, mes + 1, 0).getDate(),
    dias = Array.from({ length: nd }, (_, i) => iso(new Date(ano, mes, i + 1, 12)));
  const nT = sessL(c).filter((s) => dias.includes(s.data)).length, nA = aeroL(c).filter((a) => dias.includes(a.data)).length;
  return (
    <>
      <div className="mes-h">
        <button type="button" className="btn ghost sm" data-act="cal-mes" data-off={off - 1} aria-label="Mês anterior" onClick={() => acoes.mes(off - 1)}>‹</button>
        <h3 id="dlgTit">{maiuscula(b.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }))}</h3>
        <button type="button" className="btn ghost sm" data-act="cal-mes" data-off={off + 1} aria-label="Próximo mês" onClick={() => acoes.mes(off + 1)}>›</button>
      </div>
      <div className="mes-g" onClick={(e) => { const d = (e.target as HTMLElement).closest<HTMLElement>('[data-act="cal-dia"]'); if (d?.dataset.d) acoes.dia(d.dataset.d); }}>
        {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((x, i) => <b key={i}>{x}</b>)}
        {Array.from({ length: pad }, (_, i) => <span key={'p' + i} />)}
        {dias.map((d) => <BotaoDiaT key={d} c={c} d={d} compacto u={u} />)}
      </div>
      {LEGENDA_CAL}
      <p className="note">{`${nT} treino${nT === 1 ? '' : 's'} e ${nA} aeróbio${nA === 1 ? '' : 's'} neste mês. O mesmo calendário aparece no MeuPrato. Toque em um dia para ver os detalhes.`}</p>
      <div className="dlgbtns"><button type="button" className="btn" data-act="dlg-no" onClick={acoes.fechar}>Fechar</button></div>
    </>
  );
}

/** O que aconteceu num dia: treinos, aeróbios, pesagem, avaliação e refeições do MeuPrato. */
export function DlgDiaI({ c, d, u, acoes }: { c: CtxHist; d: string; u: UnidadePeso; acoes: AcoesCal }) {
  const I = diaInfo(c, d), D = dt(d), h = c.hoje;
  const peso = I.peso as { peso?: number; cintura?: number } | null | undefined, aval = I.aval as { peso?: number } | null | undefined;
  return (
    <>
      <h3 id="dlgTit">{maiuscula(D.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))}</h3>
      <ul className="dia-l">
        {I.fe.map((s, i) => { const v = volSess(s); return <li key={'t' + i}><Emo e="🏋️" />{' '}<span><b>{`Treino ${s.dia ?? ''}`}</b>{` · ${s.nome || ''}`}<small>{`${s.min || 0} min · ${seriesSess(s)} séries${v ? ` · ${n0(paraTela(v, u))} ${u} levantados` : ''}`}</small></span></li>; })}
        {I.ae.map((a, i) => <li key={'a' + i}><Emo e="🏃" />{' '}<span><b>{nomeMod(a.mod)}</b><small>{`${a.min} min${a.km ? ` · ${nf(a.km)} km` : ''} · ${intLabel(a.pse)}`}</small></span></li>)}
        {peso ? <li><Emo e="⚖️" />{' '}<span><b>{`Pesagem: ${nf(paraTela(Number(peso.peso), u))} ${u}`}</b><small>{`${peso.cintura ? `cintura ${nf(peso.cintura)} cm · ` : ''}registrada no MeuPrato`}</small></span></li> : null}
        {aval ? <li><Emo e="📏" />{' '}<span><b>Avaliação física</b><small>{`${aval.peso ? nf(paraTela(aval.peso, u)) + ' ' + u + ' · ' : ''}registrada no MeuPrato`}</small></span></li> : null}
        {!I.fe.length && I.plan ? <li><Emo e="📅" />{' '}<span>{d < h ? 'Era dia de treino, mas não ficou registrado. Sem culpa: siga para o próximo da sequência.' : 'Dia de treino planejado.'}</span></li> : null}
        {!I.fe.length && !I.ae.length && !I.plan ? <li><Emo e="😌" />{' '}<span>Dia de descanso. Uma caminhada leve ajuda na recuperação.</span></li> : null}
        {I.ref ? <li><Emo e="🍽️" />{' '}<span><b>{`${I.ref[0]} de ${I.ref[1]} refeições`}</b> do plano no MeuPrato{I.agua ? <small>{`Água: ${nf(I.agua / 1000)} L`}</small> : null}</span></li>
          : integ(c, 'nutricao') && nRefPlano(c) && d <= h ? <li><Emo e="🍽️" />{' '}<span>Nenhuma refeição marcada no MeuPrato.</span></li> : null}
      </ul>
      <div className="dlgbtns">
        {d <= h ? <button type="button" className="btn sec" data-act="aq-abrir" data-d={d} onClick={() => acoes.aq?.(d)}>Registrar aeróbio</button> : null}
        <a className="btn sec" href={enderecoApp('prato')} target="_blank" rel="noopener">Abrir no MeuPrato <IcoT k="ext" /></a>
        <button type="button" className="btn" data-act="dlg-no" onClick={acoes.fechar}>Fechar</button>
      </div>
    </>
  );
}
