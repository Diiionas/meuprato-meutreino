import { useSessao } from '../../app/sessao';
import { useContexto } from '../../app/useContexto';
import { criarRestricoes, perf } from '../../domain/alimentos/restricoes';
import { metas } from '../../domain/metas/calculo';
import { baixarPDF, type ModoPdf } from '../../services/pdf/planoPdf';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { usePlano } from '../plano/usePlano';

/** "Baixar PDF": escolhe o conteúdo e gera o arquivo. */
export function useMenuPdf() {
  const s = useSessao();
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  const { F } = usePlano();

  async function baixar(modo: ModoPdf) {
    const plano = s.dadosAtuais().plano;
    if (!plano) return;
    dlg.fechar();
    toast('Gerando o PDF…');
    const r = await baixarPDF(modo, { plano, F, R: criarRestricoes(c.cad, F), perfil: perf(c.cad), metas: metas(c), nome: s.estado.usuario?.nome || '', objetivo: c.cad.objetivo });
    toast(r.msg, r.erro);
  }

  return function abrir() {
    dlg.abrir(
      <>
        <h3 id="dlgTit">Baixar PDF</h3>
        <p className="note">Escolha o que vai no arquivo. Fica ótimo para imprimir ou deixar no celular.</p>
        <div className="pdf-ops">
          <button className="pdf-op" onClick={() => void baixar('tudo')}><b>Dieta + substituições</b><span>O plano completo e as opções de troca de cada alimento.</span></button>
          <button className="pdf-op" onClick={() => void baixar('dieta')}><b>Só a dieta</b><span>Refeições, horários e quantidades.</span></button>
          <button className="pdf-op" onClick={() => void baixar('subs')}><b>Só a tabela de substituições</b><span>Equivalentes para cada alimento, por refeição.</span></button>
        </div>
        <div className="dlgbtns"><button type="button" className="btn sec" onClick={() => dlg.fechar()}>Cancelar</button></div>
      </>,
    );
  };
}
