"""Compara a versão React com a original, pixel a pixel, em telas equivalentes.
Uso: python3 tools/comparar_visual.py  (precisa de `npx vite build` antes)
MeuTreino: APP=treino python3 tools/comparar_visual.py  (precisa de `npx vite build -c vite.treino.config.ts`)"""
import os
import asyncio, os, sys, pathlib
from playwright.async_api import async_playwright
from PIL import Image, ImageChops

RAIZ = pathlib.Path(__file__).resolve().parents[2]
APP = os.environ.get('APP', 'prato')
ORIG = RAIZ / 'docs' / APP
NOVO = RAIZ / 'app-react' / ('dist' if APP == 'prato' else 'dist-treino')
OUT = pathlib.Path('/tmp/cmp')
STUBS = {'firebase-app.js': "export const initializeApp=()=>({});",
 'firebase-auth.js': "const f=async()=>{};export const getAuth=()=>({});export const onAuthStateChanged=(a,cb)=>{setTimeout(()=>cb(null),10);return()=>{}};export const signInWithEmailAndPassword=f,createUserWithEmailAndPassword=f,sendPasswordResetEmail=f,signOut=f,updateProfile=f,reauthenticateWithCredential=f,deleteUser=f;export const EmailAuthProvider={credential:()=>({})};",
 'firebase-firestore.js': "const f=()=>({});export const getFirestore=f,initializeFirestore=f,persistentLocalCache=f,persistentMultipleTabManager=f,doc=f,getDoc=async()=>({exists:()=>false,data:()=>({})}),setDoc=async()=>{},deleteDoc=async()=>{},addDoc=async()=>({id:1}),collection=f,onSnapshot=()=>()=>{},increment=f,query=f,where=f,getDocs=async()=>({docs:[]});"}

async def abrir(pg, raiz, url, nome, w, h, acao=None, partes=None):
    async def rota(r):
        u = r.request.url
        for k, v in STUBS.items():
            if u.endswith(k): return await r.fulfill(body=v, content_type='application/javascript')
        if u.startswith('http://app.test/'):
            p = u[len('http://app.test/'):].split('?')[0].split('#')[0] or 'index.html'
            f = raiz / p
            if p == 'index.html' and (raiz / 'index-antigo.html').exists(): f = raiz / 'index-antigo.html'  # original guardado depois da troca no GitHub Pages
            if f.exists() and f.is_file(): return await r.fulfill(path=str(f))
            return await r.fulfill(status=404)
        await r.abort()
    await pg.route('**/*', rota)
    # DATA=2026-12-12T15:00 simula outra data (o relógio anda normalmente a partir dela), para telas que dependem do dia
    if os.environ.get('DATA'): await pg.clock.install(time=os.environ['DATA'])
    await pg.set_viewport_size({'width': w, 'height': h})
    await pg.goto('http://app.test/index.html' + url)
    await pg.wait_for_timeout(1800)
    if acao: await acao(pg)
    await pg.evaluate("document.fonts.ready")
    await pg.wait_for_timeout(400)
    if partes:  # só partes da página (moldura), uma imagem por seletor
        for i, sel in enumerate(partes):
            arq = str(OUT / nome.replace('.png', f'_{i}.png'))
            if isinstance(sel, tuple): await pg.screenshot(path=arq, clip=dict(zip(('x', 'y', 'width', 'height'), sel)))  # região da tela
            else: await pg.locator(sel).first.screenshot(path=arq)
    else: await pg.screenshot(path=str(OUT / nome), full_page=True)

def diff(a, b, nome):
    A, B = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    if A.size != B.size:
        print(f'{nome}: TAMANHOS DIFERENTES {A.size} x {B.size}'); return False
    d = ImageChops.difference(A, B); box = d.getbbox()
    dados = list(d.get_flattened_data())
    n = sum(1 for px in dados if px != (0, 0, 0))
    mx = max((max(px) for px in dados), default=0)
    print(f'{nome}: {n} pixels diferentes de {A.size[0]*A.size[1]}, diferença máxima {mx}/255' + (f' (região {box})' if box else ''))
    if box: d.point(lambda x: 255 if x else 0).save(OUT / ('diff_' + (nome if nome.endswith('.png') else nome + '.png')))
    # até 2/255 só nas bordas suavizadas (antisserrilhado) é imperceptível
    return mx <= 2

