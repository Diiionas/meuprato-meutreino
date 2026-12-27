/** Aviso do fim do descanso por notificação: acompanha o cronômetro, e as Configurações ligam, desligam e testam. */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const SERVIDOR = 'https://aviso.exemplo.dev';
const h = vi.hoisted(() => ({ servidorAviso: '' as string | undefined }));
vi.mock('../../../features/assinaturas/Vendas', () => ({ useVendas: () => ({ E: { vendas: { servidorAviso: h.servidorAviso } } }) }));

type Pedido = [rota: string, segundos: number | undefined];
let pedidos: Pedido[], vezes: number[], permissao: string, resposta: string, inscrito: boolean, reg: Record<string, unknown>;
let A: typeof import('../avisoDescanso'), D: typeof import('../descanso'), S: typeof import('../SecaoAvisoDescanso');
const assentar = () => act(async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); });

beforeEach(async () => {
  vi.resetModules();
  localStorage.clear();
  pedidos = []; vezes = []; permissao = 'default'; resposta = 'granted'; inscrito = false; h.servidorAviso = SERVIDOR;
  const sub = { endpoint: 'https://web.push.apple.com/x', unsubscribe: async () => { inscrito = false; return true; } };
  reg = { active: {}, installing: null, waiting: null, pushManager: { getSubscription: async () => (inscrito ? sub : null), subscribe: async () => { inscrito = true; return sub; } } };
  Object.defineProperty(navigator, 'serviceWorker', { value: { getRegistration: async () => reg }, configurable: true });
  vi.stubGlobal('PushManager', class {});
  vi.stubGlobal('Notification', { get permission() { return permissao; }, requestPermission: async () => (permissao = resposta) });
  vi.stubGlobal('caches', { open: async () => ({ put: async () => {} }) });
  vi.stubGlobal('fetch', async (u: string, i?: RequestInit) => {
    if (u.endsWith('/api/chave')) return Response.json({ chave: 'AAAA' });
    const c = JSON.parse(String(i!.body));
    pedidos.push([u.replace(SERVIDOR + '/api/', ''), c.segundos && Math.round(c.segundos)]); vezes.push(c.vez);
    return Response.json({ ok: true });
  });
  A = await import('../avisoDescanso'); D = await import('../descanso'); S = await import('../SecaoAvisoDescanso');
  A.configurarAviso(SERVIDOR);
  const ini = Date.now();
  let pausa: import('../descanso').PausaTreino | undefined;
  D.configurarDescanso({ toast: () => {}, ativo: () => true, sessao: () => ({ ini, pausa }), salvarPausa: (p) => { pausa = p; } });
});
afterEach(async () => { D.encerrarRelogio(); await assentar(); cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); Reflect.deleteProperty(navigator, 'serviceWorker'); Reflect.deleteProperty(navigator, 'standalone'); });

describe('aviso junto com o cronômetro', () => {
  it('agenda, muda, pausa, retoma e cancela, sempre em ordem', async () => {
    expect(await A.ligarAviso()).toBe('');
    D.iniciaTimer(60); await assentar();
    D.ajustarDescanso(15); await assentar();
    D.pausar(); await assentar();
    D.retomar(); await assentar();
    D.pularDescanso(); await assentar();
    expect(pedidos).toEqual([['agendar', 60], ['agendar', 75], ['cancelar', undefined], ['agendar', 75], ['cancelar', undefined]]);
    expect([...vezes].sort((a, b) => a - b)).toEqual(vezes);
    expect(new Set(vezes).size).toBe(vezes.length);
  });
  it('o descanso que acaba sozinho não cancela o aviso', async () => {
    await A.ligarAviso();
    D.iniciaTimer(60); await assentar();
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000);
    D.tickTimer(); D.encerrarRelogio(); await assentar();
    vi.mocked(Date.now).mockRestore();
    expect(pedidos).toEqual([['agendar', 60]]);
  });
  it('desligado ou sem servidor, nada sai do aparelho', async () => {
    D.iniciaTimer(60); D.pularDescanso(); await assentar();
    A.configurarAviso('');
    expect(A.situacaoAviso()).toBe('indisponivel');
    expect(pedidos).toEqual([]);
  });
  it('depois de atualizar o app, pede para fechar e abrir', async () => {
    reg.waiting = {};
    expect(await A.ligarAviso()).toContain('Feche o MeuTreino por completo');
    expect(A.situacaoAviso()).toBe('desligado');
  });
});

describe('seção nas Configurações', () => {
  const botao = (name: string) => screen.getByRole('button', { name });
  it('liga, testa e desliga', async () => {
    render(<S.SecaoAvisoDescanso />);
    expect(botao('Desligado')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(botao('Ligado'));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Aviso ligado.'));
    fireEvent.click(botao('Testar em 10 segundos'));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Apague a tela agora'));
    expect(pedidos).toEqual([['agendar', 10]]);
    fireEvent.click(botao('Desligado'));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Aviso desligado.'));
    expect(pedidos.at(-1)![0]).toBe('cancelar');
    expect(inscrito).toBe(false);
  });
  it('permissão negada mostra como liberar', async () => {
    resposta = 'denied';
    render(<S.SecaoAvisoDescanso />);
    fireEvent.click(botao('Ligado'));
    await waitFor(() => expect(screen.getByText(/estão bloqueadas/)).toBeTruthy());
  });
  it('iPhone fora da Tela de Início recebe a orientação de instalar; sem servidor, a seção some', () => {
    Object.defineProperty(navigator, 'standalone', { value: false, configurable: true });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true });
    const r = render(<S.SecaoAvisoDescanso />);
    expect(screen.getByText(/Adicionar à Tela de Início/)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    Reflect.deleteProperty(navigator, 'maxTouchPoints');
    r.unmount(); h.servidorAviso = undefined;
    const { container } = render(<S.SecaoAvisoDescanso />);
    expect(container.innerHTML).toBe('');
  });
});
