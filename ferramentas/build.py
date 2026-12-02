"""Aplica a ampliação da base de exercícios no MeuTreino.
Uso: python3 -I build.py <pasta_original> <pasta_saida> <exercises.json>
"""
import sys, os, re, json, shutil, io, hashlib, urllib.request, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from novos1 import N1
from novos2 import N2
from novos3 import N3
from novos4 import N4
from novos5 import N5
from novos6 import N6
from novos7 import N7
from novos8 import N8
from novos9 import N9
from PIL import Image

SRC, OUT, FEDB = sys.argv[1], sys.argv[2], sys.argv[3]
NOVOS = N1 + N2 + N3 + N4 + N5 + N6 + N7 + N8 + N9
if os.path.exists(OUT): shutil.rmtree(OUT)
shutil.copytree(SRC, OUT)
html = open(os.path.join(OUT, 'index.html'), encoding='utf8').read()
fedb = {x['id']: x for x in json.load(open(FEDB))}

# ---------- leitura do que já existe ----------
def jsset(nome):
    m = re.search(r'(?:const |,)' + nome + r'=new Set\((\[[^\]]*\])\)', html)
    return set(json.loads(m.group(1)))
def jsobj(nome):
    m = re.search(r'const ' + nome + r'=(\{[^}]*\})', html)
    return json.loads(m.group(1))
ids_exist = set(re.findall(r"^\s*\['([a-z0-9_]+)','", html, re.M))
IMG = jsset('IMG'); REPDB = jsset('IMG_REPDB'); UNICA = jsset('IMG_UNICA')
PADS = set(re.search(r'const PAD=\{(.*?)\};', html).group(1) and re.findall(r'(\w+):\[', re.search(r'const PAD=\{(.*?)\};', html).group(1)))
ANIM_IDS = set(re.findall(r'[\n,{]\s*(\w+):\{c:\[', html[html.find('const ANIMS={'):]))
EQL = set('mbhkefnspcqworatgu'); MDS = {'musc','func','calis','cross','circ','casa','card','prev','eqb','mob','esp','gest','idoso'}
PADS.add('mo')

# ---------- validação ----------
erros = []
novos_ids = [n['id'] for n in NOVOS]
if len(set(novos_ids)) != len(novos_ids): erros.append('ids repetidos')
todos = ids_exist | set(novos_ids)
for n in NOVOS:
    i = n['id']
    if i in ids_exist: erros.append(f'{i} já existe')
    if n['pd'] not in PADS: erros.append(f'{i}: padrão {n["pd"]}')
    if set(n['eq']) - EQL - set('|+'): erros.append(f'{i}: equipamento {n["eq"]}')
    if set(n['lim']) - set('JLOP'): erros.append(f'{i}: lim {n["lim"]}')
    if set(n['md']) - MDS: erros.append(f'{i}: md {n["md"]}')
    for s in n['s']:
        if s not in todos: erros.append(f'{i}: substituição {s} não existe')
        if s == i: erros.append(f'{i}: substitui a si mesmo')
    if len(n['p']) < 3: erros.append(f'{i}: passos')
    img = n['img']
    if img.startswith('='):
        ref = img[1:].split('|')[0]
        if ref not in IMG and ref not in fedb and ref not in ANIM_IDS and ref not in set(novos_ids): erros.append(f'{i}: imagem emprestada {ref}')
        if len(img.split('|')) != 3: erros.append(f'{i}: nota da imagem')
    elif img not in fedb: erros.append(f'{i}: imagem {img} não está no free-exercise-db')
if erros:
    print('\n'.join(erros)); sys.exit(1)
print('novos:', len(NOVOS))

# ---------- imagens ----------
exdir = os.path.join(OUT, 'ex')
def baixa(fid, destino):
    import time
    os.makedirs('/home/claude/imgcache', exist_ok=True)
    for k in (0, 1):
        dst = os.path.join(exdir, f'{destino}-{k}.webp')
        if os.path.exists(dst): continue
        cache = f'/home/claude/imgcache/{fid}_{k}.jpg'
        if not os.path.exists(cache):
            url = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/' + urllib.parse.quote(fedb[fid]['images'][k])
            for tent in range(8):
                try:
                    dados = urllib.request.urlopen(url, timeout=30).read(); break
                except Exception as e:
                    if tent == 7: print('FALHOU', destino, fid, url, e); raise
                    time.sleep(5 * (tent + 1))
            open(cache, 'wb').write(dados); time.sleep(0.3)
        im = Image.open(cache).convert('RGB')
        im = im.resize((420, 280), Image.LANCZOS)
        im.save(dst, 'WEBP', quality=72, method=6)
