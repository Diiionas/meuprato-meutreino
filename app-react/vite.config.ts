/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { gruposBibliotecas, partes } from './vite-partes.ts';
import { pwaOffline } from './vite-pwa.ts';

// base relativa: o mesmo build funciona no Netlify (raiz) e no GitHub Pages (subpasta)
export default defineConfig({
  base: './',
  plugins: [react(), partes(/[\\/]app[\\/]AppConta\.tsx$/), pwaOffline()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // cssTarget moderno: o CSS original usa light-dark() e color-mix(); sem isso o minificador
  // "rebaixa" essas funções e muda a cascata (cores diferentes do original).
  build: { target: 'es2022', cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'], sourcemap: true, rolldownOptions: { output: { codeSplitting: gruposBibliotecas } } },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // os testes de equivalência com o original sorteiam centenas de perfis: em máquina lenta passam de 5 s
    testTimeout: 60_000,
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
