import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { caminhoPrivado, cpfOculto, cpfValido, mascaraCpf, soDigitos } from '../../shared/lib/cpf';
import { useVendas } from './Vendas';

/**
 * CPF obrigatório para pagar (dez/2026), nos dois apps: antes do Pix ou do cartão, o app confere se a conta tem um CPF
 * válido em privado/{uid}; se não tiver, pede aqui e só segue para o pagamento depois de salvar. As funções de
 * pagamento (mp-pix, mp-assinar) também recusam sem CPF. Criar conta e usar a demonstração continuam sem CPF.
 */
export function DlgCpf({ aoSalvar, titulo = 'CPF para pagamentos', motivo }: { aoSalvar: (cpf: string) => Promise<void>; titulo?: string; motivo?: string }) {
  const dlg = useDialogo();
  const [v, setV] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!cpfValido(v)) { setErro(soDigitos(v).length < 11 ? 'Digite os 11 números do CPF.' : 'CPF inválido. Confira os números.'); ref.current?.focus(); return; }
    setSalvando(true);
    try { await aoSalvar(soDigitos(v)); } catch { setErro('Não consegui salvar. Tente de novo.'); setSalvando(false); }
  }
  return (
    <>
      <h3 id="dlgTit">{titulo}</h3>
      {motivo ? <p className="note" style={{ marginTop: 0 }}>{motivo}</p> : null}
      <form id="fCpf" noValidate onSubmit={(e) => void enviar(e)}>
        <label className="f">CPF<input ref={ref} id="cpfIn" inputMode="numeric" autoComplete="off" maxLength={14} placeholder="000.000.000-00" aria-describedby="cpfErr cpfNota" aria-invalid={!!erro || undefined} value={v} onChange={(e) => { setV(mascaraCpf(e.target.value)); setErro(''); }} /></label>
        <span className="err" id="cpfErr" role="alert">{erro}</span>
        <p className="note" id="cpfNota">Usado só no pagamento (Pix ou cartão) e na nota fiscal. Guardado separado do seu perfil, sem acesso pela equipe no app.</p>
        <div className="dlgbtns"><button type="button" className="btn sec" data-act="dlg-no" onClick={() => dlg.fechar()}>Cancelar</button><button className="btn" type="submit" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar e continuar'}</button></div>
      </form>
    </>
  );
}

/** confere o CPF antes de pagar; sem CPF válido, pede no diálogo. true = pode seguir para o pagamento */
export function useGarantirCpf(): () => Promise<boolean> {
  const vd = useVendas();
  const dlg = useDialogo();
  const toast = useToast();
  return async () => {
    const { usuario: u, banco: b, demo } = vd.fonte;
    if (demo || !u || !b) return true;
    try { const d = await b.ler<{ cpf?: string }>(caminhoPrivado(u.uid)); if (d && cpfValido(d.cpf)) return true; } catch { /* sem leitura: pede o CPF */ }
    return new Promise<boolean>((ok) => {
      let salvo = false;
      dlg.abrir(
        <DlgCpf
          titulo="Informe seu CPF para pagar"
          motivo="O Mercado Pago pede o CPF de quem paga, e ele também vai na nota fiscal. Você só informa uma vez."
          aoSalvar={async (cpf) => {
            await b.gravar(caminhoPrivado(u.uid), { cpf, atualizado: new Date().toISOString() });
            salvo = true;
            ok(true);
            toast('CPF salvo.');
          }}
        />,
        () => { if (!salvo) ok(false); },
      );
    });
  };
}

/** cartão "Dados para pagamento" do Perfil do MeuPrato (o do MeuTreino é desenhado em telaPerfil.ts) */
export function CardCpf() {
  const vd = useVendas();
  const dlg = useDialogo();
  const toast = useToast();
  const { usuario: u, banco: b, demo } = vd.fonte;
  const [cpf, setCpf] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (demo || !u || !b) return;
    let vivo = true;
    b.ler<{ cpf?: string }>(caminhoPrivado(u.uid)).then((d) => { if (vivo) setCpf(cpfOculto(d && d.cpf)); }).catch(() => { if (vivo) setCpf(''); });
    return () => { vivo = false; };
  }, [u?.uid, b, demo]); // eslint-disable-line react-hooks/exhaustive-deps
  if (cpf === undefined || !u || !b) return null;
  const editar = () => dlg.abrir(<DlgCpf aoSalvar={async (d) => { await b.gravar(caminhoPrivado(u.uid), { cpf: d, atualizado: new Date().toISOString() }); setCpf(cpfOculto(d)); dlg.fechar(); toast('CPF salvo.'); }} />);
  async function apagar() {
    if (!(await dlg.confirmar('Apagar o CPF?', 'Para fazer um novo pagamento, será preciso informar o CPF de novo.', 'Apagar', true))) return;
    try { await b!.apagar(caminhoPrivado(u!.uid)); setCpf(''); toast('CPF apagado.'); } catch { toast('Não consegui apagar. Tente de novo.', true); }
  }
  return (
    <div className="card cpfcard" data-cortado="">
      <div className="chead"><h3>Dados para pagamento</h3></div>
      <p className="note" style={{ marginTop: 0 }}>O CPF é obrigatório para pagar com Pix ou cartão. Ele só é usado para identificar você no pagamento pelo Mercado Pago e na nota fiscal. Não aparece para outras pessoas nem para a equipe no app, e você pode apagar quando quiser.</p>
      {cpf ? (
        <div className="cpfl"><span>CPF</span><b>{cpf}</b><button className="btn ghost sm" onClick={editar}>Alterar</button><button className="btn ghost sm" onClick={() => void apagar()}>Apagar</button></div>
      ) : <button className="btn sec sm" onClick={editar}>Adicionar CPF</button>}
    </div>
  );
}
