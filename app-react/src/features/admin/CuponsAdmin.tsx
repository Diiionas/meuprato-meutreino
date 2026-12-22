import { useEffect, useState, type FormEvent } from 'react';
import { useSessao } from '../../app/sessao';
import { RS, type DadosBI } from '../../domain/admin/bi';
import { br, hoje } from '../../shared/lib/format';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';

/**
 * Cupons de colaboradores (dez/2026). O cliente ganha 10% no 1º período; o colaborador ganha 20% do valor pago,
 * só na 1ª compra do cliente. As comissões são criadas SÓ pelo servidor, depois que o Mercado Pago confirma o pagamento;
 * aqui o administrador cria e desativa códigos e marca as comissões como pagas depois de fazer o Pix manual.
 */
interface Cupom { id: string; colaborador?: string; colaboradorUid?: string; colaboradorEmail?: string; ativo?: boolean; desconto?: number; comissao?: number; criado?: string }
interface Comissao { id: string; cupom: string; colaboradorUid?: string; valorPago: number; valor: number; percentual?: number; status: string; data?: string; pagaEm?: string }
const soma = (L: Comissao[]) => L.reduce((s, c) => s + (+c.valor || 0), 0);

export function CuponsAdmin({ B }: { B: DadosBI }) {
  const s = useSessao();
  const dlg = useDialogo();
  const toast = useToast();
  const demo = !!s.estado.demo;
  const [cupons, setCupons] = useState<Cupom[] | null>(null);
  const [coms, setComs] = useState<Comissao[]>([]);
  const [erro, setErro] = useState('');
  async function carregar() {
    try {
      const [a, b] = await Promise.all([s.banco!.listar<Omit<Cupom, 'id'>>('cupons'), s.banco!.listar<Omit<Comissao, 'id'>>('comissoes')]);
      setCupons(a.map((d) => ({ id: d.id, ...d.data })));
      setComs(b.map((d) => ({ id: d.id, ...d.data })));
    } catch (e) { setCupons([]); setErro('Não consegui ler os cupons (' + String((e as { code?: string }).code || e) + '). Confira se as regras novas do Firestore foram publicadas.'); }
  }
  useEffect(() => { void carregar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function logar(acao: string, det: string) {
    if (demo) return;
    try { await s.banco!.gravar(`adminlog/l${Date.now()}`, { acao, det: det.slice(0, 300), por: s.estado.usuario?.email || '', uid: s.estado.usuario?.uid || '', em: new Date().toISOString() }); } catch { /* sem registro */ }
  }
  async function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget, v = (k: string) => (f.querySelector('#' + k) as HTMLInputElement).value.trim();
    const cod = v('cpCod').toUpperCase(), nome = v('cpNome'), email = v('cpEmail').toLowerCase();
    if (!/^[A-Z0-9_-]{3,20}$/.test(cod)) { setErro('Código: de 3 a 20 letras, números, - ou _ (sem espaço nem acento).'); return; }
    if (!nome) { setErro('Informe o nome do colaborador.'); return; }
    if ((cupons || []).some((c) => c.id === cod)) { setErro('Esse código já existe.'); return; }
    const conta = email ? B.contas.find((c) => String(c.email || '').toLowerCase() === email) : undefined;
    if (email && !conta) { setErro('Não achei uma conta com esse e-mail. O colaborador precisa criar uma conta no app antes (é por ela que ele vê o painel dele).'); return; }
    const d = { colaborador: nome, colaboradorEmail: email, colaboradorUid: conta ? conta.uid : '', ativo: true, desconto: 10, comissao: 20, criado: hoje() };
    try { await s.banco!.gravar(`cupons/${cod}`, d); } catch (x) { setErro('Não consegui salvar (' + String((x as { code?: string }).code || 'erro') + ').'); return; }
    setErro(''); f.reset();
    setCupons([...(cupons || []), { id: cod, ...d }]);
    await logar('Cupom criado', `${cod} · ${nome}`);
    toast('Cupom criado.');
  }
  async function alternar(c: Cupom) {
    const ativo = c.ativo === false;
    if (!ativo && !(await dlg.confirmar('Desativar cupom?', `${c.id} deixa de dar desconto em novas compras. As comissões já registradas continuam valendo.`, 'Desativar'))) return;
    try { await s.banco!.gravar(`cupons/${c.id}`, { ativo }, { merge: true }); } catch { toast('Não consegui salvar.', true); return; }
    setCupons((cupons || []).map((x) => (x.id === c.id ? { ...x, ativo } : x)));
    await logar(ativo ? 'Cupom reativado' : 'Cupom desativado', c.id);
  }
  async function pagar(cupom: Cupom) {
    const L = coms.filter((c) => c.cupom === cupom.id && c.status === 'a_pagar');
    if (!L.length) return;
    if (!(await dlg.confirmar('Marcar comissões como pagas?', `${cupom.colaborador || cupom.id}: ${L.length} ${L.length > 1 ? 'vendas' : 'venda'}, total ${RS(soma(L))}. Faça o Pix para o colaborador antes de confirmar.`, 'Marcar como pagas'))) return;
    const d = { status: 'paga', pagaEm: hoje(), pagaPor: s.estado.usuario?.email || '' };
    for (const c of L) { try { await s.banco!.gravar(`comissoes/${c.id}`, d, { merge: true }); } catch { toast('Não consegui marcar todas. Tente de novo.', true); return; } }
    setComs(coms.map((c) => (L.includes(c) ? { ...c, ...d } : c)));
    await logar('Comissões pagas', `${cupom.id} · ${L.length} · ${RS(soma(L))}`);
    toast('Comissões marcadas como pagas.');
  }
  return (
    <div className="card bi-mt">
      <div className="chead"><h3>Cupons de colaboradores</h3></div>
      <p className="note">O cliente ganha <b>10% de desconto</b> no 1º período. O colaborador ganha <b>20% do valor pago</b>, só na 1ª compra de cada cliente, e só depois que o Mercado Pago confirma o pagamento. Estorno cancela a comissão. Não vale junto com a oferta de lançamento.</p>
      <form className="grid2f bi-mt12" noValidate onSubmit={(e) => void criar(e)}>
        <label className="f">Código<input type="text" id="cpCod" maxLength={20} autoCapitalize="characters" placeholder="ANA10" /></label>
        <label className="f">Nome do colaborador<input type="text" id="cpNome" maxLength={60} /></label>
        <label className="f">E-mail da conta do colaborador no app<input type="email" id="cpEmail" maxLength={120} /><span className="help">Para ele ver o próprio painel no Perfil. Ele não usa o próprio cupom.</span></label>
        <div className="wide"><button className="btn sm" type="submit">Criar cupom</button><span className="err">{erro}</span></div>
      </form>
      <div className="pg-tab bi-mt12">
        <table className="bitab">
          <thead><tr><th>Código</th><th>Colaborador</th><th className="n">Vendas</th><th className="n">A pagar</th><th className="n">Pago</th><th className="n">Estornos</th><th></th></tr></thead>
          <tbody>
            {cupons == null ? <tr><td colSpan={7} className="note">Carregando…</td></tr>
              : cupons.length ? cupons.map((c) => {
                const L = coms.filter((x) => x.cupom === c.id), ap = L.filter((x) => x.status === 'a_pagar'), pg = L.filter((x) => x.status === 'paga');
                const est = L.filter((x) => x.status.startsWith('estornada'));
                return (
                  <tr key={c.id}>
                    <td><b>{c.id}</b>{c.ativo === false ? <> <span className="pill">desativado</span></> : null}</td>
                    <td>{c.colaborador || ''}{c.colaboradorEmail ? <><br /><small>{c.colaboradorEmail}</small></> : null}</td>
                    <td className="n">{ap.length + pg.length}</td>
                    <td className="n">{RS(soma(ap))}</td>
                    <td className="n">{RS(soma(pg))}</td>
                    <td className="n">{est.length}{est.some((x) => x.status === 'estornada_apos_pagar') ? ' (já pago: combinar devolução)' : ''}</td>
                    <td>
                      {ap.length ? <button className="btn sm" onClick={() => void pagar(c)}>Marcar como pago</button> : null}{' '}
                      <button className="btn ghost sm" onClick={() => void alternar(c)}>{c.ativo === false ? 'Reativar' : 'Desativar'}</button>
                    </td>
                  </tr>
                );
              }) : <tr><td colSpan={7} className="note">Nenhum cupom ainda.</td></tr>}
          </tbody>
        </table>
      </div>
      {coms.length ? <p className="note bi-mt8">{`Última venda com cupom: ${br(coms.map((c) => c.data || '').sort().pop() || '')}.`}</p> : null}
    </div>
  );
}
