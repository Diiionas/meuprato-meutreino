import { Fragment, useEffect, useReducer, useState, type FormEvent } from 'react';
import { useSessao } from '../../app/sessao';
import { mudarTela, useTela } from '../../app/estadoTela';
import { useContexto } from '../../app/useContexto';
import { etapasOk, QS } from '../../domain/cadastro/questoes';
import { gerarICS, itensLembrete } from '../../domain/conta/lembretes';
import { registrarEvento } from '../../services/uso';
import { br } from '../../shared/lib/format';
import { useDobra } from '../../shared/ui/Dobra';
import { Emo } from '../../shared/ui/Emo';
import { Icone } from '../../shared/ui/Icone';
import { useDialogo } from '../../shared/ui/Dialogo';
import { useToast } from '../../shared/ui/Toasts';
import { Cabecalho } from '../progresso/Cabecalho';
import { useNovidades } from '../novidades/Novidades';
import { AssistenteCadastro } from './Cadastro';
import { CardPrivacidade } from './Privacidade';

const LEMB_KEY = 'lemb_prato';
const lembCfg = (): Record<string, { on?: boolean; h?: string }> => { try { return JSON.parse(localStorage.getItem(LEMB_KEY) || '{}'); } catch { return {}; } };

function Lembretes() {
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  const I = itensLembrete(c.plano);
  const cfg = lembCfg();
  const [erro, setErro] = useState('');
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    const on = new Set([...f.querySelectorAll<HTMLInputElement>('input[name=lb]:checked')].map((x) => x.value));
    const nc: Record<string, { on: boolean; h: string }> = {};
    const evs = I.map((x) => { const h = f.querySelector<HTMLInputElement>(`input[data-lb="${x.id}"]`)?.value || x.h; nc[x.id] = { on: on.has(x.id), h }; return { ...x, h }; }).filter((x) => on.has(x.id) && /^\d{2}:\d{2}$/.test(x.h));
    if (!evs.length) { setErro('Escolha pelo menos um lembrete.'); return; }
    try { localStorage.setItem(LEMB_KEY, JSON.stringify(nc)); } catch { /* armazenamento indisponível */ }
    const url = URL.createObjectURL(new Blob([gerarICS(evs, 'MeuPrato', 'prato')], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'lembretes-meuprato.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    void registrarEvento('lembretes_baixados', { n: evs.length });
    dlg.fechar();
    toast(`${evs.length} lembrete(s) no arquivo. Abra-o para adicionar ao calendário.`);
  }
  return (
    <>
      <h3 id="dlgTit">Lembretes no celular</h3>
      <p className="note">Escolha os lembretes e baixe o arquivo. Ao abrir, o celular oferece adicionar os eventos ao calendário, com alarme no horário, mesmo com o app fechado.</p>
      <form id="fLemb" noValidate onSubmit={enviar}>
        <div className="lembl">
          {I.map((x) => {
            const o = cfg[x.id] || {};
            return (
              <label key={x.id} className="chk lemb">
                <input type="checkbox" name="lb" value={x.id} defaultChecked={o.on !== false} />
                <span><b>{x.t}</b><small>{x.dias && x.dias.length < 7 ? x.dias.map((d) => ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d]).join(', ') : 'todos os dias'}</small></span>
                <input type="time" data-lb={x.id} defaultValue={o.h || x.h} aria-label={`Horário de ${x.t}`} />
              </label>
            );
          })}
        </div>
        <span className="err" id="lbErr">{erro}</span>
        <div className="dlgbtns"><button type="button" className="btn sec" onClick={() => dlg.fechar()}>Fechar</button><button className="btn" type="submit">Baixar para o calendário</button></div>
      </form>
      <p className="note mt-n12">No iPhone, toque em "Adicionar todos". No Android, abra o arquivo baixado com o Google Agenda. Para mudar depois, apague os eventos "MeuPrato" no calendário e baixe de novo.</p>
    </>
  );
}