anim_alias = {}
img_src, img_nota_pt, img_nota_en, novos_img, novos_repdb, novos_unica = {}, {}, {}, [], [], []
for n in NOVOS:
    img = n['img']
    if img.startswith('='):
        ref, npt, nen = img[1:].split('|')
        if ref in fedb and ref not in IMG:
            baixa(ref, n['id'])
        elif ref not in IMG and ref not in novos_ids:
            anim_alias[n['id']] = ref      # animação de um exercício que já existe (sem foto)          # foto de outro exercício do free-exercise-db, guardada com o id novo
        else:
            img_src[n['id']] = ref       # mesma foto de um exercício que já existe no app
            if ref in REPDB: novos_repdb.append(n['id'])
            if ref in UNICA: novos_unica.append(n['id'])
        img_nota_pt[n['id']] = npt; img_nota_en[n['id']] = nen
    else:
        baixa(img, n['id'])
    if n['id'] not in anim_alias: novos_img.append(n['id'])

# ---------- JavaScript ----------
J = lambda v: json.dumps(v, ensure_ascii=False)
def entrada(n):
    f = {'m': [n['m'][0], n['m'][1]], 'p': [a for a, b in n['p']], 't': [a for a, b in n['t']], 's': n['s'],
         'c': n['c'][0], 'md': n['md']}
    f.update({k: v for k, v in n['kw'].items() if k != 'pi'})
    ficha = '{' + ','.join(f'{k}:{J(v)}' for k, v in f.items()) + '}'
    return f" [{J(n['id'])},{J(n['pt'])},{J(n['pd'])},{J(n['eq'])},{n['lv']},{J(n['lim'])},{J(n['dica'][0])},\n  {ficha}]"

QX_NOVOS = {'encolhimento_h': -1.2, 'encolhimento_b': -1.2, 'encolhimento_maq': -1.2, 'elev_frontal_h': -1.1, 'elev_frontal_anilha': -1.2,
            'elev_frontal_polia': -1.1, 'remada_alta_h': -.5, 'flexao_lat_h': -.7, 'suspensao_barra': -1.6, 'glute_ham': -.6, 'toes_bar': -.3,
            'roda_abd': -.3, 'agacha_zercher': -.7, 'power_clean': -.6, 'triceps_toalha': -.5, 'flutter': -.2, 'adutora': -.5, 'adutora_polia': -.6,
            'adutora_el': -.6, 'svend': -.6, 'kb_windmill': -.5, 'remada_mochila': -.3, 'landmine_rot': -.3, 'cuban': -.6, 'crucifixo_inv_rot': -.3,
            'hiper_reversa': -.4, 'concha': -.4, 'tibial': -.6, 'remada_supinada_b': -.2, 'flexao_plio': -.2, 'kb_high_pull': -.3, 'treno': -.2,
            'corda_naval': -.2, 'salto_grupado': -.3, 'pistol': -.2, 'rosca_polia_alta': -.2, 'pant_el': -.3, 'afundo_cruzado': -.2,
  'encolhimento_smith': -1.2, 'encolhimento_polia': -1.2, 'encolhimento_tras': -1.3, 'halo_k': -.8, 'z_press': -.6, 'push_jerk_b': -.6, 'hspu': -.3,
  'elev_lat_frontal': -.4, 'muscle_up': -.4, 'subida_corda': -.8, 'barra_lateral': -.4, 'barra_com_peso': -.2, 'remada_treno': -.4, 'aperto_peito': -1.2,
  'flexao_um_braco': -.5, 'drop_push': -.8, 'flexao_palmas': -.5, 'jm_press': -.5, 'tate_press': -.4, 'triceps_testa_el': -.3, 'agacha_overhead': -.8,
  'agacha_overhead_k': -.6, 'sissy_peso': -.6, 'agacha_salto_peso': -.5, 'terra_deficit': -.6, 'terra_romeno_deficit': -.4, 'bomdia_sent': -.8,
  'terra_rack': -.4, 'stiff_aberto': -.3, 'abd_completo': -.3, 'vacuo': -1.5, 'canivete_lat': -.4, 'casulo': -.3, 'dragon_flag': -.7, 'front_lever_unil': -.6,
  'wall_walk': -.5, 'arch_hold': -.4, 'pneu': -.8, 'marreta': -.4, 'treno_re': -.4, 'snatch_b': -.8, 'clean_jerk': -.8, 'hang_snatch': -.7, 'power_snatch': -.6,
  'hang_clean': -.5, 'clean_pull': -.4, 'saco_areia_ombro': -.6, 'fuga_quadril': -.6, 'aceleracao_parede': -.4, 'adutora_deitado': -.4, 'aperto_bola': -.6,
  'pescoco_frente': -.8, 'pescoco_lado': -.8, 'rolo_punho': -.4, 'pinca_anilha': -.5, 'levantar_chao': -.3, 'barra_iso': -.4, 'mb_supino': -.3, 'rocket_jump': -.2}
