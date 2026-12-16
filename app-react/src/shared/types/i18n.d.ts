/** Núcleo de idiomas carregado em public/i18n/core.js (compartilhado com o MeuTreino). */
interface I18NApi {
  lang: string;
  t(texto: string): string;
  [extra: string]: unknown;
}
interface Window {
  I18N?: I18NApi;
}
