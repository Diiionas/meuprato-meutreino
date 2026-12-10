/** Ícones de traço do MeuTreino (mesmos desenhos do original: ico(k, cls)). Gerado do objeto I do original. */
const I: Record<string, string> = {
  inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  treino: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  exercicios: '<path d="M4 5h11M4 12h11M4 19h11"/><circle cx="19" cy="5" r="1.2"/><circle cx="19" cy="12" r="1.2"/><circle cx="19" cy="19" r="1.2"/>',
  progresso: '<path d="M3 20h18M5 16l4-5 4 3 6-8"/>',
  aerobio: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/><path d="M5 12h3l2-3 3 6 2-3h4"/>',
  perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  troca: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
  filtro: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
  lixo: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  ok: '<path d="M5 12l5 5L20 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  pdf: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M12 11v6M9 14l3 3 3-3"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  prato: '<path d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14z"/><path d="M5 19l7-7"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  anilha: '<path d="M2 12h20M6 7v10M9 5v14M15 5v14M18 7v10"/>',
  relogio: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3 2 6M19 3l3 3"/>',
  balanca: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 10a5 5 0 0 1 7 0M12 10l1.5-1.5"/>',
  dor: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>',
  fogo: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 3 2.5 3 4 1-2 0-5 0-7z"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
  pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
};

/** <svg> igual ao do original, inclusive o atributo class (vazio quando não há classe). */
export function IcoT({ k, cls = '' }: { k: string; cls?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cls} dangerouslySetInnerHTML={{ __html: I[k] || '' }} />;
}
