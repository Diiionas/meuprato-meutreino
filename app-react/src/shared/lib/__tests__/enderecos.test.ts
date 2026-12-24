import { enderecoAdmin, enderecoApp } from '../enderecos';

describe('endereço do outro app', () => {
  it('leva ao site certo em cada hospedagem', () => {
    expect(enderecoApp('treino', 'meuprato-app.web.app')).toBe('https://meutreino-br.web.app/#inicio');
    expect(enderecoApp('prato', 'meutreino-br.web.app')).toBe('https://meuprato-app.web.app/#inicio');
    expect(enderecoApp('treino', 'meuprato-app.netlify.app')).toBe('https://meutreino-br.netlify.app/#inicio');
    expect(enderecoApp('prato', 'meutreino-br.netlify.app')).toBe('https://meuprato-app.netlify.app/#inicio');
    expect(enderecoApp('prato', 'diiionas.github.io')).toBe('../prato/#inicio');
    expect(enderecoApp('treino', 'diiionas.github.io')).toBe('../treino/#inicio');
    expect(enderecoApp('prato', 'localhost')).toBe('../prato/#inicio');
  });
  it('painel do administrador fica no MeuPrato', () => {
    expect(enderecoAdmin('meutreino-br.web.app')).toBe('https://meuprato-app.web.app/#admin');
    expect(enderecoAdmin('meutreino-br.netlify.app')).toBe('https://meuprato-app.netlify.app/#admin');
  });
});