const INTEGRA_ITENS = [['prontidao', 'Prontidão diária', 'Uma só resposta por dia vale para os dois apps.'], ['treino', 'Treinos', 'O MeuPrato vê seus treinos (dias, minutos e volume) para contextualizar a nutrição.'], ['nutricao', 'Alimentação e peso', 'O MeuTreino vê seu plano alimentar, as refeições marcadas, a evolução do peso e as medidas do corpo.']] as const;
const TIPOS = ['Sugestão', 'Problema', 'Dúvida', 'Elogio'];

interface I18NIdioma { lang?: string; nomes?: Record<string, string>; onChange?: (() => void)[] }

function CardIdioma() {
  const I = window.I18N as unknown as I18NIdioma | undefined;
  const [, atualizar] = useReducer((x: number) => x + 1, 0);
  const db = useDobra('Idioma');
  useEffect(() => {
    if (!I?.onChange) return;
    const f = () => atualizar();
    I.onChange.push(f);
    return () => { const i = I.onChange!.indexOf(f); if (i >= 0) I.onChange!.splice(i, 1); };
  }, [I]);
  if (!I || !I.nomes) return null;
  return (
    <div {...db.card('card')} id="cardIdioma">
      <div className="chead" onClick={db.onClickTitulo}><h3>Idioma</h3>{db.botao}</div>
      <p className="note mt-n0">Escolha o idioma do app. A escolha vale para o MeuPrato e o MeuTreino e fica salva na sua conta.</p>
      {/* os botões são tratados pelo núcleo de idiomas (clique em [data-lang]) */}
      <div className="langopts" role="radiogroup" aria-label="Language / Idioma" data-i18n-off="">{Object.keys(I.nomes).map((l) => <button key={l} type="button" role="radio" aria-checked={l === I.lang} data-lang={l}>{I.nomes![l]}</button>)}</div>
    </div>
  );
}