QX_NOVOS.update({'kegel':-1.6,'bascula_pelvica':-1.4,'queda_joelho':-1.2,'marcha_sentado':-1.2,'levantar_caminhar':-1.4,'pant_apoio':-1.0,
  'flexao_parede':-1.0,'sentar_bola':-1.0,'levantar_rapido':-.6,'prancha_incl_banco':-.6,'remada_el_sent':-.6,'ext_joelho_caneleira':-.6,'elev_perna_reta':-1.0,
  'hidroginastica':-.8,'natacao':-.6,'danca':-.6,'ciclismo_rua':-.4,'ponte_kegel':-.8,'skin_the_cat':-.6,'back_lever_tuck':-.6,'bandeira_grupada':-.8,'tuck_planche':-.6,
  'muscle_up_neg':-.4,'barra_typewriter':-.4,'hspu_neg':-.4,'skip_b':-.4,'agilidade_t':-.4,'agacha_bosu':-.4,'flexao_bosu':-.3,'halo_anilha':-.6,'rotacao_maq':-.4})
ISO_NOVOS = ['planche_lean','tuck_planche','back_lever_tuck','bandeira_grupada','parada_peito_parede','suporte_argola','lsit_grupado','prancha_incl_banco','unipodal_bosu',
  'suspensao_barra', 'prancha_urso', 'caminhada_garcom',
  'alonga_isquio_sent','alonga_isquio_deitado','alonga_isquio_pe','alonga_quad_pe','alonga_quad_deitado','alonga_flexor_quadril','alonga_panturrilha_parede',
  'alonga_soleo','alonga_gluteo_4','alonga_piriforme_sent','alonga_adutor','alonga_peito','alonga_dorsal','alonga_triceps','alonga_ombro','alonga_pescoco',
  'alonga_antebraco','alonga_biceps','crianca','joelhos_peito','torcao_sentado','agacha_profundo','liberacao_quad','liberacao_panturrilha','liberacao_it',
  'liberacao_gluteo','liberacao_dorsal','extensora_iso','pescoco_frente','pescoco_lado','tandem_parado','ponta_pes_parado','disco_equilibrio',
  'aperto_peito','pinca_anilha','afundo_iso','ponte_iso','aperto_bola','pant_iso','vacuo','prancha_bola','tuck_sit','carregamento_frente',
  'front_lever_unil','arch_hold','barra_iso']
REFL_NOVOS = {'O': ['flexao_escapular', 'rot_ext_polia', 'rot_int_el', 'barra_escapular', 'rot_ext_90', 'serratil_parede', 'prone_t'], 'J': ['concha', 'tibial', 'extensora_iso', 'aperto_bola'],
              'L': ['ponte_marcha', 'prancha_urso'], 'P': ['punho_flex_h', 'punho_ext_h']}
for k, L in REFL_NOVOS.items():
    for i in L: assert i in novos_ids, i
for i in list(QX_NOVOS) + ISO_NOVOS: assert i in novos_ids, i

bloco = ('/* ---------------- ampliação da base (dezembro de 2026) ----------------\n'
         f'   {len(NOVOS)} exercícios novos, no mesmo formato da biblioteca ampliada. Fotos do free-exercise-db (domínio público).\n'
         '   Para não trocar os exercícios de quem já está no meio de um plano, os novos só entram na escolha automática\n'
         '   de planos gerados a partir desta versão (plano.bib>=2). Na troca manual e na biblioteca aparecem para todos. */\n'
         'const BIB_NOVOS=[\n' + ',\n'.join(entrada(n) for n in NOVOS) + '\n];\nBIB.push(...BIB_NOVOS);\n'
         'const NOVOS_IDS=new Set(BIB_NOVOS.map(b=>b[0]));let BIB_GERANDO=false;\n'
         'function novoOk(x){return !NOVOS_IDS.has(x.id)||BIB_GERANDO||!S.plano||(S.plano.bib||0)>=2}\n')

def troca(antigo, novo, n=1):
    global html
    c = html.count(antigo)
    assert c == n, (antigo[:80], c)
    html = html.replace(antigo, novo)

