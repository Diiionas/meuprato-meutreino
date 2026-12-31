/** Sugestão de estilo: recomenda pelo objetivo, respeita os cuidados de saúde, não força nada e tem inglês. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { hoje } from '../../../shared/lib/format';
import { ESTILOS_T, OBJ } from '../dados/regras';
import type { CtxHist } from '../sessoes';
import { APP_MONTA, fichaEstilo, INDICADO, SAUDE_NAO_INFORMADA, saudeInformada, SO_SUGESTAO, sugestaoEstilo } from '../sugestao';
import { dlgNovoHtml, ESTADO_MONTAR0, montarHtml } from '../telaMontar';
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
    for (const t of [INDICADO.trad!, APP_MONTA]) expect(document.body.textContent).toContain(t);
  });
  it('só o estilo é escolhido: não há divisão nem equipamentos na tela, e o motivo "tipo de treino" saiu do diálogo', () => {
    for (const [k] of ESTILOS_T) expect(montarHtml(ctx(), { ...ESTADO_MONTAR0, montEst: k })).not.toMatch(/mont-tipo|mont-eq/);
    expect(dlgNovoHtml()).not.toContain('value="estilo"');
    expect(dlgNovoHtml()).toContain('value="desconforto"');
  });
  it('no questionário, só fala de saúde enquanto ela não foi respondida', () => {
    const novo = ctx({ objetivo: 'Emagrecimento' }, { parq: undefined });
    expect(saudeInformada(novo)).toBe(false);
    expect(etapaHtml(novo, 1, 'kg')).toContain(SAUDE_NAO_INFORMADA);
    expect(fichaEstilo(ctx({ objetivo: 'Emagrecimento' }), 'calis', false)).toContain(INDICADO.calis!);
    expect(fichaEstilo(ctx({ objetivo: 'Emagrecimento' }), 'calis', false)).not.toContain(SAUDE_NAO_INFORMADA);
  });
  it('todo estilo tem texto, e tudo tem inglês', () => {
    expect(ESTILOS_T.every(([k]) => INDICADO[k])).toBe(true);
    localStorage.setItem('idioma', 'en');
    for (const f of ['core.js', 'i18n-dic.js', 'i18n-ux.js', 'i18n-v3.js', 'i18n-ex2.js', 'i18n-sessao.js']) new Function(readFileSync(`public-treino/i18n/${f}`, 'utf8'))();
    const I = (window as unknown as { I18N: { lang: string; t(s: string): string } }).I18N;
    I.lang = 'en';
    const frases = [...OBJ.flatMap((objetivo) => ['Iniciante', 'Avançado'].map((nivel) => sugestaoEstilo(ctx({ objetivo }, { nivel }))![1])), sugestaoEstilo(ctx({ idade: '70' }))![1]];
    const textos = [...Object.values(INDICADO), ...frases, 'Como é este treino', 'Mudar no Perfil', 'A divisão dos treinos (corpo inteiro, superior/inferior etc.) é definida pelo app de acordo com seus dias.', 'Escolha só o estilo. O resto o app monta para você.', APP_MONTA, SO_SUGESTAO, SAUDE_NAO_INFORMADA, 'sugerido para você', ...ESTILOS_T.map((x) => x[2])];
    expect(textos.filter((t) => I.t(t) === t)).toEqual([]);
  });
});
