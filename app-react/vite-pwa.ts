import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Plugin } from 'vite';

/** Lista os arquivos de cada build para o service worker preparar a abertura offline. */
export function pwaOffline(): Plugin {
  return {
    name: 'meuapp-pwa-offline',
    apply: 'build',
    async writeBundle({ dir }, bundle) {
      if (!dir) throw new Error('PWA: diretório de saída do Vite indisponível.');
      const [html, worker, manifest] = await Promise.all([
        readFile(join(dir, 'index.html'), 'utf8'),
        readFile(join(dir, 'sw.js'), 'utf8'),
        readFile(join(dir, 'manifest.webmanifest'), 'utf8'),
      ]);
      const assets = Object.values(bundle)
        .filter((item) => item.type === 'chunk' || /\.(css|woff2?)$/.test(item.fileName))
        .map((item) => './' + item.fileName);
      const idiomas = [...html.matchAll(/["'](\.\/i18n\/[\w.-]+\.js(?:\?v=[\w-]+)?)["']/g)]
        .map((match) => match[1]);
      const arquivos = [...new Set([...assets, ...idiomas])].sort();
      const build = createHash('sha256').update(JSON.stringify([html, worker, manifest, arquivos])).digest('hex').slice(0, 16);
      await writeFile(join(dir, 'pwa-build.js'), `self.PWA_BUILD = ${JSON.stringify({ build, arquivos })};\n`);
    },
  };
}