# 1) dados novos logo depois da biblioteca ampliada (antes de BIB_X, FICHA e BIB_EX serem montados)
troca('/* informações extras para exercícios que já existiam', bloco + '/* informações extras para exercícios que já existiam')
# 2) isometrias, notas de preferência e reforço por região
troca("const ISOH=['parede','prancha','prancha_lat'];", f"for(const id of {J(ISO_NOVOS)})ISO.add(id);\nconst ISOH=['parede','prancha','prancha_lat'];")
troca("function bonusEq(c,n){", "Object.assign(QX,"+J(QX_NOVOS)+");\nfunction bonusEq(c,n){")
troca("const ISOH=", "for(const [k,L] of Object.entries(" + J(REFL_NOVOS) + "))REFL[k].push(...L);\nconst ISOH=")
# 3) imagens
troca('const imgId=id=>IMG_SRC[id]||id;',
      f'for(const id of {J(novos_img)})IMG.add(id);Object.assign(IMG_SRC,{J(img_src)});Object.assign(IMG_NOTA,{J(img_nota_pt)});\n'
      f'for(const id of {J(novos_repdb)})IMG_REPDB.add(id);for(const id of {J(novos_unica)})IMG_UNICA.add(id);\n'
      'const imgId=id=>IMG_SRC[id]||id;')
troca("function animEx(id,cls=''){", "for(const [k,v] of Object.entries("+J(anim_alias)+"))if(ANIMS[v])ANIMS[k]=ANIMS[v];const ANIM_ALIAS=new Set("+J(list(anim_alias))+");\nfunction animEx(id,cls=''){")
troca("${I.img?animEx(id)+(IMG_NOTA[id]&&!ANIMS[id]&&!DEMOS[id]?", "${I.img?animEx(id)+(IMG_NOTA[id]&&(!ANIMS[id]||ANIM_ALIAS.has(id))&&!DEMOS[id]?")
# 4) escolha automática: novos só em planos novos; troca manual mostra todos
troca("function candidatos(pd,local,ignoraLim,lim){const eqs=eqDe(local),esp=pd==='rf'||pd==='iso';return baseLista(pd,lim).filter(x=>x&&temEq(x,eqs)&&",
      "function candidatos(pd,local,ignoraLim,lim,todos){const eqs=eqDe(local),esp=pd==='rf'||pd==='iso';return baseLista(pd,lim).filter(x=>x&&(todos||novoOk(x))&&temEq(x,eqs)&&")
troca("L=(()=>{const c=candidatos(sl.pd,loc),", "L=(()=>{const c=candidatos(sl.pd,loc,false,sl.lim,true),")
troca("function gerarPlano(){", "function gerarPlano(){BIB_GERANDO=true;try{const p=gerarPlano0();if(p)p.bib=2;return p}finally{BIB_GERANDO=false}}\nfunction gerarPlano0(){")


