/**
 * CPF: máscara, validação dos dígitos verificadores e exibição protegida.
 *
 * Privacidade (LGPD, art. 6º, III, minimização): o CPF só é pedido para pagar (obrigatório no Pix e no cartão desde
 * dez/2026) e só serve para identificar o pagador no Mercado Pago e para nota fiscal. Fica num documento separado (privado/{uid}), que só a própria pessoa
 * lê e grava (nem o administrador lê pelo app), nunca em users/{uid}, contas/{uid} ou nos registros de uso.
 * Na tela, aparece mascarado (•••.456.789-••).
 */

/** só os dígitos (no máximo 11) */
export const soDigitos = (v: unknown): string => String(v ?? '').replace(/\D/g, '').slice(0, 11);

/** máscara enquanto digita: 123.456.789-09 */
export function mascaraCpf(v: unknown): string {
  const d = soDigitos(v);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

/** CPF válido: 11 dígitos, não todos iguais, e os dois dígitos verificadores corretos */
export function cpfValido(v: unknown): boolean {
  const d = soDigitos(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

/** exibição protegida: •••.456.789-•• (só os dígitos do meio, como nos comprovantes) */
export function cpfOculto(v: unknown): string {
  const d = soDigitos(v);
  return d.length === 11 ? `•••.${d.slice(3, 6)}.${d.slice(6, 9)}-••` : '';
}

/** caminho do documento privado */
export const caminhoPrivado = (uid: string): string => `privado/${uid}`;
