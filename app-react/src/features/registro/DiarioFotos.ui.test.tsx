import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DiarioFotos } from './DiarioFotos';
import { lerFotos, prepararFoto } from './fotosLocais';

vi.mock('../../app/sessao', () => ({ useSessao: () => ({ estado: { modo: 'app', usuario: { uid: 'teste' } } }) }));
vi.mock('../../shared/ui/Dialogo', () => ({ useDialogo: () => ({ fechar: vi.fn() }) }));
vi.mock('./fotosLocais', async (original) => ({
  ...await original<typeof import('./fotosLocais')>(),
  prepararFoto: vi.fn(),
}));

describe('DiarioFotos interface', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(prepararFoto).mockResolvedValue('data:image/jpeg;base64,AAAA');
  });

  it('apresenta câmera, galeria, prévia e salva somente após confirmação', async () => {
    const { container } = render(<DiarioFotos uid="teste" />);
    expect(screen.getByText('Fotografar refeição')).toBeInTheDocument();
    expect(screen.getByText('Escolher da galeria')).toBeInTheDocument();
    const input = container.querySelectorAll<HTMLInputElement>('input[type="file"]')[1]!;
    fireEvent.change(input, { target: { files: [new File(['foto'], 'prato.jpg', { type: 'image/jpeg' })] } });
    await screen.findByText('Salvar foto');
    expect(lerFotos('teste')).toHaveLength(0);
    fireEvent.click(screen.getByText('Salvar foto'));
    expect(screen.getByText('Foto salva neste dispositivo.')).toBeInTheDocument();
    expect(lerFotos('teste')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Baixar foto' })).toHaveAttribute('download');
    fireEvent.click(screen.getByText('Editar observação'));
    fireEvent.change(screen.getByLabelText('Editar observação'), { target: { value: 'Teste de anotação' } });
    fireEvent.click(screen.getByText('Salvar observação'));
    expect(lerFotos('teste')[0]!.nota).toBe('Teste de anotação');
    fireEvent.click(screen.getByText('Remover foto'));
    expect(lerFotos('teste')).toHaveLength(1);
    fireEvent.click(screen.getByText('Cancelar'));
    expect(lerFotos('teste')).toHaveLength(1);
    fireEvent.click(screen.getByText('Remover foto'));
    fireEvent.click(screen.getByText('Confirmar remoção'));
    expect(lerFotos('teste')).toHaveLength(0);
  });

  it('trata foto inválida sem salvar dados', async () => {
    vi.mocked(prepararFoto).mockRejectedValueOnce(new Error('arquivo inválido'));
    const { container } = render(<DiarioFotos uid="teste" />);
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    fireEvent.change(input, { target: { files: [new File(['x'], 'erro.txt', { type: 'text/plain' })] } });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível abrir a foto'));
    expect(lerFotos('teste')).toHaveLength(0);
  });
});
