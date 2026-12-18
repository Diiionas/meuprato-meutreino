import { describe, expect, it } from 'vitest';
import { sessaoNavegacaoHtml } from './sessaoNavegacao';

describe('lista de exercícios da sessão', () => {
  it('mantém índices reais de exercícios e indica o atual', () => {
    const html = sessaoNavegacaoHtml([
      { indice: 0, nome: 'Remada', registros: 2, atual: true },
      { indice: 3, nome: 'Outro exercício', registros: 0, atual: false },
    ]);
    expect(html).toContain('data-act="ex-foco" data-i="0" aria-current="true"');
    expect(html).toContain('data-act="ex-foco" data-i="3"');
    expect(html).toContain('Atual · 2 registros');
    expect(html).not.toContain('data-i="1"');
  });
  it('escapa nomes antes de inserir no HTML', () => {
    const html = sessaoNavegacaoHtml([{ indice: 0, nome: '<img onerror="teste">', registros: 1, atual: false }]);
    expect(html).toContain('&lt;img onerror=&quot;teste&quot;&gt;');
    expect(html).not.toContain('<img');
  });
  it('omite índices inválidos e lida com uma sessão sem exercícios', () => {
    expect(sessaoNavegacaoHtml([])).toBe('');
    expect(sessaoNavegacaoHtml([{ indice: -1, nome: 'Teste', registros: 0, atual: false }])).toBe('');
  });
});
