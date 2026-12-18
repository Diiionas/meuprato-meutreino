/** Registro de valores realmente informados, sem confundir campos em branco com valores sugeridos. */
export function validarRegistroManual(r: { r?: unknown; kg?: unknown; uv?: unknown }): string | null {
  const reps = String(r.r ?? '').trim();
  if (!/^\d+$/.test(reps) || !Number.isSafeInteger(Number(reps)) || Number(reps) <= 0) return 'Informe as repetições ou segundos realizados.';
  const carga = String(r.uv ?? r.kg ?? '').trim();
  if (carga && (!/^\d+(?:[.,]\d+)?$/.test(carga) || !Number.isFinite(Number(carga.replace(',', '.'))))) return 'Confira o valor da carga.';
  return null;
}
