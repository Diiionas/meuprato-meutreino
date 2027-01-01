/** Formatação e conversões usadas em todo o app (mesmo comportamento do original). */

/** Número com casas decimais fixas, no formato brasileiro (o i18n reformata para o idioma ativo). */
export const nf = (n: number, d = 1): string =>
  Number(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Inteiro arredondado, no formato brasileiro. */
export const n0 = (n: number): string => Math.round(n).toLocaleString('pt-BR');

/** Lê um número digitado ("84,5" ou "84.5"). Retorna null se não for número. */
export const num = (v: unknown): number | null => {
  const x = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(x) ? x : null;
};
/** altura em cm; aceita em metros ("1,65" vira 165) */
export const alturaCm = (v: unknown): number | null => { const x = num(v); return x != null && x >= 1.2 && x <= 2.3 ? Math.round(x * 100) : x; };

/** Data local no formato AAAA-MM-DD. */
export const iso = (d: Date): string =>
  new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

export const hoje = (): string => iso(new Date());

/** Converte AAAA-MM-DD em Date ao meio-dia (evita mudar de dia por fuso). */
export const dt = (s: string): Date => new Date(s + 'T12:00:00');

/** AAAA-MM-DD → DD/MM/AA */
export const br = (s: string): string => {
  const [y, m, d] = String(s).slice(0, 10).split('-');
  return d + '/' + m + '/' + String(y).slice(2);
};

/** "07:30" → 7.5 (horas). */
export const hm = (s: unknown): number | null => {
  const m = /^(\d{1,2})(?::(\d{2}))?/.exec(String(s || ''));
  return m ? +m[1]! + +(m[2] || 0) / 60 : null;
};

/** 7.5 → "07:30" (arredonda para 15 min). */
export const fmtH = (h: number): string => {
  h = ((h % 24) + 24) % 24;
  let H = Math.floor(h);
  let M = Math.round((h - H) * 4) * 15;
  if (M === 60) {
    H = (H + 1) % 24;
    M = 0;
  }
  return String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0');
};

/** Arredonda gramas para múltiplos de 10 (mínimo 0). */
export const r10 = (g: number): number => Math.max(0, Math.round(g / 10) * 10);

/** Campo "vazio" no sentido do cadastro: em branco, "nenhum", "não", "-". */
export const vazio = (v: unknown): boolean => /^(nenhum|nenhuma|não|nao|-)?\s*$/i.test(String(v || '').trim());

/** Escapa texto para HTML (usado só onde o texto vai para documentos gerados, como PDF e .ics). */
export const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Soma dias a uma data AAAA-MM-DD (addD do original). */
export const addD = (s: string, k: number): string => {
  const x = dt(s);
  x.setDate(x.getDate() + k);
  return iso(x);
};
