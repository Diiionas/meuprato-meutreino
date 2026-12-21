/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { gruposBibliotecas, partes } from './vite-partes.ts';
import { pwaOffline } from './vite-pwa.ts';

/**
 * MeuTreino: mesmo projeto e mesmo código compartilhado do MeuPrato, com página, arquivos públicos (ícones, manifesto,
 * service worker, dicionários) e saída próprios, porque cada app é publicado num site separado.
 *   npm run dev:treino · npm run build:treino (gera dist-treino/) · npm run preview:treino
 */
const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  root: r('./treino'),
  base: './',
  publicDir: r('./public-treino'),
  plugins: [react(), partes(/[\\/]apps[\\/]treino[\\/]Telas\.tsx$/), pwaOffline()],
  resolve: { alias: { '@': r('./src') } },
  // mesmo motivo do MeuPrato: o CSS original usa light-dark() e color-mix(), que o minificador não pode "rebaixar"
  // CSS sem minificar: o CSS original tem declarações que o navegador ignora (ex.: ".unbtn{font:600 11px inherit;
  // font-family:inherit}") e o minificador as "junta", apagando a que vale (o botão kg/lb mudava de fonte).
  build: { outDir: r('./dist-treino'), emptyOutDir: true, target: 'es2022', cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'], cssMinify: false, sourcemap: true, rolldownOptions: { output: { codeSplitting: gruposBibliotecas } } },
  server: { fs: { allow: [r('.')] } },
});
