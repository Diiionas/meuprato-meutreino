"""Compara a versão React com a original, pixel a pixel, em telas equivalentes.
Uso: python3 tools/comparar_visual.py  (precisa de `npx vite build` antes)"""
import asyncio, sys, pathlib
from playwright.async_api import async_playwright
from PIL import Image, ImageChops

RAIZ = pathlib.Path(__file__).resolve().parents[2]
ORIG = RAIZ / 'docs' / 'prato'
NOVO = RAIZ / 'app-react' / 'dist'
OUT = pathlib.Path('/tmp/cmp')
STUBS = {'firebase-app.js': "export const initializeApp=()=>({});",
 'firebase-auth.js': "const f=async()=>{};export const getAuth=()=>({});export const onAuthStateChanged=(a,cb)=>{setTimeout(()=>cb(null),10);return()=>{}};export const signInWithEmailAndPassword=f,createUserWithEmailAndPassword=f,sendPasswordResetEmail=f,signOut=f,updateProfile=f,reauthenticateWithCredential=f,deleteUser=f;export const EmailAuthProvider={credential:()=>({})};",
 'firebase-firestore.js': "const f=()=>({});export const getFirestore=f,initializeFirestore=f,persistentLocalCache=f,persistentMultipleTabManager=f,doc=f,getDoc=async()=>({exists:()=>false,data:()=>({})}),setDoc=async()=>{},deleteDoc=async()=>{},addDoc=async()=>({id:1}),collection=f,onSnapshot=()=>()=>{},increment=f,query=f,where=f,getDocs=async()=>({docs:[]});"}

async def abrir(pg, raiz, url, nome, w, h, acao=None):
    async def rota(r):
        u = r.request.url
        for k, v in STUBS.items():
            if u.endswith(k): return await r.fulfill(body=v, content_type='application/javascript')
        if u.startswith('http://app.test/'):
            p = u[len('http://app.test/'):].split('?')[0].split('#')[0] or 'index.html'
            f = raiz / p
            if f.exists() and f.is_file(): return await r.fulfill(path=str(f))
            return await r.fulfill(status=404)
        if 'fonts.g' in u: return await r.continue_()
        await r.abort()
    await pg.route('**/*', rota)
    await pg.set_viewport_size({'width': w, 'height': h})
    await pg.goto('http://app.test/index.html' + url)
    await pg.wait_for_timeout(1800)
    if acao: await acao(pg)
    await pg.evaluate("document.fonts.ready")
    await pg.wait_for_timeout(400)
    await pg.screenshot(path=str(OUT / nome), full_page=True)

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
    ok = True
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for nome, url, w, h, acao in casos:
            for raiz, pref in ((ORIG, 'orig_'), (NOVO, 'novo_')):
                ctx = await b.new_context(color_scheme='light'); pg = await ctx.new_page()
                await abrir(pg, raiz, url, pref + nome, w, h, acao); await ctx.close()
            ok &= diff(OUT / ('orig_' + nome), OUT / ('novo_' + nome), nome)
        await b.close()
    sys.exit(0 if ok else 1)
if __name__=="__main__": asyncio.run(main())
