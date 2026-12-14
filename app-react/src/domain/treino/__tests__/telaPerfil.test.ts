// @vitest-environment node
/** MeuTreino: tela Perfil, assistente (telas e leitura do formulário) e diálogos iguais ao original. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { addD, hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { REG } from '../dados/regras';
import { gerarPlano } from '../montagem';
import type { CtxHist } from '../sessoes';
import { depoisTela } from '../dobra';
import { coletaEtapa, meuPlanoHtml, perfilHtml, verTreinoHtml, wizHtml } from '../telaPerfil';

/* eslint-disable @typescript-eslint/no-explicit-any */
let W: any, O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const pick = <T,>(r: () => number, L: readonly T[]): T => L[Math.floor(r() * L.length)]!;
const sub = <T,>(r: () => number, L: readonly T[], p: number): T[] => L.filter(() => r() < p);
beforeAll(() => { W = carregarOriginal(); O = W.__O; (globalThis as any).document = W.document; (globalThis as any).I18N = W.I18N; O.evento = () => {}; });
const ser = (h: string) => { const d = W.document.createElement('section'); d.innerHTML = h; return d.innerHTML; };
const HJ = hoje();

function perfil(r: () => number, DB: Record<string, any>) {
  const cfg: any = { ...clone(DB['users/demo/treino/config']), nivel: pick(r, ['Iniciante', 'Intermediário', 'Avançado']), diasSem: sub(r, [0, 1, 2, 3, 4, 5, 6], 0.5), estiloT: pick(r, ['trad', 'func', 'cross', 'calis', 'hib']), estilo: pick(r, ['auto', 'fb', 'ul', 'func', 'abcd']), eqPref: sub(r, ['h', 'b', 'm', 'k', 'e'], 0.4).join(''), locais: pick(r, [['academia'], ['casa', 'academia'], ['livre']]), casaEq: sub(r, ['h', 'k', 'e', 'f'], 0.5).join('') };
  if (r() < 0.4) { const reg = pick(r, ['lombar', 'joelho', 'ombro', 'punho']); cfg.dores = [{ reg, lado: REG[reg]!.lado ? 'dir' : '', ponto: r() < 0.3 ? 'Desce pela perna' : 'Frente', int: Math.floor(r() * 10), provoca: [], alertas: r() < 0.2 ? ['febre'] : [] }]; }
  else if (r() < 0.3) { delete cfg.dores; cfg.lims = sub(r, ['O', 'J', 'L', 'P'], 0.5).join(''); }
  if (r() < 0.3) cfg.esp = sub(r, ['g', 'h', 'o', 'd'], 0.5);
  if (r() < 0.4) cfg.mods = sub(r, ['musc', 'corrida', 'ciclismo', 'lutas', 'danca'], 0.4);
  if (r() < 0.3) cfg.som = false;
  if (r() < 0.3) cfg.assim = { tipo: 'forca', reg: 'bracos', lado: 'dir' };
  if (r() < 0.3) cfg.parq = [true, false, true];
  const cad = { ...DB['users/demo'].cad, idade: String(pick(r, [25, 70])), objetivo: pick(r, ['Hipertrofia', 'Emagrecimento']), ...(r() < 0.2 ? { perfis: 'Gestante, Pressão alta' } : {}) };
  const base: CtxHist = { cad, cfg, plano: null, hoje: HJ, sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: r() < 0.5 ? {} : { treino: false, nutricao: r() < 0.5 }, dieta: null };
  const plano: any = r() < 0.15 ? null : gerarPlano(base);
  if (plano && r() < 0.5) { plano.alterado = addD(HJ, -2); plano.motivo = pick(r, ['rotina', 'dor', 'restaurado', 'objetivo']); }
  const treinos = r() < 0.5 ? [] : Array.from({ length: 1 + Math.floor(r() * 3) }, (_, i) => ({ id: 't' + i, nome: 'Treino ' + i, criado: addD(HJ, -60), ate: addD(HJ, -10 * i), motivo: pick(r, ['rotina', 'grupos', '']), arquivado: '2026-0' + (i + 1) + '-01', plano: clone(plano || gerarPlano(base)) }));
  return { c: { ...base, plano } as CtxHist, treinos };
}

// comparação com o app original: regras novas de dez/2026 desligadas (ver compat.ts)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });

