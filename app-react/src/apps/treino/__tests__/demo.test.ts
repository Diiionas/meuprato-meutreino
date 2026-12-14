// @vitest-environment node
/** MeuTreino: a demonstração grava os mesmos documentos que o original (conta, configuração, plano, sessões e aeróbios). */
import { describe, expect, it, afterAll, beforeAll } from 'vitest';
import { COMPAT } from '../../../domain/treino/compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { mensagemErro } from '../../../features/conta/autenticacao';
import { semearDemoTreino } from '../demo';

// comparação com o app original: regras novas de dez/2026 desligadas (ver compat.ts)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('demonstração do MeuTreino', () => {
  it('mesmos documentos do semearDemo original', () => {
    const O = carregarOriginal().__O;
    O.S.plano = null;
    const DB = O.usarMemoria();
    O.semearDemo(DB);
    const meu = semearDemoTreino();
    expect(Object.keys(meu).sort()).toEqual(Object.keys(DB).sort());
    expect(JSON.parse(JSON.stringify(meu))).toEqual(JSON.parse(JSON.stringify(DB)));
    expect(Object.keys(meu).filter((k) => k.includes('/sessoes/')).length).toBeGreaterThan(10);
  });
  it('mensagem de conta já existente cita o MeuPrato só no MeuTreino', () => {
    const e = { code: 'auth/email-already-in-use' };
    expect(mensagemErro(e, 'treino')).toBe('Já existe uma conta com este e-mail (talvez do MeuPrato). Use "Entrar".');
    expect(mensagemErro(e)).toBe('Já existe uma conta com este e-mail. Use "Entrar".');
    expect(mensagemErro({ code: 'auth/wrong-password' }, 'treino')).toBe('Senha incorreta. Confira e tente de novo.');
  });
});
