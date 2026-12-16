import { forwardRef, useState, type InputHTMLAttributes } from 'react';

/**
 * Campo de senha com o botão de olho para mostrar ou esconder o que foi digitado (dez/2026).
 * Usado no login dos dois apps e na confirmação de apagar a conta.
 */
export const CampoSenha = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>>(function CampoSenha(props, ref) {
  const [ver, setVer] = useState(false);
  const rotulo = ver ? 'Esconder senha' : 'Mostrar senha';
  return (
    <span className="senhacx">
      <input ref={ref} {...props} type={ver ? 'text' : 'password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <button
        type="button"
        className="senhaver"
        aria-label={rotulo}
        title={rotulo}
        aria-pressed={ver}
        aria-controls={props.id}
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => { e.preventDefault(); setVer((v) => !v); }}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {ver ? <path d="M3 3l18 18" /> : null}
        </svg>
      </button>
    </span>
  );
});
