import { useEffect, useState } from 'react';
import { useSessao } from '../../app/sessao';

/** Cache das fotos já lidas (users/{uid}/fotos/{id}): data URL, '…' carregando ou 'x' sem foto. */
export const fotoCache: Record<string, string> = {};
const ouvintes = new Map<string, Set<() => void>>();

function avisar(id: string) { ouvintes.get(id)?.forEach((f) => f()); }

export function useFoto(id: string | undefined): string {
  const s = useSessao();
  const [, atualizar] = useState(0);
  useEffect(() => {
    if (!id) return;
    const f = () => atualizar((x) => x + 1);
    if (!ouvintes.has(id)) ouvintes.set(id, new Set());
    ouvintes.get(id)!.add(f);
    if (!fotoCache[id] && s.banco && s.estado.usuario) {
      fotoCache[id] = '…';
      s.banco.ler<{ img?: string }>(`users/${s.estado.usuario.uid}/fotos/${id}`)
        .then((d) => { fotoCache[id] = d && d.img ? d.img : 'x'; })
        .catch(() => { fotoCache[id] = 'x'; })
        .finally(() => avisar(id));
    }
    return () => { ouvintes.get(id)?.delete(f); };
  }, [id, s.banco, s.estado.usuario]);
  const v = id ? fotoCache[id] : '';
  return v && v.startsWith('data:image/') ? v : '';
}

/** Moldura da foto (ou "Sem foto"). */
export function Foto({ id, label, pvId }: { id?: string; label?: string; pvId?: string }) {
  const src = useFoto(id);
  if (!id) return <div className="ph" id={pvId}>{label ? <>Sem foto<br />{`(${label})`}</> : 'Sem foto'}</div>;
  return (
    <div className="ph" id={pvId}>
      <img data-foto={id} src={src || undefined} alt={`Foto ${label || ''}`} />
      {label ? <span className="lb">{label}</span> : null}
    </div>
  );
}

/** Reduz a foto para no máximo 900 px e até ~650 KB em JPEG (como o original). */
export async function comprimir(file: File): Promise<string> {
  let bmp: ImageBitmap | HTMLImageElement;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    bmp = await new Promise<HTMLImageElement>((r, j) => { const im = new Image(); im.onload = () => r(im); im.onerror = j; im.src = URL.createObjectURL(file); });
  }
  const W = bmp.width, H = bmp.height, k = Math.min(1, 900 / Math.max(W, H));
  const c = document.createElement('canvas');
  c.width = Math.round(W * k); c.height = Math.round(H * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  let q = 0.75;
  let url = c.toDataURL('image/jpeg', q);
  while (url.length > 650000 && q > 0.35) { q -= 0.1; url = c.toDataURL('image/jpeg', q); }
  return url;
}
