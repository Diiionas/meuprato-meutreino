/** Tela de planos por período e oferta de lançamento com vagas (dez/2026). */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { promoAtiva, mesesPlano, diasPlano, type EstadoVendas } from '../../../domain/assinaturas/regras';

describe('regras de período e oferta com vagas', () => {
  it('meses e dias de cada período, com os planos antigos ainda funcionando', () => {
    expect([1, 3, 6, 12].map((m) => diasPlano({ meses: m }))).toEqual([30, 91, 182, 365]);
    expect(mesesPlano({ periodo: 'anual' })).toBe(12);
    expect(mesesPlano({ periodo: 'mensal' })).toBe(1);
  });
  const E = (extra: Partial<EstadoVendas> = {}): EstadoVendas => ({ vendas: { gateway: 'mercadopago', diasTeste: 0, promo: { plano: 'combo_mensal', preco: 19.9, meses: 1, vagas: 10 } }, minhas: [], testeIni: '2026-01-01', admin: false, demo: false, ...extra });
  it('oferta com vagas não expira pelo prazo depois do teste (conta antiga ainda vê)', () => {
    expect(promoAtiva(E(), '2026-12-16')?.preco).toBe(19.9);
  });
  it('Pix abandonado não tira a oferta; pagamento aprovado tira', () => {
    expect(promoAtiva(E({ minhas: [{ id: 'a', promo: true, status: 'pendente', tipo: 'pix' }] }), '2026-12-16')).not.toBeNull();
    expect(promoAtiva(E({ minhas: [{ id: 'a', promo: true, status: 'ativa', vencimento: '2027-01-15', ultimoPagamento: '2026-12-16' }] }), '2026-12-16')).toBeNull();
  });
});

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { writeFileSync } from 'node:fs';
vi.mock('../../../services/pagamentos/funcoes', () => ({ chamarFn: vi.fn(async () => ({ restantes: 7 })) }));
import { PlanosPorPeriodo } from '../Planos';
import type { PlanoPub } from '../Vendas';

const L: PlanoPub[] = [];
const per: [string, number][] = [['mensal', 1], ['trimestral', 3], ['semestral', 6], ['anual', 12]];
const precos = { prato: [19.9, 53.9, 95.9, 149.9], treino: [19.9, 53.9, 95.9, 149.9], combo: [29.9, 79.9, 143.9, 219.9] } as const;
for (const [k, apps] of [['prato', ['prato']], ['treino', ['treino']], ['combo', ['prato', 'treino']]] as const)
  per.forEach(([n, m], i) => L.push({ id: `${k}_${n}`, nome: k === 'combo' ? 'MeuPrato + MeuTreino' : k === 'prato' ? 'MeuPrato' : 'MeuTreino', preco: precos[k][i], periodo: n, meses: m, apps: [...apps], ativo: true }));

describe('tela de planos por período', () => {
  beforeEach(() => vi.clearAllMocks());
  it('mostra o mensal, troca para o anual com preço por mês, desconto e economia do Combo, e a oferta com vagas', async () => {
    const pp = L.find((p) => p.id === 'combo_mensal');
    const { container } = render(<PlanosPorPeriodo L={L} pr={{ preco: 19.9, meses: 1, vagas: 10 }} pp={pp} bt={(id, promo) => <button>{promo ? 'oferta ' : ''}{id}</button>} mp pix teste={false} />);
    await waitFor(() => expect(screen.getByText(/Restam 7 vagas de 10/)).toBeTruthy());
    expect(container.querySelectorAll('.pl2-card')).toHaveLength(3);
    expect(container.querySelector('.pl2-oferta')!.textContent).toContain('R$ 19,90');
    expect(container.querySelector('.pl2-oferta')!.textContent).toContain('Depois, R$ 29,90 por mês.');
    fireEvent.click(screen.getByRole('radio', { name: 'Anual' }));
    const combo = container.querySelector('.pl2-card.destaque')!.textContent!;
    expect(combo).toContain('R$ 18,33'); expect(combo).toContain('R$ 219,90 por ano'); expect(combo).toContain('−39%');
    expect(combo).toContain('Economia de R$ 79,90');
    expect(screen.getByText('combo_anual')).toBeTruthy();
    writeFileSync('/tmp/visual/planos-anual.html', container.innerHTML);
    fireEvent.click(screen.getByRole('radio', { name: 'Mensal' }));
    writeFileSync('/tmp/visual/planos-mensal.html', container.innerHTML);
  });
  it('vagas esgotadas escondem a oferta', async () => {
    const m = await import('../../../services/pagamentos/funcoes');
    (m.chamarFn as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ restantes: 0 });
    const { container } = render(<PlanosPorPeriodo L={L} pr={{ preco: 19.9, meses: 1, vagas: 10 }} pp={L.find((p) => p.id === 'combo_mensal')} bt={(id) => <button>{id}</button>} mp pix={false} teste={false} />);
    await waitFor(() => expect(m.chamarFn).toHaveBeenCalled());
    expect(container.querySelector('.pl2-oferta')).toBeNull();
  });
});
