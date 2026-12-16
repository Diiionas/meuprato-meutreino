/** Textos das situações especiais de peso e saúde (mesmas palavras e negritos do original). */
import { GEST_FASES } from '../../domain/cadastro/questoes';
import type { SituacaoPeso } from '../../domain/metas/situacao';
import { n0 } from '../../shared/lib/format';

/** Texto simples de um bloqueio (para o diálogo "Plano automático desativado"). */
export function textoBloqueio(s: SituacaoPeso): string | null {
  return s.tipo === 'idadeMinima' ? `O MeuPrato atende a partir de ${s.idadeMin} anos. Para crianças, a alimentação deve ser orientada pelo pediatra ou por um nutricionista, junto com os responsáveis.` : null;
}

/** Conteúdo do aviso (dentro de um .alert). */
export function AvisoSituacao({ s }: { s: SituacaoPeso }) {
  switch (s.tipo) {
    case 'idadeMinima':
      return <>{textoBloqueio(s)}</>;
    case 'adolescenteBaixoPeso':
      return <><b>Procure um nutricionista ou pediatra, com seu responsável.</b>{' Pelo seu IMC para a idade (curvas da OMS), seu peso está abaixo do esperado. O plano é só uma sugestão: tem um pouco mais de energia que o gasto estimado e nunca tem déficit. Não corte refeições. Se você perdeu peso sem querer, se sente cansaço forte ou tontura, ou se tem dificuldade para comer, procure atendimento antes de seguir qualquer plano.'}</>;
    case 'adolescente':
      return (
        <>
          <b>{`Você tem ${s.idade} anos.`}</b>
          {' Na adolescência o corpo ainda está crescendo, então suas metas usam as equações próprias para 3 a 18 anos, que já incluem a energia do crescimento, e '}
          <b>nunca têm déficit calórico</b>
          {`. O foco é comer de tudo, manter refeições regulares e garantir cálcio, ferro e proteína. O ideal é ter acompanhamento de um nutricionista e conversar com seu responsável sobre o plano.${s.acimaComObjetivoDePerda ? ' Seu IMC para a idade está acima do esperado: nesse caso, o recomendado é acompanhamento profissional com a família, e não dieta restritiva. Com energia adequada e a altura aumentando, o IMC tende a cair aos poucos.' : ''}`}
        </>
      );
    case 'imcMuitoBaixo':
      return <><b>Procure um nutricionista ou médico.</b>{' Seu IMC está abaixo de 17 (baixo peso importante). O plano é só uma sugestão: nunca tem déficit e tem cerca de 10% a mais de energia que o gasto estimado, para recuperar peso aos poucos. Aumente a comida de forma gradual. Se o IMC estiver abaixo de 16, se você perdeu peso sem querer, se sente fraqueza, tontura ou palpitação, ou se tem dificuldade para comer, procure atendimento antes de mudar a alimentação.'}</>;
    case 'gestante':
      return (
        <>
          <b>Gestante ou amamentando: siga o pré-natal e, se possível, uma nutricionista.</b>{' '}
          <span>O plano é só uma sugestão: nunca tem déficit, mesmo que o objetivo seja emagrecer.</span>{' '}
          <span>{s.fase < 0 ? 'Informe a fase em Perfil para somar a energia extra de cada trimestre ou da amamentação.' : s.gExtra ? `Pela fase informada, ele soma ${n0(s.gExtra)} kcal por dia.` : 'No 1º trimestre, não há calorias extras.'}</span>{' '}
          <span>Confirme com sua equipe as vitaminas (como ácido fólico e ferro), o limite de café e quanto peso ganhar.</span>{' '}
          <span>Procure atendimento na hora se tiver sangramento, perda de líquido, contrações, dor de cabeça forte, inchaço repentino ou vômitos que não param.</span>
        </>
      );
    case 'imcBaixo':
      return <><b>IMC abaixo de 18,5 (baixo peso):</b>{' não há indicação de perder peso, então a meta nunca tem déficit calórico. O plano foca em manter ou ganhar peso com alimentação equilibrada. Vale procurar um nutricionista.'}</>;
    case 'eutrofiaEmagrecer':
      return <><b>Seu IMC está na faixa adequada (eutrofia).</b>{' Não há indicação de perder peso por saúde. Se o objetivo é estética ou desempenho, o site usa um déficit leve, de 10%, que preserva melhor a massa muscular. Também vale considerar manutenção ou recomposição corporal.'}</>;
  }
}
void GEST_FASES;
