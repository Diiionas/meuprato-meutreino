import { useSessao } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { perf } from '../../domain/alimentos/restricoes';
import { aguaMeta, CLIMAS, minTreino } from '../../domain/rotina/agua';
import { hoje, n0, nf } from '../../shared/lib/format';
import { useDobra } from '../../shared/ui/Dobra';
import { Icone } from '../../shared/ui/Icone';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { useAcoesDia } from '../dia/useAcoesDia';
import { comHist } from '../plano/usePlano';

/** Card "Água de hoje" (copo animado, botões e "Treinei hoje"). */
export function CardAgua({ dobra = false }: { dobra?: boolean }) {
  const db = useDobra('Água de hoje', dobra);
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  const { agua, gravarDia } = useAcoesDia();
  const d = hoje();
  const dd = c.dias[d] || {};
  const ml = +(dd.agua || 0);
  const M = aguaMeta(c, d);
  const pct = Math.min(1, ml / M.total);
  const copos = Math.ceil(M.total / 250);
  const cheios = Math.min(copos, Math.floor(ml / 250));
  const msg = pct >= 1 ? 'Meta de hoje batida. Muito bem!' : pct >= 0.66 ? `Quase lá: faltam ${n0(M.total - ml)} ml.` : pct >= 0.33 ? 'Bom ritmo. Continue bebendo ao longo do dia.' : ml ? 'Começou bem. Deixe uma garrafa por perto.' : 'Que tal começar com um copo agora?';
  const y = (6 + (1 - pct) * 118).toFixed(1);
  const onda = `M-90 ${y} q11.25 -6 22.5 0` + ' t22.5 0'.repeat(9) + ' V140 H-90z';
  const COPO = 'M10 6h70l-8 116a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6z';
  return (
    <div {...db.card('card agua')}>
      <div className="chead" onClick={db.onClickTitulo}><h3>Água de hoje</h3><button className="btn ghost sm" aria-label="Como a meta de água é calculada" onClick={() => dlg.abrir(<AguaInfo />)}><Icone nome="info" /></button>{db.botao}</div>
      <div className="ag-wrap">
        <svg className="ag-copo" viewBox="0 0 90 130" role="img" aria-label={`${n0(ml)} de ${n0(M.total)} mililitros`}>
          <defs>
            <clipPath id="agClip"><path d={COPO} /></clipPath>
            <linearGradient id="agGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6fd0f5" /><stop offset="1" stopColor="#1f7fd0" /></linearGradient>
          </defs>
          <g clipPath="url(#agClip)"><rect width="90" height="130" fill="var(--surface2)" />{ml ? <path className="ag-onda" d={onda} fill="url(#agGrad)" /> : null}</g>
          <path d={COPO} fill="none" stroke="var(--line)" strokeWidth="2.5" />
        </svg>
        <div className="ag-info">
          <div className="ag-num"><b>{`${nf(ml / 1000)} L`}</b><span>{`de ${nf(M.total / 1000)} L`}</span></div>
          <div className="ag-bar"><i style={{ width: `${pct * 100}%` }} /></div>
          <p>{msg}</p>
          <div className="ag-cups" aria-hidden="true">{Array.from({ length: copos }, (_, i) => <span key={i} className={i < cheios ? 'on' : ''} />)}</div>
        </div>
      </div>
      <div className="ag-btns">
        <button className="btn sec" onClick={() => void agua(250)}>+ Copo<small>250 ml</small></button>
        <button className="btn sec" onClick={() => void agua(500)}>+ Garrafa<small>500 ml</small></button>
        <button className="btn ghost" disabled={!ml} aria-label="Desfazer 250 ml" onClick={() => void agua(-250)}>Desfazer</button>
      </div>
      <label className="ag-treino">
        <input type="checkbox" checked={!!dd.treino} onChange={async (e) => { if (!(await gravarDia(d, { ...dd, data: d, treino: e.target.checked }))) toast('Não consegui salvar.', true); }} />
        <span>Treinei hoje <small>{`+${n0(M.ex)} ml na meta`}</small></span>
      </label>
    </div>
  );
}

