/** Questionário rápido do MeuPrato: uma pergunta por tela e o plano pronto no fim (regras em domain/cadastro/questionario). */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useSessao } from '../../app/sessao';
import { mudarTela } from '../../app/estadoTela';
import { useContexto } from '../../app/useContexto';
import { ALERGIAS, alergiasDe, aplicarComida, aplicarSaude, erroVoce, jeitoDe, NAO_GOSTO, naoGostaDe, PASSOS, SITUACOES, type Jeito, type Passo } from '../../domain/cadastro/questionario';
import { alergNaoReconhecidas, perf } from '../../domain/alimentos/restricoes';
import { CATALOGO_BASE } from '../../domain/alimentos/catalogo';
import { FORA, GEST_FASES, OBJ, OBJ_NOME, type Cadastro } from '../../domain/cadastro/questoes';
import { metas } from '../../domain/metas/calculo';
import { bloqueioPlano, situacaoPeso } from '../../domain/metas/situacao';
import { alturaCm, n0, num, vazio } from '../../shared/lib/format';
import { dcv, pesoIn } from '../../shared/lib/unidades';
import { AvisoSituacao, textoBloqueio } from '../metas/AvisoSituacao';
import { Cabecalho } from '../progresso/Cabecalho';
import { useGuardarCadastro } from './Cadastro';

const TITULO: Record<Passo, string> = { objetivo: 'Qual é o seu objetivo?', voce: 'Sobre você', movimento: 'Quanto você se mexe?', comida: 'O que você não come?', saude: 'Alguma dessas situações?', rotina: 'Sua rotina' };
const FORA_NOME = ['Quase o dia todo sentado', 'Um pouco ativo', 'Ando bastante', 'Trabalho físico'];
const BARI = ['Menos de 3 meses', '3 a 12 meses', 'Mais de 1 ano'];

function Ficha({ tipo = 'checkbox', nome, on, muda, children }: { tipo?: 'checkbox' | 'radio'; nome: string; on: boolean; muda(): void; children: ReactNode }) {
  return <label className="q-ch"><input type={tipo} name={nome} checked={on} onChange={muda} /><span>{children}</span></label>;
}
function Grupo({ t, children }: { t: string; children: ReactNode }) {
  return <fieldset className="q-gr"><legend>{t}</legend><div className="q-chs">{children}</div></fieldset>;
}
const alternar = <T,>(L: readonly T[], x: T): T[] => (L.includes(x) ? L.filter((y) => y !== x) : [...L, x]);

