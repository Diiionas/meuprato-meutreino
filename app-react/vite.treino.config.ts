/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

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
  plugins: [react()],
  resolve: { alias: { '@': r('./src') } },
  // mesmo motivo do MeuPrato: o CSS original usa light-dark() e color-mix(), que o minificador não pode "rebaixar"
  build: { outDir: r('./dist-treino'), emptyOutDir: true, target: 'es2022', cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'], sourcemap: true },
  server: { fs: { allow: [r('.')] } },
});