# ---------- textos de padrão próprios (encolhimento, adução, abdução, tibial, suspensão) ----------
PIX = {
 'trap': ('Encolhimento','Shrug',
   ['Trapézio',['Antebraços'],'Dos ombros relaxados até perto das orelhas.',['Braços estendidos','Pescoço neutro','Pausa de 1 segundo no alto'],['Girar os ombros','Dobrar os cotovelos','Carga tão pesada que o movimento fica curto'],'Mantenha o pescoço relaxado durante todo o movimento.'],
   ['Traps',['Forearms'],'From relaxed shoulders up close to your ears.',['Arms straight','Neck neutral','1-second pause at the top'],['Rolling your shoulders','Bending your elbows','A load so heavy the movement gets short'],'Keep your neck relaxed throughout the movement.'],
   ['Suba os ombros em direção às orelhas.','Desça devagar até alongar o trapézio.','Solte o ar ao subir e inspire ao descer.'],
   ['Lift your shoulders toward your ears.','Lower slowly until your traps stretch.','Breathe out as you lift and in as you lower.']),
 'adu': ('Adução de quadril','Hip adduction',
   ['Adutores',[],'Das pernas afastadas até se aproximarem.',['Movimento controlado','Tronco parado','Abertura confortável'],['Abrir além do confortável','Usar impulso','Soltar o peso na volta'],'Comece com carga leve: os adutores costumam ficar doloridos nas primeiras semanas.'],
   ['Adductors',[],'From legs apart until they come together.',['Controlled movement','Torso still','Comfortable opening'],['Opening wider than is comfortable','Using momentum','Letting the weight drop on the way back'],'Start light: the adductors often get sore in the first few weeks.'],
   ['Feche as pernas contra a resistência.','Volte devagar, sem deixar o peso bater.','Solte o ar ao fechar e inspire ao abrir.'],
   ['Bring your legs together against the resistance.','Return slowly without letting the weight slam.','Breathe out as you close and in as you open.']),
 'abd': ('Abdução de quadril','Hip abduction',
   ['Glúteo médio',['Glúteos'],'Da perna ou joelho fechado até abrir sem girar o quadril.',['Quadril parado','Movimento lento','Pausa de 1 segundo aberto'],['Girar o quadril para trás','Usar impulso','Elástico forte demais'],'Costuma ser bem tolerado com dor no joelho e no quadril.'],
   ['Side glutes',['Glutes'],'From leg or knee closed until it opens without rotating your hips.',['Hips still','Slow movement','1-second pause when open'],['Rolling your hips back','Using momentum','A band that is too strong'],'Usually well tolerated with knee and hip pain.'],
   ['Abra a perna ou o joelho contra a resistência.','Feche devagar.','Solte o ar ao abrir e inspire ao fechar.'],
   ['Open your leg or knee against the resistance.','Close slowly.','Breathe out as you open and in as you close.']),
 'tib': ('Tibial anterior','Tibialis',
   ['Tibial anterior',['Tornozelo'],'Das pontas dos pés no chão até subirem o máximo possível.',['Calcanhares firmes','Movimento controlado','Joelhos estendidos'],['Dobrar os joelhos','Fazer rápido demais','Começar longe demais da parede'],'Ajuda a proteger joelhos e canelas de quem corre.'],
   ['Tibialis anterior',['Ankle'],'From your toes on the floor until they lift as high as possible.',['Heels planted','Controlled movement','Knees straight'],['Bending your knees','Going too fast','Starting too far from the wall'],'Helps protect the knees and shins of runners.'],
   ['Suba as pontas dos pés.','Desça devagar.','Respire normalmente.'],
   ['Lift your toes.','Lower slowly.','Breathe normally.']),
 'hang': ('Suspensão na barra','Hang',
   ['Antebraços',['Latíssimo do dorso','Ombros'],'Pendurado, com os braços estendidos.',['Ombros levemente ativos','Respire normalmente','Saia devagar'],['Balançar o corpo','Soltar de uma vez','Segurar além do que a pegada aguenta'],'Com dor no ombro, apoie parte do peso nos pés.'],
   ['Forearms',['Lats','Shoulders'],'Hanging with straight arms.',['Shoulders slightly engaged','Breathe normally','Come down slowly'],['Swinging','Letting go all at once','Holding longer than your grip can take'],'With shoulder pain, keep part of your weight on your feet.'],
   ['Segure firme na barra.','Ao terminar, apoie os pés antes de soltar a barra.','Respire normalmente durante todo o tempo.'],
   ['Grip the bar firmly.','When you finish, put your feet down before letting go.','Breathe normally the whole time.']),
}
PI = {'encolhimento_h':'trap','encolhimento_b':'trap','encolhimento_maq':'trap','encolhimento_smith':'trap','encolhimento_polia':'trap','encolhimento_tras':'trap','suspensao_barra':'hang','barra_iso':'hang','adutora':'adu','adutora_polia':'adu','adutora_el':'adu',
      'concha':'abd','abdutora':'abd','abd_deitado':'abd','abducao_el':'abd','tibial':'tib','suspensao_barra':'hang'}
for n in NOVOS:
    if 'pi' in n['kw']: PI[n['id']] = n['kw']['pi']
for k in PI: assert k in novos_ids or k in ids_exist, k
pix_js = ('const PI=' + J(PI) + ',PI_NOME=' + J({k: v[0] for k, v in PIX.items()}) + ',PADI_X=' + J({k: v[2] for k, v in PIX.items()})
          + ',FASES_X=' + J({k: v[4] for k, v in PIX.items()}) + ';\n')
