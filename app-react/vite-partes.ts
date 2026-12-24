import type { Plugin } from 'vite';

/**
 * Carregamento em partes (dez/2026), usado pelos dois apps:
 *  - bibliotecas em arquivos próprios (React e Firebase): mudam pouco, então numa atualização do app o navegador
 *    reaproveita a cópia que já tem e só baixa o código do app;
 *  - no index.html, um aviso ao navegador (modulepreload) para baixar as telas já na abertura, em paralelo com o arquivo
 *    principal, mas só para quem já entrou na conta neste aparelho (marca "conta_entrou", ver src/shared/ui/Partes.tsx).
 *    Visitantes veem a tela de entrada antes, e as telas chegam logo depois, quando o navegador está livre.
 */
export const gruposBibliotecas = {
  groups: [
    { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
    { name: 'firebase', test: /node_modules[\\/](@firebase|firebase)[\\/]/ },
  ],
};

export function partes(arquivoTelas: RegExp): Plugin {
  return {
    name: 'meuapp-partes',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle;
        if (!bundle) return html;
        const chunks = Object.values(bundle).filter((c) => c.type === 'chunk');
        const porNome = new Map(chunks.map((c) => [c.fileName, c]));
        const fecho = (ini: string[]) => {
          const vistos = new Set<string>();
          const ir = (f: string) => { if (vistos.has(f)) return; vistos.add(f); for (const d of porNome.get(f)?.imports ?? []) ir(d); };
          ini.forEach(ir);
          return vistos;
        };
        const entrada = chunks.filter((c) => c.isEntry).map((c) => c.fileName);
        const telas = chunks.find((c) => c.isDynamicEntry && arquivoTelas.test(c.facadeModuleId ?? ''));
        if (!telas) throw new Error('partes: arquivo das telas não encontrado no build');
        const jaVem = fecho(entrada);
        const baixar = [...fecho([telas.fileName])].filter((f) => !jaVem.has(f)).map((f) => './' + f);
        const script = `<script>/* quem já entrou neste aparelho: baixa as telas junto com o resto (ver src/shared/ui/Partes.tsx) */try{if(localStorage.getItem('conta_entrou')==='1')for(const h of ${JSON.stringify(baixar)}){const l=document.createElement('link');l.rel='modulepreload';l.crossOrigin='';l.href=h;document.head.appendChild(l)}if(localStorage.getItem('conta_entrou')==='1')for(const h of ['https://identitytoolkit.googleapis.com','https://firestore.googleapis.com']){const l=document.createElement('link');l.rel='preconnect';l.crossOrigin='';l.href=h;document.head.appendChild(l)}}catch(e){}</script>\n`;
        return html.replace('</head>', script + '</head>');
      },
    },
  };
}
