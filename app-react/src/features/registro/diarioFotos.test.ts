import { beforeEach, describe, expect, it } from 'vitest';
import { apagarFoto, guardarFoto, lerFotos, MAX_FOTOS, type FotoDiario } from './fotosLocais';

const foto = (id = 'f1'): FotoDiario => ({
  id, criada: '2026-12-17T12:00:00Z',
  imagem: 'data:image/jpeg;base64,AAAA', nota: '  almoço  ',
});

describe('diário fotográfico independente', () => {
  beforeEach(() => localStorage.clear());
  it('salva e recupera uma foto', () => {
    guardarFoto('a', foto());
    expect(lerFotos('a')).toEqual([{ ...foto(), nota: 'almoço' }]);
  });
  it('separa contas do mesmo navegador', () => {
    guardarFoto('a', foto());
    expect(lerFotos('b')).toEqual([]);
    guardarFoto('b', foto('f2'));
    expect(lerFotos('a').map(f => f.id)).toEqual(['f1']);
  });
  it('apaga somente a fotografia escolhida', () => {
    guardarFoto('a', foto());
    guardarFoto('a', foto('f2'));
    expect(apagarFoto('a', 'f1').map(f => f.id)).toEqual(['f2']);
  });
  it('recusa arquivos diferentes de JPEG', () => {
    expect(() => guardarFoto('a', { ...foto(), imagem: 'data:text/html;base64,AAAA' })).toThrow();
    expect(lerFotos('a')).toEqual([]);
  });
  it('preserva as fotos quando o limite é atingido', () => {
    for (let i = 0; i < MAX_FOTOS; i++) guardarFoto('a', foto(String(i)));
    expect(() => guardarFoto('a', foto('extra'))).toThrow();
    expect(lerFotos('a')).toHaveLength(MAX_FOTOS);
  });
  it('não modifica outras chaves do aplicativo', () => {
    localStorage.setItem('plano-teste', 'inalterado');
    guardarFoto('a', foto());
    apagarFoto('a', 'f1');
    expect(localStorage.getItem('plano-teste')).toBe('inalterado');
  });
});
