// @vitest-environment node
/** Equivalência com o original: acesso, teste grátis, oferta e avisos do plano. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { COMPAT } from '../treino/compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../tools/oraculo.mjs';
import { assAtiva, assRecente, avisoPlanoInfo, diasDepois, diasRestantes, emTeste, fimTeste, promoAtiva, stAss, temAcesso, type Assinatura, type EstadoVendas } from '../assinaturas/regras';
import { hoje } from '../../shared/lib/format';

/* eslint-disable @typescript-eslint/no-explicit-any */
let O: any;
beforeAll(() => { O = carregarOriginal().__O; });
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
const json = (x: unknown) => JSON.parse(JSON.stringify(x ?? null));

describe('assinaturas iguais ao original', () => {
  it('1500 situações aleatórias', () => {
    const r = rng(11);
    const pick = <T,>(L: readonly T[]) => L[Math.floor(r() * L.length)]!;
    const hj = hoje();
    for (let n = 0; n < 1500; n++) {
      const d = () => diasDepois(hj, Math.floor(r() * 80) - 40);
      const minhas: Assinatura[] = Array.from({ length: Math.floor(r() * 3) }, (_, i) => {
        const a: Assinatura = { id: 'a' + n + i, status: pick(['ativa', 'pendente', 'recusado', 'pausada', 'cancelada']), vencimento: r() < 0.9 ? d() : undefined, criado: d() + 'T10:00:00Z', tipo: r() < 0.3 ? 'pix' : undefined, gateway: pick(['mercadopago', 'simulado', undefined]), simulada: r() < 0.3, apps: r() < 0.3 ? [pick(['prato', 'treino'] as const)] : undefined, proximaCobranca: r() < 0.3 ? d() : undefined, promo: r() < 0.1, pixExpira: r() < 0.5 ? new Date(Date.now() + (r() - 0.5) * 864e5).toISOString() : undefined };
        if (r() < 0.4) a.valor = 9.9;
        if (r() < 0.1) a.por = 'admin';
        return a;
      });
      const E: EstadoVendas = { vendas: r() < 0.1 ? null : { teste: r() < 0.5, bloquear: r() < 0.6, diasTeste: r() < 0.5 ? undefined : Math.floor(r() * 15), gateway: r() < 0.5 ? 'mercadopago' : undefined, promo: r() < 0.4 ? { plano: 'p1', preco: r() < 0.9 ? 4.9 : 0, meses: 2, validade: r() < 0.5 ? 3 : undefined } : null }, minhas, testeIni: r() < 0.8 ? d() : null, admin: r() < 0.1, demo: r() < 0.1 };
      Object.assign(O.S, json({ vendas: E.vendas, minhas: E.minhas, testeIni: E.testeIni, admin: E.admin, demo: E.demo, demoBloq: undefined }));
      for (const a of minhas) expect(stAss(a, hj)).toBe(O.stAss(json(a)));
      for (const app of [null, 'prato', 'treino'] as const) expect(json(assAtiva(E, app, hj))).toEqual(json(O.assAtiva(app)));
      expect(temAcesso(E, 'prato', hj)).toBe(O.temAcesso('prato'));
      expect(emTeste(E, hj)).toBe(O.emTeste());
      expect(fimTeste(E)).toBe(O.fimTeste());
      expect(diasRestantes(E, hj)).toBe(O.diasRestantes());
      expect(json(promoAtiva(E, hj))).toEqual(json(O.promoAtiva()));
      expect(json(assRecente(E, 'prato', Date.now()))).toEqual(json(O.assRecente()));
      expect(json(avisoPlanoInfo(E, 'prato', hj, Date.now()))).toEqual(json(O.avisoPlanoInfo()));
    }
  });
});

// comparação com o original, que tinha 7 dias de teste grátis por padrão (desde dez/2026 o padrão é sem teste)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('sem teste grátis por padrão (dez/2026)', () => {
  it('sem dias de teste configurados: nada de teste, cobrança vale desde a criação da conta', () => {
    COMPAT.original = false;
    const hj = '2026-12-14', E: EstadoVendas = { vendas: { bloquear: true }, minhas: [], testeIni: hj, admin: false, demo: false };
    expect(emTeste(E, hj)).toBe(false);
    expect(temAcesso(E, 'prato', hj)).toBe(false);
    expect(fimTeste(E)).toBe(hj);
    const com7: EstadoVendas = { ...E, vendas: { bloquear: true, diasTeste: 7 } };
    expect(emTeste(com7, hj)).toBe(true);
    COMPAT.original = true;
  });
});
