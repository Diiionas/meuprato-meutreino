import { useState, type FormEvent, type ReactNode } from 'react';
import { useSessao } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { perf } from '../../domain/alimentos/restricoes';
import { metas } from '../../domain/metas/calculo';
import { ajPrevia, classeImc, semRefs } from '../../domain/metas/explicacao';
import { blocosPerfil } from '../../domain/metas/perfis';
import { situacaoPeso } from '../../domain/metas/situacao';
import { ESTRATEGIA } from '../../domain/metas/textos';
import type { Metas } from '../../domain/metas/tipos';
import { br, n0, nf, num, vazio } from '../../shared/lib/format';
import { paraTela } from '../../shared/lib/unidades';
import { useDobra } from '../../shared/ui/Dobra';
import { Mps } from '../../shared/ui/Macros';
import { useToast } from '../../shared/ui/Toasts';
import { CardCompletar } from '../inicio/TelaInicio';
import { comHist, usePlano } from '../plano/usePlano';
import { Cabecalho } from '../progresso/Cabecalho';
import { CardEsportiva, CardGasto, CardPartes, CardSuplementos } from './CardsEnergia';
import { LinhasRevisao } from './Revisoes';
import { AvisoSituacao, textoBloqueio } from './AvisoSituacao';

/* "Ver referências" vale enquanto o app estiver aberto (S.verRefs no original) */
let verRefsAberto = false;

function Previa({ m, fa, de, pr, R }: { m: Metas; fa: string | number; de: string | number; pr: string | number; R(s: string): string }) {
  const c = useContexto();
  const x = ajPrevia(m, fa, de, pr);
  const U = c.unid;
  const uC = (v: number) => paraTela(v, U);
  const txt = Math.abs(x.kg) < 0.05 ? 'Manter o peso' : x.kg < 0 ? `Perder ≈ ${nf(uC(-x.kg), 2)} ${U} por semana` : `Ganhar ≈ ${nf(uC(x.kg), 2)} ${U} por semana`;
  const aviso = x.ok ? 'dentro da faixa indicada para o seu objetivo' : x.perda > x.hi ? 'mais rápido que o indicado: aumenta o risco de perder músculo' : 'mais lento que o indicado para o seu objetivo';
  return (
    <>
      <div className="ap-meta"><span>Meta resultante</span><b>{`${n0(x.meta)} kcal`}</b></div>
      <div className="mps"><Mps o={{ p: x.pr, c: x.carb, g: x.gord }} /></div>
      <div className={`ap-ritmo ${x.ok ? 'ok' : 'fora'}`}><b>{txt}</b><span>{`${nf(Math.abs((x.kg / m.peso) * 100), 2)}% do peso por semana · ${aviso}`}</span></div>
      <div className="ap-gauge" aria-hidden="true">
        <div className="faixa" style={{ left: `${x.pos(Math.min(x.lo, x.hi))}%`, width: `${Math.abs(x.pos(x.hi) - x.pos(x.lo))}%` }} />
        <span className="zero" style={{ left: `${x.pos(0)}%` }} />
        <i style={{ left: `${x.pos(x.perda)}%` }} />
      </div>
      <div className="ap-gl"><span>ganho</span><span>faixa indicada em verde</span><span>perda</span></div>
      <div className="ap-proj">
        <div><span>Hoje</span><b>{`${nf(uC(m.peso))} ${U}`}</b></div>
        <div><span>Em 4 semanas</span><b>{`${nf(uC(m.peso + x.kg * 4))} ${U}`}</b></div>
        <div><span>Em 12 semanas</span><b>{`${nf(uC(m.peso + x.kg * 12))} ${U}`}</b></div>
      </div>
      <p className="note mt-n8">{R('Estimativa: o ritmo real diminui com o tempo (Hall et al., 2011).')}</p>
    </>
  );
}

