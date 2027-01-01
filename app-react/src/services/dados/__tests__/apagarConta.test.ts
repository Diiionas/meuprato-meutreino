import { expect, it } from 'vitest';
import { apagarDados, PRIV_COLS } from '../apagarConta';
import type { Banco } from '../banco';

/** banco de mentira: guarda os caminhos e falha onde o teste pedir */
function banco(falha?: { em: RegExp; code: string }) {
  const D = new Map<string, Record<string, unknown>>();
  for (const u of ['eu', 'outra']) {
    for (const c of PRIV_COLS) D.set(`users/${u}/${c}/1`, {});
    for (const k of [`users/${u}`, `users/${u}/dados/plano`, `users/${u}/treino/config`, `users/${u}/treino/plano`, `contas/${u}`, `privado/${u}`]) D.set(k, {});
    D.set(`comentarios/${u}1`, { uid: u });
  }
  const b = {
    listar: async (c: string, f?: { campo: string; valor: unknown }) => [...D].filter(([k, v]) => k.startsWith(c + '/') && !k.slice(c.length + 1).includes('/') && (!f || v[f.campo] === f.valor)).map(([k, data]) => ({ id: k.split('/').pop()!, data })),
    apagar: async (k: string) => { if (falha?.em.test(k)) throw Object.assign(new Error(falha.code), { code: falha.code }); D.delete(k); },
  } as unknown as Banco;
  return { b, D };
}
it('apaga tudo da pessoa, com os comentários, e nada das outras', async () => {
  const { b, D } = banco(), antes = [...D.keys()].filter((k) => /outra/.test(k));
  expect(await apagarDados(b, 'eu')).toBe(true);
  expect([...D.keys()]).toEqual(antes);
});
it('falha no CPF ou no resumo da conta não passa em silêncio', async () => {
  for (const em of [/^privado/, /^contas/]) await expect(apagarDados(banco({ em, code: 'unavailable' }).b, 'eu')).rejects.toThrow('unavailable');
});
it('comentário: sem permissão segue e avisa; sem internet para antes de apagar o resto', async () => {
  const a = banco({ em: /^comentarios/, code: 'permission-denied' });
  expect(await apagarDados(a.b, 'eu')).toBe(false);
  expect(a.D.has('users/eu')).toBe(false);
  const c = banco({ em: /^comentarios/, code: 'unavailable' });
  await expect(apagarDados(c.b, 'eu')).rejects.toThrow();
  expect(c.D.has('users/eu')).toBe(true);
});