function CardComentarios() {
  const s = useSessao();
  const toast = useToast();
  const db = useDobra('Comentários e sugestões');
  const [txt, setTxt] = useState('');
  const [tipo, setTipo] = useState(TIPOS[0]!);
  const [erro, setErro] = useState('');
  const [env, setEnv] = useState(false);
  const u = s.estado.usuario!;
  const meus = s.estado.dados.coments.filter((c) => c.uid === u.uid) as (Record<string, string | boolean | undefined> & { id: string })[];
  async function enviar(e: FormEvent) {
    e.preventDefault();
    const tx = txt.trim();
    if (tx.length < 3) { setErro('Escreva sua mensagem.'); return; }
    setErro('');
    setEnv(true);
    let ok = false;
    try {
      await s.banco!.adicionar('comentarios', { uid: u.uid, nome: String(u.nome || '').slice(0, 60), email: String(u.email || ''), tipo: TIPOS.includes(tipo) ? tipo : 'Sugestão', texto: tx.slice(0, 1000), criado: new Date().toISOString(), lido: false, resposta: '' });
      ok = true;
    } catch { toast('Não consegui enviar. Verifique a internet.', true); }
    setEnv(false);
    if (ok) { setTxt(''); toast('Obrigado! Sua mensagem foi enviada.'); }
  }
  return (
    <div {...db.card('card')} id="cardComent">
      <div className="chead" onClick={db.onClickTitulo}><h3>Comentários e sugestões</h3>{db.botao}</div>
      <p className="note mt-n0">Mande uma sugestão, relate um problema ou deixe um elogio. Só o administrador do site lê.</p>
      <form id="fComent" noValidate onSubmit={(e) => void enviar(e)}>
        <label className="f">Tipo<select id="cTipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>{TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}</select></label>
        <label className="f">Mensagem<textarea id="cTexto" rows={3} maxLength={1000} placeholder="Escreva aqui" value={txt} onChange={(e) => setTxt(e.target.value)} /><span className="err" id="cErr">{erro}</span></label>
        <button className="btn" type="submit" id="cBtn" disabled={env}>Enviar</button>
      </form>
      {meus.length ? (
        <>
          <h4 className="pf-h4">Enviados por você</h4>
          <ul className="coms">
            {meus.map((c) => (
              <li key={c.id}>
                <div className="cm"><span className="pill">{String(c.tipo)}</span><span className="note">{`${br(String(c.criado || ''))} · ${c.resposta ? 'Respondido' : c.lido ? 'Lido' : 'Enviado'}`}</span></div>
                <p>{String(c.texto)}</p>
                {c.resposta ? <div className="resp"><b>Resposta do administrador</b><p>{String(c.resposta)}</p></div> : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

/** "Seu plano" (assinatura). Por enquanto só o caso da demonstração (vendas em teste, sem assinatura):
 * o restante (planos, Pix, Mercado Pago) entra com a etapa de assinaturas. */
function CardSeuPlano() {
  const s = useSessao();
  const db = useDobra('Seu plano');
  if (!s.estado.demo) return null;
  return (
    <div {...db.card('card')}>
      <div className="chead" onClick={db.onClickTitulo}><h3>Seu plano</h3>{db.botao}</div>
      <p>Sem plano ativo.</p>
      <button className="btn sec sm" data-act="ver-planos">Ver planos</button>
    </div>
  );
}

function CardResumo({ i }: { i: number }) {
  const c = useContexto();
  const q = QS[i]!;
  const ok = etapasOk(c.cad);
  const db = useDobra(q.t);
  const L = q.f.filter((f) => String(c.cad[f[0]] ?? '').trim());
  return (
    <div {...db.card('card sum')}>
      <div className="chead" onClick={db.onClickTitulo}><h3>{q.t}</h3><button className="btn sec sm" onClick={() => { mudarTela({ wiz: i }); window.scrollTo(0, 0); }}><Icone nome="edit" />Editar</button>{db.botao}</div>
      {ok[i] ? null : <div className="alert info pf-alerta">Faltam campos obrigatórios nesta etapa.</div>}
      <dl>{L.length ? L.map((f) => <Fragment key={f[0]}><dt>{f[1]}</dt><dd>{c.cad[f[0]]}</dd></Fragment>) : <><dt>Nada preenchido ainda</dt><dd /></>}</dl>
    </div>
  );
}

export function TelaPerfil() {
  const s = useSessao();
  const c = useContexto();
  const dlg = useDialogo();
  const toast = useToast();
  const { wiz } = useTela();
  const dbAp = useDobra('Aparência');
  const dbUn = useDobra('Unidade de peso');
  const dbCt = useDobra('Conta');
  const dbIn = useDobra('Integração com o MeuTreino');
  const nov = useNovidades();
  const [tema, setTema] = useState(() => document.documentElement.dataset.theme || 'auto');
  if (wiz != null) return <AssistenteCadastro key={wiz} s={wiz} />;
  const d = s.estado.dados;
  const u = s.estado.usuario!;
  const naoLidos = d.coments.filter((x) => !x.lido).length;

  async function unidade(v: 'kg' | 'lb') {
    if (c.unid === v) return;
    s.mudar({ unid: v });
    try { localStorage.setItem('unid_peso', v); } catch { /* armazenamento indisponível */ }
    let ok = true;
    try { await s.banco!.gravar(`users/${u.uid}`, { unid: v }, { merge: true }); } catch { ok = false; }
    toast(ok ? (v === 'lb' ? 'Pesos em libras (lb).' : 'Pesos em quilos (kg).') : 'Não consegui salvar a unidade.', !ok);
  }
  async function integra(k: string, v: boolean) {
    const n = { ...(s.dadosAtuais().integra || {}), [k]: v };
    s.mudar({ integra: n });
    try { await s.banco!.gravar(`users/${u.uid}`, { integra: n }, { merge: true }); } catch { toast('Não consegui salvar. Verifique a internet.', true); }
    toast(v ? 'Compartilhamento ligado.' : 'Compartilhamento desligado. Os dados já registrados continuam na sua conta.');
    if (k === 'treino') s.ouvirTreinos(v);
  }

  return (
    <>
      <Cabecalho id="perfil" titulo="Seu perfil" sub="Seus dados ficam na sua conta e só você tem acesso." acoes={<button className="btn" onClick={() => { mudarTela({ wiz: 0 }); window.scrollTo(0, 0); }}><Icone nome="edit" />Editar perfil</button>} />
      <div className="grid gmain">
        <div className="grid pg-col">{QS.map((_, i) => <CardResumo key={i} i={i} />)}</div>
        <div className="grid pg-col">
          <CardSeuPlano />
          <div className="card" data-cortado="" data-dobra="">
            <div className="chead"><h3>Lembretes</h3></div>
            <p className="note mt-n0">Alarmes das refeições, da água e da pesagem no calendário do seu celular, mesmo com o app fechado.</p>
            <button className="btn sec" onClick={() => { if (!itensLembrete(c.plano).length) { toast('Complete seu plano para criar lembretes.', true); return; } dlg.abrir(<Lembretes />); }}><Icone nome="relogio" />Criar lembretes no calendário</button>
          </div>
          <div {...dbAp.card('card')}>
            <div className="chead" onClick={dbAp.onClickTitulo}><h3>Aparência</h3>{dbAp.botao}</div>
            <div className="segf" role="group" aria-label="Tema">
              {[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([v, l]) => (
                <button key={v} aria-pressed={tema === v} onClick={() => { document.documentElement.dataset.theme = v; try { localStorage.setItem('tema_prato', v!); } catch { /* armazenamento indisponível */ } setTema(v!); }}>{l}</button>
              ))}
            </div>
            <p className="note pg-nota0">Automático segue o tema claro ou escuro do celular.</p>
          </div>
          <div {...dbUn.card('card')}>
            <div className="chead" onClick={dbUn.onClickTitulo}><h3>Unidade de peso</h3>{dbUn.botao}</div>
            <div className="segf" role="group" aria-label="Unidade de peso">
              {([['kg', 'Quilos (kg)'], ['lb', 'Libras (lb)']] as const).map(([v, l]) => <button key={v} aria-pressed={c.unid === v} onClick={() => void unidade(v)}>{l}</button>)}
            </div>
            <p className="note pg-nota0">Vale para o peso, as medidas de peso e as metas no MeuPrato e no MeuTreino. O que já foi registrado é convertido automaticamente.</p>
          </div>
          <div {...dbCt.card('card')}>
            <div className="chead" onClick={dbCt.onClickTitulo}><h3>Conta</h3>{dbCt.botao}</div>
            <p><b>{u.nome || '—'}</b>{d.admin ? <>{' '}<span className="pill">Administrador</span></> : null}<br /><span className="note">{u.email}</span></p>
            <div className="pf-btns">
              {d.admin ? <a className="btn sm" href="#admin"><Icone nome="admin" />{`Painel do admin${naoLidos ? ` (${naoLidos})` : ''}`}</a> : null}
              <button className="btn sec sm" data-act="novidades" onClick={nov.mostraNovidades}><Emo e="✨" /> Novidades</button>
              <button className="btn sec sm" data-act="promo" onClick={nov.mostraPromo}><Emo e="📱" /> Instalar app</button>
              <button className="btn sec sm" onClick={() => void s.sair()}>Sair da conta</button>
            </div>
          </div>
          <div {...dbIn.card('card')}>
            <div className="chead" onClick={dbIn.onClickTitulo}><h3>Integração com o MeuTreino</h3>{dbIn.botao}</div>
            <p className="note mt-n0">Cada app funciona sozinho. Com a mesma conta, você escolhe o que os dois compartilham. Seus dados básicos (idade, sexo, altura, peso e objetivo) são da conta e valem para os dois.</p>
            <div className="chks one">
              {INTEGRA_ITENS.map(([k, t, dd]) => (
                <label key={k} className="chk"><input type="checkbox" value={k} checked={(d.integra || {})[k] !== false} onChange={(e) => void integra(k, e.target.checked)} /><span><b>{t}</b><br /><small className="note">{dd}</small></span></label>
              ))}
            </div>
          </div>
          <CardPrivacidade />
          <CardIdioma />
          <CardComentarios />
          <div className="card" data-cortado="" data-dobra="">
            <div className="chead"><h3>Histórico de alterações</h3></div>
            {d.hist.length ? <ul className="refs loghist mt-ink">{d.hist.slice().reverse().slice(0, 40).map((x, i) => <li key={i}><b>{br(x.d)}</b>{` — ${x.t}`}</li>)}</ul> : <p className="note">Nenhuma alteração registrada ainda.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
