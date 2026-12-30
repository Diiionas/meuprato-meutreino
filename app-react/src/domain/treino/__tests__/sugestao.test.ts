/** Sugestão de estilo: recomenda pelo objetivo, respeita os cuidados de saúde, não força nada e tem inglês. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { hoje } from '../../../shared/lib/format';
import { ESTILOS, ESTILOS_T, OBJ } from '../dados/regras';
import type { CtxHist } from '../sessoes';
import { COMO_DIV, DIV_IGUAL, fichaEstilo, INDICADO, INDICADO_DIV, SAUDE_NAO_INFORMADA, saudeInformada, SO_SUGESTAO, sugestaoEstilo } from '../sugestao';
import { estiloAviso } from '../montagem';
import { ESTADO_MONTAR0, montarHtml, montInfo, porqueDiv } from '../telaMontar';
import { etapaHtml } from '../telaPerfil';

const DB = semearDemoTreino() as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const SEM = { esp: [], dores: [], lims: '', assim: null, parq: [false], nivel: 'Intermediário', estiloT: 'trad', estilo: 'auto' };
const ctx = (cad = {}, cfg = {}): CtxHist => structuredClone({ cad: { ...DB['users/demo'].cad, idade: '30', perfis: '', ...cad }, cfg: { ...DB['users/demo/treino/config'], ...SEM, ...cfg }, plano: DB['users/demo/treino/plano'], hoje: hoje(), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null }) as CtxHist;
const est = (cad = {}, cfg = {}) => sugestaoEstilo(ctx(cad, cfg))?.[0];

describe('sugestão de estilo', () => {
  it('segue o objetivo do cadastro', () => {
    expect(OBJ.map((objetivo) => est({ objetivo }))).toEqual(['circ', 'trad', 'hib', 'trad', 'func']);
    expect(est({ objetivo: 'Manutenção' }, { nivel: 'Iniciante' })).toBe('trad');
    expect(est({ objetivo: '' })).toBeUndefined();
  });
  it('com qualquer cuidado de saúde sugere o Tradicional; escolha alimentar não conta', () => {
    const objetivo = 'Emagrecimento';
    for (const cfg of [{ esp: ['h'] }, { dores: [{ reg: 'joelho' }] }, { lims: 'J' }, { parq: [true] }]) expect(est({ objetivo }, cfg)).toBe('trad');
    for (const cad of [{ idade: '15' }, { idade: '70' }, { perfis: 'Fez cirurgia bariátrica' }, { perfis: 'Gestante ou amamentando' }]) expect(est({ objetivo, ...cad })).toBe('trad');
    expect(est({ objetivo, perfis: 'Vegano' })).toBe('circ');
  });
  it('a tela mostra um só selo, mantém o estilo atual marcado e deixa todos liberados', () => {
    document.body.innerHTML = montarHtml(ctx({ objetivo: 'Emagrecimento' }), ESTADO_MONTAR0);
    const b = [...document.querySelectorAll<HTMLButtonElement>('[data-act="mont-est"]')];
    expect(b.length).toBe(ESTILOS_T.length);
    expect(b.some((x) => x.disabled)).toBe(false);
    expect(b.filter((x) => x.textContent!.includes('sugerido para você')).map((x) => x.dataset.v)).toEqual(['circ']);
    expect(b.find((x) => x.getAttribute('aria-checked') === 'true')!.dataset.v).toBe('trad');
    for (const t of [INDICADO.trad!, SO_SUGESTAO, DIV_IGUAL]) expect(document.body.textContent).toContain(t);
  });
  it('a divisão só aparece no Tradicional, onde ela vale, e nenhum texto promete mais massa pela frequência', () => {
    const c = ctx({ objetivo: 'Hipertrofia' });
    for (const [k] of ESTILOS_T) expect(montarHtml(c, { ...ESTADO_MONTAR0, montEst: k }).includes('data-act="mont-tipo"')).toBe(k === 'trad');
    for (let n = 2; n <= 6; n++) {
      const d = ctx({}, { diasSem: [1, 2, 3, 4, 5, 6].slice(0, n) });
      expect([porqueDiv(d), ...ESTILOS.map(([k]) => montInfo(d, k, n))].join(' ')).not.toMatch(/massa|mais resultado|resultados um pouco melhores/);
    }
  });
  it('no questionário, só fala de saúde enquanto ela não foi respondida', () => {
    const novo = ctx({ objetivo: 'Emagrecimento' }, { parq: undefined });
    expect(saudeInformada(novo)).toBe(false);
    expect(etapaHtml(novo, 1, 'kg')).toContain(SAUDE_NAO_INFORMADA);
    expect(fichaEstilo(ctx({ objetivo: 'Emagrecimento' }), 'calis', false)).toContain(INDICADO.calis!);
    expect(fichaEstilo(ctx({ objetivo: 'Emagrecimento' }), 'calis', false)).not.toContain(SAUDE_NAO_INFORMADA);
  });
  it('todo estilo e divisão tem texto, e tudo tem inglês', () => {
    expect(ESTILOS_T.every(([k]) => INDICADO[k])).toBe(true);
    expect(ESTILOS.every(([k]) => k === 'auto' || k === 'func' || INDICADO_DIV[k])).toBe(true);
    localStorage.setItem('idioma', 'en');
    for (const f of ['core.js', 'i18n-dic.js', 'i18n-ux.js', 'i18n-v3.js', 'i18n-ex2.js', 'i18n-sessao.js']) new Function(readFileSync(`public-treino/i18n/${f}`, 'utf8'))();
    const I = (window as unknown as { I18N: { lang: string; t(s: string): string } }).I18N;
    I.lang = 'en';
    const frases = [...OBJ.flatMap((objetivo) => ['Iniciante', 'Avançado'].map((nivel) => sugestaoEstilo(ctx({ objetivo }, { nivel }))![1])), sugestaoEstilo(ctx({ idade: '70' }))![1]];
    const textos = [...Object.values(INDICADO), ...Object.values(INDICADO_DIV), ...frases, ...Object.values(COMO_DIV), ...[2, 3, 4, 5, 6].flatMap((n) => ['Iniciante', 'Avançado'].map((nivel) => porqueDiv(ctx({}, { nivel, diasSem: [1, 2, 3, 4, 5, 6].slice(0, n) })))), estiloAviso('abcde', 3), estiloAviso('full', 6), 'Como é este treino', 'Equipamentos', 'Divisão', 'Para seus dias, o app sugere:', DIV_IGUAL, SO_SUGESTAO, SAUDE_NAO_INFORMADA, 'sugerido para você', ...ESTILOS_T.map((x) => x[2])];
    expect(textos.filter((t) => I.t(t) === t)).toEqual([]);
  });
});
