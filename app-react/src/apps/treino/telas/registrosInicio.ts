import type { Sessao } from '../../../domain/treino/sessoes';

/** Índice dos últimos registros reais por exercício. Não gera metas, carga sugerida ou projeções. */
export function indexarUltimosRegistros(sessoes: readonly Sessao[]): Map<string, string> {
  const datas = new Map<string, string>();
  for (const s of sessoes) {
    const data = s.data;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) continue;
    const d = new Date(data + 'T12:00:00Z');
    if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== data) continue;
    for (const it of s.itens || []) {
      if (!it?.ex || !(it.ser || []).some(z => z && !z.x && z.r != null && z.r !== '')) continue;
      const anterior = datas.get(it.ex);
      if (!anterior || data > anterior) datas.set(it.ex, data);
    }
  }
  return datas;
}

export function formatarUltimoRegistro(data: string | undefined, idioma: string): string {
  if (!data) return '—';
  try {
    return new Intl.DateTimeFormat(idioma || 'pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
      .format(new Date(data + 'T12:00:00Z'));
  } catch {
    return '—';
  }
}
