import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';

interface Nucleo {
  lang: string;
  set(l: string): void;
  add(d: Record<string, string>): void;
  h(s: string): string;
  botao(): string;
}
const nucleo = () => (window as unknown as { I18N: Nucleo }).I18N;

describe.each(['public', 'public-treino'])('troca de idioma (%s)', (pasta) => {
  beforeEach(() => {
    document.body.innerHTML = '';
    localStorage.setItem('idioma', 'pt-BR');
    // script clássico, igual ao que o index.html carrega
    new Function(readFileSync(resolve(pasta, 'i18n/core.js'), 'utf8'))();
    const I = nucleo();
    I.add({ [I.h('Treinos')]: 'Workouts', [I.h('Fechar')]: 'Close', [I.h('Enviar')]: 'Send' });
  });

  it('traduz a tela que já estava aberta em português, e volta', async () => {
    document.body.innerHTML = '<h1 aria-label="Fechar">Treinos</h1><input type="submit" value="Enviar">';
    await new Promise((r) => setTimeout(r)); // o observador de mudanças passa pela tela em português
    const h1 = document.querySelector('h1')!, botao = document.querySelector('input')!;
    const tela = () => [h1.textContent, h1.getAttribute('aria-label'), botao.value];
    for (let i = 0; i < 2; i++) {
      nucleo().set('en');
      expect(tela()).toEqual(['Workouts', 'Close', 'Send']);
      nucleo().set('pt-BR');
      expect(tela()).toEqual(['Treinos', 'Fechar', 'Enviar']);
    }
  });

  it('abre o menu dentro da janela de Configurações, e não atrás dela', () => {
    document.body.innerHTML = `<dialog open>${nucleo().botao()}</dialog>`;
    document.querySelector<HTMLElement>('[data-lang-menu]')!.click();
    expect(document.querySelector('dialog .langpop [data-lang="en"]')).not.toBeNull();
  });
});