troca('const NOVOS_IDS=new Set(', pix_js + 'const NOVOS_IDS=new Set(')
troca("function infoEx(id){const x=EX[id],t=PADI[x.pd]||PADI.co,", "function infoEx(id){const x=EX[id],t=PADI_X[PI[id]]||PADI[x.pd]||PADI.co,")
troca("const i=infoEx(id),f=FASES[x.pd]||FASES.co,", "const i=infoEx(id),f=FASES_X[PI[id]]||FASES[x.pd]||FASES.co,")
troca("ori:[...(f.t||[]),...t[3]].slice(0,5)", "ori:[...new Map([...(f.t||[]),...t[3]].map(z=>[z.toLowerCase().replace(/[.]$/,''),z])).values()].slice(0,5)")
troca("['Fase concêntrica (esforço)',f[0]],['Fase excêntrica (volta)',f[1]]", "['Fase concêntrica (esforço)',semRep(f[0])],['Fase excêntrica (volta)',semRep(f[1])]")
troca("const i=infoEx(id),f=FASES_X[PI[id]]||FASES[x.pd]||FASES.co,p=(i.passos||[]).filter(Boolean),", "const i=infoEx(id),f=FASES_X[PI[id]]||FASES[x.pd]||FASES.co,p=(i.passos||[]).filter(Boolean),exT=(p.slice(1).join(' ')||i.amp||'').toLowerCase(),semRep=z=>z&&exT.includes(z.toLowerCase().replace(/[.]$/,''))?'':z,")
troca("<dt>Padrão de movimento</dt><dd>${esc(PAD[x.pd]?PAD[x.pd][0]:'—')}", "<dt>Padrão de movimento</dt><dd>${esc(PI_NOME[PI[id]]||(PAD[x.pd]?PAD[x.pd][0]:'—'))}")


# ---------- grupos novos, padrão de mobilidade, equipamentos e modalidades ----------
GRUPOS_NOVOS = ['Peito','Costas','Ombros','Trapézio','Bíceps','Tríceps','Antebraço','Quadríceps','Posterior de coxa','Glúteos','Adutores e abdutores',
  'Panturrilha','Abdômen e core','Lombar','Cardio','Pliometria e potência','Levantamento olímpico','Lutas e esportes','Mobilidade e alongamento','Reforço','Equilíbrio']
GRUPO_X = {'encolhimento_h':'Trapézio','encolhimento_b':'Trapézio','encolhimento_maq':'Trapézio','punho_el':'Antebraço','punho_flex_h':'Antebraço',
  'punho_ext_h':'Antebraço','abdutora':'Adutores e abdutores','abd_deitado':'Adutores e abdutores','abducao_el':'Adutores e abdutores','passada_lat_el':'Adutores e abdutores',
  'adutora':'Adutores e abdutores','adutora_polia':'Adutores e abdutores','adutora_el':'Adutores e abdutores','concha':'Adutores e abdutores','copenhagen':'Adutores e abdutores',
  'hiper':'Lombar','bomdia_b':'Lombar','bomdia_el':'Lombar','superman':'Lombar','salto_caixa':'Pliometria e potência','salto_lateral':'Pliometria e potência',
  'salto_horizontal':'Pliometria e potência','agacha_salto':'Pliometria e potência','salto_tesoura':'Pliometria e potência','salto_grupado':'Pliometria e potência',
  'flexao_plio':'Pliometria e potência','power_clean':'Levantamento olímpico','clean_h':'Levantamento olímpico','kb_clean':'Levantamento olímpico',
  'snatch_h':'Levantamento olímpico','push_press_b':'Levantamento olímpico','thruster_h':'Levantamento olímpico','kb_high_pull':'Levantamento olímpico'}
for k in GRUPO_X: assert k in ids_exist or k in novos_ids, k
for n in NOVOS:
    if 'g' in n['kw']: assert n['kw']['g'] in GRUPOS_NOVOS, (n['id'], n['kw']['g'])
PADI_MO = ['Mobilidade',[],'Até sentir alongar, sem dor.',['Respire devagar','Sem balançar','Tensão leve a moderada'],['Forçar até doer','Prender a respiração','Balançar para ir mais longe'],
  'Antes do treino, prefira a mobilidade em movimento; o alongamento parado vai melhor no fim ou em outro horário.']
PADI_MO_EN = ['Mobility',[],'Until you feel a stretch, without pain.',['Breathe slowly','No bouncing','Light to moderate tension'],['Pushing into pain','Holding your breath','Bouncing to go further'],
  'Before training, favor moving mobility; static stretching fits better at the end or at another time.']
FASES_MO = ['Entre na posição devagar.','Saia da posição devagar.','Respire fundo e devagar; ao soltar o ar, relaxe um pouco mais.']
FASES_MO_EN = ['Ease into the position slowly.','Come out of the position slowly.','Breathe deeply and slowly; relax a little more as you breathe out.']
troca("const GRUPOS=['Peito','Costas','Ombros','Bíceps','Tríceps','Quadríceps','Posterior de coxa','Glúteos','Panturrilha','Abdômen e core','Cardio','Reforço','Equilíbrio'];",
      "const GRUPOS=" + J(GRUPOS_NOVOS) + ";PAD.mo=['Mobilidade','Mobilidade e alongamento'];")
