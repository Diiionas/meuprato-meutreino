/** "Cuidados no seu treino": fecha, lembra a escolha e volta aberto com o tempo ou quando algo muda; o título nunca some. */
import { beforeEach, describe, expect, it } from 'vitest';
import { semearDemoTreino } from '../../../apps/treino/demo';
import { addD, hoje } from '../../../shared/lib/format';
import type { CtxHist } from '../sessoes';
import { notasEspHtml, prepDobra } from '../telaTreino';

const DB = semearDemoTreino() as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const ctx = (dias = 0, lims = 'L', criado = '2026-12-01'): CtxHist => structuredClone({ cad: DB['users/demo'].cad, cfg: { ...DB['users/demo/treino/config'], lims }, plano: { ...DB['users/demo/treino/plano'], criado }, hoje: addD(hoje(), dias), sess: {}, aero: {}, dias: {}, regT: {}, avalT: [], integra: {}, dieta: null }) as CtxHist;
function tela(c: CtxHist) {
  document.body.innerHTML = notasEspHtml(c);
  prepDobra(document.body);
  const card = document.querySelector('.card.esp')!;
  return { card, aberto: () => card.classList.contains('aberta'), botao: card.querySelector<HTMLButtonElement>('.dobra-b')! };
}
describe('cuidados no seu treino', () => {
  beforeEach(() => localStorage.clear());
  it('abre na primeira vez, fecha num toque e continua fechado, com o título na tela', () => {
    const t = tela(ctx());
    expect(t.aberto()).toBe(true);
    t.botao.click();
    expect(t.aberto()).toBe(false);
    expect(t.botao.getAttribute('aria-expanded')).toBe('false');
    const d = tela(ctx(13));
    expect(d.aberto()).toBe(false);
    expect(d.card.textContent).toContain('Cuidados no seu treino');
    d.botao.click();
    expect(tela(ctx(13)).aberto()).toBe(true);
  });
  it('volta aberto depois de 14 dias, com outra condição de saúde ou com treino novo', () => {
    tela(ctx()).botao.click();
    expect(tela(ctx(14)).aberto()).toBe(true);
    expect(tela(ctx(1, 'LJ')).aberto()).toBe(true);
    expect(tela(ctx(1, 'L', '2026-12-20')).aberto()).toBe(true);
    expect(tela(ctx(1)).aberto()).toBe(false);
  });
});
