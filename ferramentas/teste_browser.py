import asyncio, json, sys, re
from playwright.async_api import async_playwright

BASE = 'http://127.0.0.1:8815/'
FB = '/home/claude/fb/node_modules/firebase/'
NOVOS = json.load(open('/home/claude/tools/novos_resumo.json'))

async def main():
    erros = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 420, 'height': 900}, device_scale_factor=2)
        async def rota(route):
            u = route.request.url
            if u.startswith('https://www.gstatic.com/firebasejs/10.12.2/'):
                f = u.rsplit('/', 1)[1]
                await route.fulfill(path=FB + f, content_type='application/javascript')
            elif u.startswith(BASE): await route.continue_()
            else: await route.abort()
        await ctx.route('**/*', rota)
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: erros.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: erros.append('console: ' + m.text) if m.type == 'error' and 'net::ERR_FAILED' not in m.text else None)
        await pg.goto(BASE + '?lang=pt')
        await pg.wait_for_timeout(1500)
        await pg.wait_for_timeout(1000); await pg.evaluate("document.getElementById('bDemo').click()")
        await pg.wait_for_timeout(2500)
        r = await pg.evaluate('''()=>{const T=window.__T,S=T.S;const out={};
          out.total=T.EXL.length;out.novos=T.NOVOS_IDS.size;out.bib=S.plano&&S.plano.bib;
          // 1) cada exercício novo tem ficha completa e aparece nos candidatos de algum local
          const falta=[];for(const id of T.NOVOS_IDS){const x=T.EX[id],f=T.FICHA[id];if(!x||!f||!f.p||!f.m)falta.push(id);
            const I=T.infoEx(id);if(!I||!I.passos||I.passos.length<3||!I.prim)falta.push(id+':info');if(!I.img)falta.push(id+':img')}
          out.falta=falta;
          // 2) geração de planos em vários locais e níveis
          const locs=Object.keys(T.LOCAIS),niveis=['Iniciante','Intermediário','Avançado'],usados=new Set();let planos=0,vazios=0;
          const cfg0=JSON.parse(JSON.stringify(S.cfg)),cad0=JSON.parse(JSON.stringify(S.cad));
          for(const loc of locs)for(const nv of niveis)for(const obj of ['Hipertrofia','Emagrecimento','Recomposição corporal','Desempenho esportivo'])for(const dias of [[1,3,5],[1,2,4,5],[1,2,3,4,5]]){
            S.cfg.locais=[loc];S.cfg.nivel=nv;S.cad.objetivo=obj;S.cfg.diasSem=dias;
            let p;try{p=T.gerarPlano()}catch(e){out.erroGerar=(out.erroGerar||'')+loc+'/'+nv+': '+e.message+' | ';continue}
            planos++;const ant=S.plano;S.plano=p;
            for(const d of p.dias){const exs=T.exsDoDia(d,loc);exs.forEach((e,i)=>{if(!e)vazios++;else usados.add(e.id)})}
            S.plano=ant}
          S.cfg=cfg0;S.cad=cad0;
          out.planos=planos;out.vazios=vazios;out.usadosTotal=usados.size;out.novosUsados=[...usados].filter(i=>T.NOVOS_IDS.has(i)).length;
          // 3) plano antigo (sem bib) não recebe exercícios novos na escolha automática
          const antigo=JSON.parse(JSON.stringify(S.plano));delete antigo.bib;const guard=S.plano;S.plano=antigo;let novosNoAntigo=0;
          for(const loc of locs)for(const d of antigo.dias)for(const e of T.exsDoDia(d,loc))if(e&&T.NOVOS_IDS.has(e.id))novosNoAntigo++;
          const cand=T.candidatos('po','academia'),candTodos=T.candidatos('po','academia',false,undefined,true);
          out.novosNoAntigo=novosNoAntigo;out.candAntigo=cand.filter(x=>T.NOVOS_IDS.has(x.id)).length;out.candTodos=candTodos.filter(x=>T.NOVOS_IDS.has(x.id)).length;
          S.plano=guard;return out}''')
        print(json.dumps(r, ensure_ascii=False, indent=1))
        g = await pg.evaluate('''()=>{const T=window.__T,o={},m={},semG=[];for(const x of T.EXL){const id=x[0],gr=T.grupoEx(T.EX[id]);o[gr]=(o[gr]||0)+1;if(!T.GRUPOS.includes(gr))semG.push(id+':'+gr);for(const md of T.modsEx(id))m[md]=(m[md]||0)+1}return {grupos:o,mods:m,semG}}''')
        print(json.dumps(g, ensure_ascii=False))
        # 4) biblioteca e fichas na tela
        await pg.evaluate("location.hash='#exercicios'")
        await pg.wait_for_timeout(800)
        cab = await pg.inner_text('#v-exercicios .vhead, #v-exercicios h2, #v-exercicios')
        print('biblioteca:', re.search(r'\d+ exercícios[^\n]*', cab).group(0))
        amostra = ['alonga_isquio_sent', 'mb_peito', 'hang_clean', 'boxe_sombra', 'urso', 'encolhimento_smith', 'concha', 'gato_vaca']
        for lang in ['pt', 'en']:
            if lang == 'en':
                await pg.evaluate("I18N.set('en')"); await pg.wait_for_timeout(800)
            for id in amostra:
                await pg.evaluate(f"document.querySelector('[data-act=como][data-id={id}]')?.click()")
                await pg.wait_for_timeout(700)
                info = await pg.evaluate('''()=>{const d=document.querySelector('dialog[open], .dlg, [role=dialog]');if(!d)return null;
                  const imgs=[...d.querySelectorAll('img')].map(i=>i.complete&&i.naturalWidth>0);const anim=!!d.querySelector('.anfig,.exfig');
                  return {txt:d.innerText.slice(0,700),imgs,anim}}''')
                if not info: print(lang, id, 'SEM DIÁLOGO'); continue
                print(f'--- {lang} {id} imgs={info["imgs"]} anim={info["anim"]}\n' + info['txt'].replace('\n', ' / ')[:520])
                if id in ('encolhimento_h', 'flutter') : await pg.screenshot(path=f'/home/claude/tools/shot_{lang}_{id}.png')
                await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        # 5) textos dos novos em inglês: procura frases que ficaram em português
        falt = await pg.evaluate('''()=>{const T=window.__T,o=[];for(const id of T.NOVOS_IDS){const f=T.FICHA[id],x=T.EX[id];
           for(const s of [x.n,x.dica,...f.p,...f.t,...(f.c&&f.c!=='—'?[f.c]:[]),...f.m[0],...f.m[1]]){const e=I18N.t(s);if(e===s)o.push(id+': '+s)}}return o}''')
        print('sem tradução:', len(falt)); print('\n'.join(x for x in falt if not x.endswith(': Core'))[:2000])
        f7 = await pg.evaluate('''()=>{const T=window.__T,o=[];for(const id of [...T.NOVOS_IDS,'abdutora','abd_deitado','abducao_el']){for(const [t,d] of T.passos7(id)){
           const e=I18N.t(d);if(e===d||/[ãçõâêáéíóú]/.test(e))o.push(id+' | '+t+' | '+e.slice(0,140))}}return o}''')
        print('passos7 sem tradução:', len(f7)); print('\n'.join(f7[:25]))
        sh = await pg.evaluate("window.__T.passos7('encolhimento_h').map(x=>I18N.t(x[0])+': '+I18N.t(x[1])).join('\\n')")
        print(sh)
        dups = await pg.evaluate('''()=>{const T=window.__T,o=[];for(const id of T.NOVOS_IDS){const fr=T.passos7(id).map(x=>x[1]).join(' ').split(/(?<=[.!?])\\s+/).map(z=>z.trim().toLowerCase()).filter(Boolean);
           const seen=new Set();for(const f of fr){if(seen.has(f))o.push(id+': '+f);seen.add(f)}}return o}''')
        print('frases repetidas:', len(dups)); print('\n'.join(dups[:20]))
        await b.close()
    print('ERROS:', len(erros)); print('\n'.join(erros[:20]))

asyncio.run(main())
