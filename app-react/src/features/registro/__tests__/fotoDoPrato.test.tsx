import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { SessaoCtxTeste } from '../../../app/sessao';
import { CATALOGO_BASE } from '../../../domain/alimentos/catalogo';
import { VendasCtxTeste, type CtxVendas } from '../../assinaturas/Vendas';
import { FotoDoPrato } from '../FotoDoPrato';
import { BarraRegistroAlimento } from '../RegistroAlimento';

const fn = vi.hoisted(() => vi.fn());
vi.mock('../../../services/pagamentos/funcoes', () => ({ chamarFn: fn }));
vi.mock('../fotoParaEnvio', () => ({ fotoParaEnvio: async () => '/9j/AAAA' }));
vi.mock('../../../shared/ui/Dialogo', () => ({ useDialogo: () => ({ fechar: () => {}, abrir: () => {} }) }));
vi.mock('../../dia/useAcoesDia', () => ({ useAcoesDia: () => ({}) }));

beforeEach(() => { cleanup(); fn.mockReset(); });

const barra = (fotoPrato: boolean | undefined, idade: string, demo = false) => {
  cleanup();
  render(
    <SessaoCtxTeste.Provider value={{ estado: { demo, dados: { cad: { idade } } } } as never}>
      <VendasCtxTeste.Provider value={{ E: { vendas: { fotoPrato } } } as unknown as CtxVendas}><BarraRegistroAlimento /></VendasCtxTeste.Provider>
    </SessaoCtxTeste.Provider>,
  );
  return !!screen.queryByRole('button', { name: 'Calorias por foto' });
};

it('fica invisível por padrão; ligada, só aparece para adultos com conta', () => {
  expect(barra(undefined, '30')).toBe(false);
  expect(barra(false, '30')).toBe(false);
  expect(barra(true, '17')).toBe(false);
  expect(barra(true, '')).toBe(false);
  expect(barra(true, '30', true)).toBe(false);
  expect(barra(true, '30')).toBe(true);
});

it('pede autorização antes da foto, deixa corrigir e registra com a tabela do app', async () => {
  fn.mockResolvedValue({ itens: [{ chave: 'arroz', nome: 'Arroz', gramas: 100 }, { chave: '', nome: 'Farofa', gramas: 50 }] });
  const registrar = vi.fn(async () => true), aceitar = vi.fn(async () => true);
  render(<FotoDoPrato F={CATALOGO_BASE} aceitou={false} aceitar={aceitar} registrar={registrar} />);
  expect(screen.queryByLabelText('Foto do prato')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Autorizo o envio' }));
  fireEvent.change(await screen.findByLabelText('Foto do prato'), { target: { files: [new File(['x'], 'a.jpg')] } });
  expect(await screen.findByText('Total estimado: 128 kcal')).toBeTruthy();
  expect(aceitar).toHaveBeenCalled();

  // item fora da tabela não entra sem a pessoa escolher
  fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
  expect(screen.getByText(/Escolha o alimento nos itens marcados/)).toBeTruthy();
  expect(registrar).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByRole('button', { name: 'Remover' })[1]!);
  fireEvent.change(screen.getByLabelText('Quantidade (g ou ml)'), { target: { value: '200' } });
  fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
  expect(registrar).toHaveBeenCalledWith([expect.objectContaining({ f: 'arroz', qtd: 200, kcal: 256 })]);
});

it('mostra o aviso do servidor e deixa tentar de novo', async () => {
  fn.mockRejectedValue(new Error('Você já usou as 5 fotos de hoje. Amanhã tem mais.'));
  render(<FotoDoPrato F={CATALOGO_BASE} aceitou aceitar={async () => true} registrar={async () => true} />);
  fireEvent.change(screen.getByLabelText('Foto do prato'), { target: { files: [new File(['x'], 'a.jpg')] } });
  expect(await screen.findByText(/Você já usou as 5 fotos/)).toBeTruthy();
  expect((screen.getByLabelText('Foto do prato') as HTMLInputElement).disabled).toBe(false);
});

it('a lista de alimentos do servidor é igual à do app (senão: node tools/gerar-alimentos-foto.mjs)', () => {
  const txt = readFileSync('../pronto-para-publicar/meuprato/netlify/lib/alimentos-foto.mjs', 'utf8');
  const lista = Object.fromEntries([...txt.matchAll(/^ {2}"(\w+)": (".*"),$/gm)].map(([, k, n]) => [k, JSON.parse(n!)]));
  expect(lista).toEqual(Object.fromEntries(Object.entries(CATALOGO_BASE).map(([k, f]) => [k, f.n])));
});
