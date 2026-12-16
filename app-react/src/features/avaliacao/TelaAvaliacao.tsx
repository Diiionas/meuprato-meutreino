import { Fragment } from 'react';
import { useSessao } from '../../app/sessao';
import { mudarTela, useTela } from '../../app/estadoTela';
import { useContexto } from '../../app/useContexto';
import { assimAv, classInd, indic, MED, POSES, type AvaliacaoFisica, type Indicadores } from '../../domain/avaliacao/avaliacao';
import { br, nf, num } from '../../shared/lib/format';
import { paraTela } from '../../shared/lib/unidades';
import { useDobra } from '../../shared/ui/Dobra';
import { Icone } from '../../shared/ui/Icone';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { comHist, usePlano } from '../plano/usePlano';
import { Cabecalho } from '../progresso/Cabecalho';
import { Foto } from './fotos';
import { FormAvaliacao } from './FormAvaliacao';
import { CardGuias } from './Guias';
import { useAcoes } from '../assinaturas/Planos';

const f2 = (v: number) => v.toFixed(2).replace('.', ',');

function CardIndicadores({ A }: { A: AvaliacaoFisica[] }) {
  const c = useContexto();
  const u = A[0]!, p = A[A.length - 1]!;
  const I = indic(u, c.cad);
  const I0: Indicadores = A.length > 1 ? indic(p, c.cad) : {};
  const L = ([['imc', 'IMC', '', (v: number) => nf(v)], ['rce', 'Cintura/altura', '', f2], ['rcq', 'Cintura/quadril', '', f2], ['gNavy', '% de gordura estimado', '%', (v: number) => nf(v)]] as const).filter(([k]) => I[k] != null);
  const falta: string[] = [];
  const ado = num(c.cad.idade) != null && num(c.cad.idade)! < 18;
  if (I.rce == null) falta.push('cintura');
  if (I.gNavy == null && !ado) falta.push(c.cad.sexo === 'Feminino' ? 'cintura, quadril e pescoço' : 'abdômen e pescoço');
  return (
    <div className="card">
      <div className="chead"><h3>Seus indicadores</h3><span className="note">{br(u.data)}</span></div>
      {L.length ? (
        <div className="inds">
          {L.map(([k, n, un, fm]) => {
            const [cl0, cl] = classInd(k, I[k]!, c.cad);
            const d = I0[k] != null && A.length > 1 ? I[k]! - I0[k]! : null;
            return (
              <div key={k} className="ind">
                <span>{n}</span><b>{`${fm(I[k]!)}${un}`}</b><em className={cl}>{cl0}</em>
                {d != null && Math.abs(d) >= 0.005 ? <small>{`${d > 0 ? '+' : ''}${k === 'rce' || k === 'rcq' ? f2(d) : nf(d)}${un} desde ${br(p.data)}`}</small> : null}
              </div>
            );
          })}
        </div>
      ) : null}
      {falta.length ? <p className="note">{`Para ver ${L.length ? 'todos os indicadores' : 'seus indicadores'}, registre ${[...new Set(falta)].join(' e ')} na próxima avaliação.`}</p> : null}
      <p className="note av-n8">{`Relação cintura/altura: abaixo de 0,5 é o recomendado (NICE, 2022). Cintura/quadril: risco a partir de 0,90 em homens e 0,85 em mulheres (OMS, 2008). O % de gordura usa o método da Marinha dos EUA (Hodgdon e Beckett, 1984), com erro de 3 a 4 pontos para mais ou para menos: use para acompanhar a tendência.${ado ? ' Para menores de 18 anos, o IMC é avaliado pelas curvas da OMS por idade e sexo, e o % de gordura por fórmula de adulto não é usado.' : ''}`}</p>
    </div>
  );
}

