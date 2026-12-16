import { useContexto } from '../../app/useContexto';
import { soma } from '../../domain/alimentos/itens';
import { gastoReal } from '../../domain/metas/energia';
import { cargaSemanal, exercicioDia } from '../../domain/metas/explicacao';
import { SUPL } from '../../domain/metas/textos';
import type { Metas } from '../../domain/metas/tipos';
import { n0, nf } from '../../shared/lib/format';
import { paraTela } from '../../shared/lib/unidades';
import { useDobra } from '../../shared/ui/Dobra';

/** "Gasto estimado pelos seus dados" (com o botão para usar o gasto medido). */
export function CardGasto({ m, onUsar }: { m: Metas; onUsar(f: number): void }) {
  const c = useContexto();
  const g = gastoReal(c);
  const db = useDobra('Gasto estimado pelos seus dados');
  if (m.ado || !g) return null;
  if (g.falta) {
    const falta = `${g.dias < 10 ? `${10 - g.dias} dia(s) com todas as refeições marcadas` : ''}${g.dias < 10 && (g.pesos < 6 || (g.span != null && g.span < 14)) ? ' e ' : ''}${g.pesos < 6 ? `${6 - g.pesos} pesagem(ns)` : g.span != null && g.span < 14 ? 'pesagens cobrindo pelo menos 14 dias' : ''}`;
    return (
      <div {...db.card('card')}>
        <div className="chead" onClick={db.onClickTitulo}><h3>Gasto estimado pelos seus dados</h3>{db.botao}</div>
        <p className="note">{`Quando houver dados suficientes, o app compara o que você comeu com a tendência do seu peso para estimar quanto você gasta de verdade. Faltam: ${falta}, nos últimos 28 dias.`}</p>
      </div>
    );
  }
  const dif = g.gasto - m.get;
  const base = m.get / (m.fator || 1);
  const fa = Math.min(2.2, Math.max(1.1, g.gasto / base));
  const plaus = g.gasto >= m.tmb * 1.05 && g.gasto <= m.tmb * 2.4;
  return (
    <div {...db.card('card')}>
      <div className="chead" onClick={db.onClickTitulo}><h3>Gasto estimado pelos seus dados</h3><span className="pill">beta</span>{db.botao}</div>
      <p>{'Pelos seus registros, seu gasto diário é de cerca de '}<b>{`${n0(g.gasto)} kcal`}</b>{'. A fórmula usada nas metas estima '}<b>{`${n0(m.get)} kcal`}</b>{` (${dif >= 0 ? '+' : ''}${n0(dif)} kcal de diferença).`}</p>
      <p className="note">{`Base: ${g.dias} dias com todas as refeições marcadas (média de ${n0(g.ing)} kcal) e ${g.pesos} pesagens em ${g.span} dias, com tendência de ${g.kgSem >= 0 ? '+' : ''}${nf(paraTela(g.kgSem, c.unid), 2)} ${c.unid} por semana. Cada quilo equivale a cerca de 7.700 kcal. Funciona melhor se você marcar só o que realmente comeu e registrar o que comeu fora do plano.`}</p>
      {!plaus ? (
        <p className="alert">O resultado ficou fora do esperado para o seu perfil. Provavelmente há refeições marcadas que não foram feitas ou pesagens em horários diferentes. Por segurança, ele não pode ser aplicado.</p>
      ) : Math.abs(dif) < 100 ? (
        <p className="note">A diferença é pequena: suas metas já estão bem calibradas.</p>
      ) : (
        <>
          <button className="btn sec" onClick={() => onUsar(+fa.toFixed(3))}>{`Usar ${n0(g.gasto)} kcal como meu gasto`}</button>
          <p className="note">{`Isso troca o fator de atividade para ${nf(fa, 2)} no ajuste manual. Dá para desfazer em Metas, a qualquer momento.`}</p>
        </>
      )}
    </div>
  );
}

/** "Seu gasto em partes". */
export function CardPartes({ m }: { m: Metas }) {
  const c = useContexto();
  const db = useDobra('Seu gasto em partes');
  if (m.ado) return null;
  const tef = m.meta * 0.1;
  const ex = exercicioDia(c, m);
  const neat = Math.max(0, m.get - m.tmb - tef - ex.kc);
  const P = [['Metabolismo basal', m.tmb, 'pb1'], ['Digestão dos alimentos', tef, 'pb2'], ['Exercício', ex.kc, 'pb3'], ['Atividades do dia a dia', neat, 'pb4']] as const;
  const tot = P.reduce((a, x) => a + x[1], 0) || 1;
  return (
    <div {...db.card('card')}>
      <div className="chead" onClick={db.onClickTitulo}><h3>Seu gasto em partes</h3><span className="pill est">estimativa</span>{db.botao}</div>
      <div className="partes" role="img" aria-label="Divisão estimada do gasto diário">{P.map((x) => <i key={x[2]} className={x[2]} style={{ width: `${(x[1] / tot) * 100}%` }} />)}</div>
      <table>
        <tbody>
          {P.map((x) => <tr key={x[2]}><td><span className={`dotp ${x[2]}`} />{x[0]}</td><td className="n">{`${n0(x[1])} kcal`}</td><td className="n">{`${Math.round((x[1] / tot) * 100)}%`}</td></tr>)}
          <tr><td><b>Gasto total estimado</b></td><td className="n"><b>{`${n0(m.get)} kcal`}</b></td><td /></tr>
        </tbody>
      </table>
      <ul className="refs">
        <li><b>Basal:</b>{` ${m.km ? 'fórmula de Katch-McArdle, pela sua massa magra' : 'fórmula de Mifflin-St Jeor'}. Erra até cerca de 10% para mais ou para menos na maioria das pessoas (±${n0(m.tmb * 0.1)} kcal).`}</li>
        <li><b>Digestão:</b> cerca de 10% do que você come.</li>
        <li><b>Exercício:</b>{` pelos ${ex.fonte}, com valores médios de gasto por atividade (Compêndio de Atividades Físicas).`}</li>
        <li><b>Dia a dia:</b> é o que sobra (andar, ficar em pé, tarefas). É a parte que mais varia entre as pessoas.</li>
      </ul>
      <p className="note pg-nota0">{`O gasto total tem margem de cerca de 15% (±${n0(m.get * 0.15)} kcal). Em dietas longas, o corpo pode gastar um pouco menos do que o previsto (adaptação metabólica). Por isso o app compara o que você come com a tendência do seu peso no card "Gasto estimado pelos seus dados".`}</p>
    </div>
  );
}

