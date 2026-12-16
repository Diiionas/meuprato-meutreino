import { useSessao } from '../../app/sessao';
import { CATALOGO_BASE, catalogoComProdutos } from '../../domain/alimentos/catalogo';
import { migrarPlano } from '../../domain/alimentos/itens';
import type { Plano } from '../../domain/alimentos/tipos';
import { limpa } from '../../services/dados/banco';
import { br, hoje, n0 } from '../../shared/lib/format';
import { useDobra } from '../../shared/ui/Dobra';
import { Icone } from '../../shared/ui/Icone';
import { Mps } from '../../shared/ui/Macros';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { usePlano } from '../plano/usePlano';

interface Dieta { id: string; nome?: string; criado?: string; kcal?: number; p?: number; c?: number; g?: number; plano?: Plano }

/** Histórico de dietas: ver, usar de novo ou excluir; e "Salvar esta versão". */
export function useHistorico() {
  const s = useSessao();
  const dlg = useDialogo();
  const toast = useToast();
  const pl = usePlano();

  async function restaurar(x: Dieta) {
    if (!x.plano) return;
    dlg.fechar();
    if (!(await pl.guarda('trocar de dieta'))) return;
    if (!(await dlg.confirmar('Usar esta dieta?', 'O plano atual será guardado no histórico antes da troca.', 'Usar esta dieta'))) return;
    await pl.guardarVersao('Plano até ' + br(hoje()));
    const prodAnt = s.dadosAtuais().plano?.prod;
    const novo: Plano = { ...limpa(x.plano), criado: hoje() };
    if (prodAnt) novo.prod = { ...(novo.prod || {}), ...prodAnt };
    migrarPlano(catalogoComProdutos(CATALOGO_BASE, novo.prod), novo);
    pl.planoMudou(novo, `Dieta restaurada: ${x.nome}`);
    toast('Dieta restaurada.');
  }

  function ver(x: Dieta) {
    dlg.abrir(
      <>
        <h3 id="dlgTit">{x.nome}</h3>
        <p className="note">{`${br(x.criado || '')} · ${n0(x.kcal || 0)} kcal`}</p>
        <div className="mps"><Mps o={{ p: x.p || 0, c: x.c || 0, g: x.g || 0 }} /></div>
        {(x.plano?.refeicoes || []).map((r, i) => (
          <div key={i}>
            <h4 className="hist-ref">{`${r.hora || ''} ${r.nome}`}</h4>
            <ul className="refs hist-itens">{r.itens.map((it, j) => <li key={j}>{`${it.a} — ${it.q}`}</li>)}</ul>
          </div>
        ))}
        <div className="dlgbtns"><button className="btn sec" onClick={() => dlg.fechar()}>Fechar</button><button className="btn" onClick={() => void restaurar(x)}>Usar esta</button></div>
      </>,
    );
  }

  async function excluir(x: Dieta) {
    if (!(await dlg.confirmar('Excluir do histórico?', `"${x.nome}" será excluída e não poderá ser recuperada.`, 'Excluir', true))) return;
    try {
      await s.banco!.apagar(`users/${s.estado.usuario!.uid}/dietas/${x.id}`);
      toast('Dieta excluída.');
    } catch {
      toast('Não consegui excluir.', true);
    }
  }

  function salvarVersao() {
    let nome = 'Plano de ' + br(hoje());
    dlg.abrir(
      <>
        <h3 id="dlgTit">Salvar esta versão</h3>
        <form
          id="fVer"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            const n = nome.trim() || 'Plano de ' + br(hoje());
            dlg.fechar();
            if (await pl.guardarVersao(n)) {
              const d = s.dadosAtuais();
              const hist = [...d.hist, { d: hoje(), t: ('Versão salva: ' + n).slice(0, 240) }];
              s.mudar({ hist });
              void pl.salvarPerfil({ hist });
              toast('Versão salva no histórico.');
            }
          }}
        >
          <label className="f">Nome<input type="text" id="vNome" maxLength={60} defaultValue={nome} data-autofocus="" onChange={(e) => (nome = e.target.value)} /></label>
          <div className="dlgbtns"><button type="button" className="btn sec" onClick={() => dlg.fechar()}>Cancelar</button><button className="btn" type="submit">Salvar</button></div>
        </form>
      </>,
    );
  }

  return { ver, restaurar, excluir, salvarVersao };
}

export function HistoricoDietas({ dobra = false }: { dobra?: boolean }) {
  const s = useSessao();
  const h = useHistorico();
  const L = s.estado.dados.dietas as Dieta[];
  const db = useDobra('Histórico de dietas', dobra);
  return (
    <div {...db.card('card hist-card')} id="histDietas">
      <div className="chead" onClick={db.onClickTitulo}><h3>Histórico de dietas</h3>{db.botao}</div>
      {L.length ? (
        <div className="hist">
          <ul>
            {L.map((x) => (
              <li key={x.id}>
                <div className="grow">
                  <b>{x.nome}</b>
                  <div className="when">{`${br(x.criado || '')} · ${n0(x.kcal || 0)} kcal`}</div>
                  <div className="mps hist-mps"><Mps o={{ p: x.p || 0, c: x.c || 0, g: x.g || 0 }} /></div>
                </div>
                <button className="btn ghost sm" onClick={() => h.ver(x)}>Ver</button>
                <button className="btn sec sm" onClick={() => void h.restaurar(x)}>Usar esta</button>
                <button className="btn ghost sm" aria-label={`Excluir ${x.nome}`} onClick={() => void h.excluir(x)}><Icone nome="lixo" /></button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="note">Quando você gerar um plano novo ou salvar uma versão, ela aparece aqui e pode ser restaurada.</p>
      )}
    </div>
  );
}
