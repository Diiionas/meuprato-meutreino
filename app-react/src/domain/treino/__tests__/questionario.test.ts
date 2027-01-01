/** Questionário rápido do MeuTreino: ordem, leitura das respostas, saúde e resumo. */
import { describe, expect, it } from 'vitest';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { hoje } from '../../../shared/lib/format';
import { NIVEIS, OBJ, PARQ } from '../dados/regras';
import { gerarPlano } from '../montagem';
import { cfgEstilo, coletaPasso, estiloDe, PASSO, primeiroPasso, questionarioHtml, situacoes } from '../questionario';
import { cautela, type CtxHist } from '../sessoes';

const DB = semearDemoTreino() as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const base = { hoje: hoje(), sess: {}, aero: {} };
const novo = (cad = {}, cfg = {}) => ({ ...base, cad, cfg, plano: null }) as unknown as CtxHist;
const antigo = (cfg = {}) => structuredClone({ ...base, cad: DB['users/demo'].cad, cfg: { ...DB['users/demo/treino/config'], ...cfg }, plano: DB['users/demo/treino/plano'] }) as unknown as CtxHist;
const O = { u: 'kg' as const, dias: [], ajustes: false, completo: false };
/** desenha a pergunta, mexe nela como a pessoa faria e lê */
function responder(c: CtxHist, p: number, mexer: (el: HTMLElement) => void = () => {}, toque?: string, u: 'kg' | 'lb' = 'kg') {
  document.body.innerHTML = questionarioHtml(c, p, { ...O, u });
  mexer(document.body);
  return coletaPasso(c, p, { v: (id) => document.querySelector<HTMLInputElement>('#' + id)?.value.trim() ?? '', chk: (n) => [...document.querySelectorAll<HTMLInputElement>(`input[name="${n}"]:checked`)].map((x) => x.value), toque }, u);
}
const marca = (n: string, ...v: string[]) => (el: HTMLElement) => v.forEach((x) => { el.querySelector<HTMLInputElement>(`input[name="${n}"][value="${x}"]`)!.checked = true; });
const junta = (c: CtxHist, r: ReturnType<typeof responder>): CtxHist => { if (typeof r === 'string') throw new Error(r); return { ...c, cad: { ...c.cad, ...r.cad }, cfg: { ...c.cfg, ...r.cfg } } as CtxHist; };
const VOCE = { objetivo: 'Emagrecimento', sexo: 'Feminino', idade: '30', peso: '70', altura: '165' };

