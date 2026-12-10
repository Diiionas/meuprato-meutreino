// @vitest-environment node
import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo.mjs';
import { semearDemo } from '../semente';
import { criarBancoMemoria } from '../../../services/dados/memoria';

describe('modo demonstração', () => {
  it('semeia exatamente os mesmos documentos do original', () => {
    const O = carregarOriginal().__O;
    const DB: Record<string, unknown> = {};
    O.semearDemo(DB);
    const meu = semearDemo();
    expect(Object.keys(meu).sort()).toEqual(Object.keys(DB).sort());
    // datas de criação em ISO têm milissegundos diferentes: compara só o dia
    const semHora = (o: unknown) => JSON.parse(JSON.stringify(o), (_k, v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? v.slice(0, 10) : v));
    expect(semHora(meu)).toEqual(semHora(DB));
  });

  it('banco em memória: grava, mescla, lista, filtra e avisa quem observa', async () => {
    const b = criarBancoMemoria({ 'users/a': { x: 1 } });
    await b.gravar('users/a', { y: 2 }, { merge: true });
    expect(await b.ler('users/a')).toEqual({ x: 1, y: 2 });
    await b.gravar('users/a', { z: 3 });
    expect(await b.ler('users/a')).toEqual({ z: 3 });
    const vistos: number[] = [];
    const parar = b.observar('comentarios', (d) => vistos.push(d.length), { campo: 'uid', valor: 'u1' });
    await new Promise((r) => setTimeout(r, 5));
    await b.adicionar('comentarios', { uid: 'u1' });
    await b.adicionar('comentarios', { uid: 'u2' });
    parar();
    await b.adicionar('comentarios', { uid: 'u1' });
    expect(vistos).toEqual([0, 1, 1]);
    expect((await b.listar('comentarios')).length).toBe(3);
  });
});
