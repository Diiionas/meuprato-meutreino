/**
 * Confere as telas dos dois apps no modo demonstração (dados fictícios, sem conta): largura, tema, contraste, idioma e ajustes.
 * Uso, dentro de app-react/: npm run build && node tools/qa-telas.mjs [320,390,412]   (precisa do pacote "playwright" instalado)
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const RAIZ = new URL('..', import.meta.url).pathname;
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const servir = (pasta) => new Promise((ok) => {
  const s = createServer(async (q, r) => {
    const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname));
    try {
      const dado = await readFile(join(RAIZ, pasta, p === '/' ? 'index.html' : p));
      r.writeHead(200, { 'content-type': TIPOS[p === '/' ? '.html' : extname(p)] ?? 'application/octet-stream' }).end(dado);
    } catch { r.writeHead(404).end(); }
  }).listen(0, '127.0.0.1', () => ok(s));
});
const APPS = [
  { nome: 'MeuPrato', pasta: 'dist', tema: 'tema_prato', telas: ['inicio', 'dieta', 'progresso', 'avaliacao', 'metas', 'perfil'] },
  { nome: 'MeuTreino', pasta: 'dist-treino', tema: 'tema_treino', telas: ['inicio', 'treino', 'exercicios', 'progresso', 'perfil', 'aerobio', 'alongamentos', 'montar'] },
];
const larguras = (process.argv[2] ?? '320,390,412').split(',').map(Number);

/** textos visíveis com contraste abaixo do mínimo (4,5:1; 3:1 em texto grande) */
const contraste = () => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const cor = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const sobre = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const fundo = (el) => { const L = []; let img = false; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') img = true; const c = cor(s.backgroundColor); if (c[3] > 0) L.push(c); if (c[3] === 1) break; } return img ? null : L.reverse().reduce((b, c) => sobre(c, b), [255, 255, 255]); };
  const ruins = new Map(), w = document.createTreeWalker(document.querySelector('#app'), NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const el = n.parentElement;
    if (!n.data.trim() || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest('[disabled],[aria-hidden=true],svg')) continue;
    const s = getComputedStyle(el), f = fundo(el);
    if (!f) continue;
    const a = lum(sobre(cor(s.color), f)), b = lum(f), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), px = parseFloat(s.fontSize);
    if (r < (px >= 24 || (px >= 18.6 && +s.fontWeight >= 700) ? 3 : 4.5)) ruins.set(el.className + ' "' + n.data.trim().slice(0, 30) + '"', r.toFixed(2));
  }
  return [...ruins].map((x) => x.join(' ')).slice(0, 12);
};

const falhas = [];
const nav = await chromium.launch();
let conferidas = 0;
async function conferir(app, base, largura, tema) {
  const ctx = await nav.newContext({ viewport: { width: largura, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', locale: 'pt-BR', colorScheme: tema });
  await ctx.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort()); // nenhum serviço de fora é acessado
  await ctx.addInitScript(([k, t]) => { localStorage.setItem(k, t); localStorage.idioma ??= 'pt'; }, [app.tema, tema]);
  const p = await ctx.newPage(), onde = `${app.nome} ${largura}px ${tema}`;
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => falhas.push(`${onde}: erro ${e.message}`));
  try {
    await p.goto(base);
    await p.locator('#bDemo').click();
    await p.waitForSelector('#v-inicio h1');
    for (const t of app.telas) {
      await p.evaluate((x) => { location.hash = x; }, t);
      await p.locator('#h-' + t).waitFor();
      await p.waitForTimeout(150);
      const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (sobra > 0) falhas.push(`${onde} ${t}: corte horizontal de ${sobra}px`);
      for (const c of await p.evaluate(contraste)) falhas.push(`${onde} ${t}: contraste ${c}`);
      conferidas++;
    }
    const botao = p.locator('header [aria-controls=mtAjustes]');
    await botao.focus();
    await p.keyboard.press('Enter');
    await p.locator('#mtAjustes[open]').waitFor();
    for (const c of await p.evaluate(contraste)) falhas.push(`${onde} ajustes: contraste ${c}`);
    await p.keyboard.press('Escape');
    if (!(await botao.evaluate((e) => e === document.activeElement))) falhas.push(`${onde}: o foco não voltou ao botão de ajustes`);
  } catch (e) { falhas.push(`${onde}: ${e.message.split('\n')[0]}`); }
  await ctx.close();
}
for (const app of APPS) {
  const srv = await servir(app.pasta), base = `http://127.0.0.1:${srv.address().port}/`;
  for (const l of larguras) await Promise.all(['light', 'dark'].map((t) => conferir(app, base, l, t)));
  srv.close();
}
await nav.close();
console.log(`${conferidas} telas conferidas; ${falhas.length} problemas`);
for (const f of new Set(falhas)) console.log('- ' + f);
process.exit(falhas.length ? 1 : 0);
