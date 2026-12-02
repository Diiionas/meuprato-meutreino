import json, urllib.parse
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter
import os
RECUS=set()
PRONTAS={f[:-4] for r,_,fs in os.walk('/home/claude/imgs/inall') for f in fs if f.endswith('.png')}-RECUS
ANTIGOS={e['id'] for e in json.load(open('dump_645.json'))}
def SIT(i):
    return 'Pronta' if i in PRONTAS else 'Refazer' if i in RECUS else 'Falta fazer' if i in ANTIGOS else 'Nova: falta fazer'
D=json.load(open('dump.json')); FM=json.load(open('fedbmap.json'))
fedb={x['id']:x for x in json.load(open('/home/claude/fedb/exercises.json'))}
SITE='https://meutreino-br.netlify.app/ex/'
GH='https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/'
NIV={1:'Iniciante',2:'Intermediário',3:'Avançado'}
FRENTE_PD={'el','ev','eq'}; FRENTE_ID=('abdu','adut','encolh','polichinelo','carioca','desloc','monster','passo_lateral','circulo','abertura','crucifixo_inv_el','alonga_lateral','alonga_pescoco','star','salto_cone','step_jack','skipping','boxe','halo','face_pull')
TRAS={'Glúteos','Glúteo médio','Posteriores de coxa','Panturrilhas','Latíssimo do dorso','Meio das costas','Lombar','Tríceps','Tríceps (cabeça longa)','Ombros (parte de trás)','Trapézio','Manguito rotador'}
NAO_MUSC={'Equilíbrio','Mobilidade','Tornozelo','Core'}
NV=('respir','expire','inspire','devagar','bom ','bom para','ótimo','qualidade','segundo','carga','use ','usado','faz parte','comece','rápido','impulso','poucas','pare ','aprenda','domine','prepara','muito usado','típico','clássico','também','sem pressa','ritmo','tempo','repeti','descanse','progress','avançado')
def VIS(L): return [t for t in (L or []) if not any(k in t.lower() for k in NV)]
def musc(x): return [m.strip() for m in x['prim'].split(',') if m.strip() and m.strip() not in ('Equilíbrio','Mobilidade')]
def vista(x):
    i=x['id']; M=musc(x); tras=M and sum(m in TRAS for m in M)>len(M)/2
    ini=((x['passos'] or [x['dica']])[0]).lower()
    if any(k in ini for k in ('deitado','deite','quatro apoios','sente no chão','sentado no chão','antebraços no chão','posição de flexão','posição de prancha','prancha','ajoelhe','ajoelhado','de bruços','de costas')) and 'banco' not in ini:
        return 'De lado (perfil), câmera baixa, perto da altura do chão.'
    if tras: return 'Vista de 3/4 por trás, para que os músculos destacados (costas, glúteos ou parte de trás das pernas e braços) apareçam.'
    if x['pd'] in FRENTE_PD or any(s in i for s in FRENTE_ID): return 'Vista de 3/4 pela frente, como na imagem de referência.'
    return 'Vista de 3/4 pela frente, como na imagem de referência, com o corpo virado o suficiente para ver a posição das articulações e do equipamento.'
def fotos(x):
    f=x['foto']
    if not f: return ('','', 'Sem foto no app (o app mostra uma animação). Use os vídeos como referência.' if x['anim'] else 'Sem foto no app. Use os vídeos como referência.')
    src=FM.get(f)
    if src and len(fedb[src]['images'])>1: a,b=GH+urllib.parse.quote(fedb[src]['images'][0]),GH+urllib.parse.quote(fedb[src]['images'][1])
    else: a,b=SITE+f+'-0.webp',SITE+f+'-1.webp'
    return a,b,x['nota']
