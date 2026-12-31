/**
 * Leitor de código de barras pela câmera.
 * Usa o leitor do próprio navegador quando existe (Chrome no Android). No iPhone ele não existe em nenhum navegador
 * (Safari, Chrome e Brave usam o mesmo motor da Apple); aí entra o ZXing, que roda no aparelho e só é baixado nessa hora.
 * A imagem da câmera nunca sai do aparelho.
 */
export type Leitor = (v: HTMLVideoElement) => Promise<string | null>;

interface Nativo { detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]> }
interface ClasseNativa { new (o: { formats: string[] }): Nativo; getSupportedFormats?(): Promise<string[]> }

const FORMATOS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];

async function leitorNativo(): Promise<Leitor | null> {
  const BD = (window as unknown as { BarcodeDetector?: ClasseNativa }).BarcodeDetector;
  if (!BD) return null;
  try {
    // em alguns computadores a classe existe, mas não lê código de produto
    const tem = await BD.getSupportedFormats?.();
    if (!tem?.includes('ean_13')) return null;
    const det = new BD({ formats: FORMATOS.filter((f) => tem.includes(f)) });
    return async (v) => (await det.detect(v))[0]?.rawValue ?? null;
  } catch {
    return null;
  }
}

async function leitorZxing(): Promise<Leitor> {
  const [{ prepareZXingModule, readBarcodes }, { default: wasm }] = await Promise.all([
    import('zxing-wasm/reader'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ]);
  // o arquivo vem do nosso próprio site, e não de um servidor de terceiros (padrão da biblioteca)
  await prepareZXingModule({ overrides: { locateFile: (nome: string, pasta: string) => (nome.endsWith('.wasm') ? wasm : pasta + nome) }, fireImmediately: true });
  const tela = document.createElement('canvas');
  const ctx = tela.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas');
  return async (v) => {
    if (!v.videoWidth) return null;
    tela.width = v.videoWidth;
    tela.height = v.videoHeight;
    ctx.drawImage(v, 0, 0);
    const r = await readBarcodes(ctx.getImageData(0, 0, tela.width, tela.height), { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], maxNumberOfSymbols: 1 });
    return r[0]?.text ?? null;
  };
}

export const criarLeitor = async (): Promise<Leitor> => (await leitorNativo()) ?? leitorZxing();