troca("const PAD_G={", "const GRUPO_X=" + J(GRUPO_X) + ";\nfunction grupoEx(x){return (typeof FICHA!=='undefined'&&FICHA[x.id]&&FICHA[x.id].g)||GRUPO_X[x.id]||PAD_G[x.pd]}\nconst PAD_G={mo:'Mobilidade e alongamento',")
html = html.replace("esc(PAD_G[ex.pd])", "esc(grupoEx(ex))").replace("esc(PAD_G[x.pd])", "esc(grupoEx(x))")
troca("(!g||PAD_G[x.pd]===g)", "(!g||grupoEx(x)===g)")
troca("function infoEx(id){", "PADI.mo=" + J(PADI_MO) + ";\nfunction infoEx(id){")
troca("function passos7(id){", "FASES.mo=" + J(FASES_MO) + ";\nfunction passos7(id){")
troca("const OBJ_EX=['Força e massa muscular','Condicionamento','Reforço e prevenção','Equilíbrio'];", "const OBJ_EX=['Força e massa muscular','Condicionamento','Reforço e prevenção','Equilíbrio','Mobilidade'];")
troca("function objEx(x){return x.pd==='ca'?", "function objEx(x){return x.pd==='mo'?'Mobilidade':x.pd==='ca'?")
troca("const MOD_T={musc:'Musculação',", "const MOD_T={mob:'Mobilidade e alongamento',esp:'Preparação para esportes',gest:'Gestantes e pós-parto',idoso:'Terceira idade',musc:'Musculação',")
troca("q:'Corda de pular'};", "q:'Corda de pular',w:'Medicine ball ou slam ball',o:'Bola suíça',r:'Rolo de liberação',a:'Caneleira',t:'Step (plataforma)',g:'Argolas',u:'Bosu'};")
troca("academia:['Academia completa','mbhkefnc','']", "academia:['Academia completa','mbhkefncworatgu','']")
troca("condominio:['Academia de prédio ou hotel','hnec'", "condominio:['Academia de prédio ou hotel','hnecorat'")
troca("['h','k','e','f','n','s','q','c']", "['h','k','e','f','n','s','q','c','w','o','r','a','t','g']")
EN_EXTRA = {'Trapézio':'Traps','Antebraço':'Forearm','Adutores e abdutores':'Adductors and abductors','Lombar':'Lower back','Pliometria e potência':'Plyometrics and power',
  'Levantamento olímpico':'Olympic lifting','Lutas e esportes':'Combat and sports','Mobilidade e alongamento':'Mobility and stretching','Mobilidade':'Mobility',
  'Preparação para esportes':'Sports preparation','Medicine ball ou slam ball':'Medicine ball or slam ball','Bola suíça':'Stability ball','Rolo de liberação':'Foam roller',
  'Pescoço':'Neck','Caneleira':'Ankle weight','Step (plataforma)':'Step platform','Argolas':'Gymnastic rings','Bosu':'Bosu',
  'Gestantes e pós-parto':'Pregnancy and postpartum','Terceira idade':'Older adults'}

MODS_X = {'sentar_levantar':['idoso'],'mini_agacha_apoio':['idoso'],'levantar_chao':['idoso'],'unipodal':['idoso'],'tandem':['idoso'],'tandem_parado':['idoso'],
  'caminhada_8':['idoso'],'passo_obstaculo':['idoso'],'marcha_joelho':['idoso'],'alcance_funcional':['idoso'],'caminhada_lateral':['idoso'],'ponta_calcanhar':['idoso'],
  'bike_reclinada':['idoso','gest'],'esteira':['idoso','gest'],'bike':['gest','idoso'],'eliptico':['gest'],'agacha_parede_bola':['gest','idoso'],'bird_dog':['gest'],
  'gato_vaca':['gest'],'remada_el':['gest','idoso'],'concha':['gest'],'abd_deitado':['gest'],'alonga_peito':['gest'],'alonga_flexor_quadril':['gest'],'corrida':[],
  'parede':['idoso'],'ext_iso':['idoso'],'tornozelo_el':['idoso'],'step_down':['idoso']}
for k in MODS_X: assert k in ids_exist or k in novos_ids, k
troca("function modsEx(id){", "const MODS_X=" + J({k:v for k,v in MODS_X.items() if v}) + ";\nfunction modsEx(id){const L0=modsEx0(id),L=[...L0];for(const k of MODS_X[id]||[]){const t=MOD_T[k];if(t&&!L.includes(t))L.push(t)}return L}\nfunction modsEx0(id){")

