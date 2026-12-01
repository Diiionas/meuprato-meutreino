import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':420,'height':900},device_scale_factor=2)
        async def rota(route):
            u=route.request.url
            if u.startswith('https://www.gstatic.com/firebasejs/10.12.2/'): await route.fulfill(path='/home/claude/fb/node_modules/firebase/'+u.rsplit('/',1)[1],content_type='application/javascript')
            elif u.startswith('http://127.0.0.1:8811/'): await route.continue_()
            else: await route.abort()
        await ctx.route('**/*',rota)
        pg=await ctx.new_page();await pg.goto('http://127.0.0.1:8811/?lang=pt');await pg.wait_for_timeout(1200)
        await pg.click('#bDemo');await pg.wait_for_timeout(2000)
        await pg.keyboard.press('Escape');await pg.wait_for_timeout(300);await pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())");await pg.evaluate("location.hash='#exercicios'");await pg.wait_for_timeout(800)
        await pg.evaluate("document.querySelector('[data-act=f-grupo][data-v=\"Mobilidade e alongamento\"]').click()");await pg.wait_for_timeout(800)
        await pg.screenshot(path='lib.png')
        await b.close()
asyncio.run(main())