function Ajuste({ m, R }: { m: Metas; R(s: string): string }) {
  const s = useSessao();
  const toast = useToast();
  const pl = usePlano();
  const [v, setV] = useState({ fa: String(m.fator), de: String(Math.round(m.def * 100)), pr: String(Math.round(m.prot)) });
  const [erro, setErro] = useState('');
  // antes de mexer, a prévia usa os valores exatos (sem arredondar), como no original
  const [editado, setEditado] = useState(false);
  const db = useDobra('Ajustar manualmente');

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (m.ado) return;
    const fa = num(v.fa), de = num(v.de), pr = num(v.pr);
    if (fa == null || fa < 1.1 || fa > 2.2 || de == null || de < -20 || de > 30 || pr == null || pr < 40 || pr > 350) {
      setErro('Confira os valores: fator entre 1,1 e 2,2; déficit entre −20 e 30%; proteína entre 40 e 350 g.');
      return;
    }
    const aj = { fator: fa, def: de, prot: pr };
    const prev = metas({ ...s.dadosAtuais(), aj })!;
    // proteína e gordura sozinhas passam da meta: não sobra espaço para carboidrato e os números não fecham
    if (prev.prot * 4 + prev.gord * 9 > prev.meta) {
      setErro('Essa proteína não cabe nas calorias da meta. Diminua a proteína ou o déficit.');
      return;
    }
    setErro('');
    if (!(await pl.guarda('ajustar as metas'))) return;
    const d = s.dadosAtuais();
    const old = metas(d)!;
    const m2 = metas({ ...d, aj })!;
    const hist = comHist(d.hist, `Ajuste manual: meta ${n0(old.meta)} → ${n0(m2.meta)} kcal, proteína ${Math.round(old.prot)} → ${Math.round(m2.prot)} g`);
    s.mudar({ aj, hist });
    const ok = await pl.salvarPerfil({ aj, hist });
    toast(ok ? 'Ajuste salvo. Gere um novo plano para aplicar.' : 'Não consegui salvar.', !ok);
  }

  async function automatico() {
    const d = s.dadosAtuais();
    const hist = comHist(d.hist, 'Metas voltaram ao cálculo automático');
    s.mudar({ aj: {}, hist });
    await pl.salvarPerfil({ aj: {}, hist });
    toast('Voltou ao cálculo automático.');
  }

  const campo = (k: 'fa' | 'de' | 'pr') => ({ value: v[k], onChange: (e: { target: { value: string } }) => { setEditado(true); setV({ ...v, [k]: e.target.value }); } });
  return (
    <form {...db.card('card sticky')} id="fAj" noValidate hidden={m.ado} onSubmit={(e) => void salvar(e)}>
      <div className="chead" onClick={db.onClickTitulo}><h3>Ajustar manualmente</h3>{db.botao}</div>
      <p className="note">Mude os valores e veja o resultado na hora.</p>
      <label className="f">Fator de atividade<input type="text" inputMode="decimal" id="ajFator" min="1.1" max="2.2" {...campo('fa')} /><span className="help">{`Automático: ${nf(m.fatorA, 3)}`}</span></label>
      <label className="f">Déficit (+) ou superávit (−), em %<input type="text" inputMode="numeric" id="ajDef" min="-20" max="30" {...campo('de')} /><span className="help">{`Automático: ${Math.round(m.defA * 100)}%`}</span></label>
      <label className="f">Proteína total (g/dia)<input type="text" inputMode="numeric" id="ajProt" min="40" max="350" {...campo('pr')} /><span className="help">{`Automático: ${Math.round(m.protA)} g`}</span><span className="err" id="ajErr">{erro}</span></label>
      <div className="ajprev" id="ajPrev" aria-live="polite">{editado ? <Previa m={m} fa={v.fa} de={v.de} pr={v.pr} R={R} /> : <Previa m={m} fa={m.fator} de={m.def * 100} pr={m.prot} R={R} />}</div>
      <div className="mt-btns"><button className="btn" type="submit">Salvar ajuste</button><button className="btn sec" type="button" onClick={() => void automatico()}>Voltar ao automático</button></div>
      <p className="note mt-n12">Depois de ajustar, gere um novo plano em Trocar ou criar, na tela do seu plano, para aplicar as novas metas.</p>
    </form>
  );
}

