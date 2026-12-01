"""Coloca as ilustrações de IA aprovadas no MeuTreino (rodar depois de build.py, along.py e plano.py).
Uso: python3 -I ia.py <pasta_site> <pasta_pngs...>  (ids recusados em RECUSADAS ficam com a foto antiga)"""
import sys,os,re,json,numpy as np
from PIL import Image
site=sys.argv[1];fontes=sys.argv[2:]
RECUSADAS={'rosca_punho_tras','remada_treno','subida_corda','alcance_estrela','superman','alonga_biceps','elev_y_h','y_raise',
 'crucifixo_decl_h','supino_decl_b','prone_t','punho_el','puxada_supinada','desenv_neutro_h'}
arqs={}
for d in fontes:
    for r,_,fs in os.walk(d):
        for f in fs:
            if f.lower().endswith('.png'):arqs[f[:-4]]=os.path.join(r,f)
s=open(f'{site}/index.html',encoding='utf-8').read()
ids_app=set(re.findall(r'\["([a-z0-9_]+)","',s))  # não usado para validar; validação abaixo pelo dump
validos={e['id'] for e in json.load(open('/home/claude/tools/dump.json'))}
ok=sorted(k for k in arqs if k in validos and k not in RECUSADAS)
W,H=420,280
def caixa(im):
    a=np.asarray(im.convert('L'),dtype=np.int16);ys,xs=np.where(a<230)
    return (xs.min(),ys.min(),xs.max()+1,ys.max()+1) if len(xs) else (0,0,im.width,im.height)