function Assimetria({ x }: { x: AvaliacaoFisica }) {
  const L = assimAv(x);
  if (!L.length) return null;
  return (
    <p className="note">
      {L.map((r, i) => (
        <Fragment key={r.k}>
          {i ? <br /> : null}
          <span><b>{`${r.n}:`}</b></span>{' '}
          {r.menor ? <><span>{`lado ${r.menor === 'esq' ? 'esquerdo' : 'direito'}`}</span>{` ${nf(r.dif)} cm (${nf(r.pct, 1)}%) `}<span>menor</span>{r.pct >= 5 ? <>{' '}<span>· acima do comum: o MeuTreino pode ajustar o treino.</span></> : null}</> : <span>lados iguais</span>}
        </Fragment>
      ))}
    </p>
  );
}

function CardAval({ x, onEditar, onExcluir }: { x: AvaliacaoFisica; onEditar(): void; onExcluir(): void }) {
  const db = useDobra(br(x.data));
  const temFoto = x.fotos && Object.values(x.fotos).some(Boolean);
  return (
    <div {...db.card('card')}>
      <div className="chead" onClick={db.onClickTitulo}>
        <h3>{br(x.data)}</h3>
        <div className="av-acoes">
          <button className="btn ghost sm" aria-label={`Editar avaliação de ${br(x.data)}`} onClick={onEditar}><Icone nome="edit" /></button>
          <button className="btn ghost sm" aria-label={`Excluir avaliação de ${br(x.data)}`} onClick={onExcluir}><Icone nome="lixo" /></button>
        </div>
        {db.botao}
      </div>
      {x.metodo ? <span className="pill est">{x.metodo}</span> : null}
      <div className="chipsr">{MED.filter(([k]) => num(x[k]) != null).map(([k, n, u]) => <span key={k}>{`${n}: ${nf(num(x[k])!)} ${u}`}</span>)}</div>
      <Assimetria x={x} />
      {temFoto ? <div className="photos">{POSES.map(([k, n]) => <Foto key={k} id={x.fotos![k]} label={n} />)}</div> : null}
      {x.obs ? <p className="note av-n8">{x.obs}</p> : null}
    </div>
  );
}

