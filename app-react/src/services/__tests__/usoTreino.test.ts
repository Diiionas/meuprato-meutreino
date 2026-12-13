/** Registro de uso do MeuTreino: os mesmos documentos (caminho e campos) que o original grava em eventos/ e contas/. */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../tools/oraculo-treino.mjs';

/* eslint-disable @typescript-eslint/no-explicit-any */
const meus: any[] = [];
vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, ...p: string[]) => ({ p: p.join('/') }),
  getDoc: async () => ({ exists: () => false, data: () => ({}) }),
  setDoc: async (r: { p: string }, o: unknown, m?: unknown) => { meus.push([r.p, o, m ?? null]); },
  increment: (n: number) => ({ inc: n }),
}));
import { configurarUso, logErro, registrarConta, registrarEvento } from '../uso';

let W: any, O: any;
const deles: any[] = [];
beforeAll(() => {
  W = carregarOriginal(); O = W.__O;
  O.doc = (_db: unknown, ...p: string[]) => ({ p: p.join('/') });
  O.getDoc = async () => ({ exists: () => false, data: () => ({}) });
  O.setDoc = async (r: { p: string }, o: unknown, m?: unknown) => { deles.push([r.p, o, m ?? null]); };
});
afterAll(() => { try { W.clearInterval(O.tAtivo); } catch { /* sem timer */ } });
// a hora (em) e a parte aleatória do id mudam a cada chamada: compara o formato
const limpa = (L: any[]) => L.map(([p, o, m]) => {
  const x = JSON.parse(JSON.stringify(o));
  for (const k of ['em', 'ultimo', 'criado', 'ult_treino']) if (k in x) { expect(String(x[k])).toMatch(/^\d{4}-\d\d-\d\dT/); x[k] = 'ISO'; }
  return [p.replace(/^(eventos\/u1_)[a-z0-9]+$/, '$1*'), x, m];
});

describe('registro de uso do MeuTreino', () => {
  it('eventos, eventos por dia, erros e conta iguais ao original', async () => {
    O.S.demo = false; O.S.uid = 'u1'; O.S.nome = 'Ana'; O.S.view = 'perfil'; O.FDB = {};
    configurarUso({ app: 'treino', uid: 'u1', demo: false, db: {} as never, nome: 'Ana', view: 'perfil' });
    const casos: [string, Record<string, unknown>?][] = [
      ['pix_gerado', { plano: 'Mensal' }], ['pix_pago'], ['assinatura_cancelada'], ['lembretes_baixados', { n: 3 }],
      ['biblioteca'], ['biblioteca'], ['acesso'], ['acesso'],
      ['x', { a: 'y'.repeat(80), b: 2, c: true, d: { z: 1 }, e: 5, f: 6 }], ['t'.repeat(50)],
    ];
    for (const [t, d] of casos) { await O.registrarEvento(t, d); await registrarEvento(t, d); }
    O.logErro('Falha  X\nlinha', 'a.js:3'); logErro('Falha  X\nlinha', 'a.js:3');
    O.logErro('Falha  X\nlinha', 'a.js:3'); logErro('Falha  X\nlinha', 'a.js:3');
    W.localStorage.clear(); localStorage.clear();
    await O.registrarConta({ uid: 'u1', email: 'a@b.c', displayName: 'Ana' });
    await registrarConta({ uid: 'u1', email: 'a@b.c', nome: 'Ana' });
    await new Promise((r) => setTimeout(r, 30));
    expect(meus.length).toBeGreaterThan(10);
    expect(limpa(meus)).toEqual(limpa(deles));
    // na demonstração e sem conta não grava nada
    const n = meus.length;
    configurarUso({ demo: true }); await registrarEvento('pix_pago');
    configurarUso({ demo: false, uid: null, db: null }); await registrarEvento('pix_pago');
    expect(meus.length).toBe(n);
  });
});
