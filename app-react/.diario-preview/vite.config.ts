import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  base:'./', publicDir:false,
  plugins:[react(),{
    name:'diario-preview-documento',
    generateBundle(_, bundle) {
      const entry=Object.values(bundle).find(x=>x.type==='chunk' && x.isEntry);
      const css=Object.values(bundle).filter(x=>x.type==='asset' && x.fileName.endsWith('.css')).map(x=>'<link rel="stylesheet" href="./'+x.fileName+'">').join('');
      if(!entry) throw Error('Entrada da prévia não encontrada');
      this.emitFile({type:'asset',fileName:'index.html',source:'<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Teste do diário fotográfico</title>'+css+'</head><body><div id="root"></div><script type="module" src="./'+entry.fileName+'"></script></body></html>'});
    }
  }],
  build:{sourcemap:false,outDir:fileURLToPath(new URL('../../../firebase-diario-preview/prato',import.meta.url)),emptyOutDir:true,rollupOptions:{input:fileURLToPath(new URL('./preview.tsx',import.meta.url))}}
});

