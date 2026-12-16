import asyncio,sys
sys.path.insert(0, str(__import__('pathlib').Path(__file__).parent))
from comparar_visual import abrir, ORIG, NOVO, OUT, diff
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for raiz,pref in ((ORIG,'orig_'),(NOVO,'novo_')):
      for w,h,n in ((390,844,'cel'),(1280,800,'pc')):
        ctx=await b.new_context(color_scheme='light');pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        async def demo(pg):
          await pg.click('#bDemo');await pg.wait_for_timeout(1500)
          # esconde o conteúdo das telas (ainda não migradas) e os avisos, para comparar só a moldura
          await pg.add_style_tag(content='section[id^=v-]{visibility:hidden!important;height:600px!important;overflow:hidden!important}#toasts,dialog{display:none!important}')
        await abrir(pg,raiz,'?lang=pt-BR',pref+'shell_'+n+'.png',w,h,demo)
        print(pref,n,'erros:',errs[:2],'hash',await pg.evaluate('location.hash'))
        await ctx.close()
    for n in ('cel','pc'): diff(OUT/('orig_shell_'+n+'.png'),OUT/('novo_shell_'+n+'.png'),'shell_'+n)
    await b.close()
asyncio.run(main())
