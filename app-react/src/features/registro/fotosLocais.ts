/** Diário fotográfico local e independente de planos e cálculos nutricionais. */
export interface FotoDiario {
  id: string;
  criada: string;
  imagem: string;
  nota: string;
}

export const MAX_FOTOS = 10;
export const MAX_IMAGEM = 280_000;
const jpeg = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const chave = (uid: string) => 'meuprato:diario-fotos:v1:' + encodeURIComponent(uid);

export function lerFotos(uid: string, storage: Storage = localStorage): FotoDiario[] {
  const bruto = storage.getItem(chave(uid));
  if (!bruto) return [];
  const dados: unknown = JSON.parse(bruto);
  if (!Array.isArray(dados)) throw new Error('Diário inválido.');
  return dados.filter((f): f is FotoDiario =>
    f && typeof f.id === 'string' && typeof f.criada === 'string' &&
    typeof f.nota === 'string' && typeof f.imagem === 'string' &&
    f.imagem.length <= MAX_IMAGEM && jpeg.test(f.imagem));
}

export function guardarFoto(uid: string, foto: FotoDiario, storage: Storage = localStorage) {
  if (foto.imagem.length > MAX_IMAGEM || !jpeg.test(foto.imagem)) throw new Error('Imagem inválida.');
  const fotos = lerFotos(uid, storage);
  if (fotos.length >= MAX_FOTOS) throw new Error('Limite de fotos.');
  const novas = [{ ...foto, nota: foto.nota.trim().slice(0, 200) }, ...fotos];
  storage.setItem(chave(uid), JSON.stringify(novas));
  return novas;
}

export function apagarFoto(uid: string, id: string, storage: Storage = localStorage) {
  const fotos = lerFotos(uid, storage).filter(f => f.id !== id);
  if (fotos.length) storage.setItem(chave(uid), JSON.stringify(fotos));
  else storage.removeItem(chave(uid));
  return fotos;
}

export function editarNotaFoto(uid: string, id: string, nota: string, storage: Storage = localStorage) {
  const fotos = lerFotos(uid, storage);
  if (!fotos.some(f => f.id === id)) throw new Error('Foto não encontrada.');
  const novas = fotos.map(f => f.id === id ? { ...f, nota: nota.trim().slice(0, 200) } : f);
  storage.setItem(chave(uid), JSON.stringify(novas));
  return novas;
}

/** Redimensiona localmente, sem enviar a foto nem seus metadados para servidores. */
export async function prepararFoto(arquivo: File): Promise<string> {
  if (arquivo.size > 20 * 1024 * 1024 || !arquivo.type.startsWith('image/')) throw new Error('Arquivo inválido.');
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    const escala = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
    canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * escala));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Não foi possível preparar a imagem.');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const qualidade of [0.8, 0.65, 0.45, 0.25]) {
      const imagem = canvas.toDataURL('image/jpeg', qualidade);
      if (imagem.length <= MAX_IMAGEM && jpeg.test(imagem)) return imagem;
    }
    throw new Error('Imagem muito grande.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