async def main():
    casos = [('login_celular.png', '?lang=pt-BR', 390, 844, None), ('login_computador.png', '?lang=pt-BR', 1280, 800, None),
             ('login_en.png', '?lang=en', 390, 844, None)]
    async def criar(pg): await pg.click('#segUp')
    async def erro(pg): await pg.click('#lBtn')
    casos += [('login_criar.png', '?lang=pt-BR', 390, 844, criar), ('login_erros.png', '?lang=pt-BR', 390, 844, erro)]
    casos = [c + (None,) for c in casos]
    if APP == 'treino':
        # moldura na demonstração: as telas ainda não foram migradas, então compara só menu, topo e barra inferior
        # na demonstração o original abre a pergunta de prontidão ("Como você está hoje?"): fecha com Esc antes de comparar
        async def demo(pg):
            await pg.click('#bDemo'); await pg.wait_for_timeout(1500)
            if await pg.evaluate("!!document.querySelector('dialog[open]')"): await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
            await pg.mouse.move(0, 0)
        # no celular a barra do topo estica quando o <main> está vazio: põe o mesmo bloco alto no fim do <main> nos dois
        async def demo_alto(pg):
            await demo(pg)
            await pg.evaluate("document.getElementById('main').insertAdjacentHTML('beforeend','<div style=\"height:3000px\"></div>')")
            await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(200)
        casos += [('moldura_computador.png', '?lang=pt-BR', 1280, 800, demo, ['aside.side']),
                  ('moldura_celular.png', '?lang=pt-BR', 390, 844, demo_alto, [(0, 0, 390, 66), 'nav.bottom'])]
        # diálogos do Início (a pergunta de prontidão abre sozinha na demonstração)
        async def so_demo(pg): await pg.click('#bDemo'); await pg.wait_for_timeout(2000); await pg.mouse.move(0, 0)
        def clicar(sel):
            async def f(pg):
                await demo(pg); await pg.click(sel); await pg.wait_for_timeout(500); await pg.mouse.move(0, 0)
            return f
        for lg, w, h in (('pt-BR', 1280, 800), ('pt-BR', 390, 844), ('en', 390, 844)):
            sfx = ('en' if lg == 'en' else 'computador' if w > 500 else 'celular')
            casos += [(f'dlg_prontidao_{sfx}.png', '?lang=' + lg, w, h, so_demo, ['#dlgBody']),
                      (f'dlg_mes_{sfx}.png', '?lang=' + lg, w, h, clicar('#v-inicio [data-act="cal-mes"]'), ['#dlgBody']),
                      (f'dlg_dia_{sfx}.png', '?lang=' + lg, w, h, clicar('#v-inicio .semana [data-act="cal-dia"]'), ['#dlgBody'])]
        # telas já migradas, na demonstração (só o conteúdo da tela)
        def ir(tela):
            async def f(pg):
                await demo(pg)
                if tela != 'inicio':
                    await pg.evaluate(f"location.hash='#{tela}'"); await pg.wait_for_timeout(1200)
                    # as demonstrações em 2 quadros alternam sozinhas: mesmo quadro nos dois
                    await pg.evaluate("document.querySelectorAll('.exanim.on').forEach(e=>e.classList.remove('on'))")
                    await pg.mouse.move(0, 0)
            return f
        def treino_acao(js):
            async def f(pg):
                await ir('treino')(pg)
                await pg.evaluate(js); await pg.wait_for_timeout(800)
                await pg.evaluate("document.querySelectorAll('.exanim.on').forEach(e=>e.classList.remove('on'))")
                await pg.mouse.move(0, 0)
            return f
        outro_dia = "[...document.querySelectorAll('#v-treino [data-act=dia]')].find(b=>b.getAttribute('aria-pressed')!=='true').click()"
        outro_local = "(s=>{s.value=[...s.options].map(o=>o.value).find(v=>v!==s.value);s.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('#v-treino [data-ch=local-hoje]'))"
        abrir_cal = "document.querySelector('#v-treino .albloco .dobra-b, #v-treino details.exmais')?.click?.()"
        iniciar = "document.querySelector('#v-treino [data-act=iniciar]').click()"
        serie = ("(()=>{const q=s=>document.querySelector('#v-treino '+s);const kg=q('input[data-set=kg]'),r=q('input[data-set=r]');"
                 "kg.value='50';kg.dispatchEvent(new Event('input',{bubbles:true}));r.value='10';r.dispatchEvent(new Event('input',{bubbles:true}));"
                 "q('[data-act=set-ok]').click();setTimeout(()=>q('[data-act=timer-x]')?.click(),300)})()")
        async def iniciar_e(pg, js):
            await treino_acao(iniciar)(pg); await pg.evaluate(js); await pg.wait_for_timeout(900)
            await pg.evaluate("document.querySelectorAll('.exanim.on').forEach(e=>e.classList.remove('on'))"); await pg.mouse.move(0, 0)
        def depois_de_iniciar(js):
            async def f(pg): await iniciar_e(pg, js)
            return f
        casos += [('treino_iniciado.png', '?lang=pt-BR', 390, 844, treino_acao(iniciar), ['#v-treino']),
                  ('treino_iniciado_pc.png', '?lang=pt-BR', 1280, 800, treino_acao(iniciar), ['#v-treino']),
                  ('treino_iniciado_en.png', '?lang=en', 390, 844, treino_acao(iniciar), ['#v-treino']),
                  ('treino_serie.png', '?lang=pt-BR', 390, 844, depois_de_iniciar(serie), ['#v-treino']),
                  ('treino_foco.png', '?lang=pt-BR', 390, 844, depois_de_iniciar("document.querySelectorAll('#v-treino [data-act=ex-foco]')[2].click()"), ['#v-treino'])]
        # revisão final: "Começar treino" do Início (abre a aba Treino, inicia a sessão e rola até o 1º exercício)
        # e "Registrar aeróbio" no dia do calendário
        async def comecar_inicio(pg):
            await demo(pg); await pg.evaluate("document.querySelector('#v-inicio [data-act=comecar]').click()"); await pg.wait_for_timeout(1500)
            await pg.evaluate("document.querySelectorAll('.exanim.on').forEach(e=>e.classList.remove('on'))"); await pg.mouse.move(0, 0)
            await pg.wait_for_timeout(1200)  # espera o esmaecer entre os 2 quadros da demonstração terminar
        def dia_aq(*js):
            async def f(pg):
                await demo(pg); await pg.click('#v-inicio .semana [data-act="cal-dia"]'); await pg.wait_for_timeout(500)
                await pg.evaluate("document.querySelector('#dlgBody [data-act=aq-abrir]').click()"); await pg.wait_for_timeout(600)
                for j in js: await pg.evaluate(j); await pg.wait_for_timeout(500)
                await pg.mouse.move(0, 0)
            return f
        casos += [('inicio_comecar.png', '?lang=pt-BR', 390, 844, comecar_inicio, [(0, 0, 390, 844)]),
                  ('inicio_comecar_pc.png', '?lang=pt-BR', 1280, 800, comecar_inicio, [(0, 0, 1280, 800)]),
                  ('dlg_dia_aq.png', '?lang=pt-BR', 390, 844, dia_aq(), ['#dlgBody']),
                  ('dlg_dia_aq_mod.png', '?lang=pt-BR', 390, 844, dia_aq("document.querySelectorAll('#dlgBody [data-act=aq-mod]')[2].click()", "document.querySelectorAll('#dlgBody [data-act=aq-int]')[2].click()"), ['#dlgBody']),
                  ('dlg_dia_aq_erro.png', '?lang=pt-BR', 390, 844, dia_aq("document.querySelector('#dlgBody [data-act=aq-salvar]').click()"), ['#dlgBody'])]
        # revisão final: folha "O que você quer registrar?" (botão Registrar das sub-abas)
        def folha(tela, *js):
            async def f(pg):
                await ir(tela)(pg); await pg.evaluate("document.querySelector('#v-%s [data-act=b-reg]').click()" % tela); await pg.wait_for_timeout(600)
                for j in js: await pg.evaluate(j); await pg.wait_for_timeout(700)
                # demonstrações de 2 quadros: mesmo quadro nos dois, depois de terminar o esmaecer
                await pg.evaluate("document.querySelectorAll('.exanim.on').forEach(e=>e.classList.remove('on'))"); await pg.wait_for_timeout(1200)
                await pg.mouse.move(0, 0)
            return f
        esc_folha = "document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))"
        casos += [('folha_reg.png', '?lang=pt-BR', 390, 844, folha('treino'), [(0, 0, 390, 844)]),
                  ('folha_reg_pc.png', '?lang=pt-BR', 1280, 800, folha('aerobio'), [(0, 0, 1280, 800)]),
                  ('folha_reg_en.png', '?lang=en', 390, 844, folha('exercicios'), [(0, 0, 390, 844)]),
                  ('folha_reg_cardio.png', '?lang=pt-BR', 390, 844, folha('treino', "document.querySelector('#rsSheet [data-act=ae-reg]').click()"), [(0, 0, 390, 844)]),
                  ('folha_reg_dor.png', '?lang=pt-BR', 390, 844, folha('alongamentos', "document.querySelector('#rsSheet [data-act=dor-add]').click()"), [(0, 0, 390, 844)]),
                  ('folha_reg_peso_erro.png', '?lang=pt-BR', 390, 844, folha('treino', "document.querySelector('#rsSheet [data-act=pes-salvar]').click()"), [(0, 0, 390, 844)]),
                  ('folha_reg_esc.png', '?lang=pt-BR', 390, 844, folha('treino', esc_folha), [(0, 0, 390, 844)]),
                  ('folha_reg_comecar.png', '?lang=pt-BR', 390, 844, folha('aerobio', "document.querySelector('#rsSheet [data-act=comecar]').click()", '0', "document.querySelectorAll('.exanim.on').forEach(e=>e.classList.remove('on'))", '0', '0'), [(0, 0, 390, 844)]),
                  ('folha_reg_peso.png', '?lang=pt-BR', 390, 844, folha('treino', "(i=>{i.value='72,4';i.dispatchEvent(new Event('input',{bubbles:true}))})(document.getElementById('pesKgB'))", "document.querySelector('#rsSheet [data-act=pes-salvar]').click()"), [(0, 0, 390, 844)])]
        trocar = "document.querySelector('#v-treino [data-act=trocar]').click()"
        busca = "setTimeout(()=>{const q=document.getElementById('swBusca');q.value='supino';q.dispatchEvent(new Event('input',{bubbles:true}))},200)"
        marcar = ("(()=>{const q=s=>document.querySelector('#v-treino '+s);const kg=q('input[data-set=kg]'),r=q('input[data-set=r]');"
                  "kg.value='60';kg.dispatchEvent(new Event('input',{bubbles:true}));r.value='12';r.dispatchEvent(new Event('input',{bubbles:true}));"
                  "q('[data-act=set-ok]').click()})()")
        concluir = "setTimeout(()=>document.querySelector('#v-treino [data-act=concluir]').click(),300)"
        rpe = "setTimeout(()=>document.querySelector('#dlgBody [data-act=rpe]').click(),700)"
        def seq(*js):
            async def f(pg):
                await ir('treino')(pg)
                for j in js: await pg.evaluate(j); await pg.wait_for_timeout(900)
                await pg.mouse.move(0, 0)
            return f
        anil = "document.querySelector('#v-treino [data-act=anilhas]').click()"
        anilKg = "setTimeout(()=>{const k=document.getElementById('anKg');k.value='87,5';k.dispatchEvent(new Event('input',{bubbles:true}));const b=document.getElementById('anBar');b.value=b.options[1].value;b.dispatchEvent(new Event('change',{bubbles:true}))},200)"
        def seqT(tela, *js):
            async def f(pg):
                await ir(tela)(pg)
                for j in js: await pg.evaluate(j); await pg.wait_for_timeout(900)
                await pg.evaluate("document.querySelectorAll('.exanim.on').forEach(e=>e.classList.remove('on'))")
                await pg.mouse.move(0, 0)
            return f
        q = lambda sel: f"document.querySelector('{sel}').click()"
        digitar = "(n=>{n.focus();n.value='remada';n.setSelectionRange(3,3);n.dispatchEvent(new Event('input',{bubbles:true}))})(document.getElementById('exBusca'))"
        filtros = "document.querySelectorAll('#v-exercicios [data-act=f-grupo]')[2].click()"
        mais_f = "(d=>{d.open=true})(document.querySelector('#v-exercicios details.maisf'))"
        tipo = "document.querySelectorAll('#v-exercicios [data-act=f-tipo]')[2].click()"
        casos += [('ex_celular.png', '?lang=pt-BR', 390, 844, seqT('exercicios'), ['#v-exercicios']),
                  ('ex_computador.png', '?lang=pt-BR', 1280, 800, seqT('exercicios'), ['#v-exercicios']),
                  ('ex_en.png', '?lang=en', 390, 844, seqT('exercicios'), ['#v-exercicios']),
                  ('ex_busca.png', '?lang=pt-BR', 390, 844, seqT('exercicios', digitar), ['#v-exercicios']),
                  ('ex_filtros.png', '?lang=pt-BR', 390, 844, seqT('exercicios', filtros, mais_f, tipo), ['#v-exercicios']),
                  ('ex_mais.png', '?lang=pt-BR', 1280, 800, seqT('exercicios', q('#v-exercicios [data-act=ex-mais]')), ['#v-exercicios']),
                  ('ex_recordes.png', '?lang=pt-BR', 390, 844, seqT('exercicios', q('#v-exercicios [data-act=exsec][data-v=rec]')), ['#v-exercicios']),
                  ('ex_recordes_pc.png', '?lang=pt-BR', 1280, 800, seqT('exercicios', q('#v-exercicios [data-act=exsec][data-v=rec]')), ['#v-exercicios']),
                  ('dlg_rm_info.png', '?lang=pt-BR', 390, 844, seqT('exercicios', q('#v-exercicios [data-act=exsec][data-v=rec]'), q('#v-exercicios [data-act=rm-info]')), ['#dlgBody']),
                  ('dlg_como_lib.png', '?lang=pt-BR', 390, 844, seqT('exercicios', q('#v-exercicios [data-act=como]')), ['#dlgBody']),
                  ('dlg_como_lib_pc.png', '?lang=pt-BR', 1280, 800, seqT('exercicios', "document.querySelectorAll('#v-exercicios [data-act=como]')[5].click()"), ['#dlgBody']),
                  ('al_celular.png', '?lang=pt-BR', 390, 844, seqT('alongamentos'), ['#v-alongamentos']),
                  ('al_computador.png', '?lang=pt-BR', 1280, 800, seqT('alongamentos'), ['#v-alongamentos']),
                  ('al_en.png', '?lang=en', 390, 844, seqT('alongamentos'), ['#v-alongamentos']),
                  ('al_todos.png', '?lang=pt-BR', 390, 844, seqT('alongamentos', q('#v-alongamentos [data-act=al-dia][data-k="*"]'), q('#v-alongamentos [data-act=al-fil][data-v=pos]')), ['#v-alongamentos']),
                  ('al_add.png', '?lang=pt-BR', 390, 844, seqT('alongamentos', q('#v-alongamentos [data-act=al-add][data-t=aq]'), "document.querySelectorAll('#v-alongamentos [data-act=al-add][data-t=pos]')[3].click()"), ['#v-alongamentos']),
                  ('al_sug.png', '?lang=pt-BR', 1280, 800, seqT('alongamentos', q('#v-alongamentos [data-act=al-sug][data-t=aq]'), q('#v-alongamentos [data-act=al-sug][data-t=pos]')), ['#v-alongamentos']),
                  ('al_limpar_dlg.png', '?lang=pt-BR', 390, 844, seqT('alongamentos', q('#v-alongamentos [data-act=al-sug][data-t=aq]'), q('#v-alongamentos [data-act=al-limpar]')), ['#dlgBody']),
                  ('dlg_como_al.png', '?lang=pt-BR', 390, 844, seqT('alongamentos', q('#v-alongamentos [data-act=como]')), ['#dlgBody']),
                  ('treino_com_along.png', '?lang=pt-BR', 390, 844, seqT('alongamentos', q('#v-alongamentos [data-act=al-sug][data-t=aq]'), "location.hash='#treino'", '0', '0', '0', "document.querySelectorAll('.exanim.on').forEach(e=>e.classList.remove('on'))"), ['#v-treino'])]  # espera o aviso sumir nos dois
        q2 = lambda sel: f"document.querySelector('{sel}').click()"
        aq_preenche = "(()=>{const m=document.getElementById('aq_min');m.value='35';const k=document.getElementById('aq_km');if(k)k.value='5,2'})()"
        cr_salvar = "setTimeout(()=>{document.getElementById('crMeta').value='10k';document.getElementById('crNiv').value='1';document.getElementById('crDias').value='4';document.getElementById('crFc').value='58';document.querySelector('#fCor button[type=submit]').click()},300)"
        abre_hist = "[...document.querySelectorAll('#v-aerobio .card[data-dobra] .dobra-b')].forEach(b=>b.click())"
        casos += [('ae_celular.png', '?lang=pt-BR', 390, 844, seqT('aerobio'), ['#v-aerobio']),
                  ('ae_computador.png', '?lang=pt-BR', 1280, 800, seqT('aerobio'), ['#v-aerobio']),
                  ('ae_en.png', '?lang=en', 390, 844, seqT('aerobio'), ['#v-aerobio']),
                  ('ae_abertos.png', '?lang=pt-BR', 1280, 800, seqT('aerobio', abre_hist), ['#v-aerobio']),
                  ('ae_rapido.png', '?lang=pt-BR', 390, 844, seqT('aerobio', aq_preenche, q2('#v-aerobio [data-act=aq-mod][data-v=esteira]'), q2('#v-aerobio [data-act=aq-int][data-v=intenso]')), ['#v-aerobio']),
                  ('ae_salvo.png', '?lang=pt-BR', 1280, 800, seqT('aerobio', aq_preenche, q2('#v-aerobio [data-act=aq-salvar]'), abre_hist), ['#v-aerobio']),
                  ('ae_erro.png', '?lang=pt-BR', 390, 844, seqT('aerobio', q2('#v-aerobio [data-act=aq-salvar]')), ['#v-aerobio']),
                  ('ae_nivel.png', '?lang=pt-BR', 390, 844, seqT('aerobio', "document.querySelectorAll('#v-aerobio [data-act=ae-nv]')[2].click()"), ['#v-aerobio']),
                  ('ae_trocar.png', '?lang=pt-BR', 390, 844, seqT('aerobio', q2('#v-aerobio [data-act=ae-outra]'), q2('#v-aerobio [data-act=ae-outra]')), ['#v-aerobio']),
                  ('ae_esteira.png', '?lang=pt-BR', 390, 844, seqT('aerobio', "(b=>b&&b.click())(document.querySelector('#v-aerobio [data-act=cr-est][data-v=\"1\"]'))"), ['#v-aerobio']),
                  ('dlg_ae_reg.png', '?lang=pt-BR', 390, 844, seqT('aerobio', q2('#v-aerobio [data-act=ae-reg]')), ['#dlgBody']),
                  ('dlg_ae_reg_sel.png', '?lang=pt-BR', 390, 844, seqT('aerobio', q2('#v-aerobio [data-act=ae-reg]'), q2('#dlgBody [data-act=ae-int][data-v=leve]'), q2('#dlgBody [data-act=ae-sens][data-v=puxado]')), ['#dlgBody']),
                  ('dlg_ae_pref.png', '?lang=pt-BR', 390, 844, seqT('aerobio', q2('#v-aerobio [data-act=ae-pref]')), ['#dlgBody']),
                  ('dlg_corrida.png', '?lang=pt-BR', 390, 844, seqT('aerobio', abre_hist, q2('#v-aerobio [data-act=cr-cfg]')), ['#dlgBody']),
                  ('ae_corrida_plano.png', '?lang=pt-BR', 1280, 800, seqT('aerobio', abre_hist, q2('#v-aerobio [data-act=cr-cfg]'), cr_salvar, abre_hist), ['#v-aerobio'])]
        abre_pg = "[...document.querySelectorAll('#v-progresso .card[data-dobra] .dobra-b')].forEach(b=>b.click())"
        casos += [('pg_celular.png', '?lang=pt-BR', 390, 844, seqT('progresso'), ['#v-progresso']),
                  ('pg_computador.png', '?lang=pt-BR', 1280, 800, seqT('progresso'), ['#v-progresso']),
                  ('pg_en.png', '?lang=en', 390, 844, seqT('progresso'), ['#v-progresso']),
                  ('pg_abertos.png', '?lang=pt-BR', 1280, 800, seqT('progresso', abre_pg), ['#v-progresso']),
                  ('pg_abertos_cel.png', '?lang=pt-BR', 390, 844, seqT('progresso', abre_pg), ['#v-progresso']),
                  ('pg_30dias.png', '?lang=pt-BR', 1280, 800, seqT('progresso', abre_pg, "(b=>b&&b.click())(document.querySelector('#v-progresso [data-act=rd-per][data-n=\"30\"]'))"), ['#v-progresso']),
                  ('pg_semana_passada.png', '?lang=pt-BR', 1280, 800, seqT('progresso', abre_pg, "(b=>b&&b.click())(document.querySelector('#v-progresso [data-act=vol-sem][data-o=\"1\"]'))"), ['#v-progresso']),
                  ('dlg_conquistas.png', '?lang=pt-BR', 390, 844, seqT('progresso', q2('#v-progresso [data-act=conq-ver]')), ['#dlgBody']),
                  ('dlg_relatorio.png', '?lang=pt-BR', 390, 844, seqT('progresso', q2('#v-progresso [data-act=relat]')), ['#dlgBody']),
                  ('dlg_sess.png', '?lang=pt-BR', 390, 844, seqT('progresso', abre_pg, q2('#v-progresso [data-act=ver-sess]')), ['#dlgBody']),
                  ('dlg_sess_apagar.png', '?lang=pt-BR', 390, 844, seqT('progresso', abre_pg, q2('#v-progresso [data-act=ver-sess]'), q2('#dlgBody [data-act=del-sess]')), ['#dlgBody']),
                  ('pg_apagado.png', '?lang=pt-BR', 1280, 800, seqT('progresso', abre_pg, q2('#v-progresso [data-act=ver-sess]'), q2('#dlgBody [data-act=del-sess]'), q2('#dlgBody [data-act=dlg-ok]'), '0', '0', '0', abre_pg), ['#v-progresso']),
                  ('dlg_vol_info.png', '?lang=pt-BR', 390, 844, seqT('progresso', abre_pg, "(b=>b&&b.click())(document.querySelector('#v-progresso [data-act=vol-info]'))"), ['#dlgBody'])]
        abre_pf = "[...document.querySelectorAll('#v-perfil .card[data-dobra] .dobra-b')].forEach(b=>b.click())"
        wiz_cont = "document.querySelector('#fWiz button[type=submit]').click()"
        # etapa 15: termos e privacidade, ciência e metodologia (Perfil)
        casos += [('dlg_termos.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=termos]')), ['#dlgBody']),
                  ('dlg_termos_pc.png', '?lang=pt-BR', 1280, 800, seqT('perfil', q2('#v-perfil [data-act=termos]')), ['#dlgBody']),
                  ('dlg_metodo.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=metodo-ver]')), ['#dlgBody']),
                  ('dlg_metodo_pc.png', '?lang=pt-BR', 1280, 800, seqT('perfil', q2('#v-perfil [data-act=metodo-ver]')), ['#dlgBody'])]
        # etapa 14: novidades, instalar app e comentário (Perfil e menu lateral)
        side_nov = "[...document.querySelectorAll('.side button')].find(b=>b.textContent.includes('Novidades')).click()"
        casos += [('dlg_novidades.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=novidades]')), ['#dlgBody']),
                  ('dlg_novidades_pc.png', '?lang=pt-BR', 1280, 800, seqT('perfil', side_nov), ['#dlgBody']),
                  ('dlg_promo.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=promo]')), ['#dlgBody']),
                  ('dlg_feedback.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=fb-abrir]')), ['#dlgBody']),
                  ('dlg_feedback_tipo.png', '?lang=pt-BR', 1280, 800, seqT('perfil', q2('#v-perfil [data-act=fb-abrir]'), "document.querySelectorAll('#dlgBody [data-act=fb-tipo]')[1].click()"), ['#dlgBody'])]
        casos += [('pf_celular.png', '?lang=pt-BR', 390, 844, seqT('perfil'), ['#v-perfil']),
                  ('pf_computador.png', '?lang=pt-BR', 1280, 800, seqT('perfil'), ['#v-perfil']),
                  ('pf_en.png', '?lang=en', 390, 844, seqT('perfil'), ['#v-perfil']),
                  ('pf_abertos.png', '?lang=pt-BR', 1280, 800, seqT('perfil', abre_pf), ['#v-perfil']),
                  ('pf_escuro.png', '?lang=pt-BR', 1280, 800, seqT('perfil', q2('#v-perfil [data-act=tema][data-v=dark]')), ['#v-perfil']),
                  ('pf_lb.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=unid][data-v=lb]')), ['#v-perfil']),
                  ('pf_som.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=som]')), ['#v-perfil']),
                  ('pf_mods.png', '?lang=pt-BR', 390, 844, seqT('perfil', "document.querySelectorAll('#v-perfil [data-act=mod-tg]')[1].click()", "document.querySelectorAll('#v-perfil [data-act=mod-tg]')[3].click()"), ['#v-perfil']),
                  ('pf_integra.png', '?lang=pt-BR', 1280, 800, seqT('perfil', "(x=>{x.checked=!x.checked;x.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('#v-perfil input[data-ch=integra]'))"), ['#v-perfil']),
                  ('wiz_0.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=ir-wiz]')), ['#v-perfil']),
                  ('wiz_0_pc.png', '?lang=pt-BR', 1280, 800, seqT('perfil', q2('#v-perfil [data-act=ir-wiz]')), ['#v-perfil']),
                  ('wiz_1.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=ir-wiz]'), wiz_cont), ['#v-perfil']),
                  ('wiz_2.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=ir-wiz]'), wiz_cont, wiz_cont), ['#v-perfil']),
                  ('wiz_erro.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=ir-wiz]'), "document.getElementById('w_idade').value='5'", wiz_cont), ['#v-perfil']),
                  ('wiz_volta.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=ir-wiz]'), wiz_cont, q2('#v-perfil [data-act=wiz-volta]')), ['#v-perfil']),
                  ('wiz_fim.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=ir-wiz]'), wiz_cont, wiz_cont, wiz_cont, '0', '0', '0', "document.querySelectorAll('.exanim.on').forEach(e=>e.classList.remove('on'))"), ['#v-perfil']),
                  ('dlg_tr_ver.png', '?lang=pt-BR', 390, 844, seqT('perfil', "document.querySelectorAll('#v-perfil [data-act=mod-tg]')[1].click()", q2('#v-perfil [data-act=mods-refazer]'), q2('#dlgBody [data-act=dlg-ok]'), '0', '0', "(b=>b&&b.click())(document.querySelector('#v-perfil [data-act=tr-ver]'))"), ['#dlgBody']),
                  ('pf_refeito.png', '?lang=pt-BR', 1280, 800, seqT('perfil', "document.querySelectorAll('#v-perfil [data-act=mod-tg]')[1].click()", q2('#v-perfil [data-act=mods-refazer]'), q2('#dlgBody [data-act=dlg-ok]'), '0', '0', '0'), ['#v-perfil']),
                  ('dlg_conq_pf.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=conq-ver]')), ['#dlgBody'])]
        dq = lambda *js: seqT('perfil', q2('#v-perfil [data-act=dor-add]'), *js)
        dq_prox = "document.querySelector('#dlgBody [data-act=dq-prox]').click()"
        casos += [('dq_0.png', '?lang=pt-BR', 390, 844, dq(), ['#dlgBody']),
                  ('dq_0_pc.png', '?lang=pt-BR', 1280, 800, dq(), ['#dlgBody']),
                  ('dq_mapa.png', '?lang=pt-BR', 390, 844, dq("document.querySelector('#dlgBody [data-act=dor-reg][data-r=joelho][data-l=dir]').dispatchEvent(new MouseEvent('click',{bubbles:true}))"), ['#dlgBody']),
                  ('dq_erro.png', '?lang=pt-BR', 390, 844, dq(dq_prox), ['#dlgBody']),
                  ('dq_1.png', '?lang=pt-BR', 390, 844, dq("document.querySelector('#dlgBody [data-act=dor-reg][data-r=lombar]').dispatchEvent(new MouseEvent('click',{bubbles:true}))", dq_prox), ['#dlgBody']),
                  ('dq_2.png', '?lang=pt-BR', 390, 844, dq("document.querySelector('#dlgBody [data-act=dor-reg][data-r=lombar]').dispatchEvent(new MouseEvent('click',{bubbles:true}))", dq_prox, "document.querySelector('#dlgBody input[name=dq_ponto]').click()", dq_prox), ['#dlgBody']),
                  ('dq_5.png', '?lang=pt-BR', 390, 844, dq("document.querySelector('#dlgBody [data-act=dor-reg][data-r=lombar]').dispatchEvent(new MouseEvent('click',{bubbles:true}))", dq_prox, "document.querySelector('#dlgBody input[name=dq_ponto]').click()", dq_prox, "document.querySelector('#dlgBody input[name=dq_inicio]').click();document.querySelector('#dlgBody input[name=dq_padrao]').click()", dq_prox, "document.querySelectorAll('#dlgBody input[name=dq_prov]')[0].click();document.querySelector('#dlgBody input[name=dq_carga]').click()", dq_prox, dq_prox), ['#dlgBody']),
                  ('pf_dor_salva.png', '?lang=pt-BR', 1280, 800, dq("document.querySelector('#dlgBody [data-act=dor-reg][data-r=lombar]').dispatchEvent(new MouseEvent('click',{bubbles:true}))", dq_prox, "document.querySelector('#dlgBody input[name=dq_ponto]').click()", dq_prox, "document.querySelector('#dlgBody input[name=dq_inicio]').click();document.querySelector('#dlgBody input[name=dq_padrao]').click()", dq_prox, "document.querySelectorAll('#dlgBody input[name=dq_prov]')[0].click();document.querySelector('#dlgBody input[name=dq_carga]').click()", dq_prox, dq_prox, "document.querySelector('#dlgBody [data-act=dq-salvar]').click()", '0', '0', '0'), ['#v-perfil']),
                  ('dlg_lembretes.png', '?lang=pt-BR', 390, 844, seqT('perfil', q2('#v-perfil [data-act=lembretes]')), ['#dlgBody'])]
        mt = lambda *js: seqT('montar', *js)
        gt_m = lambda v: f"(x=>{{x.checked=true;x.dispatchEvent(new Event('change',{{bubbles:true}}))}})(document.querySelector('#dlgBody input[name=gt_m][value={v}]'))"
        nv_m = lambda v: f"(x=>{{x.checked=true;x.dispatchEvent(new Event('change',{{bubbles:true}}))}})(document.querySelector('#dlgBody input[name=nv_m][value={v}]'))"
        gt_passa = "(b=>b&&b.click())(document.querySelector('#dlgBody #gtOk'))"
        pre = (q2('#v-montar [data-act=mont-prev]'), q2('#dlgBody [data-act=novo-usar]'), '0', '0')  # treino novo hoje: a próxima troca mostra o aviso
        casos += [('mt_celular.png', '?lang=pt-BR', 390, 844, mt(), ['#v-montar']),
                  ('mt_computador.png', '?lang=pt-BR', 1280, 800, mt(), ['#v-montar']),
                  ('mt_en.png', '?lang=en', 390, 844, mt(), ['#v-montar']),
                  ('mt_estilo.png', '?lang=pt-BR', 390, 844, mt("document.querySelectorAll('#v-montar [data-act=mont-est]')[2].click()"), ['#v-montar']),
                  ('mt_eq_div.png', '?lang=pt-BR', 1280, 800, mt("document.querySelectorAll('#v-montar details.mdiv').forEach(d=>d.open=true)", "document.querySelectorAll('#v-montar [data-act=mont-eq]')[1].click()", "document.querySelectorAll('#v-montar [data-act=mont-tipo]')[3].click()"), ['#v-montar']),
                  ('dlg_guarda.png', '?lang=pt-BR', 390, 844, mt(*pre, q2('#v-montar [data-act=mont-prev]')), ['#dlgBody']),
                  ('dlg_guarda_facil.png', '?lang=pt-BR', 390, 844, mt(*pre, q2('#v-montar [data-act=mont-prev]'), gt_m('facil')), ['#dlgBody']),
                  ('dlg_guarda_outro.png', '?lang=pt-BR', 390, 844, mt(*pre, q2('#v-montar [data-act=mont-prev]'), gt_m('outro')), ['#dlgBody']),
                  ('dlg_previa.png', '?lang=pt-BR', 390, 844, mt(*pre, q2('#v-montar [data-act=mont-prev]'), gt_m('equip'), gt_passa), ['#dlgBody']),
                  ('dlg_previa_pc.png', '?lang=pt-BR', 1280, 800, mt(*pre, "document.querySelectorAll('#v-montar [data-act=mont-est]')[1].click()", q2('#v-montar [data-act=mont-prev]'), gt_m('equip'), gt_passa), ['#dlgBody']),
                  ('dlg_previa_outra.png', '?lang=pt-BR', 390, 844, mt(*pre, q2('#v-montar [data-act=mont-prev]'), gt_m('equip'), gt_passa, q2('#dlgBody [data-act=novo-outra]')), ['#dlgBody']),
                  ('mt_usado.png', '?lang=pt-BR', 390, 844, mt(*pre, q2('#v-montar [data-act=mont-prev]'), gt_m('equip'), gt_passa, q2('#dlgBody [data-act=novo-usar]'), '0', '0', '0'), ['#v-montar']),
                  ('dlg_novo.png', '?lang=pt-BR', 390, 844, mt(*pre, q2('#v-montar [data-act=refazer]'), gt_m('equip'), gt_passa), ['#dlgBody']),
                  ('dlg_novo_estilo.png', '?lang=pt-BR', 390, 844, mt(*pre, q2('#v-montar [data-act=refazer]'), gt_m('equip'), gt_passa, nv_m('estilo')), ['#dlgBody']),
                  ('dlg_novo_previa.png', '?lang=pt-BR', 390, 844, mt(*pre, q2('#v-montar [data-act=refazer]'), gt_m('equip'), gt_passa, nv_m('repetitivo'), q2('#dlgBody [data-act=novo-cont]')), ['#dlgBody']),
                  ('pf_novo_objetivo.png', '?lang=pt-BR', 390, 844, mt(*pre, q2('#v-montar [data-act=refazer]'), gt_m('equip'), gt_passa, nv_m('freq'), q2('#dlgBody [data-act=novo-cont]')), ['#v-perfil'])]
        casos += [('dlg_planos_pf.png', '?lang=pt-BR', 390, 844, seqT('perfil', "(b=>b&&b.click())(document.querySelector('#v-perfil [data-act=ver-planos]'))", '0'), ['#dlgBody']),
                  ('dlg_planos_pf_pc.png', '?lang=pt-BR', 1280, 800, seqT('perfil', "(b=>b&&b.click())(document.querySelector('#v-perfil [data-act=ver-planos]'))", '0'), ['#dlgBody']),
                  ('dlg_meu_plano.png', '?lang=pt-BR', 390, 844, seqT('perfil', "document.querySelector('.topbar .plchip').click()", '0'), ['#dlgBody']),
                  ('dlg_meu_plano_pc.png', '?lang=pt-BR', 1280, 800, seqT('perfil', "[...document.querySelectorAll('.side button')].find(b=>/Meu plano/.test(b.textContent)).click()", '0'), ['#dlgBody'])]  # a demonstração não tem planos à venda: comprar não dá para comparar aqui
        casos += [('dlg_anilhas.png', '?lang=pt-BR', 390, 844, seq(iniciar, anil), ['#dlgBody']),
                  ('dlg_anilhas_kg.png', '?lang=pt-BR', 390, 844, seq(iniciar, anil, anilKg), ['#dlgBody'])]
        casos += [('dlg_trocar.png', '?lang=pt-BR', 390, 844, seq(trocar), ['#dlgBody']),
                  ('dlg_trocar_busca.png', '?lang=pt-BR', 390, 844, seq(trocar, busca), ['#dlgBody']),
                  ('dlg_trocar_pc.png', '?lang=pt-BR', 1280, 800, seq(trocar), ['#dlgBody']),
                  ('dlg_rpe.png', '?lang=pt-BR', 390, 844, seq(iniciar, marcar, "document.querySelector('[data-act=timer-x]')?.click()", concluir), ['#dlgBody']),
                  ('dlg_resumo.png', '?lang=pt-BR', 390, 844, seq(iniciar, marcar, "document.querySelector('[data-act=timer-x]')?.click()", concluir, rpe), ['#dlgBody'])]
        casos += [('treino_outro_dia.png', '?lang=pt-BR', 390, 844, treino_acao(outro_dia), ['#v-treino']),
                  ('treino_outro_local.png', '?lang=pt-BR', 1280, 800, treino_acao(outro_local), ['#v-treino']),
                  ('treino_detalhes.png', '?lang=pt-BR', 390, 844, treino_acao("document.querySelector('#v-treino details.exmais summary').click()"), ['#v-treino'])]
        for tela in ['inicio', 'treino']:
            casos += [(f'{tela}_computador.png', '?lang=pt-BR', 1280, 800, ir(tela), [f'#v-{tela}']),
                      (f'{tela}_celular.png', '?lang=pt-BR', 390, 844, ir(tela), [f'#v-{tela}']),
                      (f'{tela}_en.png', '?lang=en', 390, 844, ir(tela), [f'#v-{tela}'])]
    ok = True
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # SO=prefixo1,prefixo2 roda só esses casos
        if os.environ.get('SO'): casos = [x for x in casos if any(x[0].startswith(p) for p in os.environ['SO'].split(','))]
        for nome, url, w, h, acao, partes in casos:
            for raiz, pref in ((ORIG, 'orig_'), (NOVO, 'novo_')):
                ctx = await b.new_context(color_scheme='light'); pg = await ctx.new_page()
                await abrir(pg, raiz, url, pref + nome, w, h, acao, partes); await ctx.close()
            for n2 in ([nome.replace('.png', f'_{i}.png') for i in range(len(partes))] if partes else [nome]):
                ok &= diff(OUT / ('orig_' + n2), OUT / ('novo_' + n2), n2)
        await b.close()
    sys.exit(0 if ok else 1)
if __name__=="__main__": asyncio.run(main())
