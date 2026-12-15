// @vitest-environment node
/** MeuTreino: tela Cardio, sugestão do dia, plano de corrida e diálogos iguais ao original. */
import { beforeAll, describe, expect, it, afterAll } from 'vitest';
import { COMPAT } from '../compat';
// @ts-expect-error módulo JS de ferramenta (sem tipos)
import { carregarOriginal } from '../../../../tools/oraculo-treino.mjs';
import { addD, hoje } from '../../../shared/lib/format';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { ACAD, AERO, AQ_MODS, CR_META, METODOS } from '../dados/aerobio';
import { REG } from '../dados/regras';
import { gerarPlano } from '../montagem';
import type { CtxHist } from '../sessoes';
import { depoisTela } from '../dobra';
import { aerobioHtml, crSemana, dlgAeroPrefHtml, dlgAeroRegHtml, dlgCardioHtml, dlgCorridaHtml, type EstadoCardio } from '../cardio';

/* eslint-disable @typescript-eslint/no-explicit-any */
let W: any, O: any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
const pick = <T,>(r: () => number, L: readonly T[]): T => L[Math.floor(r() * L.length)]!;
const sub = <T,>(r: () => number, L: readonly T[], p: number): T[] => L.filter(() => r() < p);
beforeAll(() => { W = carregarOriginal(); O = W.__O; (globalThis as any).document = W.document; O.evento = () => {}; });
const ser = (h: string) => { const d = W.document.createElement('section'); d.innerHTML = h; return d.innerHTML; };
const IDS = [...AERO.map((a) => a.id), ...ACAD.map((a) => a.id), 'outro'];

function perfil(r: () => number, DB: Record<string, any>, sess: Record<string, any>) {
  const cfg: any = { ...clone(DB['users/demo/treino/config']), nivel: pick(r, ['Iniciante', 'Intermediário', 'Avançado']), diasSem: [0, 1, 2, 3, 4, 5, 6].filter(() => r() < 0.5), locais: pick(r, [['academia'], ['casa'], ['livre', 'academia'], ['condominio']]) };
  if (r() < 0.3) { const reg = pick(r, ['lombar', 'joelho', 'ombro', 'tornozelo']); cfg.dores = [{ reg, provoca: (REG[reg]?.mov || []).map((m: any) => m[0]).filter(() => r() < 0.5) }]; }
  if (r() < 0.25) cfg.esp = sub(r, ['g', 'h', 'o'], 0.5);
  if (r() < 0.5) cfg.aero = { locais: sub(r, ['piscina', 'bicicleta', 'corda', 'aula'], 0.5), gosta: sub(r, AERO.map((a) => a.id), 0.15), evita: sub(r, AERO.map((a) => a.id), 0.1) };
  if (r() < 0.4) cfg.mods = sub(r, ['corrida', 'ciclismo', 'natacao', 'lutas', 'coletivos'], 0.4);
  if (r() < 0.4) cfg.corrida = { meta: pick(r, Object.keys(CR_META)), nivel: Math.floor(r() * 3), dias: 3 + Math.floor(r() * 3), ini: addD(hoje(), -Math.floor(r() * 120)), ...(r() < 0.4 ? { fcRep: 50 + Math.floor(r() * 20) } : {}) };
  const cad = { ...DB['users/demo'].cad, idade: String(pick(r, [22, 35, 50, 67])), sexo: pick(r, ['Feminino', 'Masculino']), peso: String(pick(r, [55, 80, 110])), objetivo: pick(r, ['Hipertrofia', 'Emagrecimento', 'Desempenho esportivo', 'Recomposição corporal', 'Manutenção']) };
  const aero: Record<string, any> = {};
  const n = r() < 0.15 ? 0 : Math.floor(r() * 25);
  for (let i = 0; i < n; i++) {
    const id = 'a' + (1000 + i), x: any = { id, data: addD(hoje(), -Math.floor(r() * 70)), mod: pick(r, r() < 0.4 ? ['corrida', 'esteira'] : IDS), met: pick(r, Object.keys(METODOS)), min: 10 + Math.floor(r() * 60), pse: pick(r, [3, 5, 7]) };
    if (r() < 0.6) x.km = Math.round((2 + r() * 12) * 10) / 10;
    if (r() < 0.4) x.fc = 120 + Math.floor(r() * 50);
    if (r() < 0.4) x.sens = pick(r, ['facil', 'medida', 'puxado']);
    aero[id] = x;
  }
  const base: CtxHist = { cad, cfg, plano: null, hoje: hoje(), sess, aero, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null };
  const plano: any = r() < 0.2 ? null : gerarPlano(base);
  if (plano && r() < 0.3) delete plano.cardio;
  return { ...base, plano } as CtxHist;
}
function estado(r: () => number): EstadoCardio {
  const aq = { mod: pick(r, AQ_MODS.map((x) => x[0])), int: pick(r, ['leve', 'moderado', 'intenso']), ...(r() < 0.3 ? { min: '25', km: r() < 0.5 ? '4,5' : '' } : {}) };
  const aeNv: Record<string, number> = {};
  if (r() < 0.4) for (const k of ['cr', 'cd_caminhada', 'cd_bike', 'natacao', 'corda', 'caminhada']) if (r() < 0.5) aeNv[k] = Math.floor(r() * 3);
  return { aq, aeNv, crEst: r() < 0.3, aeroOff: r() < 0.3 ? Math.floor(r() * 5) : 0, crOff: r() < 0.3 ? Math.floor(r() * 4) : 0, local: r() < 0.3 ? pick(r, ['academia', 'casa', 'viagem']) : null };
}

