import asyncio
from playwright.async_api import async_playwright
async def main():
    erros=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':420,'height':900},device_scale_factor=2)
        async def rota(route):
            u=route.request.url
            if u.startswith('https://www.gstatic.com/firebasejs/10.12.2/'): await route.fulfill(path='/home/claude/fb/node_modules/firebase/'+u.rsplit('/',1)[1],content_type='application/javascript')
            elif u.startswith('http://127.0.0.1:8811/'): await route.continue_()
            else: await route.abort()
        await ctx.route('**/*',rota)
        pg=await ctx.new_page()
        pg.on('pageerror',lambda e:erros.append(str(e)))
        pg.on('console',lambda m:erros.append(m.text) if m.type=='error' and 'ERR_FAILED' not in m.text else None)
        await pg.goto('http://127.0.0.1:8811/?lang=pt');await pg.wait_for_timeout(1200)
        await pg.click('#bDemo');await pg.wait_for_timeout(2000)
        await pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
        await pg.evaluate("location.hash='#alongamentos'");await pg.wait_for_timeout(800)
        await pg.screenshot(path='al1.png')
        await pg.click('[data-act=al-sug][data-t=aq]');await pg.wait_for_timeout(600)
        await pg.click('[data-act=al-fil][data-v=pos]');await pg.wait_for_timeout(300)
        await pg.click('[data-act=al-add][data-t=pos][data-id=alonga_peito]');await pg.wait_for_timeout(600)
        await pg.click('[data-act=al-add][data-t=pos][data-id=crianca]');await pg.wait_for_timeout(600)
        r=await pg.evaluate("JSON.stringify(window.__T.S.plano.along)")
        print('along:',r)
        await pg.screenshot(path='al2.png',full_page=False)
        # todos os treinos
        await pg.click('[data-act=al-dia][data-k="*"]');await pg.wait_for_timeout(300)
        await pg.click('[data-act=al-add][data-t=pos][data-id=alonga_isquio_sent]');await pg.wait_for_timeout(600)
        print('todos:',await pg.evaluate("JSON.stringify(window.__T.S.plano.along)"))
        k=await pg.evaluate("window.__T.S.plano.dias[0].k")
        await pg.evaluate(f"window.__T.S.dia='{k}';location.hash='#treino'");await pg.wait_for_timeout(800)
        await pg.screenshot(path='al3.png',full_page=True)
        # iniciar treino e marcar um alongamento
        await pg.click('[data-act=iniciar]');await pg.wait_for_timeout(1200)
        await pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
        n=await pg.evaluate("document.querySelectorAll('[data-act=al-ok]').length");print('checks na sessão:',n)
        if n: await pg.click('[data-act=al-ok] >> nth=0');await pg.wait_for_timeout(300)
        print('feito:',await pg.evaluate("JSON.stringify(window.__T.S.alFeito)"))
        # gerar plano novo mantém along
        print('mantém:',await pg.evaluate("(()=>{const p=window.__T.gerarPlano();return JSON.stringify(Object.keys(p.along||{}))})()"))
        # inglês
        await pg.evaluate("I18N.set('en');location.hash='#alongamentos'");await pg.wait_for_timeout(800)
        await pg.screenshot(path='al4.png')
        txt=await pg.inner_text('#v-alongamentos');print(txt[:700].replace('\n',' / '))
        await b.close()
    print('ERROS',erros)
asyncio.run(main())