describe('Perfil', () => {
  it('tela, assistente, treinos anteriores e leitura do formulário em 120 perfis', async () => {
    try {
      const r = rng(81);
      const DB = semearDemoTreino() as Record<string, any>;
      const el = W.document.getElementById('v-perfil');
      for (let i = 0; i < 120; i++) {
        const { c, treinos } = perfil(r, DB), u = r() < 0.3 ? 'lb' : 'kg', tema = pick(r, ['light', 'dark', 'auto']), modsMudou = r() < 0.3, consent = r() < 0.5 ? { em: '2026-05-04T10:00:00Z' } : null, email = 'ana@ex.com';
        const st = () => Object.assign(O.S, clone({ cad: c.cad, cfg: c.cfg, plano: c.plano, integra: c.integra, sess: {}, aero: {}, treinos, consent, modsMudou, unid: u, email, wiz: null, minhas: [], vendas: null }));
        W.document.documentElement.dataset.theme = tema;
        st();
        if (c.plano && c.cfg.criado) {
          O.renderPerfil();
          const o = { email, u: u as any, tema, treinos, consent, modsMudou, vendas: null, agoraMs: Date.now() };
          { const a = ser(perfilHtml(c, o)), b = el.innerHTML; let q = 0; while (q < a.length && a[q] === b[q]) q++; expect(JSON.stringify(a.slice(q - 20, q + 300)), `${i}`).toBe(JSON.stringify(b.slice(q - 20, q + 300))); }
          if (i < 40) {
            await new Promise((ok) => setTimeout(ok, 40)); await new Promise((ok) => setTimeout(ok, 40));
            const meu = W.document.createElement('section'); meu.id = 'v-perfil'; meu.innerHTML = perfilHtml(c, o);
            depoisTela(meu);
            expect(meu.innerHTML, `${i} depois`).toBe(el.innerHTML);
            st();
          }
          if (treinos.length) { let html = ''; O.abrir = (h: string) => { html = h; }; O.verTreino(treinos[0]); expect(ser(verTreinoHtml(c, treinos[0] as any)), `${i} ver`).toBe(ser(html)); }
        }
        for (const k of [0, 1, 2]) {
          st(); O.S.wiz = k;
          O.renderPerfil();
          expect(ser(wizHtml(c, k, u as any)), `${i} wiz ${k}`).toBe(el.innerHTML);
          // preenche o formulário de um jeito aleatório e compara o que cada um lê
          for (const inp of el.querySelectorAll('input[type=checkbox],input[type=radio]')) inp.checked = r() < 0.4;
          for (const sel of el.querySelectorAll('select')) sel.selectedIndex = Math.floor(r() * sel.options.length);
          const tx: Record<string, string> = { w_idade: pick(r, ['', '30', '8', '45']), w_peso: pick(r, ['', '72,5', '20', '180']), w_altura: pick(r, ['170', '', '300']) };
          for (const [id, v] of Object.entries(tx)) { const e = W.document.getElementById(id); if (e) e.value = v; }
          const leitor = { v: (id: string) => W.document.getElementById(id)?.value?.trim() ?? '', chk: (n: string) => [...W.document.querySelectorAll(`input[name="${n}"]:checked`)].map((x: any) => x.value) };
          const meu = coletaEtapa(c, k, leitor, u as any);
          const antes = clone({ cad: O.S.cad, cfg: O.S.cfg });
          const err = O.coletaEtapa(k);
          if (typeof meu === 'string') { expect(meu, `${i} coleta ${k}`).toBe(err); continue; }
          expect(err, `${i} coleta ${k} erro`).toBe('');
          const cad = { ...antes.cad, ...meu.cad }, cfg: any = { ...antes.cfg, ...meu.cfg };
          for (const t of meu.tirar || []) delete cfg[t];
          if (k === 2) cfg.lims = O.letrasDor();
          { const a = JSON.stringify(clone({ cad, cfg })), b = JSON.stringify(clone({ cad: O.S.cad, cfg: O.S.cfg })); let q = 0; while (q < a.length && a[q] === b[q]) q++; expect(a.slice(q - 30, q + 80), `${i} coleta ${k} dados`).toBe(b.slice(q - 30, q + 80)); }
        }
      }
    } catch (e) { const x = new Error(String((e as Error).message).slice(0, 4000)); x.stack = x.message; throw x; }
  });
  it('"Seu plano" em 400 situações de assinatura', () => {
    try {
      const r = rng(83);
      for (let i = 0; i < 400; i++) {
        const vendas = r() < 0.15 ? null : { teste: r() < 0.5, bloquear: r() < 0.5, diasTeste: pick(r, [7, 14]), ...(r() < 0.4 ? { gateway: 'mercadopago' } : {}) };
        const st = pick(r, ['ativa', 'pendente', 'recusado', 'pausada', 'cancelada', 'expirada']);
        const minhas = r() < 0.4 ? [] : [{ id: 'as' + i, uid: 'u', plano: 'p1', planoNome: pick(r, ['Mensal', 'Anual <A>']), apps: pick(r, [['prato', 'treino'], ['treino']]), periodo: pick(r, ['mensal', 'anual']), status: st, tipo: r() < 0.4 ? 'pix' : 'cartao', gateway: pick(r, ['mercadopago', 'simulado']), vencimento: addD(HJ, Math.floor(r() * 40) - 10), ...(r() < 0.5 ? { proximaCobranca: addD(HJ, 20) } : {}), valor: pick(r, [19.9, 199, undefined]), simulada: r() < 0.3, criado: new Date(Date.now() - Math.floor(r() * 5) * 36e5).toISOString(), ...(r() < 0.2 ? { promo: true, promoAte: addD(HJ, 30) } : {}) }];
        const E = { vendas, minhas, testeIni: r() < 0.5 ? addD(HJ, -Math.floor(r() * 10)) : null, admin: r() < 0.2, demo: false };
        Object.assign(O.S, clone({ vendas: vendas || undefined, minhas, testeIni: E.testeIni, admin: E.admin }));
        if (!vendas) delete O.S.vendas;
        expect(ser(meuPlanoHtml(vendas ? E as any : (minhas.length ? { ...E, vendas: {} } as any : null), HJ, Date.now())), `${i}`).toBe(ser(O.meuPlanoHtml()));
      }
    } catch (e) { const x = new Error(String((e as Error).message).slice(0, 4000)); x.stack = x.message; throw x; }
  });
});