/** "Como sua meta de água é calculada" (com a escolha do clima). */
export function AguaInfo() {
  const s = useSessao();
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  const M = aguaMeta(c, hoje());
  const p = perf(c.cad);
  const f = c.cad.sexo === 'Feminino';
  async function clima(v: string) {
    const d = s.dadosAtuais();
    const cad = { ...d.cad, clima: v };
    const hist = comHist(d.hist, 'Clima para a meta de água: ' + (CLIMAS.find((x) => x[0] === v) || [])[1]);
    s.mudar({ cad, hist });
    if (!s.repo || !(await s.repo.salvarPerfil({ cad, aj: d.aj, hist, livres: d.livres }))) toast('Não consegui salvar.', true);
  }
  return (
    <>
      <h3 id="dlgTit">Como sua meta de água é calculada</h3>
      <div className="ag-passos">
        <div><b>{`${nf(M.base / 1000)} L`}</b><span>de bebidas por dia</span></div>
        <div><b>{`+${nf(M.ex / 1000)} L`}</b><span>em dias de treino</span></div>
      </div>
      <p>Sua meta é calculada pela equação de um estudo internacional que mediu, com água marcada por isótopos, quanto de água o corpo de 5.604 pessoas realmente usa por dia (Yamada e colaboradores, <i>Science</i>, 2022). Ela considera seu <b>peso</b>, <b>sexo</b>, <b>idade</b>, <b>atividade no dia a dia</b> e o <b>clima</b>. Como parte da água vem da comida, a conta mostra só o que você precisa beber.</p>
      <p>{`A meta nunca fica abaixo do mínimo da referência europeia (${f ? '1,6' : '2,0'} L de bebidas por dia).${M.wt && M.base <= M.piso ? ' No seu caso, o mínimo europeu foi maior que o cálculo, então ele vale.' : ''}`}</p>
      <label className="f ag-clima">Clima onde você mora
        <select value={M.clima} onChange={(e) => void clima(e.target.value)}>
          {CLIMAS.map(([k, n, d]) => <option key={k} value={k}>{`${n} (${d})`}</option>)}
        </select>
      </label>
      <p>{`No treino você perde água pelo suor. A recomendação é repor para não perder mais de 2% do peso durante o exercício; na prática, cerca de 0,5 L por hora de treino (o seu dura uns ${minTreino(c.cad.duracao)} min).`}</p>
      <p><b>Sinais práticos:</b> urina clara e pouca sede indicam boa hidratação. Calor, febre ou muito suor pedem mais.</p>
      {p.bari ? <div className="alert"><b>Bariátrica:</b> beba em pequenos goles ao longo do dia e longe das refeições (cerca de 30 minutos antes ou depois).</div> : null}
      {p.glp1 ? <div className="alert"><b>Mounjaro, Ozempic ou similar:</b> com menos apetite e possíveis enjoos, a desidratação fica mais fácil. Não deixe a água de lado.</div> : null}
      <details className="tecnico">
        <summary>Ver estudos</summary>
        <ul className="refs">
          <li>Yamada Y et al. Variation in human water turnover associated with environmental and lifestyle factors. Science. 2022;378(6622):909-15.</li>
          <li>EFSA Panel on Dietetic Products, Nutrition and Allergies. Scientific Opinion on Dietary Reference Values for water. EFSA J. 2010;8(3):1459.</li>
          <li>Sawka MN et al. American College of Sports Medicine position stand: exercise and fluid replacement. Med Sci Sports Exerc. 2007;39(2):377-90.</li>
        </ul>
      </details>
      <div className="dlgbtns"><button type="button" className="btn" data-autofocus="" onClick={() => dlg.fechar()}>Entendi</button></div>
    </>
  );
}
