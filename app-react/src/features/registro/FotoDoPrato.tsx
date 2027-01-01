import { useRef, useState, type ChangeEvent } from 'react';
import { GRUPO, mk, soma } from '../../domain/alimentos/itens';
import type { Catalogo, ItemRefeicao } from '../../domain/alimentos/tipos';
import { chamarFn } from '../../services/pagamentos/funcoes';
import { n0, nf, num } from '../../shared/lib/format';
import { useDialogo } from '../../shared/ui/Dialogo';
import { fotoParaEnvio } from './fotoParaEnvio';

interface Linha { id: number; k: string; q: string; nome: string }

/**
 * Calorias por foto: a IA sugere alimentos e gramas, a pessoa corrige e só então registra.
 * As calorias vêm sempre da tabela do app. Desligada por padrão (ver BarraRegistroAlimento e functions/foto-prato).
 */
export function FotoDoPrato({ F, aceitou, aceitar, registrar }: {
  F: Catalogo; aceitou: boolean;
  aceitar(): Promise<boolean>;
  registrar(itens: ItemRefeicao[]): Promise<boolean>;
}) {
  const dlg = useDialogo();
  const [ok, setOk] = useState(aceitou);
  const [fase, setFase] = useState<'escolher' | 'lendo' | 'conferir'>('escolher');
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [msg, setMsg] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const prox = useRef(0);
  const nova = (k: string, q: string, nome: string): Linha => ({ id: prox.current++, k, q, nome });
  const mudar = (id: number, m: Partial<Linha>) => { setMsg(''); setLinhas((L) => L.map((l) => (l.id === id ? { ...l, ...m } : l))); };

  async function autorizar() {
    setOcupado(true);
    const foi = await aceitar();
    setOcupado(false);
    setMsg(foi ? '' : 'Não consegui salvar. Confira a internet e tente de novo.');
    if (foi) setOk(true);
  }

  async function analisar(e: ChangeEvent<HTMLInputElement>) {
    const arq = e.target.files?.[0];
    e.target.value = ''; // permite escolher a mesma foto de novo
    if (!arq) return;
    setMsg('');
    setFase('lendo');
    try {
      const r = await chamarFn<{ itens: { chave: string; nome: string; gramas: number }[] }>('foto-prato', { imagem: await fotoParaEnvio(arq) });
      if (!r.itens.length) {
        setMsg('Não encontrei comida nessa foto. Tente de cima, com o prato inteiro e boa luz.');
        return setFase('escolher');
      }
      setLinhas(r.itens.map((x) => nova(F[x.chave] ? x.chave : '', String(x.gramas), x.nome)));
      setFase('conferir');
    } catch (err) {
      // sem internet, o fetch lança TypeError com texto técnico
      setMsg(err instanceof TypeError || !(err instanceof Error) ? 'Sem conexão. Confira a internet e tente de novo.' : err.message);
      setFase('escolher');
    }
  }

  const itens = linhas.map((l) => (l.k ? mk(F, l.k, num(l.q) || 0) : null));
  const total = soma(itens);

  async function salvar() {
    if (linhas.some((l) => !l.k)) return setMsg('Escolha o alimento nos itens marcados ou remova.');
    if (linhas.some((l) => { const q = num(l.q); return !q || q < 1 || q > 2000; })) return setMsg('Use uma quantidade entre 1 e 2000.');
    setOcupado(true);
    if (await registrar(itens as ItemRefeicao[])) dlg.fechar();
    else setOcupado(false);
  }

  const grupos: Record<string, [string, string][]> = {};
  for (const [k, f] of Object.entries(F)) (grupos[GRUPO[f.t]![2]] ??= []).push([k, f.n]);

  return (
    <>
      <h3 id="dlgTit">Calorias por foto</h3>
      {!ok ? (
        <>
          <p>Para analisar o prato, a foto é enviada a uma inteligência artificial da Anthropic, empresa dos Estados Unidos.</p>
          <ul>
            <li>Vai só a foto, sem seu nome, e-mail ou local. Evite mostrar rostos.</li>
            <li>Nós não guardamos a foto. A Anthropic informa que apaga em até 30 dias, salvo exceções de segurança ou da lei.</li>
            <li>É opcional: você pode continuar registrando pelo nome ou pelo código de barras.</li>
          </ul>
          <p className="msgline" role="status">{msg}</p>
          <div className="dlgbtns">
            <button type="button" className="btn sec" onClick={() => dlg.fechar()}>Agora não</button>
            <button type="button" className="btn" disabled={ocupado} onClick={() => void autorizar()}>Autorizo o envio</button>
          </div>
        </>
      ) : fase !== 'conferir' ? (
        <>
          <p className="note">Fotografe de cima, com o prato inteiro. O resultado é uma estimativa: você confere antes de registrar.</p>
          <label className="f">Foto do prato
            <input type="file" accept="image/*" disabled={fase === 'lendo'} onChange={(e) => void analisar(e)} />
          </label>
          <p className="msgline" role="status">{fase === 'lendo' ? 'Analisando a foto…' : msg}</p>
          <div className="dlgbtns"><button type="button" className="btn sec" onClick={() => dlg.fechar()}>Cancelar</button></div>
        </>
      ) : (
        <>
          <p className="note">Estimativa por foto: pode errar bastante, principalmente em pratos cheios, óleo e molhos. Corrija os alimentos e as gramas.</p>
          {linhas.map((l) => (
            <div className="cbx" key={l.id}>
              <label className="f">{l.k ? 'Alimento' : `Não está na tabela: ${l.nome || 'novo item'}. Escolha o mais parecido.`}
                <select value={l.k} onChange={(e) => mudar(l.id, { k: e.target.value })}>
                  {l.k ? null : <option value="">Escolha…</option>}
                  {Object.entries(grupos).map(([g, L]) => <optgroup key={g} label={g}>{L.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</optgroup>)}
                </select>
              </label>
              <div className="cbx-r">
                <input type="text" inputMode="numeric" maxLength={6} aria-label="Quantidade (g ou ml)" value={l.q} onChange={(e) => mudar(l.id, { q: e.target.value })} />
                <span className="note">{l.k ? `${n0(mk(F, l.k, num(l.q) || 0).kcal)} kcal` : 'g ou ml'}</span>
                <button type="button" className="btn ghost sm" onClick={() => { setMsg(''); setLinhas((L) => L.filter((x) => x.id !== l.id)); }}>Remover</button>
              </div>
            </div>
          ))}
          <button type="button" className="btn ghost sm" onClick={() => setLinhas((L) => [...L, nova('', '100', '')])}>Incluir outro alimento</button>
          <p><b>{`Total estimado: ${n0(total.kcal)} kcal`}</b><br /><span className="note">{`P ${nf(total.p, 0)} g · C ${nf(total.c, 0)} g · G ${nf(total.g, 0)} g`}</span></p>
          <p className="msgline" role="status">{msg}</p>
          <div className="dlgbtns">
            <button type="button" className="btn sec" onClick={() => dlg.fechar()}>Cancelar</button>
            <button type="button" className="btn" disabled={ocupado || !linhas.length} onClick={() => void salvar()}>Registrar</button>
          </div>
        </>
      )}
    </>
  );
}
