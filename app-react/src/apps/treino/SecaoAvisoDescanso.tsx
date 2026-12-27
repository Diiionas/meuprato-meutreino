/** Seção "Aviso do descanso" das Configurações do MeuTreino: liga, desliga e testa a notificação. */
import { useState } from 'react';
import { useVendas } from '../../features/assinaturas/Vendas';
import { configurarAviso, desligarAviso, ligarAviso, situacaoAviso, testarAviso } from './avisoDescanso';
import { descansoAtivo } from './descanso';

const DICAS = {
  instalar: 'No iPhone, o aviso só funciona no app instalado. No Safari, toque em Compartilhar e em Adicionar à Tela de Início. Depois abra o MeuTreino pelo ícone novo e ligue o aviso aqui.',
  semSuporte: 'Este navegador não recebe avisos. No iPhone, é preciso o iOS 16.4 ou mais novo.',
  bloqueado: 'As notificações estão bloqueadas. Libere nos Ajustes do celular, em Notificações, MeuTreino.',
  desligado: 'O celular avisa quando o descanso acaba, mesmo com a tela apagada ou em outro app.',
  ligado: 'O som é o de notificação do celular. No modo silencioso ele não toca, e sem internet o aviso não chega.',
};

export function SecaoAvisoDescanso() {
  const vd = useVendas();
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState('');
  configurarAviso(vd.E.vendas?.servidorAviso);
  const st = situacaoAviso();
  if (st === 'indisponivel') return null;
  const ligado = st === 'ligado';
  const fazer = async (f: () => Promise<string>) => {
    setOcupado(true);
    setMsg('');
    setMsg(await f());
    setOcupado(false);
  };
  const mudar = (on: boolean) => {
    if (on !== ligado) void fazer(on ? async () => (await ligarAviso()) || 'Aviso ligado.' : async () => { await desligarAviso(); return 'Aviso desligado.'; });
  };
  const testar = () => {
    if (descansoAtivo()) { setMsg('Espere o descanso terminar para testar.'); return; }
    void fazer(async () => ((await testarAviso()) ? 'Apague a tela agora: o aviso chega em 10 segundos.' : 'O servidor do aviso não respondeu. Confira a internet e tente de novo.'));
  };
  return (
    <section className="sd" aria-labelledby="sdTitulo">
      <h3 id="sdTitulo">Aviso do descanso</h3>
      <div className="mt-settings-group">
        <div className="mt-settings-row">
          {(ligado || st === 'desligado') && (
            <div className="mt-settings-seg" role="group" aria-label="Aviso do descanso">
              <button type="button" disabled={ocupado} aria-pressed={ligado} onClick={() => mudar(true)}>Ligado</button>
              <button type="button" disabled={ocupado} aria-pressed={!ligado} onClick={() => mudar(false)}>Desligado</button>
            </div>
          )}
          <small>{DICAS[st]}</small>
          {ligado && <button type="button" className="btn sec sm" disabled={ocupado} onClick={testar}>Testar em 10 segundos</button>}
          <small role="status">{msg}</small>
        </div>
      </div>
    </section>
  );
}
