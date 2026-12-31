/** Sugestão de estilo: recomenda pelo objetivo, respeita os cuidados de saúde, não força nada e tem inglês. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { hoje } from '../../../shared/lib/format';
import { ESTILOS_T, OBJ } from '../dados/regras';
import type { CtxHist } from '../sessoes';
import { INDICADO, indicadoHtml, saudeInformada, sugestaoEstilo } from '../sugestao';
import { dlgNovoHtml, ESTADO_MONTAR0, montarHtml } from '../telaMontar';
import { etapaHtml } from '../telaPerfil';

const DB = semearDemoTreino() as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const SEM = { esp: [], dores: [], lims: '', assim: null, parq: [false], nivel: 'Intermediário', estiloT: 'trad', estilo: 'auto' };
const ctx = (cad = {}, cfg = {}): CtxHist => structuredClone({ cad: { ...DB['users/demo'].cad, idade: '30', perfis: '', ...cad }, cfg: { ...DB['users/demo/treino/config'], ...SEM, ...cfg }, plano: DB['users/demo/treino/plano'], hoje: hoje(), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null }) as CtxHist;
const est = (cad = {}, cfg = {}) => sugestaoEstilo(ctx(cad, cfg)) ?? undefined;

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
    expect(b.filter((x) => x.textContent!.includes('sugerido')).map((x) => x.dataset.v)).toEqual(['circ']);
    expect(b.find((x) => x.getAttribute('aria-checked') === 'true')!.dataset.v).toBe('trad');
    expect(document.body.textContent).toContain(INDICADO.trad!);
  });
  it('só o estilo é escolhido: não há divisão nem equipamentos na tela, e o motivo "tipo de treino" saiu do diálogo', () => {
    for (const [k] of ESTILOS_T) expect(montarHtml(ctx(), { ...ESTADO_MONTAR0, montEst: k })).not.toMatch(/mont-tipo|mont-eq/);
    expect(dlgNovoHtml()).not.toContain('value="estilo"');
    expect(dlgNovoHtml()).toContain('value="desconforto"');
  });
  it('no questionário, antes da etapa de saúde, só o Tradicional pode ser sugerido', () => {
    const novo = (objetivo: string) => ctx({ objetivo }, { parq: undefined });
    expect(saudeInformada(novo('Emagrecimento'))).toBe(false);
    expect(OBJ.map((o) => sugestaoEstilo(novo(o)))).toEqual([null, 'trad', null, 'trad', null]);
    expect(etapaHtml(novo('Hipertrofia'), 1, 'kg')).toContain(INDICADO.trad!);
    expect(indicadoHtml(ctx({ objetivo: 'Emagrecimento' }), 'circ')).toContain('sugerido');
    expect(indicadoHtml(ctx({ objetivo: 'Emagrecimento' }), 'calis')).not.toContain('sugerido');
  });
  it('todo estilo tem texto, e tudo tem inglês', () => {
    expect(ESTILOS_T.every(([k]) => INDICADO[k])).toBe(true);
    localStorage.setItem('idioma', 'en');
    for (const f of ['core.js', 'i18n-dic.js', 'i18n-ux.js', 'i18n-v3.js', 'i18n-ex2.js', 'i18n-sessao.js']) new Function(readFileSync(`public-treino/i18n/${f}`, 'utf8'))();
    const I = (window as unknown as { I18N: { lang: string; t(s: string): string } }).I18N;
    I.lang = 'en';
    const textos = [...Object.values(INDICADO), 'sugerido', 'Mudar dias, locais ou saúde', 'Escolha o estilo e o app monta o treino.'];
    expect(textos.filter((t) => I.t(t) === t)).toEqual([]);
  });
});
