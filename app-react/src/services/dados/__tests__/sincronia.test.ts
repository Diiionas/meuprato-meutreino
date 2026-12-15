/** Envio para a conta sem travar a tela (dez/2026): gravações sem internet seguem com a cópia do aparelho. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let resolverServidor: (() => void)[] = [];
let recusarServidor: ((e: Error) => void)[] = [];
vi.mock('firebase/firestore', () => {
  const pendente = () => new Promise<void>((ok, erro) => { resolverServidor.push(ok); recusarServidor.push(erro); });
  return {
    collection: () => ({}),
    doc: (_a: unknown, ...p: string[]) => ({ id: p.length ? p[p.length - 1] : 'novo-id' }),
    setDoc: vi.fn(pendente),
    deleteDoc: vi.fn(pendente),
    getDoc: vi.fn(), getDocs: vi.fn(), onSnapshot: vi.fn(), query: vi.fn(), where: vi.fn(),
    waitForPendingWrites: () => Promise.resolve(),
  };
});

const { criarBancoFirestore } = await import('../firestore');
const { pendentes, ouvirErroSincronia, semTravar } = await import('../sincronia');

const online = (v: boolean) => Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => v });

describe('sincronia com a conta', () => {
  beforeEach(() => { resolverServidor = []; recusarServidor = []; vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); online(true); });

  it('sem internet: a gravação segue logo e fica contada até o servidor confirmar', async () => {
    online(false);
    const b = criarBancoFirestore({} as never);
    await vi.advanceTimersByTimeAsync(0);
    let seguiu = false;
    void b.gravar('users/u/sessoes/s1', { a: 1 }).then(() => { seguiu = true; });
    await vi.advanceTimersByTimeAsync(300);
    expect(seguiu).toBe(true);
    expect(pendentes()).toBe(1);
    resolverServidor.forEach((f) => f());
    await vi.advanceTimersByTimeAsync(0);
    expect(pendentes()).toBe(0);
  });

  it('adicionar devolve o id criado no aparelho, sem esperar o servidor', async () => {
    online(false);
    const b = criarBancoFirestore({} as never);
    const p = b.adicionar('users/u/regs', { a: 1 });
    await vi.advanceTimersByTimeAsync(300);
    expect(await p).toBe('novo-id');
    resolverServidor.forEach((f) => f());
  });

  it('com internet: espera a confirmação e uma recusa rápida chega como erro a quem gravou', async () => {
    online(true);
    const b = criarBancoFirestore({} as never);
    const p = b.gravar('users/u/x', { a: 1 });
    const pego = p.catch((e: Error) => e.message);
    recusarServidor.at(-1)!(new Error('permissão negada'));
    expect(await pego).toBe('permissão negada');
  });

  it('recusa depois que a tela já seguiu: avisa os ouvintes de erro', async () => {
    online(true);
    const erros: unknown[] = [];
    const parar = ouvirErroSincronia((e) => erros.push(e));
    let recusa!: (e: Error) => void;
    const p = semTravar(new Promise<void>((_, e) => { recusa = e; }), 1000);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await p).toBeUndefined();
    recusa(new Error('recusada'));
    await vi.advanceTimersByTimeAsync(0);
    expect(erros).toHaveLength(1);
    parar();
  });
});
