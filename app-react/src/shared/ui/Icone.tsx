/** Ícones de traço da interface (mesmos desenhos do original). */
const I = {
  relogio: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M5 3 2 6M19 3l3 3" /></>,
  inicio: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  dieta: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><path d="M3 3v6M5 3v6M4 9v12M21 3c-2 1-3 3-3 6h3v12" /></>,
  progresso: <path d="M3 20h18M5 16l4-5 4 3 6-8" />,
  metas: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /></>,
  perfil: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  avaliacao: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  assistente: <><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9h8M8 12h5" /></>,
  admin: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></>,
  mais: <path d="M12 5v14M5 12h14" />,
  ok: <path d="M5 12l5 5L20 7" />,
} as const;

export type NomeIcone = keyof typeof I;

export function Icone({ nome, className = '' }: { nome: NomeIcone; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {I[nome]}
    </svg>
  );
}

/** Logotipo (folha) usado na marca. */
export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14z" />
        <path d="M5 19l7-7" />
      </svg>
    </span>
  );
}