def yt(q,en=False): return 'https://www.youtube.com/results?search_query='+urllib.parse.quote(q+(' exercise proper form' if en else ' como fazer execução correta'))
P7=lambda x,t:next((d for k,d in x['p7'] if k==t),'')
rows=[]
for x in D:
    a,b,nota=fotos(x)
    passos=x['passos'] or [x['dica']]
    ini=passos[0]; exe=' '.join(passos[1:]) or x['amp'] or P7(x,'Execução')
    par=x['iso']
    M=musc(x); dest=', '.join(M) if M else ''
    pr=(f"Exercício: {x['n']} (em inglês: {x['en']}). ID: {x['id']}.\n"
        f"Siga o PROMPT MESTRE e a imagem de referência: 1 imagem 3:2, fundo branco, ilustração anatômica em tons de cinza, a mesma pessoa duas vezes lado a lado: à esquerda a posição inicial, à direita a posição final (ponto de maior esforço ou amplitude). Espaço livre no meio."
        + (" É um exercício parado: a figura da esquerda mostra a entrada na posição e a da direita a posição completa mantida." if par else "") + "\n"
        f"Equipamento: {x['eqn']}.\n"
        f"Posição inicial: {ini}\n"
        f"Movimento até a posição final: {exe}\n"
        + (f"Detalhes que precisam aparecer certos: {'; '.join(VIS(x['ft'] or x['ori']))}.\n" if VIS(x['ft'] or x['ori']) else "")
        + ("" if x['ft'] or not VIS(x['erros']) else f"Não mostrar estes erros: {'; '.join(VIS(x['erros'])).lower()}.\n")
        + (f"Destacar em vermelho-alaranjado só estes músculos: {dest}. O resto do corpo em cinza.\n" if dest else "Sem músculo destacado: corpo todo em cinza.\n")
        + f"Ângulo de câmera: {vista(x)}\n"
        + ("Exercício unilateral: mostre o lado direito trabalhando.\n" if x['uni'] else "")
        + (f"Referência do movimento (não copiar, só entender): {a} e {b}." if a else "Referência do movimento: use os vídeos indicados na planilha.")
        + (f" Atenção: {nota}" if nota else "")
        + f"\nSalvar como {x['id']}.png.")
    rows.append([x['id'],x['n'],SIT(x['id']),x['en'],x['grupo'],x['padn'],x['eqn'],NIV.get(x['lv'],''),'Sim' if x['uni'] else 'Não','Sim' if par else 'Não',
      x['prim'],x['sec'],ini,exe,P7(x,'Posicionamento do corpo'),P7(x,'Fase concêntrica (esforço)'),P7(x,'Fase excêntrica (volta)'),P7(x,'Respiração'),
      P7(x,'Cuidados e erros a evitar'),x['dica'],', '.join(x['mods']),a,b,nota,yt(x['n']),yt(x['en'],True),vista(x),f"{x['id']}.png",pr])
H=['ID','Nome','Imagem IA (situação)','Nome em inglês','Grupo','Padrão de movimento','Equipamento','Complexidade','Unilateral','Parado (isometria ou alongamento)','Músculos principais','Músculos secundários',
   'Posição inicial','Execução (passo a passo)','Posicionamento do corpo','Fase concêntrica (esforço)','Fase excêntrica (volta)','Respiração','Cuidados e erros a evitar','Dica rápida','Modalidades',
   'Foto de referência 1 (início)','Foto de referência 2 (fim)','Observação sobre a foto','Vídeo: busca no YouTube (PT)','Vídeo: busca no YouTube (EN)','Ângulo de câmera sugerido','Arquivo a gerar','Prompt da imagem']
