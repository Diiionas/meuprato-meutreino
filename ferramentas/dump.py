import asyncio,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await b.new_context()
        async def rota(route):
            u=route.request.url
            if u.startswith('https://www.gstatic.com/firebasejs/10.12.2/'): await route.fulfill(path='/home/claude/fb/node_modules/firebase/'+u.rsplit('/',1)[1],content_type='application/javascript')
            elif u.startswith('http://127.0.0.1:8811/'): await route.continue_()
            else: await route.abort()
        await ctx.route('**/*',rota)
        pg=await ctx.new_page();await pg.goto('http://127.0.0.1:8811/?lang=pt');await pg.wait_for_timeout(1200)
        await pg.click('#bDemo');await pg.wait_for_timeout(1500)
        await pg.add_script_tag(content="1")
        d=await pg.evaluate('''()=>{const T=window.__T;I18N.lang='en';const EN=Object.fromEntries(T.EXL.map(x=>[x[0],I18N.t(T.EX[x[0]].n)]));I18N.lang='pt-BR';return T.EXL.map(x=>{const id=x[0],e=T.EX[id],I=T.infoEx(id),f=T.FICHA[id]||{};
          return {id,n:e.n,en:EN[id],pd:e.pd,eq:e.eq,lv:e.lv,lim:e.lim,dica:e.dica,grupo:T.grupoEx(e),mods:T.modsEx(id),prim:I.prim,sec:I.sec,passos:I.passos,ori:I.ori,erros:I.erros,cuid:I.cuid,amp:I.amp,
           p7:T.passos7(id),uni:!!f.uni,ft:f.t||null,iso:T.ISO.has(id),img:I.img,foto:T.IMG.has(id)?T.imgId(id):'',nota:T.IMG_NOTA[id]||'',anim:!!(T.ANIMS[id]||T.DEMOS[id]||T.FIG[id]),eqn:e.eq?e.eq.split('|').map(a=>a.split('+').map(c=>T.EQ[c]).join(' + ')).join(' ou '):'Só o peso do corpo',padn:(T.PAD[e.pd]||[''])[0]}})}''')
        extra=await pg.evaluate('''()=>{const g=n=>{try{return eval(n)}catch(e){return null}};return null}''')
        await b.close()
    json.dump(d,open('dump.json','w'),ensure_ascii=False)
    print(len(d))
asyncio.run(main())
