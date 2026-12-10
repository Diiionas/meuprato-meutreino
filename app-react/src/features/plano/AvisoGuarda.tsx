import { useState } from 'react';
import { DIAS_ADAPT } from '../../domain/rotina/calendario';

const MOT_P = [['fome', 'Estou passando fome'], ['malestar', 'O plano me causa mal-estar'], ['naogosto', 'Não estou gostando dos alimentos'], ['rotina', 'Minha rotina mudou'], ['objetivo', 'Quero mudar meu objetivo'], ['profissional', 'Um profissional orientou'], ['outro', 'Outro motivo']] as const;
const AVAL: Record<string, [string, string]> = {
  fome: ['Dá para ajustar sem recomeçar', 'Aumente as porções de proteína e verduras ou troque por alimentos que saciam mais (botão Trocar). Se a fome continuar forte por vários dias, faz sentido mudar.'],
  malestar: ['Mudança justificada', 'Mal-estar é motivo para mudar. Se for algo persistente, procure um profissional de saúde.'],
  naogosto: ['Troque só o que incomoda', 'O botão Trocar na dieta substitui um alimento por um equivalente sem mudar as metas. Se quiser um plano todo novo, pode seguir.'],
  rotina: ['Mudança justificada', 'Com uma rotina nova, os horários e as refeições precisam acompanhar.'],
  objetivo: ['Mudança justificada', 'Com um objetivo novo, as metas mudam e o plano precisa ser refeito.'],
  profissional: ['Mudança justificada', 'Siga a orientação do profissional que te acompanha.'],
  outro: ['Conte o motivo', 'Descreva em poucas palavras para registrar no histórico.'],
};

/** "Antes de …: vale esperar um pouco mais" — argumentos dos estudos e o motivo da mudança. */
export function AvisoGuarda({ acao, dias, adesao, mudancas, onFim }: { acao: string; dias: number | null; adesao: number | null; mudancas: number; onFim(r: { ok: boolean; motivo: string }): void }) {
  const [mot, setMot] = useState<string | null>(null);
  const [txt, setTxt] = useState('');
  const jus = !!mot && ['malestar', 'rotina', 'objetivo', 'profissional'].includes(mot);
  const desab = !mot || (mot === 'outro' && txt.trim().length < 3);
  const status = [
    dias != null ? <>Seu plano atual tem <b>{`${dias} ${dias === 1 ? 'dia' : 'dias'}`}</b>{`. O recomendado é dar pelo menos ${DIAS_ADAPT} dias antes de reavaliar.`}</> : null,
    adesao != null ? <>Você seguiu <b>{`${Math.round(adesao * 100)}%`}</b>{` das refeições nos últimos 7 dias${adesao < 0.7 ? ', e com essa adesão ainda não dá para saber se o plano funciona' : ''}.`}</> : null,
    mudancas ? <>Você já fez <b>{`${mudancas} ${mudancas > 1 ? 'mudanças grandes' : 'mudança grande'}`}</b> no plano nos últimos 30 dias.</> : null,
  ].filter(Boolean);
  const label = (MOT_P.find((m) => m[0] === mot) || [null, 'não informado'])[1];
  return (
    <>
      <h3 id="dlgTit">{`Antes de ${acao}: vale esperar um pouco mais`}</h3>
      {status.map((x, i) => <p key={i} className="gp-status">{x}</p>)}
      <h4 className="gp-tit">O que os estudos mostram</h4>
      <div className="arg"><span className="n">1</span><span><b>Seguir o plano pesa mais que o tipo de dieta.</b>Num estudo com 4 dietas populares, a perda de peso em 1 ano dependeu da adesão, não da dieta escolhida (Dansinger et al., JAMA 2005). Outro estudo com 609 adultos achou resultados parecidos entre dieta pobre em gordura e pobre em carboidrato (Gardner et al., JAMA 2018).</span></div>
      <div className="arg"><span className="n">2</span><span><b>Poucos dias de balança enganam.</b>O peso oscila dentro da própria semana e costuma subir no fim de semana (Turicchi et al., PLoS One 2020). É preciso comparar médias semanais, e isso exige pelo menos 2 a 3 semanas.</span></div>
      <div className="arg"><span className="n">3</span><span><b>Trocar de dieta embaralha a balança.</b>Mudanças no consumo de carboidratos mexem no glicogênio e na água do corpo, o que faz o peso subir ou descer por motivos que não são gordura (Kreitzman et al., Am J Clin Nutr 1992). Cada troca recomeça essa confusão.</span></div>
      <div className="arg"><span className="n">4</span><span><b>Hábito leva tempo.</b>Um comportamento novo levou em média 66 dias para ficar automático, variando de 18 a 254 dias (Lally et al., Eur J Soc Psychol 2010). Trocar o plano toda hora reinicia esse processo.</span></div>
      <fieldset className="chkset gp-motivos">
        <legend>Qual é o motivo da mudança?</legend>
        <div className="chks one">
          {MOT_P.map(([k, l]) => (
            <label key={k} className="chk"><input type="radio" name="gp_m" value={k} checked={mot === k} onChange={() => setMot(k)} /><span>{l}</span></label>
          ))}
        </div>
      </fieldset>
      <div id="gpAval">
        {mot ? (
          <>
            <div className={'arg gp-aval' + (jus ? ' jus' : '')}><span><b>{AVAL[mot]![0]}</b>{AVAL[mot]![1]}</span></div>
            {mot === 'outro' ? <label className="f">Motivo<input type="text" id="gp_txt" maxLength={140} value={txt} onChange={(e) => setTxt(e.target.value)} /></label> : null}
          </>
        ) : null}
      </div>
      <div className="dlgbtns">
        <button className="btn ghost" id="gpOk" disabled={desab} onClick={() => onFim({ ok: true, motivo: label + (txt ? ' (' + txt + ')' : '') })}>{jus ? 'Mudar o plano' : 'Mudar mesmo assim'}</button>
        <button className="btn" data-autofocus="" onClick={() => onFim({ ok: false, motivo: '' })}>Manter meu plano</button>
      </div>
    </>
  );
}