describe('Cardio', () => {
  it('tela Cardio em 200 perfis', () => {
    try {
      const r = rng(61);
      const DB = semearDemoTreino() as Record<string, any>;
      const sess0 = Object.fromEntries(Object.entries(DB).filter(([k]) => k.includes('/sessoes/')).map(([k, v]) => [k.split('/').pop()!, v]));
      const el = W.document.getElementById('v-aerobio');
      for (let i = 0; i < 200; i++) {
        const c = perfil(r, DB, r() < 0.5 ? sess0 : {}), st = estado(r), agora = Date.now();
        Object.assign(O.S, clone({ cad: c.cad, cfg: c.cfg, plano: c.plano, sess: c.sess, aero: c.aero, aq: st.aq, aeNv: st.aeNv, crEst: st.crEst, aeroOff: st.aeroOff, crOff: st.crOff, local: st.local }));
        O.renderAerobio();
        expect(ser(aerobioHtml(c, st, agora)), `${i}`).toBe(el.innerHTML);
        // diálogos
        let html = '';
        O.abrir = (h: string) => { html = h; };
        for (const id of [pick(r, IDS.filter((x) => x !== 'outro')), pick(r, ['caminhada', 'corrida', 'bike', 'remo', 'natacao'])]) { O.dlgCardio(id); expect(ser(dlgCardioHtml(c, st, id)), `${i} ${id}`).toBe(ser(html)); }
        O.dlgAeroPref(); expect(ser(dlgAeroPrefHtml(c)), `${i} pref`).toBe(ser(html));
        O.dlgCorrida(); expect(ser(dlgCorridaHtml(c)), `${i} cor`).toBe(ser(html));
        const mod = pick(r, ['', ...IDS]), met = pick(r, ['', 'continuo', 'intervalado', 'subidas']), min = pick(r, ['', '30']), km = pick(r, ['', '5.2']);
        O.dlgAeroReg(mod, met, min, km);
        expect(ser(dlgAeroRegHtml(mod, met, min, km, met === 'intervalado' || met === 'subidas' ? 'intenso' : 'moderado', c.hoje)), `${i} reg`).toBe(ser(html));
      }
    } catch (e) { const x = new Error(String((e as Error).message).slice(0, 4000)); x.stack = x.message; throw x; }
  });
  it('cartões recolhíveis e escondidos (depois de desenhar) em 40 perfis', async () => {
    try {
      const r = rng(67);
      const DB = semearDemoTreino() as Record<string, any>;
      const el = W.document.getElementById('v-aerobio');
      for (let i = 0; i < 40; i++) {
        const c = perfil(r, DB, {}), st = estado(r), agora = Date.now();
        Object.assign(O.S, clone({ cad: c.cad, cfg: c.cfg, plano: c.plano, sess: c.sess, aero: c.aero, aq: st.aq, aeNv: st.aeNv, crEst: st.crEst, aeroOff: st.aeroOff, crOff: st.crOff, local: st.local }));
        O.renderAerobio();
        await new Promise((ok) => setTimeout(ok, 40)); await new Promise((ok) => setTimeout(ok, 40));
        const meu = W.document.createElement('section'); meu.id = 'v-aerobio'; meu.innerHTML = aerobioHtml(c, st, agora);
        (globalThis as any).document = W.document;
        depoisTela(meu);
        expect(meu.innerHTML, `${i}`).toBe(el.innerHTML);
      }
    } catch (e) { const x = new Error(String((e as Error).message).slice(0, 4000)); x.stack = x.message; throw x; }
  });
  it('semanas do plano de corrida', () => {
    for (const meta of Object.keys(CR_META)) for (const nivel of [0, 1, 2]) for (const dias of [3, 4, 5]) for (let w = 1; w <= CR_META[meta]![1]; w++) {
      expect(crSemana({ meta, nivel, dias, ini: hoje() }, w)).toEqual(clone(O.crSemana({ meta, nivel, dias, ini: hoje() }, w)));
    }
  });
});

// comparação com o original (desde dez/2026 o "Registrar" saiu das sub-abas e foi para o centro da barra de baixo)
beforeAll(() => { COMPAT.original = true; });
afterAll(() => { COMPAT.original = false; });