export function Questionario({ i }: { i: number }) {
  const s = useSessao();
  const c = useContexto();
  const { guardar, concluir } = useGuardarCadastro();
  const u = c.unid;
  const passo = PASSOS[i];
  const [cad, setCad] = useState<Cadastro>(() => ({ ...c.cad }));
  const p0 = perf(c.cad);
  const [comida, setComida] = useState(() => { const a = alergiasDe(c.cad), n = naoGostaDe(c.cad); return { jeito: jeitoDe(c.cad), alergias: a.ids, outras: a.outras, naoGosto: n.marcados, outros: n.outros }; });
  const [saude, setSaude] = useState(() => ({ situacoes: SITUACOES.map(([k]) => k as string).filter((k) => p0[k as 'dm2']), bariTempo: c.cad.bariTempo || '', gestFase: c.cad.gestFase || '', medicamentos: vazio(c.cad.medicamentos) ? null : c.cad.medicamentos!, condicoes: vazio(c.cad.condicoes) ? null : c.cad.condicoes! }));
  const [peso, setPeso] = useState(() => pesoIn(c.cad.peso, u));
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => { const h = caixa.current?.querySelector<HTMLElement>('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }, []);
  const poe = (m: Cadastro) => setCad((x) => ({ ...x, ...m }));
  const ir = (k: number | null) => { mudarTela({ quest: k }); window.scrollTo(0, 0); };

  if (!passo) return <div ref={caixa}><Pronto novo={i === PASSOS.length} sair={() => ir(null)} /></div>;

  async function avancar(novo: Cadastro) {
    if (indo) return;
    setIndo(true);
    const gravado = guardar(novo);
    if (i < PASSOS.length - 1) { ir(i + 1); return; }
    await gravado;
    ir((await concluir()) ? i + 1 : i + 2);
  }
  function enviar(e: FormEvent) {
    e.preventDefault();
    let novo: Cadastro | string = cad;
    if (passo === 'voce') {
      let x = num(peso);
      // sem mudança no campo, o peso em kg guardado não perde precisão
      if (peso === pesoIn(c.cad.peso, u)) x = num(c.cad.peso);
      else if (x != null && u === 'lb') x = Math.round(dcv(x, u)! * 10) / 10;
      const y = { ...cad, idade: String(num(cad.idade) ?? ''), altura: String(alturaCm(cad.altura) ?? ''), peso: x == null ? '' : String(x) };
      novo = erroVoce(y, u === 'lb') || y;
    } else if (passo === 'movimento') novo = cad.fora && num(cad.treinos) != null ? cad : 'Escolha uma opção em cada pergunta.';
    else if (passo === 'comida') novo = aplicarComida(cad, comida);
    else if (passo === 'saude') novo = aplicarSaude(cad, saude);
    else if (passo === 'rotina') novo = { ...cad, refeicoes: cad.refeicoes || '4', acorda: cad.acorda || '07:00', dorme: cad.dorme || '23:00' };
    if (typeof novo === 'string') { setErro(novo); return; }
    void avancar(novo);
  }

  let corpo: ReactNode;
  let nada = false;
  if (passo === 'objetivo') corpo = <div className="q-ops">{OBJ.map((o) => <button key={o} type="button" className="q-op" aria-pressed={cad.objetivo === o} onClick={() => void avancar({ ...cad, objetivo: o })}><b>{OBJ_NOME[o]}</b></button>)}</div>;
  else if (passo === 'voce') corpo = (
    <>
      <Grupo t="Sexo">{['Feminino', 'Masculino'].map((x) => <Ficha key={x} tipo="radio" nome="q_sexo" on={cad.sexo === x} muda={() => poe({ sexo: x })}>{x}</Ficha>)}</Grupo>
      <label className="q-cp"><span>Idade</span><input inputMode="numeric" value={cad.idade ?? ''} onChange={(e) => poe({ idade: e.target.value })} /><i>anos</i></label>
      <label className="q-cp"><span>Peso</span><input inputMode="decimal" value={peso} onChange={(e) => setPeso(e.target.value)} /><i>{u}</i></label>
      <label className="q-cp"><span>Altura</span><input inputMode="numeric" value={cad.altura ?? ''} onChange={(e) => poe({ altura: e.target.value })} /><i>cm</i></label>
    </>
  );
  else if (passo === 'movimento') {
    const t = num(cad.treinos);
    corpo = (
      <>
        <fieldset className="q-gr"><legend>Fora do treino</legend><div className="q-ops">{FORA.map((x, k) => <label key={x} className="q-op"><input type="radio" name="q_fora" checked={cad.fora === x} onChange={() => poe({ fora: x })} /><b>{FORA_NOME[k]}</b></label>)}</div></fieldset>
        <Grupo t="Treinos por semana">{[0, 1, 2, 3, 4, 5, 6, 7].map((n) => <Ficha key={n} tipo="radio" nome="q_treinos" on={n === 7 ? t != null && t >= 7 : t === n} muda={() => poe({ treinos: String(n) })}>{n === 7 ? '7+' : n}</Ficha>)}</Grupo>
      </>
    );
  } else if (passo === 'comida') {
    const foraDaLista = alergNaoReconhecidas({ alergias: comida.outras }, CATALOGO_BASE);
    nada = comida.jeito === 'tudo' && !comida.alergias.length && !comida.naoGosto.length && !comida.outras && !comida.outros;
    corpo = (
      <>
        <Grupo t="Jeito de comer">{([['tudo', 'Como carne'], ['veg', 'Vegetariano'], ['vegano', 'Vegano']] as [Jeito, string][]).map(([k, l]) => <Ficha key={k} tipo="radio" nome="q_jeito" on={comida.jeito === k} muda={() => setComida({ ...comida, jeito: k })}>{l}</Ficha>)}</Grupo>
        <Grupo t="Alergia ou intolerância">
          {ALERGIAS.map(([k, l]) => <Ficha key={k} nome="q_alerg" on={comida.alergias.includes(k)} muda={() => setComida({ ...comida, alergias: alternar(comida.alergias, k) })}>{l}</Ficha>)}
          <input className="q-tx" aria-label="Outra alergia" placeholder="Outra alergia" maxLength={200} value={comida.outras} onChange={(e) => setComida({ ...comida, outras: e.target.value })} />
          {foraDaLista.length ? <p className="note" role="status"><b>Não reconheci esta alergia:</b>{` ${foraDaLista.join(', ')}. `}<span>O plano não consegue evitá-la sozinho. Confira os alimentos e os rótulos.</span></p> : null}
        </Grupo>
        <Grupo t="Não gosto">
          {NAO_GOSTO.map((l) => <Ficha key={l} nome="q_ng" on={comida.naoGosto.includes(l)} muda={() => setComida({ ...comida, naoGosto: alternar(comida.naoGosto, l) })}>{l}</Ficha>)}
          <input className="q-tx" aria-label="Outros alimentos, separados por vírgula" placeholder="Outros, separados por vírgula" maxLength={200} value={comida.outros} onChange={(e) => setComida({ ...comida, outros: e.target.value })} />
        </Grupo>
      </>
    );
  } else if (passo === 'saude') {
    const tem = (k: string) => saude.situacoes.includes(k);
    nada = !saude.situacoes.length && saude.medicamentos == null && saude.condicoes == null;
    corpo = (
      <>
        <Grupo t="O plano se adapta a elas.">
          {SITUACOES.map(([k, l]) => <Ficha key={k} nome="q_sit" on={tem(k)} muda={() => setSaude({ ...saude, situacoes: alternar(saude.situacoes, k) })}>{l}</Ficha>)}
          <Ficha nome="q_med" on={saude.medicamentos != null} muda={() => setSaude({ ...saude, medicamentos: saude.medicamentos == null ? '' : null })}>Uso remédio contínuo</Ficha>
          <Ficha nome="q_cond" on={saude.condicoes != null} muda={() => setSaude({ ...saude, condicoes: saude.condicoes == null ? '' : null })}>Outra condição</Ficha>
        </Grupo>
        {tem('bari') ? <Grupo t="Há quanto tempo foi a bariátrica?">{BARI.map((x) => <Ficha key={x} tipo="radio" nome="q_bari" on={saude.bariTempo === x} muda={() => setSaude({ ...saude, bariTempo: x })}>{x}</Ficha>)}</Grupo> : null}
        {tem('gest') ? <Grupo t="Qual fase?">{GEST_FASES.map((x) => <Ficha key={x} tipo="radio" nome="q_gest" on={saude.gestFase === x} muda={() => setSaude({ ...saude, gestFase: x })}>{x}</Ficha>)}</Grupo> : null}
        {saude.medicamentos != null ? <label className="f">Qual remédio? (opcional)<input type="text" maxLength={200} value={saude.medicamentos === 'Sim' ? '' : saude.medicamentos} onChange={(e) => setSaude({ ...saude, medicamentos: e.target.value })} /></label> : null}
        {saude.condicoes != null ? <label className="f">Qual condição? (opcional)<input type="text" maxLength={200} value={saude.condicoes === 'Sim' ? '' : saude.condicoes} onChange={(e) => setSaude({ ...saude, condicoes: e.target.value })} /></label> : null}
      </>
    );
  } else corpo = (
    <>
      <Grupo t="Refeições por dia">{['3', '4', '5', '6'].map((n) => <Ficha key={n} tipo="radio" nome="q_ref" on={(cad.refeicoes || '4') === n} muda={() => poe({ refeicoes: n })}>{n}</Ficha>)}</Grupo>
      <label className="q-cp"><span>Acordo às</span><input type="time" value={cad.acorda || '07:00'} onChange={(e) => poe({ acorda: e.target.value })} /></label>
      <label className="q-cp"><span>Durmo às</span><input type="time" value={cad.dorme || '23:00'} onChange={(e) => poe({ dorme: e.target.value })} /></label>
      <label className="q-cp"><span>Treino às (opcional)</span><input type="time" value={cad.horaTreino || ''} onChange={(e) => poe({ horaTreino: e.target.value })} /></label>
    </>
  );

  return (
    <div ref={caixa}>
      <Cabecalho id="perfil" titulo={TITULO[passo]} sub={`Pergunta ${i + 1} de ${PASSOS.length}`} />
      <form className="q card" noValidate onSubmit={enviar} onChange={() => setErro('')}>
        <div className="q-bar" aria-hidden="true"><i style={{ width: `${Math.round(((i + 1) / PASSOS.length) * 100)}%` }} /></div>
        {corpo}
        <p className="err" role="alert">{erro}</p>
        <div className="q-go">
          <button type="button" className="btn sec" onClick={() => ir(i ? i - 1 : null)}>{i ? 'Voltar' : 'Cancelar'}</button>
          {passo === 'objetivo' ? null : <button type="submit" className="btn" disabled={indo}>{passo === 'rotina' ? (s.dadosAtuais().plano ? 'Salvar' : 'Montar meu plano') : nada ? (passo === 'comida' ? 'Como de tudo' : 'Nenhuma dessas') : 'Continuar'}</button>}
        </div>
      </form>
    </div>
  );
}

/** Fim: as metas e o plano; quando a segurança desliga o plano automático, explica por quê. */
function Pronto({ novo, sair }: { novo: boolean; sair(): void }) {
  const c = useContexto();
  const m = metas(c, c.agora);
  const sp = m ? situacaoPeso(m, c.cad) : null;
  const bloq = bloqueioPlano(c.cad) || (sp?.bloq ? textoBloqueio(sp) : null);
  const p = c.plano;
  return (
    <>
      <Cabecalho id="perfil" titulo={novo ? 'Seu plano está pronto' : 'Perfil salvo'} />
      <div className="q card">
        {m && !bloq ? <div className="q-pronto"><b>{`${n0(m.meta)} kcal por dia`}</b><small>{`${n0(m.prot)} g de proteína por dia`}</small></div> : null}
        {bloq ? <div className="alert">{bloq}</div> : sp ? <div className="alert"><AvisoSituacao s={sp} /></div> : null}
        {!bloq && p && novo ? <ul className="q-dias">{p.refeicoes.map((r, k) => <li key={k}><b>{r.nome}</b> <span>{r.hora}</span></li>)}</ul> : null}
        {!bloq && p && !novo ? <p className="note">Suas metas já usam as novas respostas. O plano atual continua igual até você gerar outro em Plano.</p> : null}
        <div className="q-go q-fim">
          <button type="button" className="btn sec" onClick={sair}>Completar perfil (opcional)</button>
          <a className="btn" href={bloq ? '#metas' : '#dieta'} onClick={() => mudarTela({ quest: null })}>{bloq ? 'Ver minhas metas' : 'Ver meu plano'}</a>
        </div>
      </div>
    </>
  );
}
