/**
 * Modo de comparação com o app original (só para os testes de equivalência).
 * As melhorias de dez/2026 mudam de propósito a escolha dos exercícios (variedade por bloco) e alguns textos do Perfil.
 * Com `original = true`, essas regras voltam a ser as antigas, para os testes provarem que todo o resto continua
 * idêntico ao original. No app, fica sempre false.
 */
export const COMPAT = { original: false };
/** texto enxuto (31/12/2026): a versão longa só aparece na comparação com o original */
export const enx = (longo: string, curto: string): string => (COMPAT.original ? longo : curto);