export function TelaMetas() {
  const s = useSessao();
  const c = useContexto();
  const toast = useToast();
  const pl = usePlano();
  const [verRefs, setVerRefs] = useState(verRefsAberto);
  const dbFluxo = useDobra('De onde vêm os números');
  const m = metas(c, c.agora);
  const dbEst = useDobra(m ? `Estratégia para ${m.obj.toLowerCase()}` : '');
  const dbRefs = useDobra('Referências');
  const dbAdo = useDobra('Ajuste manual');
  const cab = <Cabecalho id="metas" titulo="Metas" />;
  if (!m) return <>{cab}<CardCompletar cad={c.cad} /></>;
  const R = (t: string) => (verRefs ? t : semRefs(t));
  const U = c.unid;
  const uC = (v: number) => paraTela(v, U);
  const alternarRefs = () => {
    verRefsAberto = !verRefs;
    setVerRefs(verRefsAberto);
    if (verRefsAberto) setTimeout(() => document.getElementById('cardRefs')?.scrollIntoView({ behavior: 'smooth' }), 40);
  };

  const al: ReactNode[] = [];
  const bp = blocosPerfil(m, c.cad, perf(c.cad));
  bp.a.forEach(([b, t]) => al.push(<><b>{b}</b>{` ${R(t)}`}</>));
  const sp = situacaoPeso(m, c.cad);
  if (sp) al.push(sp.bloq ? <>{textoBloqueio(sp)}</> : <AvisoSituacao s={sp} />);
  if (m.imc >= 30) al.push(<><b>IMC ≥ 30:</b> vale fazer exames de sangue com um médico ou nutricionista para ter um ponto de partida seguro.</>);
  if (!vazio(c.cad.condicoes)) al.push(<><b>Condição de saúde informada:</b> confirme o plano com seu médico ou nutricionista.</>);
  if (!vazio(c.cad.medicamentos)) al.push(<><b>Uso de medicamentos:</b> alguns interagem com a alimentação. Confirme com um profissional.</>);
  if (c.cad.sono === 'Ruim') al.push(<><b>Sono ruim:</b>{` ${R('dormir pouco durante o déficit faz perder mais massa magra e menos gordura (Nedeltcheva et al., 2010).')}`}</>);
  const tr = num(c.cad.treinos) || 0;

  async function usarGasto(f: number) {
    if (!(f >= 1.1 && f <= 2.2)) return;
    if (!(await pl.guarda('ajustar as metas'))) return;
    const d = s.dadosAtuais();
    const old = metas(d)!;
    const aj = { ...(d.aj || {}), fator: f };
    const m2 = metas({ ...d, aj })!;
    const hist = comHist(d.hist, `Gasto ajustado pelos dados: meta ${n0(old.meta)} → ${n0(m2.meta)} kcal`);
    s.mudar({ aj, hist });
    const ok = await pl.salvarPerfil({ aj, hist });
    toast(ok ? 'Gasto atualizado. Gere um novo plano para aplicar às refeições.' : 'Não consegui salvar.', !ok);
  }

  return (
    <>
      {cab}
      <LinhasRevisao />
      <div className="grid gmain">
        <div className="grid pg-col">
          <div className="card">
            <div className="chead"><h3>Sua meta diária</h3><span className="pill est">estimativa</span></div>
            <div className="big">{`${n0(m.meta)} `}<span className="mt-kcal">kcal</span></div>
            <div className="mcards">
              {([['Proteínas', m.prot, 'p'], ['Carboidratos', m.carb, 'c'], ['Gorduras', m.gord, 'g']] as const).map(([n, v, k]) => <div key={k} className={`mt-b${k}`}><b>{`${Math.round(v)} g`}</b><span>{n}</span></div>)}
              <div><b>{`${Math.round(m.fib)} g`}</b><span>Fibras</span></div>
              <div><b>{n0(m.tmb)}</b><span>Gasto em repouso (kcal)</span></div>
              <div><b>{n0(m.get)}</b><span>Gasto total (kcal)</span></div>
            </div>
            <p className="mt-imc"><b>{`IMC ${nf(m.imc)} kg/m²`}</b>{` (${classeImc(m)}). O IMC não diferencia músculo de gordura e serve só como referência.`}</p>
            {m.ajustado ? <div className="alert info">Você ajustou manualmente algum valor. Para desfazer, toque em Voltar ao automático, em Ajustar manualmente.</div> : null}
          </div>
          <h2 className="mt-ent">Entenda seus números</h2>
          <div {...dbFluxo.card('card')}>
            <div className="chead" onClick={dbFluxo.onClickTitulo}><h3>De onde vêm os números</h3>{dbFluxo.botao}</div>
            <p className="note mt-n0">Quatro passos, do seu corpo até a sua meta.</p>
            <ol className="fluxo">
              <li><span className="fx-n">1</span><div><b>Gasto em repouso</b><p>A energia que seu corpo usa parado, só para funcionar: coração, cérebro, respiração.</p></div><em>{`${n0(m.tmb)} kcal`}</em></li>
              <li><span className="fx-n">2</span><div><b>Seu movimento</b><p>{`Multiplicamos pela sua atividade do dia a dia e pelos ${tr} treinos por semana.`}</p></div><em>{`× ${nf(m.fator, 2)}`}</em></li>
              <li><span className="fx-n">3</span><div><b>Gasto total</b><p>Quanto você gasta num dia comum. Comer isso mantém o peso.</p></div><em>{`${n0(m.get)} kcal`}</em></li>
              <li className="fx-meta"><span className="fx-n">4</span><div><b>Sua meta</b><p>{m.def > 0 ? `Tiramos ${Math.round(m.def * 100)}% para perder gordura sem sacrificar músculo.` : m.def < 0 ? `Somamos ${Math.round(-m.def * 100)}% para ganhar massa com pouco ganho de gordura.` : 'Sem ajuste: o objetivo é manter o peso.'}</p></div><em>{`${n0(m.meta)} kcal`}</em></li>
            </ol>
            <h4 className="mt-h4a">Como a meta é dividida</h4>
            <div className="divisao">
              <div className="dv p"><b>{`${Math.round(m.prot)} g`}</b><span>Proteína</span><p>Preserva e constrói músculo e dá saciedade.</p></div>
              <div className="dv g"><b>{`${Math.round(m.gord)} g`}</b><span>Gordura</span><p>25% das calorias, para hormônios e vitaminas.</p></div>
              <div className="dv c"><b>{`${Math.round(m.carb)} g`}</b><span>Carboidrato</span><p>O restante: a principal energia do treino.</p></div>
            </div>
            <details className="tecnico">
              <summary>Ver fórmulas, fontes e limitações</summary>
              {m.ado ? <p><span className="pill">literatura</span>{' '}<b>Adolescentes:</b>{R(` o gasto total vem das equações de necessidade estimada de energia para 3 a 18 anos (Academias Nacionais dos EUA, 2023), com sexo, idade, altura, peso e nível de atividade (${['inativo', 'pouco ativo', 'ativo', 'muito ativo'][m.cat ?? 0]}), mais a energia do crescimento. Sem déficit. Proteína: ${nf(m.gkg, 2)} g/kg (${m.gkg >= 1.3 ? 'faixa de 1,3 a 1,8 g/kg para adolescentes que treinam (Desbrow et al., 2014)' : 'recomendação diária para a idade (Institute of Medicine, 2005)'}). Gorduras: 30% das calorias (faixa de 25 a 35% para 4 a 18 anos). IMC avaliado pelas curvas da OMS por idade e sexo (de Onis et al., 2007): escore z ${m.zimc != null ? nf(m.zimc, 1) : '—'}.`)}</p> : null}
              {m.km ? <p><span className="pill est">estimativa</span>{' '}<b>Gasto em repouso (TMB)</b>{R(` pela equação de Katch-McArdle, porque você tem % de gordura medido por ${m.km.met.toLowerCase()}${m.km.data ? ' em ' + br(m.km.data) : ''}: 370 + 21,6 × massa magra (${nf(uC(m.km.mm))} ${U}, com ${nf(m.km.g)}% de gordura) = ${n0(m.tmb)} kcal. Pela equação de Mifflin-St Jeor, daria ${n0(m.tmbMif ?? 0)} kcal. Quando o % de gordura vem só da fita métrica, o site volta a usar a Mifflin-St Jeor, porque a estimativa pela fita erra de 3 a 4 pontos (McArdle, Katch e Katch, 2015).`)}</p> : null}
              <p hidden={!!m.km}><span className="pill est">estimativa</span>{' '}<b>Gasto em repouso (TMB)</b>{R(` pela equação de Mifflin-St Jeor: 10 × peso + 6,25 × altura − 5 × idade ${c.cad.sexo === 'Feminino' ? '− 161' : '+ 5'}. É a equação mais precisa entre as usuais para adultos, inclusive com sobrepeso (Frankenfield et al., 2005).`)}</p>
              <p><span className="pill est">estimativa</span>{' '}<b>Gasto total</b>{` = TMB × ${nf(m.fator, 3)}. O fator soma a atividade do dia a dia (1,2 a 1,5) e 0,03 por treino semanal (${tr} treinos).`}</p>
              <p><span className="pill est">estimativa</span>{' '}<b>Meta</b>{`: ${m.def > 0 ? 'déficit' : m.def < 0 ? 'superávit' : 'sem ajuste'} de ${Math.abs(Math.round(m.def * 100))}% sobre o gasto total, conforme o objetivo.`}</p>
              <p><span className="pill">literatura</span>{' '}<b>Proteína</b>{R(`: ${nf(m.gkg)} g/kg ${m.imc >= 30 ? `do peso de referência (IMC 25 = ${nf(uC(m.ref))} ${U}), porque, com IMC ≥ 30, o peso total superestima a necessidade` : 'do peso atual'}. Faixa de 1,6–2,2 g/kg para quem treina força (Jäger et al., 2017; Morton et al., 2018).`)}</p>
              <p><span className="pill">literatura</span>{' '}<b>Gorduras</b>: 25% das calorias, dentro da faixa recomendada para adultos (20–35%). <b>Carboidratos</b>: o restante. <b>Fibras</b>: 14 g por 1.000 kcal.</p>
              <h4 className="mt-h4b">Limitações</h4>
              <ul className="refs mt-ink">
                <li>As equações erram, em média, cerca de ±10% para uma pessoa. A balança, ao longo das semanas, é que mostra o gasto real.</li>
                <li>O fator de atividade é uma aproximação, não uma medida.</li>
                <li>Os valores dos alimentos são médias de tabelas e variam com a marca e o preparo.</li>
                <li>Este site não avalia doenças, exames nem uso de medicamentos.</li>
              </ul>
            </details>
          </div>
          <div {...dbEst.card('card')}>
            <div className="chead" onClick={dbEst.onClickTitulo}><h3>{`Estratégia para ${m.obj.toLowerCase()}`}</h3>{dbEst.botao}</div>
            <p>{R(ESTRATEGIA[m.obj] || '')}</p>
            {al.map((a, i) => <div key={i} className="alert">{a}</div>)}
          </div>
          {verRefs ? (
            <div {...dbRefs.card('card')} id="cardRefs">
              <div className="chead" onClick={dbRefs.onClickTitulo}><h3>Referências</h3><button className="btn ghost sm" onClick={alternarRefs}>Ocultar</button>{dbRefs.botao}</div>
              <ul className="refs">
                <li>Barakat C et al. Body recomposition: can trained individuals build muscle and lose fat at the same time? Strength Cond J. 2020;42(5):7-21.</li>
                <li>Frankenfield D, Roth-Yousey L, Compher C. Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults: a systematic review. J Am Diet Assoc. 2005;105(5):775-89.</li>
                <li>Helms ER, Aragon AA, Fitschen PJ. Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation. J Int Soc Sports Nutr. 2014;11:20.</li>
                <li>Iraki J et al. Nutrition recommendations for bodybuilders in the off-season: a narrative review. Sports. 2019;7(7):154.</li>
                <li>Jäger R et al. International Society of Sports Nutrition position stand: protein and exercise. J Int Soc Sports Nutr. 2017;14:20.</li>
                <li>Kerksick CM et al. ISSN exercise &amp; sports nutrition review update: research &amp; recommendations. J Int Soc Sports Nutr. 2018;15:38.</li>
                <li>Morton RW et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength. Br J Sports Med. 2018;52(6):376-84.</li>
                <li>Nedeltcheva AV et al. Insufficient sleep undermines dietary efforts to reduce adiposity. Ann Intern Med. 2010;153(7):435-41.</li>
                {m.km ? <li>McArdle WD, Katch FI, Katch VL. Exercise physiology: nutrition, energy, and human performance. 8th ed. Philadelphia: Wolters Kluwer; 2015.</li> : null}
                <li>Hall KD et al. Quantification of the effect of energy imbalance on bodyweight. Lancet. 2011;378(9793):826-37.</li>
                {m.ado ? (
                  <>
                    <li>National Academies of Sciences, Engineering, and Medicine. Dietary Reference Intakes for Energy. Washington, DC: The National Academies Press; 2023.</li>
                    <li>de Onis M et al. Development of a WHO growth reference for school-aged children and adolescents. Bull World Health Organ. 2007;85(9):660-7.</li>
                    <li>Desbrow B et al. Sports Dietitians Australia position statement: sports nutrition for the adolescent athlete. Int J Sport Nutr Exerc Metab. 2014;24(5):570-84.</li>
                    <li>Institute of Medicine. Dietary Reference Intakes for energy, carbohydrate, fiber, fat, fatty acids, cholesterol, protein, and amino acids. Washington, DC: The National Academies Press; 2005.</li>
                    <li>Hampl SE et al. Clinical practice guideline for the evaluation and treatment of children and adolescents with obesity. Pediatrics. 2023;151(2):e2022060640.</li>
                  </>
                ) : null}
                {bp.refs.map((r) => <li key={r}>{r}</li>)}
              </ul>
            </div>
          ) : (
            <div className="card refsbox" data-cortado="">
              <p className="note mt-refsn">Os cálculos seguem a literatura científica. Quer ver os estudos usados?</p>
              <button className="btn sec sm" onClick={alternarRefs}>Ver referências</button>
            </div>
          )}
        </div>
        <div>
          {m.ado ? (
            <div {...dbAdo.card('card sticky')}>
              <div className="chead" onClick={dbAdo.onClickTitulo}><h3>Ajuste manual</h3>{dbAdo.botao}</div>
              <p className="note">Para menores de 18 anos o ajuste manual de calorias fica desativado, para evitar dietas restritivas na fase de crescimento. Converse com um nutricionista se achar que a meta não combina com você.</p>
            </div>
          ) : null}
          <Ajuste key={`${m.fator}|${m.def}|${m.prot}`} m={m} R={R} />
        </div>
      </div>
      <CardGasto m={m} onUsar={(f) => void usarGasto(f)} />
      <CardPartes m={m} />
      <CardEsportiva m={m} />
      <CardSuplementos />
    </>
  );
}
