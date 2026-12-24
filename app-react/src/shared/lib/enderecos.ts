/**
 * Endereço do outro app (troca Prato / Treino no topo). Em produção os dois apps ficam em sites separados
 * (Firebase Hosting: meuprato-app.web.app e meutreino-br.web.app; antes no Netlify). No ambiente de teste do GitHub
 * Pages (docs/prato e docs/treino) eles ficam em pastas vizinhas, então o caminho relativo continua valendo.
 */
const SITES: Record<string, { prato: string; treino: string }> = {
  'web.app': { prato: 'https://meuprato-app.web.app/', treino: 'https://meutreino-br.web.app/' },
  'firebaseapp.com': { prato: 'https://meuprato-app.web.app/', treino: 'https://meutreino-br.web.app/' },
  'netlify.app': { prato: 'https://meuprato-app.netlify.app/', treino: 'https://meutreino-br.netlify.app/' },
};

export function enderecoApp(alvo: 'prato' | 'treino', host = typeof location !== 'undefined' ? location.hostname : ''): string {
  for (const [dom, s] of Object.entries(SITES)) if (host === dom || host.endsWith('.' + dom)) return s[alvo] + '#inicio';
  return `../${alvo}/#inicio`;
}

/** Painel do administrador: um só, no MeuPrato, com os dados dos dois apps (dez/2026). */
export const enderecoAdmin = (host?: string): string => enderecoApp('prato', host).replace('#inicio', '#admin');