def par(A,B):
    """mesma escala e mesma altura nas duas metades, para a troca de quadros não "pular" de tamanho"""
    ba,bb=caixa(A),caixa(B);y0,y1=min(ba[1],bb[1]),max(ba[3],bb[3])
    wmax=max(ba[2]-ba[0],bb[2]-bb[0]);esc=min(W*.92/wmax,H*.92/(y1-y0))
    out=[]
    for im,b in ((A,ba),(B,bb)):
        c=im.crop((b[0],y0,b[2],y1));c=c.resize((max(1,round(c.width*esc)),max(1,round(c.height*esc))),Image.LANCZOS)
        o=Image.new('RGB',(W,H),'white');o.paste(c,((W-c.width)//2,(H-c.height)//2));out.append(o)
    return out
def branco(im):
    """o fundo das imagens não é branco puro (painéis cinza-claro por figura): clareia tudo acima de 232 para branco"""
    a=np.asarray(im,dtype=np.float32);m=a.min(axis=2,keepdims=True)
    t=np.clip((m-222)/(236-222),0,1)  # transição suave entre 222 e 236
    b=a*(1-t)+255*t
    # linhas finas de divisão entre os painéis: colunas quase só de cinza-claro, sem figura
    L=b.min(axis=2);h=L.shape[0]
    claro=((L>=170)&(L<250)).sum(axis=0);escuro=(L<170).sum(axis=0)
    for x in np.where((claro>h*0.3)&(escuro<h*0.03))[0]:
        col=L[:,x]>=170;b[col,x,:]=255
    return Image.fromarray(b.round().astype(np.uint8))
for k in ok:
    im=branco(Image.open(arqs[k]).convert('RGB'));w,h=im.size
    a=np.asarray(im.convert('L'),dtype=np.int16);ink=(a<240).sum(axis=0)
    lo,hi=int(w*.3),int(w*.7);vazio=ink[lo:hi]==0
    # maior trecho vazio na faixa central; corta no meio dele
    best=None;i=0
    while i<len(vazio):
        if vazio[i]:
            j=i
            while j<len(vazio) and vazio[j]:j+=1
            if not best or (j-i)>(best[1]-best[0]):best=(i,j)
            i=j
        else:i+=1
    cx=lo+(best[0]+best[1])//2 if best else lo+int(ink[lo:hi].argmin())
    a0,a1=par(im.crop((0,0,cx,h)),im.crop((cx,0,w,h)))
    a0.save(f'{site}/ex/{k}-0.webp',quality=80,method=6);a1.save(f'{site}/ex/{k}-1.webp',quality=80,method=6)
    # miniatura da lista: só a figura final, recortada justa (na lista a imagem tem 64x43 px)
    B=im.crop((cx,0,w,h));bx=caixa(B);c=B.crop(bx);TW,TH=192,128;e=min(TW*.94/c.width,TH*.94/c.height)
    c=c.resize((max(1,round(c.width*e)),max(1,round(c.height*e))),Image.LANCZOS);t=Image.new('RGB',(TW,TH),'white');t.paste(c,((TW-c.width)//2,(TH-c.height)//2))
    t.save(f'{site}/ex/{k}-t.webp',quality=82,method=6)
lista=json.dumps(ok)
bloco=(f'\n/* ilustrações próprias do MeuTreino (geradas por IA, dez/2026): substituem fotos, avisos de "movimento parecido" e animações */\n'
 f'const IMG_IA=new Set({lista});for(const id of IMG_IA){{delete IMG_SRC[id];delete IMG_NOTA[id];IMG_UNICA.delete(id);IMG_REPDB.delete(id);IMG.add(id)}}\nconst thumbEx=id=>imgId(id)+(IMG_IA.has(imgId(id))?\'-t.webp\':\'-0.webp\');\n')
m=re.search(r'const IMG_REPDB=new Set\([^)]*\);?[^\n]*\n',s)
if 'const IMG_IA=' in s:raise SystemExit('já aplicado')
# insere logo depois do bloco que define IMG_UNICA/IMG_REPDB e imgId
p=s.find('const imgId=');p=s.find('\n',p)
s=s[:p+1]+bloco+s[p+1:]
fim=re.search(r'<script type="module">',s).end();fim=s.find('</script>',fim)
s=s[:fim]+'\nfor(const id of IMG_IA){if(typeof ANIMS!=="undefined")delete ANIMS[id];if(typeof DEMOS!=="undefined")delete DEMOS[id];ANIM_ALIAS.delete(id)}\n'+s[fim:]
velho='\'<p class="note" style="margin:4px 0 12px">Posição inicial e final, em repetição. Fotos: free-exercise-db (domínio público).</p>\''
assert s.count(velho)==1
s=s.replace(velho,'(IMG_IA.has(imgId(id))?\'<p class="note" style="margin:4px 0 12px">Posição inicial e final, em repetição. Ilustração do MeuTreino; em vermelho, os músculos mais trabalhados.</p>\':'+velho+')')
# troca de quadros mais rápida: com fundo branco, o esmaecimento longo parecia uma foto "dupla"
assert s.count('.exanim .f2{opacity:0;transition:opacity .55s ease-in-out}')==1
s=s.replace('.exanim .f2{opacity:0;transition:opacity .55s ease-in-out}','.exanim .f2{opacity:0;transition:opacity .18s ease-in-out}')
velho='src="ex/${imgId(x.id)}-0.webp" alt="" loading="lazy" width="64" height="43"'
assert s.count(velho)>=2,s.count(velho)
s=s.replace(velho,'src="ex/${thumbEx(x.id)}" alt="" loading="lazy" width="64" height="43"')
open(f'{site}/index.html','w',encoding='utf-8').write(s)
sw=open(f'{site}/sw.js').read();sw=re.sub(r"const C='([a-z]+)-v[^']*'",lambda m:f"const C='{m.group(1)}-v2026-12ia'",sw,count=1);open(f'{site}/sw.js','w').write(sw)
print('ilustrações aplicadas:',len(ok))
# tradução da nova legenda
import hashlib
def h32(t):
    h=0x811c9dc5;b=t.encode('utf-16-le')
    for i in range(0,len(b),2):
        h^=int.from_bytes(b[i:i+2],'little');h=(h*0x01000193)&0xffffffff
    d='0123456789abcdefghijklmnopqrstuvwxyz';o=''
    while True:
        h,r=divmod(h,36);o=d[r]+o
        if h==0:return o
t='Posição inicial e final, em repetição. Ilustração do MeuTreino; em vermelho, os músculos mais trabalhados.'
js=open(f'{site}/i18n-plano.js',encoding='utf-8').read()+'I18N.add('+json.dumps({h32(t):'Start and end positions, on repeat. MeuTreino illustration; the main muscles worked are in red.'},ensure_ascii=False)+');\n'
open(f'{site}/i18n-plano.js','w',encoding='utf-8').write(js)
v=hashlib.md5(js.encode()).hexdigest()[:10]
s=open(f'{site}/index.html',encoding='utf-8').read();s=re.sub(r'i18n-plano\.js\?v=[0-9a-f]+','i18n-plano.js?v='+v,s);open(f'{site}/index.html','w',encoding='utf-8').write(s)
