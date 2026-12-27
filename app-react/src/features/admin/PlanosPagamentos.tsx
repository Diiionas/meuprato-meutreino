import { useState, type FormEvent } from 'react';
import { diaDe, pct, planoDe, RS, statusAss, TIPO_EV, type CalcBI, type DadosBI } from '../../domain/admin/bi';
import { gatewayMP, NOME_APP, type App } from '../../domain/assinaturas/regras';
import { br, hoje, n0, num, dt } from '../../shared/lib/format';
import { Emo } from '../../shared/ui/Emo';
import { Icone } from '../../shared/ui/Icone';
import { useVendas } from '../assinaturas/Vendas';
import { useAcoesAdmin } from './acoes';
import { CuponsAdmin } from './CuponsAdmin';

const nomeP = (B: DadosBI, id: string) => (planoDe(B, id) || { nome: id }).nome || id;

/** Aba "Planos e pagamentos": cobrança e teste grátis, oferta, planos, assinaturas e pagamentos. */
export function PlanosPagamentos({ B, C }: { B: DadosBI; C: CalcBI }) {
  const vd = useVendas();
  const ac = useAcoesAdmin();
  const V = vd.E.vendas || {};
  const pr = V.promo || null;
  const [erro, setErro] = useState('');
  const [erroV, setErroV] = useState('');
  const [erroA, setErroA] = useState('');
  const vv = V.vendedor || {};
  const pagS = B.pag.slice().sort((a, b) => ((b.data || '') > (a.data || '') ? 1 : -1));
  const caixa = (k: 'bloquear' | 'teste' | 'gw', on: boolean) => ({
    checked: on,
    onChange: async (e: React.ChangeEvent<HTMLInputElement>) => { const t = e.currentTarget, v = t.checked; await ac.vendasMudou(k, v); },
  });
  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget, v = (k: string) => (f.querySelector('#' + k) as HTMLInputElement).value;
    setErro(await ac.salvarVendas(num(v('vdDias')), v('vdPlano'), num(v('vdPreco')), num(v('vdMeses')), num(v('vdVal')), num(v('vdVagas')), v('vdAbre')));
  }
  async function salvarAviso(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErroA(await ac.salvarServidorAviso((e.currentTarget.querySelector('#vaUrl') as HTMLInputElement).value.trim()));
  }
  async function salvarVendedor(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget, v = (k: string) => (f.querySelector('#' + k) as HTMLInputElement).value.trim();
    setErroV(await ac.salvarVendedor({ nome: v('vvNome'), doc: v('vvDoc'), endereco: v('vvEnd'), email: v('vvEmail') }));
  }
  return (
    <>
      <div className="alert info">Assinaturas e pagamentos simulados ficam marcados como "teste" e nunca entram como receita recebida. Os do Mercado Pago chegam sozinhos pelo aviso de pagamento (webhook) e aparecem aqui como reais.</div>
      <div className="card">
        <div className="chead"><h3>Cobrança e teste grátis</h3></div>
        <label className="chk"><input type="checkbox" data-bi="bloquear" {...caixa('bloquear', !!V.bloquear)} /><span><b>Cobrança ligada:</b> todas as funcionalidades são pagas (depois do teste grátis, se houver dias de teste). Sem plano ativo, o app mostra a tela de assinatura (o Perfil continua acessível).</span></label>
        <label className="chk bi-mt8"><input type="checkbox" data-bi="teste" {...caixa('teste', !!V.teste)} /><span><b>Vendas de teste:</b> o usuário assina sozinho, sem cobrança, enquanto não houver pagamento real.</span></label>
        <label className="chk bi-mt8"><input type="checkbox" data-bi="gw" {...caixa('gw', gatewayMP(vd.E))} /><span><b>Pagamentos reais (Mercado Pago):</b> o botão "Assinar" leva ao checkout do Mercado Pago e a assinatura só ativa quando o pagamento é aprovado. Ligue só depois de configurar as chaves no Netlify (veja o guia). Com credenciais de teste do Mercado Pago, nada é cobrado de verdade.</span></label>
        <form id="fVendas" className="grid2f bi-mt12" noValidate onSubmit={(e) => void salvar(e)}>
          <label className="f">Vendas abrem em<input type="date" id="vdAbre" defaultValue={V.abreEm || ''} /><span className="help">Antes desse dia ninguém consegue assinar, nem no cartão nem no Pix; no dia, as vendas abrem sozinhas. Vazio = vendas abertas.</span></label>
          <label className="f">Dias de teste grátis<input type="text" inputMode="numeric" id="vdDias" min="0" max="60" defaultValue={String(V.diasTeste ?? 0)} /><span className="help">Contados do primeiro acesso depois que a cobrança é ligada (para quem já tem conta, também).</span></label>
          <label className="f">Oferta para novos assinantes: plano<select id="vdPlano" defaultValue={pr && B.planos.some((p) => p.ativo !== false && p.id === pr.plano) ? pr.plano : ''}><option value="">Sem oferta</option>{B.planos.filter((p) => p.ativo !== false).map((p) => <option key={p.id} value={p.id}>{`${p.nome} (${RS(p.preco)})`}</option>)}</select></label>
          <label className="f">Preço promocional (R$)<input type="text" id="vdPreco" min="0" defaultValue={pr?.preco != null ? String(pr.preco) : ''} inputMode="decimal" /></label>
          <label className="f">Por quantos meses<input type="text" inputMode="numeric" id="vdMeses" min="1" max="24" defaultValue={String(pr?.meses ?? 3)} /></label>
          <label className="f">Vagas da oferta (0 = sem limite)<input type="text" inputMode="numeric" id="vdVagas" min="0" max="10000" defaultValue={String(pr?.vagas ?? 0)} /><span className="help">Com vagas, vale para as primeiras pessoas que pagarem, sem prazo; o prazo abaixo deixa de contar.</span></label>
          <label className="f">Oferta válida por (dias após o teste ou, sem teste, após criar a conta)<input type="text" inputMode="numeric" id="vdVal" min="1" max="90" defaultValue={String(pr?.validade ?? 7)} /></label>
          <div className="wide"><button className="btn sm" type="submit">Salvar teste e oferta</button><span className="err" id="vdErr">{erro}</span></div>
        </form>
        <p className="note bi-mt8">A oferta aparece no aviso de dias restantes, na tela de assinatura e na lista de planos, só para quem nunca assinou. Você, como administrador, nunca é bloqueado: teste com outra conta.</p>
      </div>
      <div className="card bi-mt">
        <div className="chead"><h3>Dados de quem vende</h3></div>
        <p className="note">Aparecem na tela de planos dos dois apps, para qualquer pessoa com conta. A lei do comércio eletrônico (Decreto 7.962/2013) pede nome, CPF ou CNPJ, endereço e e-mail de quem vende. Sem o nome preenchido, nada aparece.</p>
        <form id="fVendedor" className="grid2f bi-mt12" noValidate onSubmit={(e) => void salvarVendedor(e)}>
          <label className="f">Nome completo<input id="vvNome" maxLength={120} defaultValue={vv.nome || ''} /></label>
          <label className="f">CPF ou CNPJ<input id="vvDoc" maxLength={40} defaultValue={vv.doc || ''} placeholder="Ex.: CPF 000.000.000-00" /></label>
          <label className="f">Endereço<input id="vvEnd" maxLength={200} defaultValue={vv.endereco || ''} /></label>
          <label className="f">E-mail de contato<input type="email" id="vvEmail" maxLength={120} defaultValue={vv.email || ''} /></label>
          <div className="wide"><button className="btn sm" type="submit">Salvar dados de quem vende</button><span className="err" id="vvErr">{erroV}</span></div>
        </form>
      </div>
      <div className="card bi-mt">
        <div className="chead"><h3>Aviso do descanso (MeuTreino)</h3></div>
        <p className="note">Endereço do servidor que manda a notificação no fim do descanso, com a tela apagada ou em outro app. É o que termina em workers.dev, no projeto teste-notificacao da Cloudflare. Vazio = o aviso não aparece no app.</p>
        <form id="fAviso" className="grid2f bi-mt12" noValidate onSubmit={(e) => void salvarAviso(e)}>
          <label className="f">Endereço do servidor<input type="url" id="vaUrl" maxLength={200} defaultValue={V.servidorAviso || ''} placeholder="https://" /></label>
          <div className="wide"><button className="btn sm" type="submit">Salvar servidor do aviso</button><span className="err" id="vaErr">{erroA}</span></div>
        </form>
      </div>
      <div className="card bi-mt">
        <div className="chead"><h3>Planos</h3><button className="btn ghost sm" data-act="bi-planos-rec" onClick={() => void ac.planosRecomendados()}>Criar planos recomendados</button><button className="btn sm" data-act="bi-plano" onClick={() => ac.abrirPlano(null)}><Icone nome="mais" />Novo plano</button></div>
        {B.planos.length ? (
          <div className="pg-tab">
            <table className="bitab">
              <thead><tr><th>Plano</th><th className="n">Preço</th><th>Período</th><th className="n">Ativos</th><th className="n">Receita aprovada</th><th className="n">Conversão</th><th className="n">Cancelamento</th><th className="n">Permanência</th><th>Recursos mais usados</th><th /></tr></thead>
              <tbody>
                {B.planos.map((p) => {
                  const as = B.assin.filter((a) => a.plano === p.id), at = C.atv.filter((a) => a.plano === p.id).length;
                  const rec = B.pag.filter((g) => g.plano === p.id && g.status === 'aprovado').reduce((s, g) => s + (+g.valor || 0), 0);
                  const ca = as.filter((a) => a.canceladaEm).length;
                  const perm = as.length ? as.reduce((s, a) => s + Math.max(0, (dt(a.canceladaEm || hoje()).getTime() - dt(a.inicio).getTime()) / 864e5), 0) / as.length : null;
                  const us = new Set(as.map((a) => a.uid)), top: Record<string, number> = {};
                  for (const e of B.eventos) if (us.has(e.uid) && e.tipo !== 'acesso') top[e.tipo] = (top[e.tipo] || 0) + 1;
                  return (
                    <tr key={p.id}>
                      <td><b>{p.nome}</b>{p.ativo === false ? <>{' '}<span className="pill">inativo</span></> : null}<br /><small>{`${(p.apps && p.apps.length ? p.apps : ['prato', 'treino']).map((x) => NOME_APP[x as App]).join(' + ')}${p.recursos ? ' · ' + p.recursos : ''}`}</small></td>
                      <td className="n">{RS(p.preco)}</td><td>{p.periodo}</td><td className="n">{at}</td><td className="n">{RS(rec)}</td>
                      <td className="n">{pct(us.size, B.contas.length)}</td><td className="n">{pct(ca, as.length)}</td><td className="n">{perm != null ? n0(perm) + ' d' : '—'}</td>
                      <td><small>{Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => TIPO_EV[k] || k).join(', ') || '—'}</small></td>
                      <td><button className="btn ghost sm" data-act="bi-plano" onClick={() => ac.abrirPlano(p.id)}><Icone nome="edit" /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="note">Crie o primeiro plano para começar os testes.</p>}
      </div>
      <div className="card bi-mt">
        <div className="chead"><h3>{`Assinaturas (${B.assin.length})`}</h3><div className="bi-bts"><button className="btn sm" data-act="bi-simular" disabled={!B.planos.length} onClick={ac.abrirSimular}>Simular assinatura</button><button className="btn sec sm" data-act="bi-csv" onClick={() => ac.exportar('assinaturas')}>CSV</button></div></div>
        <div className="pg-tab">
          <table className="bitab">
            <thead><tr><th>Usuário</th><th>Plano</th><th>Status</th><th>Conta criada</th><th>Início</th><th>Vencimento</th><th className="n">Dias no plano</th><th /></tr></thead>
            <tbody>
              {B.assin.slice().sort((a, b) => ((b.inicio || '') > (a.inicio || '') ? 1 : -1)).slice(0, 150).map((a) => {
                const st = statusAss(a, hoje()), c = B.contas.find((x) => x.uid === a.uid);
                return (
                  <tr key={a.id}>
                    <td>{a.email || a.uid}</td>
                    <td>{nomeP(B, a.plano)}{a.simulada ? <>{' '}<span className="pill">teste</span></> : null}{a.promo ? <>{' '}<span className="pill">oferta</span></> : null}</td>
                    <td><span className={`st ${st}`}>{st}</span>{a.motivoCancel ? <><br /><small>{a.motivoCancel}</small></> : null}</td>
                    <td>{c ? br(diaDe(c.criado)) : '—'}</td><td>{br(a.inicio)}</td><td>{a.vencimento ? br(a.vencimento) : '—'}</td>
                    <td className="n">{n0(Math.max(0, (dt(a.canceladaEm || (st === 'expirada' ? a.vencimento! : hoje())).getTime() - dt(a.inicio).getTime()) / 864e5))}</td>
                    <td className="bi-nowrap">
                      <button className="btn ghost sm" data-act="bi-pagar" title="Simular pagamento" onClick={() => void ac.pagar(a.id)}><Emo e="💳" /></button>
                      {st === 'ativa' ? <button className="btn ghost sm" data-act="bi-cancelar" title="Cancelar" onClick={() => void ac.status(a.id, 'cancelada')}>✕</button> : <button className="btn ghost sm" data-act="bi-reativar" title="Reativar" onClick={() => void ac.status(a.id, 'ativa')}>↺</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card bi-mt">
        <div className="chead"><h3>{`Histórico de pagamentos (${B.pag.length})`}</h3><button className="btn sec sm" data-act="bi-csv" onClick={() => ac.exportar('pagamentos')}>CSV</button></div>
        <div className="pg-tab">
          <table className="bitab">
            <thead><tr><th>Data</th><th>Usuário</th><th>Plano</th><th className="n">Valor</th><th>Status</th><th>Tipo</th></tr></thead>
            <tbody>
              {pagS.length ? pagS.slice(0, 100).map((g) => (
                <tr key={g.id}><td>{br(g.data)}</td><td>{(B.contas.find((c) => c.uid === g.uid) || { email: g.uid }).email || g.uid}</td><td>{nomeP(B, g.plano)}</td><td className="n">{RS(g.valor)}</td><td><span className={`st ${g.status}`}>{g.status}</span></td><td>{g.simulado ? <span className="pill">simulado</span> : g.gateway || 'real'}</td></tr>
              )) : <tr><td colSpan={6} className="note">Nenhum pagamento.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <CuponsAdmin B={B} />
    </>
  );
}