W=[22,34,20,32,18,22,26,13,11,14,26,30,48,60,48,40,40,40,55,45,30,40,40,45,30,30,40,30,90]
wb=Workbook(); F='Arial'; hf=Font(name=F,bold=True,color='FFFFFF',size=10); fill=PatternFill('solid',fgColor='B53B0A'); bf=Font(name=F,size=10); lf=Font(name=F,size=10,color='0563C1',underline='single')
wr=Alignment(wrap_text=True,vertical='top')
# Como usar
s=wb.active; s.title='Como usar'
txt=[('Planilha de exercícios do MeuTreino',True),('',False),(f'{len(rows)} exercícios, com instruções completas, referências de foto e vídeo e um prompt pronto para gerar as imagens em IA.',False),('',False),
 ('Passo a passo para gerar as imagens no ChatGPT',True),
 ('1. Abra uma conversa nova no ChatGPT e anexe esta planilha.',False),
 ('2. Anexe também a imagem referencia_estilo.png e cole o texto da aba "Prompt mestre" (ou do arquivo Prompt_mestre_imagens_MeuTreino.txt). Eles definem o estilo, o formato e as regras para todas as imagens.',False),
 ('3. Peça um exercício por vez, colando o texto da coluna "Prompt da imagem" da aba "Exercícios". Por exemplo: "Gere as imagens da linha agacha_livre".',False),
 ('4. Confira cada par de imagens com as colunas "Posição inicial", "Execução" e "Cuidados e erros a evitar". Peça para refazer se algo não bater.',False),
 ('5. Salve cada imagem com o nome da coluna "Arquivo a gerar" (ex.: agacha_livre.png). Cada imagem tem as duas posições lado a lado, como na referência.',False),
 ('6. Mande as imagens para o Claude: ele corta cada uma ao meio (início e fim), converte para o formato do app e troca as fotos no MeuTreino.',False),('',False),
 ('Sobre as referências',True),
 ('• Fotos de referência: as do free-exercise-db (domínio público) ou as que o app já usa. Servem para entender o movimento, não para copiar.',False),
 ('• As fotos dos exercícios novos só abrem pelo link do site depois que a atualização for publicada; antes disso, os links do free-exercise-db já funcionam.',False),
 ('• Vídeos: os links abrem uma busca no YouTube pelo nome do exercício. Escolha um vídeo de um canal confiável.',False),
 ('• "Observação sobre a foto": quando a foto mostra uma variação parecida, a observação explica o que muda no exercício certo.',False),('',False),
 ('Dica',True),('Comece pelos exercícios sem foto ou com observação (filtre as colunas "Foto de referência 1" e "Observação sobre a foto"): são os que mais ganham com uma imagem própria.',False)]
for i,(t,b) in enumerate(txt,1):
    c=s.cell(row=i,column=1,value=t); c.font=Font(name=F,bold=b,size=14 if i==1 else 11); c.alignment=Alignment(wrap_text=True,vertical='top')
s.column_dimensions['A'].width=120
from openpyxl.drawing.image import Image as XImg
r=len(txt)+2; s.cell(row=r,column=1,value='Estilo de referência (anexe também o arquivo referencia_estilo.png no ChatGPT):').font=Font(name=F,bold=True,size=11)
xi=XImg('/home/claude/entrega/referencia_estilo.png'); xi.width=585; xi.height=610; s.add_image(xi,f'A{r+1}')
# Prompt mestre
s2=wb.create_sheet('Prompt mestre'); pm=open('/home/claude/entrega/Prompt_mestre_imagens_MeuTreino.txt',encoding='utf8').read().split('\n')
for i,l in enumerate(pm,1):
    c=s2.cell(row=i,column=1,value=l); c.font=Font(name=F,size=11,bold=(i==1 or (l[:2].strip().rstrip('.').isdigit() and l[1:2]=='.'))); c.alignment=Alignment(wrap_text=True,vertical='top')
s2.column_dimensions['A'].width=120
# Exercícios
s3=wb.create_sheet('Exercícios')
for j,h in enumerate(H,1):
    c=s3.cell(row=1,column=j,value=h); c.font=hf; c.fill=fill; c.alignment=Alignment(wrap_text=True,vertical='center')
    s3.column_dimensions[get_column_letter(j)].width=W[j-1]
LINK={22,23,25,26}
for i,r in enumerate(rows,2):
    for j,v in enumerate(r,1):
        c=s3.cell(row=i,column=j,value=v); c.alignment=wr
        if j in LINK and v: c.hyperlink=v; c.font=lf
        else: c.font=bf
s3.freeze_panes='C2'; s3.auto_filter.ref=f"A1:{get_column_letter(len(H))}{len(rows)+1}"; s3.row_dimensions[1].height=42
wb.active=2
wb.save('/home/claude/entrega/Exercicios_MeuTreino.xlsx'); print(len(rows))
