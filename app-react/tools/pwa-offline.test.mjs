import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { pwaOffline } from '../vite-pwa.ts';

test('o manifesto inclui scripts, CSS, idiomas e chunks carregados depois do login', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'meuapp-pwa-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const bundle = {
    main: { type: 'chunk', fileName: 'assets/index-123.js' },
    lazy: { type: 'chunk', fileName: 'assets/Telas-123.js' },
    css: { type: 'asset', fileName: 'assets/style-123.css' },
    map: { type: 'asset', fileName: 'assets/index-123.js.map' },
  };
  await writeFile(join(dir, 'sw.js'), '// service worker');
  await writeFile(join(dir, 'manifest.webmanifest'), '{}');
  await mkdir(join(dir, 'i18n'));
  await writeFile(join(dir, 'i18n', 'core.js'), '// core');
  await writeFile(join(dir, 'i18n', 'i18n-ux.js'), '// traduções');
  async function build(html) {
    await writeFile(join(dir, 'index.html'), html);
    await pwaOffline().writeBundle({ dir }, bundle);
    const self = {};
    vm.runInNewContext(await readFile(join(dir, 'pwa-build.js'), 'utf8'), { self });
    return self.PWA_BUILD;
  }
  const html = '<script src="./i18n/core.js?v=1"></script><script>I18N.dic([\'./i18n/i18n-ux.js?v=2\'])</script>';
  const first = await build(html);
  assert.deepEqual(Array.from(first.arquivos).slice(0, 3), [
    './assets/Telas-123.js', './assets/index-123.js', './assets/style-123.css',
  ]);
  const generatedHtml = await readFile(join(dir, 'index.html'), 'utf8');
  assert.match(first.arquivos[3], /^\.\/i18n\/core\.js\?v=[a-f0-9]{10}$/);
  assert.match(first.arquivos[4], /^\.\/i18n\/i18n-ux\.js\?v=[a-f0-9]{10}$/);
  assert.ok(generatedHtml.includes(first.arquivos[3]) && generatedHtml.includes(first.arquivos[4]));
  assert.equal((await build(html)).build, first.build);
  await writeFile(join(dir, 'i18n', 'i18n-ux.js'), '// tradução nova');
  const translated = await build(html);
  assert.notEqual(translated.build, first.build);
  assert.notEqual(translated.arquivos[4], first.arquivos[4]);
  await writeFile(join(dir, 'sw.js'), '// nova versão do service worker');
  assert.notEqual((await build(html)).build, translated.build);
});

for (const [app, dir, legacy] of [
  ['prato', 'public', 'prato-v2026-12uxF'],
  ['treino', 'public-treino', 'treino-v2026-12uxP'],
]) {
  test(app + ': abre offline e separa o cache das outras versões e apps', async () => {
    const scope = 'https://diiionas.github.io/meuprato-meutreino/' + app + '/';
    const other = app === 'prato' ? 'treino' : 'prato';
    const entries = new Map();
    const oldCache = app + '-pwa:' + scope + ':1';
    const otherCache = other + '-pwa:https://diiionas.github.io/meuprato-meutreino/' + other + '/:2-outro';
    const storage = new Map([[oldCache, new Map()], [otherCache, new Map()], [legacy, new Map()]]);
    const key = (value) => value.url || value;
    const handlers = {};
    let online = true;
    let activateImmediately = false;
    const self = {
      registration: { scope }, clients: { claim: async () => {} },
      skipWaiting: () => { activateImmediately = true; },
      addEventListener: (name, handler) => { handlers[name] = handler; },
    };
    vm.runInNewContext(await readFile(new URL('../' + dir + '/sw.js', import.meta.url), 'utf8'), {
      self, URL, Request, Response,
      importScripts: () => { self.PWA_BUILD = { build: 'abc', arquivos: ['./assets/Telas.js', './i18n/core.js?v=1'] }; },
      caches: {
        open: async (name) => {
          storage.set(name, entries);
          return {
            addAll: async (requests) => {
              for (const request of requests) {
                assert.equal(request.cache, /\/(assets|i18n)\//.test(request.url) ? 'default' : 'reload');
                entries.set(request.url, 'instalado ' + request.url);
              }
            },
            match: async (request) => entries.has(key(request)) ? new Response(entries.get(key(request))) : undefined,
            put: async (request, response) => entries.set(key(request), await response.text()),
          };
        },
        keys: async () => [...storage.keys()],
        delete: async (name) => storage.delete(name),
      },
      fetch: async (request) => {
        if (!online) throw new Error('offline');
        return new Response('rede ' + request.url);
      },
    });
    const lifecycle = (name) => new Promise((resolve, reject) => {
      handlers[name]({ waitUntil: (promise) => promise.then(resolve, reject) });
    });
    const fetch = (relative, destination, mode = 'cors', method = 'GET') => {
      let response, lifetime;
      handlers.fetch({
        request: { url: new URL(relative, scope).href, method, mode, destination, headers: new Headers() },
        respondWith: (promise) => { response = promise; },
        waitUntil: (promise) => { lifetime = promise; },
      });
      return response?.then(async (result) => { await lifetime; return result; });
    };

    await lifecycle('install');
    assert.equal(activateImmediately, false);
    assert.ok(storage.has(oldCache));
    await lifecycle('activate');
    assert.ok(storage.has(otherCache));
    assert.ok(!storage.has(oldCache) && !storage.has(legacy));

    assert.equal(await (await fetch('', 'document', 'navigate')).text(), 'rede ' + scope);
    assert.equal(await (await fetch('ex/agachamento.webp', 'image')).text(), 'rede ' + scope + 'ex/agachamento.webp');
    online = false;
    assert.equal(await (await fetch('index.html', 'document', 'navigate')).text(), 'instalado ' + scope);
    assert.equal(await (await fetch('assets/Telas.js', 'script')).text(), 'instalado ' + scope + 'assets/Telas.js');
    assert.equal(await (await fetch('i18n/core.js?v=1', 'script')).text(), 'instalado ' + scope + 'i18n/core.js?v=1');
    assert.equal(await (await fetch('ex/agachamento.webp', 'image')).text(), 'rede ' + scope + 'ex/agachamento.webp');
    assert.equal((await fetch('ex/faltando.webp', 'image')).type, 'error');
    assert.equal(fetch('/.netlify/functions/mp-pix', '', 'cors', 'POST'), undefined);
    assert.equal(fetch('../' + other + '/assets/Telas.js', 'script'), undefined);
  });
}
