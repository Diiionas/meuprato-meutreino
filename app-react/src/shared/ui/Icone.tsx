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
  cal: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
  balanca: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8.5 10a5 5 0 0 1 7 0M12 10l1.5-1.5" /></>,
  agua: <path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" />,
  troca: <path d="M7 7h11l-3-3M17 17H6l3 3" />,
  lixo: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16z" />,
  chev: <path d="M6 9l6 6 6-6" />,
  camera: <><path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" /><circle cx="12" cy="13" r="4" /></>,
  pdf: <><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5M12 11v6M9 14l3 3 3-3" /></>,
  enviar: <path d="M4 12l16-8-6 16-2-7z" />,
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

/** Logotipo do MeuTreino (halter) usado na marca. */
export function LogoTreino() {
  return (
    <span className="logo">
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />
      </svg>
    </span>
  );
}