describe('questionário do MeuTreino', () => {
  it('pula o que já veio do MeuPrato', () => {
    expect(primeiroPasso(novo())).toBe(PASSO.objetivo);
    expect(primeiroPasso(novo({ ...VOCE, idade: '' }))).toBe(PASSO.voce);
    expect(primeiroPasso(novo({ ...VOCE, idade: '9' }))).toBe(PASSO.voce);
    expect(primeiroPasso(novo(VOCE))).toBe(PASSO.nivel);
  });
  it('do zero ao treino, só com o necessário', () => {
    let c = novo();
    c = junta(c, responder(c, PASSO.objetivo, undefined, OBJ[0]));
    c = junta(c, responder(c, PASSO.voce, (el) => { marca('w_sexo', 'Feminino')(el); for (const [id, v] of [['w_idade', '30'], ['w_peso', '72,5'], ['w_altura', '165']]) el.querySelector<HTMLInputElement>('#' + id)!.value = v!; }));
    c = junta(c, responder(c, PASSO.nivel, undefined, NIVEIS[1]![0]));
    c = junta(c, responder(c, PASSO.quando));
    expect(c.cfg).toMatchObject({ diasSem: [1, 3, 5], duracao: 60 });
    expect(responder(c, PASSO.onde)).toBe('Escolha pelo menos um local.');
    c = junta(c, responder(c, PASSO.onde, marca('w_local', 'casa')));
    c = junta(c, responder(c, PASSO.saude));
    expect(estiloDe(c)).toBe('trad'); // sem as perguntas de segurança, nada além do Tradicional
    c = junta(c, responder(c, PASSO.seguranca));
    expect(c.cfg.parq).toEqual(PARQ.map(() => false));
    expect(estiloDe(c)).toBe('circ');
    c = junta(c, responder(c, PASSO.resumo));
    expect(c.cfg).toMatchObject({ foco: '', cardio: 'auto', conj: 'auto', eqPref: '', assim: null });
    const p = gerarPlano({ ...c, cfg: { ...c.cfg, ...cfgEstilo(c, estiloDe(c)) } } as CtxHist);
    expect(p.dias.length).toBe(3);
    expect(questionarioHtml(c, PASSO.resumo, { ...O, dias: p.dias })).toContain('Começar a treinar');
  });
  it('recusa valores fora do limite, em kg e em lb', () => {
    const c = novo(VOCE), com = (id: string, v: string, u: 'kg' | 'lb' = 'kg') => responder(c, PASSO.voce, (el) => { el.querySelector<HTMLInputElement>('#' + id)!.value = v; }, undefined, u);
    expect(com('w_idade', '11')).toContain('Idade');
    expect(com('w_peso', '29')).toContain('30 e 300');
    expect(com('w_peso', '50', 'lb')).toContain('lb');
    expect(com('w_altura', '')).toContain('Preencha');
    expect(com('w_altura', '165', 'lb')).toMatchObject({ cad: { peso: '70' } });
    expect(responder(c, PASSO.quando, (el) => el.querySelectorAll<HTMLInputElement>('input[name=w_dia]').forEach((x) => { x.checked = true; }))).toContain('2 a 6');
  });
  it('segurança: mostra as 7 perguntas inteiras, nada vem marcado, e um sim deixa o treino com cautela', () => {
    const c = novo(VOCE);
    document.body.innerHTML = questionarioHtml(c, PASSO.seguranca, O);
    expect([...document.querySelectorAll('.q-sim')].map((x) => x.textContent)).toEqual([...PARQ]);
    expect(document.querySelectorAll('input:checked').length).toBe(0);
    expect(document.getElementById('wGo')!.textContent).toBe('Nenhuma dessas');
    const s = junta(c, responder(c, PASSO.seguranca, marca('w_parq', '1')));
    expect(cautela(s)).toBe(true);
    expect(estiloDe(s)).toBe('trad');
  });
  it('mudar uma resposta de segurança derruba a liberação médica; não mudar mantém', () => {
    const c = antigo({ parq: PARQ.map((_, i) => i === 0), parqLib: '2026-12-01' });
    expect((responder(c, PASSO.seguranca) as { cfg: object }).cfg).not.toHaveProperty('parqLib');
    expect((responder(c, PASSO.seguranca, marca('w_parq', '2')) as { cfg: object }).cfg).toHaveProperty('parqLib', undefined);
  });
  it('situações do MeuPrato vêm marcadas, e o botão deixa de dizer "Nenhuma dessas"', () => {
    const c = novo({ ...VOCE, perfis: 'Gestante ou amamentando; Pressão alta' });
    expect(situacoes(c)).toEqual(['g', 'h']);
    document.body.innerHTML = questionarioHtml(c, PASSO.saude, O);
    expect(document.getElementById('wGo')!.textContent).toBe('Continuar');
  });
  it('quem já tem treino muda uma coisa sem perder o resto', () => {
    const c = antigo({ estiloT: 'calis', conj: 'nao', foco: 'inf', eqPref: 'h', assim: { tipo: 'forca', reg: 'bracos', lado: 'dir' } });
    expect(estiloDe(c)).toBe('calis');
    expect(responder(c, PASSO.resumo)).toEqual({ cad: {}, cfg: { conj: 'nao', foco: 'inf', eqPref: 'h', cardio: 'auto', assim: { tipo: 'forca', reg: 'bracos', lado: 'dir' } } });
    const q = responder(c, PASSO.quando) as { cfg: Record<string, unknown> };
    expect(q.cfg).toEqual({ diasSem: c.cfg.diasSem, duracao: c.cfg.duracao });
    const l = responder(c, PASSO.onde) as { cfg: Record<string, unknown> };
    expect(l.cfg.locais).toEqual(c.cfg.locais);
    expect([...String(l.cfg.casaEq)].sort()).toEqual([...String(c.cfg.casaEq)].sort());
  });
  it('sair do Funcional devolve a divisão ao app', () => {
    expect(cfgEstilo(antigo({ estilo: 'func' }), 'trad')).toEqual({ estiloT: 'trad', estilo: 'auto' });
    expect(cfgEstilo(antigo({ estilo: 'ppl' }), 'circ')).toEqual({ estiloT: 'circ', estilo: 'ppl' });
    expect(cfgEstilo(antigo(), 'func').estilo).toBe('func');
  });
});
