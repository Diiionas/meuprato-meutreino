"""Compara telas do app (modo demonstração) com o original, pixel a pixel.
Uso: python3 tools/comparar_telas.py inicio [dieta ...]  (precisa de `npx vite build` antes)"""
import asyncio, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from comparar_visual import abrir, ORIG, NOVO, OUT, diff
from playwright.async_api import async_playwright

import os
LANG = os.environ.get('LANG_APP', 'pt-BR')
ESCONDE = '#toasts,dialog{display:none!important}*{animation:none!important;transition:none!important}'

async def main(telas):
    ok = True
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for tela in telas:
            for w, h, n in ((390, 844, 'cel'), (1280, 800, 'pc')):
                for raiz, pref in ((ORIG, 'orig_'), (NOVO, 'novo_')):
                    ctx = await b.new_context(color_scheme='light'); pg = await ctx.new_page()
                    erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
                    async def demo(pg, tela=tela):
                        # "tela:seletor1|seletor2" abre a tela e clica nos seletores (para comparar diálogos)
                        nome, _, cliques = tela.partition(':')
                        await pg.click('#bDemo'); await pg.wait_for_timeout(1200)
                        await pg.evaluate("document.querySelector('dialog[open]')?.close()")
                        await pg.evaluate(f"location.hash='#{nome}'"); await pg.wait_for_timeout(1500)
                        await pg.evaluate("document.querySelector('dialog[open]')?.close()")
                        if cliques:
                            for sel in cliques.split('|'):
                                await pg.click(sel); await pg.wait_for_timeout(500)
                            await pg.mouse.move(0, 0)  # tira o "passar o mouse" incidental do último clique
                            await pg.add_style_tag(content='#toasts{display:none!important}*{animation:none!important;transition:none!important}')
                        else:
                            await pg.add_style_tag(content=ESCONDE)
                    await abrir(pg, raiz, '?lang=' + LANG, f'{pref}{tela.replace(":","_").replace("|","_").replace("#","").replace(".","").replace(" ","").replace("[","").replace("]","").replace("=","").replace("\"","")}_{n}_{LANG}.png', w, h, demo)
                    if erros: print(pref, tela, n, 'ERROS:', erros[:3])
                    await ctx.close()
                t2 = tela.replace(':','_').replace('|','_').replace('#','').replace('.','').replace(' ','').replace('[','').replace(']','').replace('=','').replace('"','')
                ok &= diff(OUT / f'orig_{t2}_{n}_{LANG}.png', OUT / f'novo_{t2}_{n}_{LANG}.png', f'{t2}_{n}_{LANG}.png')
        await b.close()
    return ok

if __name__ == '__main__':
    sys.exit(0 if asyncio.run(main(sys.argv[1:] or ['inicio'])) else 1)