# ---------- traduções (inglês) ----------
def h32(s):
    h = 0x811c9dc5
    for ch in s.encode('utf-16-le').decode('utf-16-le'):
        pass
    h = 0x811c9dc5
    for cu in [int.from_bytes(s.encode('utf-16-le')[i:i+2], 'little') for i in range(0, len(s.encode('utf-16-le')), 2)]:
        h ^= cu; h = (h * 0x01000193) & 0xffffffff
    return base36(h)
def base36(n):
    d = '0123456789abcdefghijklmnopqrstuvwxyz'; o = ''
    while True:
        n, r = divmod(n, 36); o = d[r] + o
        if n == 0: return o
norm = lambda s: re.sub(r'\s+', ' ', s).strip()
ent, frases = {}, {}
MUSC_EN = {'Tibial anterior': 'Tibialis anterior', 'Serrátil anterior': 'Serratus anterior', 'Manguito rotador': 'Rotator cuff',
  'Coluna torácica':'Thoracic spine','Diafragma':'Diaphragm','Assoalho pélvico':'Pelvic floor','Planta do pé':'Sole of the foot','Punhos':'Wrists','Quadril':'Hips','Flexores do quadril':'Hip flexors'}
for n in NOVOS:
    ent[n['pt']] = n['en']
    for a, b in [n['dica']] + n['p'] + n['t'] + ([n['c']] if n['c'][0] != '—' else []):
        frases[h32(norm(a))] = b
    if n['img'].startswith('='):
        _, npt, nen = n['img'][1:].split('|'); frases[h32(norm(npt))] = nen
ent.update(MUSC_EN)
for k, v in EN_EXTRA.items():
    frases[h32(norm(k))] = v
for a, b in zip([PADI_MO[2], PADI_MO[5]] + PADI_MO[3] + PADI_MO[4] + FASES_MO, [PADI_MO_EN[2], PADI_MO_EN[5]] + PADI_MO_EN[3] + PADI_MO_EN[4] + FASES_MO_EN):
    frases[h32(norm(a))] = b
for k, v in PIX.items():
    ptA, enA, ptF, enF = v[2], v[3], v[4], v[5]
    pares = [(v[0], v[1]), (ptA[2], enA[2]), (ptA[5], enA[5])] + list(zip(ptA[3], enA[3])) + list(zip(ptA[4], enA[4])) + list(zip(ptF, enF))
    for a, b in pares: frases[h32(norm(a))] = b
dic = ('/* traduções da ampliação da base de exercícios (dezembro de 2026): nomes como marcadores e frases por hash.\n'
       '   Arquivo à parte do i18n-dic.js (gerado por script): ao regerar o dicionário principal, este continua valendo. */\n'
       f'I18N.ent({J(ent)});\nI18N.add({J(frases)});\n')
dname = 'i18n-ex2.js'
open(os.path.join(OUT, dname), 'w', encoding='utf8').write(dic)
ver = hashlib.sha1(dic.encode()).hexdigest()[:10]
troca('<script src="i18n-dic.js?v=73942b1f5c"></script>', f'<script src="i18n-dic.js?v=73942b1f5c"></script><script src="{dname}?v={ver}"></script>')
hd = open(os.path.join(OUT, '_headers'), encoding='utf8').read()
hd = hd.rstrip('\n') + f'\n/{dname}\n  Cache-Control: public, max-age=31536000, immutable\n'
open(os.path.join(OUT, '_headers'), 'w', encoding='utf8').write(hd)
# service worker: versão nova do cache
sw = open(os.path.join(OUT, 'sw.js'), encoding='utf8').read()
sw = sw.replace("const C='treino-v2026-11';", "const C='treino-v2026-12a';")
open(os.path.join(OUT, 'sw.js'), 'w', encoding='utf8').write(sw)

open(os.path.join(OUT, 'index.html'), 'w', encoding='utf8').write(html)
json.dump({n['id']: {'pt': n['pt'], 'en': n['en'], 'pd': n['pd'], 'eq': n['eq'], 'img': n['img'].split('|')[0]} for n in NOVOS},
          open('/home/claude/tools/novos_resumo.json', 'w'), ensure_ascii=False, indent=0)
print('ok', len(novos_img), 'imagens;', len(img_src), 'emprestadas;', len(frases), 'frases e', len(ent), 'nomes traduzidos')
