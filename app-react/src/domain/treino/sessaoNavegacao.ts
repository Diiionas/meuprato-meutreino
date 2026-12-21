/** Lista de navegação da sessão: usa somente nomes e registros já presentes na sessão. */
export interface ItemNavegacaoSessao {
  indice: number;
  nome: string;
  registros: number;
  atual: boolean;
}

const escapar = (s: string): string => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export function sessaoNavegacaoHtml(itens: readonly ItemNavegacaoSessao[]): string {
  const validos = itens.filter(x => Number.isInteger(x.indice) && x.indice >= 0);
  if (!validos.length) return '';
  return `<details class="mt15-ex-list"><summary><span>Exercícios da sessão</span><span class="mt15-ex-count">${validos.length}</span></summary><ul>${validos.map(item => {
    const n = Number.isFinite(item.registros) ? Math.max(0, Math.floor(item.registros)) : 0;
    return `<li><button type="button" class="mt15-ex-link" data-act="ex-foco" data-i="${item.indice}"${item.atual ? ' aria-current="true"' : ''}><span class="mt15-ex-name">${escapar(item.nome)}</span><span class="mt15-ex-note">${item.atual ? 'Atual · ' : ''}${n} ${n === 1 ? 'registro' : 'registros'}</span><span class="mt15-ex-chevron" aria-hidden="true">›</span></button></li>`;
  }).join('')}</ul></details>`;
}