export function TelaAvaliacao() {
  const s = useSessao();
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  const pl = usePlano();
  const { cmp } = useTela();
  const dbEvo = useDobra('Evolução das medidas');
  const dbCmp = useDobra('Comparar fotos');
  const A = c.avals as AvaliacaoFisica[];
  const ass = useAcoes();
  const nova = () => { if (A.length && !ass.exigir('Novas avaliações físicas')) return; dlg.abrir(<FormAvaliacao id={null} />); };
  const cab = <Cabecalho id="avaliacao" titulo="Avaliação física" sub="Medidas, composição corporal e fotos de progresso, para comparar a cada 4 a 8 semanas." acoes={<button className="btn" onClick={nova}><Icone nome="mais" />Nova avaliação</button>} />;
  if (!A.length) {
    return (
      <>
        {cab}
        <div className="card empty">
          <p><b>Nenhuma avaliação ainda.</b></p>
          <p>Registre medidas (cintura, quadril, braço…), % de gordura, se tiver, e fotos de frente, lado e costas. Comparar fotos e medidas mostra mudanças que a balança não mostra, principalmente na recomposição corporal.</p>
          <button className="btn" onClick={nova}>Fazer a primeira avaliação</button>
        </div>
        <CardGuias />
      </>
    );
  }
  const pri = A[A.length - 1]!, ult = A[0]!;
  const U = c.unid;
  const linhas = MED.map(([k, n, u0]) => {
    const pk = k === 'peso';
    const u = pk ? U : u0;
    const a = pk && pri[k] != null ? paraTela(num(pri[k])!, U) : num(pri[k]);
    const b = pk && ult[k] != null ? paraTela(num(ult[k])!, U) : num(ult[k]);
    if (a == null && b == null) return null;
    const d = a != null && b != null ? b - a : null;
    return (
      <tr key={k}>
        <td>{n}</td>
        <td className="n">{a != null ? nf(a) + ' ' + u : '—'}</td>
        <td className="n">{b != null ? nf(b) + ' ' + u : '—'}</td>
        <td className={`n ${d != null && d !== 0 ? (d > 0 ? 'diffpos' : 'diffneg') : ''}`}>{d != null ? (d > 0 ? '+' : '') + nf(d) + ' ' + u : '—'}</td>
      </tr>
    );
  }).filter(Boolean);
  const comFoto = A.filter((x) => x.fotos && Object.values(x.fotos).some(Boolean));
  const ca = (cmp.a && A.find((x) => x.id === cmp.a)) || comFoto[comFoto.length - 1];
  const cb = (cmp.b && A.find((x) => x.id === cmp.b)) || comFoto[0];
  const pose = cmp.pose;
  const nPose = POSES.find((x) => x[0] === pose)![1];
  const sel = (lado: 'a' | 'b', v: AvaliacaoFisica | undefined) => (
    <select aria-label={lado === 'a' ? 'Avaliação da esquerda' : 'Avaliação da direita'} value={v?.id ?? ''} onChange={(e) => mudarTela({ cmp: { ...cmp, [lado]: e.target.value } })}>
      {comFoto.map((x) => <option key={x.id} value={x.id}>{br(x.data)}</option>)}
    </select>
  );

  async function excluir(x: AvaliacaoFisica) {
    if (!(await dlg.confirmar('Excluir avaliação?', `A avaliação de ${br(x.data)} e as fotos dela serão excluídas definitivamente.`, 'Excluir', true))) return;
    const uid = s.estado.usuario!.uid;
    try {
      for (const fid of Object.values(x.fotos || {})) if (fid) await s.banco!.apagar(`users/${uid}/fotos/${fid}`);
      await s.banco!.apagar(`users/${uid}/avaliacoes/${x.id}`);
      const hist = comHist(s.dadosAtuais().hist, 'Avaliação excluída: ' + br(x.data));
      s.mudar({ hist });
      void pl.salvarPerfil({ hist });
      toast('Avaliação excluída.');
    } catch {
      toast('Não consegui excluir.', true);
    }
  }

  return (
    <>
      {cab}
      <div className="grid gmain">
        <div className="grid pg-col">
          <CardIndicadores A={A} />
          {A.length > 1 && linhas.length ? (
            <div {...dbEvo.card('card')}>
              <div className="chead" onClick={dbEvo.onClickTitulo}><h3>Evolução das medidas</h3>{dbEvo.botao}</div>
              <div className="pg-tab"><table><thead><tr><th>Medida</th><th className="n">{br(pri.data)}</th><th className="n">{br(ult.data)}</th><th className="n">Diferença</th></tr></thead><tbody>{linhas}</tbody></table></div>
            </div>
          ) : null}
          <div {...dbCmp.card('card')}>
            <div className="chead" onClick={dbCmp.onClickTitulo}>
              <h3>Comparar fotos</h3>
              <div className="seg av-seg" role="group" aria-label="Pose">{POSES.map(([k, n]) => <button key={k} className={`btn ${pose === k ? '' : 'sec'} sm`} aria-pressed={pose === k} onClick={() => mudarTela({ cmp: { ...cmp, pose: k } })}>{n}</button>)}</div>
              {dbCmp.botao}
            </div>
            {comFoto.length ? (
              <>
                <div className="cmp">
                  <div>{sel('a', ca)}<div className="av-foto"><Foto id={ca?.fotos?.[pose]} label={nPose} /></div></div>
                  <div>{sel('b', cb)}<div className="av-foto"><Foto id={cb?.fotos?.[pose]} label={nPose} /></div></div>
                </div>
                <p className="note">Para comparar de verdade, tire as fotos sempre no mesmo lugar, com a mesma luz, roupa e distância, de preferência pela manhã.</p>
              </>
            ) : <p className="note">Adicione fotos numa avaliação para poder comparar lado a lado.</p>}
          </div>
        </div>
        <div className="grid pg-col">
          {A.map((x) => <CardAval key={x.id} x={x} onEditar={() => dlg.abrir(<FormAvaliacao id={x.id} />)} onExcluir={() => void excluir(x)} />)}
          <CardGuias />
          <p className="note">As fotos ficam guardadas na sua conta, e só você tem acesso a elas.</p>
        </div>
      </div>
    </>
  );
}
