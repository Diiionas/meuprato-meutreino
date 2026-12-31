/** Diminui a foto para no máximo 1024 px e devolve o JPEG em base64. Redesenhar também apaga os dados escondidos (local, aparelho). */
export async function fotoParaEnvio(arq: Blob): Promise<string> {
  const url = URL.createObjectURL(arq);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const esc = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * esc));
    c.height = Math.max(1, Math.round(img.naturalHeight * esc));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8).split(',')[1]!;
  } catch {
    throw new Error('Não consegui ler essa foto. Tente outra.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