/** "Nutrição para o treino". */
export function CardEsportiva({ m }: { m: Metas }) {
  const c = useContexto();
  const db = useDobra('Nutrição para o treino');
  if (m.ado) return null;
  const cg0 = cargaSemanal(c);
  const h = cg0.min / 60;
  const res = /corr|cicl|bike|nata|tri|marat|remo/i.test(c.cad.modalidade || '');
  const fx = h < 3 ? [3, 5] : h <= 7 ? [5, 7] : res ? [6, 10] : [5, 7];
  const cg = m.carb / m.peso;
  const nr = c.plano ? c.plano.refeicoes.length : 0;
  const pm = c.plano ? c.plano.refeicoes.map((r) => ({ n: r.nome, p: soma(r.itens).p })) : [];
  const baixa = pm.filter((x) => x.p < 0.25 * m.peso && x.p < 20);
  const msg = cg < fx[0]! - 0.3 ? `Seu plano tem ${nf(cg)} g/kg, abaixo dessa faixa. Se o rendimento cair ou o cansaço aumentar, vale subir os carboidratos nos dias de treino.` : cg > fx[1]! + 0.3 ? `Seu plano tem ${nf(cg)} g/kg, acima dessa faixa. Para o seu treino atual, não é preciso tanto carboidrato.` : `Seu plano tem ${nf(cg)} g/kg, dentro da faixa.`;
  return (
    <div {...db.card('card')}>
      <div className="chead" onClick={db.onClickTitulo}><h3>Nutrição para o treino</h3>{db.botao}</div>
      <p>{'Você treina cerca de '}<b>{`${nf(h, 1)} h por semana`}</b>{` (pelo ${cg0.fonte}). Para essa carga, a referência de carboidrato é de `}<b>{`${fx[0]} a ${fx[1]} g por kg`}</b>{` por dia. ${msg}`}</p>
      {nr ? <p className="note">{`Proteína: o ideal é cerca de ${n0(0.3 * m.peso)} a ${n0(0.4 * m.peso)} g por refeição, em 3 a 4 refeições.${baixa.length ? ` Refeições com pouca proteína: ${baixa.map((x) => x.n).join(', ')}.` : ' Seu plano está bem distribuído.'}`}</p> : null}
      <ul className="refs">
        <li><b>Antes:</b> refeição com carboidrato e um pouco de proteína 1 a 3 horas antes; se for logo antes, algo leve, como uma fruta.</li>
        <li><b>Durante:</b> em treinos de mais de 60 a 90 minutos, 30 a 60 g de carboidrato por hora (bebida esportiva, gel, banana).</li>
        <li><b>Depois:</b> uma refeição com proteína e carboidrato nas horas seguintes; a meta do dia importa mais que o horário exato.</li>
        <li><b>Água:</b> beba conforme a sede ao longo do dia e de 400 a 600 ml nas 2 a 3 horas antes. Em treinos longos e no calor, pese-se antes e depois: cada kg perdido pede cerca de 1,25 a 1,5 litro.</li>
      </ul>
      <p className="note pg-nota0">Nada muda no seu plano sozinho: use as referências para ajustar com o botão Trocar ou ao gerar um novo plano. Fontes: Burke et al. (2011); Thomas et al. (2016); Kerksick et al. (2018).</p>
    </div>
  );
}

/** "Suplementos: o que diz a evidência". */
export function CardSuplementos() {
  const db = useDobra('Suplementos: o que diz a evidência');
  return (
    <div {...db.card('card')}>
      <div className="chead" onClick={db.onClickTitulo}><h3>Suplementos: o que diz a evidência</h3>{db.botao}</div>
      <p className="note mt-n0">Antes de qualquer suplemento, acerte a alimentação, o sono e o treino. O app não prescreve doses; converse com um nutricionista.</p>
      <div className="pg-tab">
        <table className="supl">
          <thead><tr><th>Suplemento</th><th>Evidência</th><th>Observação</th></tr></thead>
          <tbody>{SUPL.map(([n, e, o]) => <tr key={n}><td><b>{n}</b></td><td><span className={`ev ${/^Boa/.test(e) ? 'ok' : /Moderada/.test(e) ? 'md' : 'no'}`}>{e}</span></td><td>{o}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="note pg-nota0">Prefira produtos regularizados na ANVISA. Suplementos podem vir contaminados com substâncias proibidas. Fontes: consenso do COI (Maughan et al., 2018) e posicionamentos da ISSN.</p>
    </div>
  );
}
