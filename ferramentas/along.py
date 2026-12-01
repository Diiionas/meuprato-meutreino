"""Seção de alongamentos: adicionar mobilidade ao aquecimento e alongamentos ao pós-treino de cada treino.
Uso: python3 -I along.py <pasta do site já montado pelo build.py>"""
import sys, os, re, json, hashlib
OUT = sys.argv[1]
P = os.path.join(OUT, 'index.html')
html = open(P, encoding='utf8').read()
def troca(a, b, n=1):
    global html
    c = html.count(a)
    assert c == n, (a[:90], c)
    html = html.replace(a, b)

CSS = """
/* alongamentos: aquecimento e pós-treino */
.allist .alit{display:flex;align-items:center;gap:10px;flex-wrap:wrap;cursor:default;background:var(--surface)}
.allist .alit:hover{background:var(--surface);border-color:var(--line)}
.alcomo{flex:1 1 200px;display:flex;align-items:center;gap:12px;min-width:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:0}
.alcomo b{display:block;font-size:14px}.alcomo small{display:block;font-size:11px;color:var(--mut)}
.alacts{display:flex;gap:6px;flex-wrap:wrap}
.alacts .btn[aria-pressed=true]{background:var(--brand-soft);color:var(--brand);border-color:var(--brand)}
.alul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}
.alul li{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:12px;padding:8px 10px;background:var(--surface)}
.alul li.on{opacity:.6}.alul li.on b{text-decoration:line-through}
.alul .tk{width:36px;height:36px;flex:none}
.alul .alx{flex:none}
.albtns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.alsec{margin-top:14px}.alsec h4{margin:0;font-size:14px}
.alvazio{display:flex;gap:6px;align-items:center;margin:4px 0 12px}
"""
troca('</style>\n<style id="ld-reserva">', CSS + '</style>\n<style id="ld-reserva">')
troca('<section id="v-montar" aria-labelledby="h-montar" hidden></section>',
      '<section id="v-montar" aria-labelledby="h-montar" hidden></section>\n    <section id="v-alongamentos" aria-labelledby="h-alongamentos" hidden></section>')
troca("function subAbas(v){const g=[['treino','Treino'],['aerobio','Cardio'],['exercicios','Exercícios']];",
      "function subAbas(v){const g=[['treino','Treino'],['aerobio','Cardio'],['exercicios','Exercícios'],['alongamentos','Alongamentos']];")
troca("['treino','aerobio','exercicios','montar'].includes(v)", "['treino','aerobio','exercicios','montar','alongamentos'].includes(v)")
troca("const VIEWS_EXTRA=['montar'];", "const VIEWS_EXTRA=['montar','alongamentos'];")
troca("exercicios:renderExercicios,progresso:renderProgresso", "exercicios:renderExercicios,alongamentos:renderAlongamentos,progresso:renderProgresso")

JS = r"""
/* ---------------- alongamentos: aquecimento e pós-treino ----------------
   A pessoa escolhe exercícios de mobilidade (padrão 'mo') para o aquecimento e para o pós-treino de cada treino (A, B, C...)
   ou de todos de uma vez. Fica salvo no plano (plano.along[dia] = {aq:[ids], pos:[ids]}) e aparece na tela do treino.
   Antes do treino, mobilidade em movimento; o alongamento parado vai no fim (ou em outro horário). */
const AL_MO=()=>EXL.map(x=>EX[x[0]]).filter(x=>x&&x.pd==='mo');
const AL_DIN=()=>AL_MO().filter(x=>!ISO.has(x.id)),AL_EST=()=>AL_MO().filter(x=>ISO.has(x.id));
const AL_INF=['ag','qd','un','gl','fl','ex','pa'],AL_SUP=['eh','ev','ph','pv','el','po','cr','bi','tr'];
const AL_SUG={aq:{inf:['balanco_perna_frente','balanco_perna_lado','maior_alongamento','mob_tornozelo','circulo_quadril'],sup:['circulo_bracos','circulo_ombros','gato_vaca','inchworm','circulo_punhos']},
  pos:{inf:['alonga_quad_pe','alonga_isquio_sent','alonga_flexor_quadril','alonga_gluteo_4','alonga_panturrilha_parede'],sup:['alonga_peito','alonga_dorsal','alonga_ombro','alonga_triceps','crianca']}};
function alDe(k){const d=((S.plano&&S.plano.along)||{})[k]||{};return {aq:(d.aq||[]).filter(id=>EX[id]),pos:(d.pos||[]).filter(id=>EX[id])}}
function alDose(x){const u=(FICHA[x.id]||{}).uni;return ISO.has(x.id)?(u?'20–40 s cada lado':'20–40 s'):(u?'8–10 repetições cada lado':'8–10 repetições')}
function alMin(L){return Math.max(1,Math.round(L.reduce((t,id)=>t+(ISO.has(id)?40:45)*((FICHA[id]||{}).uni?2:1),0)/60))}
function alThumb(x){return ANIMS[x.id]&&!DEMOS[x.id]?`<span class="exth fg anfig" aria-hidden="true">${anSvg(ANIMS[x.id],false)}</span>`:IMG.has(x.id)?`<img class="exth" src="ex/${imgId(x.id)}-0.webp" alt="" loading="lazy" width="64" height="43">`:'<span class="exth vazio" aria-hidden="true"></span>'}
function alSugestao(dia,t){const pds=dia.slots.map(s=>s.pd),inf=pds.some(p=>AL_INF.includes(p)),sup=pds.some(p=>AL_SUP.includes(p)),G=AL_SUG[t];
  const L=inf&&sup?[...G.inf.slice(0,3),...G.sup.slice(0,3)]:inf?G.inf:sup?G.sup:[...G.inf.slice(0,2),...G.sup.slice(0,2)];return L.filter(id=>EX[id])}
async function alGuardar(msg){const ok=await salvarPlano();if(ok!==false)toast(msg);render()}
async function alToggle(k,t,id){if(!pronto()||!EX[id])return;S.plano.along=S.plano.along||{};const todos=k==='*',ks=todos?S.plano.dias.map(d=>d.k):[k];let add=false;
  for(const kk of ks){const d=S.plano.along[kk]=S.plano.along[kk]||{};d.aq=d.aq||[];d.pos=d.pos||[];const L=d[t],i=L.indexOf(id);
    if(todos){if(i<0){L.push(id);add=true}}else if(i>=0)L.splice(i,1);else{L.push(id);add=true}}
  await alGuardar(add?(t==='aq'?'Adicionado ao aquecimento':'Adicionado ao pós-treino')+(todos?' de todos os treinos':''):'Removido')}
async function alSugerir(k,t){if(!pronto())return;S.plano.along=S.plano.along||{};const ks=k==='*'?S.plano.dias.map(d=>d.k):[k];
  for(const kk of ks){const dia=S.plano.dias.find(d=>d.k===kk);if(!dia)continue;const d=S.plano.along[kk]=S.plano.along[kk]||{};d.aq=d.aq||[];d.pos=d.pos||[];for(const id of alSugestao(dia,t))if(!d[t].includes(id))d[t].push(id)}
  await alGuardar(t==='aq'?'Aquecimento sugerido adicionado':'Pós-treino sugerido adicionado')}
async function alLimpar(k,t){if(!pronto())return;const d=((S.plano.along||{})[k]);if(!d)return;d[t]=[];await alGuardar('Lista apagada')}
function alSecao(k,t,L){return `<div class="alsec"><div class="chead"><h4>${t==='aq'?'Aquecimento':'Pós-treino'}</h4><span class="note">${L.length?`${L.length} ${L.length===1?'exercício':'exercícios'} · cerca de ${alMin(L)} min`:'Nada ainda'}</span></div>${L.length?`<ul class="alul">${L.map(id=>{const x=EX[id];return `<li><button class="alcomo" data-act="como" data-id="${id}">${alThumb(x)}<span><b>${esc(x.n)}</b><small>${alDose(x)}</small></span></button><button class="btn ghost sm alx" data-act="al-del" data-k="${k}" data-t="${t}" data-id="${id}" aria-label="Remover ${esc(x.n)}">${ico('x')}</button></li>`}).join('')}</ul><button class="btn ghost sm" data-act="al-limpar" data-k="${k}" data-t="${t}" style="margin-top:6px">Apagar a lista</button>`:`<p class="note" style="margin:6px 0 0">${t==='aq'?'Escolha abaixo a mobilidade para antes do treino, ou use a sugestão pronta.':'Escolha abaixo os alongamentos para depois do treino, ou use a sugestão pronta.'}</p>`}</div>`}
function renderAlongamentos(){const el=$('v-alongamentos');
  let h=vhead('alongamentos','Alongamentos','Mobilidade para aquecer e alongamentos para depois do treino');
  const dias=pronto()?S.plano.dias:[];const k=S.alDia&&(S.alDia==='*'||dias.some(d=>d.k===S.alDia))?S.alDia:((dias.find(d=>d.k===S.dia)||dias[0]||{}).k||'');S.alDia=k;
  const cur=dias.length&&k!=='*'?alDe(k):{aq:[],pos:[]};
  if(!dias.length)h+=`<div class="card"><p class="note" style="margin:0">Monte seu treino primeiro para escolher em quais treinos entram o aquecimento e o pós-treino. Enquanto isso, veja os exercícios abaixo.</p></div>`;
  else{h+=`<div class="card"><div class="chead"><h3>Adicionar a qual treino?</h3></div><div class="segf" role="group" aria-label="Escolha o treino">${dias.map(d=>`<button aria-pressed="${d.k===k}" data-act="al-dia" data-k="${d.k}">Treino ${d.k}</button>`).join('')}<button aria-pressed="${k==='*'}" data-act="al-dia" data-k="*">Todos os treinos</button></div>`;
    if(k==='*')h+=`<p class="note">O que você adicionar agora entra no aquecimento ou no pós-treino de todos os treinos. Para tirar um exercício, escolha o treino.</p>`;
    else{const d=dias.find(x=>x.k===k);h+=`<p class="note" style="margin-top:10px">Treino ${k} · ${esc(d.nome)}</p>`+alSecao(k,'aq',cur.aq)+alSecao(k,'pos',cur.pos)}
    h+=`<div class="albtns"><button class="btn sec sm" data-act="al-sug" data-t="aq">${ico('mais')}Aquecimento sugerido</button><button class="btn sec sm" data-act="al-sug" data-t="pos">${ico('mais')}Pós-treino sugerido</button></div><p class="note" style="margin-top:8px">A sugestão escolhe os exercícios pelos músculos que o treino trabalha.</p></div>`}
  const f=S.alFil==null?'aq':S.alFil;
  h+=`<div class="fil" style="margin:16px 0 8px"><div class="chipsf">${[['aq','Para aquecer'],['pos','Para depois do treino'],['','Todos']].map(([v,n])=>`<button class="cf" aria-pressed="${v===f}" data-act="al-fil" data-v="${v}">${n}</button>`).join('')}</div></div>`;
  h+=`<p class="note">${f==='aq'?'Antes do treino, prefira a mobilidade em movimento: prepara as articulações sem tirar força. Faça de 8 a 10 repetições de cada.':f==='pos'?'Depois do treino ou em outro horário, segure cada alongamento de 20 a 40 segundos, sem dor e respirando devagar.':'Todos os exercícios de mobilidade e alongamento do app.'}</p>`;
  const L=f==='aq'?AL_DIN():f==='pos'?AL_EST():AL_MO();
  h+=`<ul class="exlib allist">${L.map(x=>{const na=cur.aq.includes(x.id),np=cur.pos.includes(x.id);return `<li><div class="sw-o alit"><button class="alcomo" data-act="como" data-id="${x.id}">${alThumb(x)}<span class="sw-n"><b>${esc(x.n)}</b><small>${esc(((FICHA[x.id]||{}).m||[[]])[0].join(', '))} · ${alDose(x)}</small></span></button>${dias.length?`<span class="alacts"><button class="btn ghost sm" data-act="al-add" data-t="aq" data-id="${x.id}" aria-pressed="${na}">${ico(na?'ok':'mais')}Aquecimento</button><button class="btn ghost sm" data-act="al-add" data-t="pos" data-id="${x.id}" aria-pressed="${np}">${ico(np?'ok':'mais')}Pós-treino</button></span>`:''}</div></li>`}).join('')}</ul>`;
  el.innerHTML=h}
function alTreinoHtml(dia,t,A){const L=alDe(dia.k)[t];
  if(!L.length)return t==='aq'&&!A?`<p class="note alvazio">${ico('info')}<span>Quer alongar antes ou depois? <a href="#alongamentos" data-act="al-ir" data-k="${dia.k}">Adicione aquecimento e pós-treino</a>.</span></p>`:'';
  const fe=(S.alFeito||{})[dia.k+t]||{};
  return `<div class="card albloco" style="margin-bottom:12px"><div class="chead"><h3>${t==='aq'?'Aquecimento':'Pós-treino'}</h3><span class="note">${L.length} ${L.length===1?'exercício':'exercícios'} · cerca de ${alMin(L)} min</span></div><ul class="alul">${L.map(id=>{const x=EX[id];return `<li class="${fe[id]?'on':''}">${A?`<button class="tk" data-act="al-ok" data-k="${dia.k}" data-t="${t}" data-id="${id}" aria-pressed="${!!fe[id]}" aria-label="Concluir ${esc(x.n)}">${ico('ok')}</button>`:''}<button class="alcomo" data-act="como" data-id="${id}">${alThumb(x)}<span><b>${esc(x.n)}</b><small>${alDose(x)}</small></span></button></li>`}).join('')}</ul>${A?'':`<a class="btn ghost sm" href="#alongamentos" data-act="al-ir" data-k="${dia.k}" style="margin-top:8px">${ico('troca')}Editar</a>`}</div>`}
"""
troca("const eqNomes=e=>", JS + "const eqNomes=e=>")
troca("if(!A)h+=cardLeve();h+=bannerRd()+notasEsp();", "if(!A)h+=cardLeve();h+=bannerRd()+notasEsp();h+=alTreinoHtml(dia,'aq',A);")
troca("  if(dia.wod)h+=wodHtml(dia.wod,loc,dia.k);", "  h+=alTreinoHtml(dia,'pos',A);\n  if(dia.wod)h+=wodHtml(dia.wod,loc,dia.k);")
troca("  if(a==='como'){dlgComo(b.dataset.id);return}",
      "  if(a==='al-dia'){S.alDia=b.dataset.k;renderAlongamentos();return}if(a==='al-fil'){S.alFil=b.dataset.v;renderAlongamentos();return}if(a==='al-ir'){S.alDia=b.dataset.k;return}\n"
      "  if(a==='al-add'){await alToggle(S.alDia,b.dataset.t,b.dataset.id);return}if(a==='al-del'){await alToggle(b.dataset.k,b.dataset.t,b.dataset.id);return}\n"
      "  if(a==='al-sug'){await alSugerir(S.alDia,b.dataset.t);return}if(a==='al-limpar'){if(await confirmar('Apagar esta lista?','Os exercícios saem do '+(b.dataset.t==='aq'?'aquecimento':'pós-treino')+' deste treino.','Apagar'))await alLimpar(b.dataset.k,b.dataset.t);return}\n"
      "  if(a==='al-ok'){const kk=b.dataset.k+b.dataset.t;S.alFeito=S.alFeito||{};S.alFeito[kk]=S.alFeito[kk]||{};S.alFeito[kk][b.dataset.id]=!S.alFeito[kk][b.dataset.id];renderTreino();return}\n"
      "  if(a==='como'){dlgComo(b.dataset.id);return}")
# ao gerar um plano novo, o aquecimento e o pós-treino escolhidos continuam valendo para os treinos com a mesma letra
troca("function gerarPlano(){BIB_GERANDO=true;try{const p=gerarPlano0();if(p)p.bib=2;return p}",
      "function gerarPlano(){BIB_GERANDO=true;const al=S.plano&&S.plano.along;try{const p=gerarPlano0();if(p){p.bib=2;if(al){p.along={};for(const d of p.dias)if(al[d.k])p.along[d.k]=al[d.k]}}return p}")

# traduções da seção
def h32(s):
    h = 0x811c9dc5; b = s.encode('utf-16-le')
    for i in range(0, len(b), 2):
        h ^= int.from_bytes(b[i:i+2], 'little'); h = (h * 0x01000193) & 0xffffffff
    d = '0123456789abcdefghijklmnopqrstuvwxyz'; o = ''
    while True:
        h, r = divmod(h, 36); o = d[r] + o
        if h == 0: return o
EN = {
 'Alongamentos':'Stretching','Mobilidade para aquecer e alongamentos para depois do treino':'Mobility to warm up and stretches for after your workout',
 'Aquecimento':'Warm-up','Pós-treino':'Cool-down','Nada ainda':'Nothing yet','Apagar a lista':'Clear the list',
 'Escolha abaixo a mobilidade para antes do treino, ou use a sugestão pronta.':'Pick mobility for before your workout below, or use the ready-made suggestion.',
 'Escolha abaixo os alongamentos para depois do treino, ou use a sugestão pronta.':'Pick stretches for after your workout below, or use the ready-made suggestion.',
 'Monte seu treino primeiro para escolher em quais treinos entram o aquecimento e o pós-treino. Enquanto isso, veja os exercícios abaixo.':'Build your plan first to choose which workouts get a warm-up and cool-down. Meanwhile, browse the exercises below.',
 'Adicionar a qual treino?':'Add to which workout?','Todos os treinos':'All workouts','Escolha o treino':'Choose the workout',
 'O que você adicionar agora entra no aquecimento ou no pós-treino de todos os treinos. Para tirar um exercício, escolha o treino.':'Anything you add now goes into the warm-up or cool-down of every workout. To remove an exercise, pick the workout.',
 'Aquecimento sugerido':'Suggested warm-up','Pós-treino sugerido':'Suggested cool-down',
 'A sugestão escolhe os exercícios pelos músculos que o treino trabalha.':'The suggestion picks exercises based on the muscles the workout trains.',
 'Para aquecer':'For warming up','Para depois do treino':'For after training','Todos':'All',
 'Antes do treino, prefira a mobilidade em movimento: prepara as articulações sem tirar força. Faça de 8 a 10 repetições de cada.':'Before training, favor moving mobility: it prepares your joints without sapping strength. Do 8–10 reps of each.',
 'Depois do treino ou em outro horário, segure cada alongamento de 20 a 40 segundos, sem dor e respirando devagar.':'After training or at another time, hold each stretch for 20–40 seconds, pain-free and breathing slowly.',
 'Todos os exercícios de mobilidade e alongamento do app.':'All mobility and stretching exercises in the app.',
 '20–40 s cada lado':'20–40 s each side','8–10 repetições cada lado':'8–10 reps each side','8–10 repetições':'8–10 reps',
 'Quer alongar antes ou depois?':'Want to stretch before or after?','Adicione aquecimento e pós-treino':'Add a warm-up and cool-down',
 'Quer alongar antes ou depois? Adicione aquecimento e pós-treino.':'Want to stretch before or after? Add a warm-up and cool-down.',
 'Editar':'Edit','Adicionado ao aquecimento':'Added to warm-up','Adicionado ao pós-treino':'Added to cool-down',
 'Adicionado ao aquecimento de todos os treinos':'Added to the warm-up of every workout','Adicionado ao pós-treino de todos os treinos':'Added to the cool-down of every workout',
 'Removido':'Removed','Aquecimento sugerido adicionado':'Suggested warm-up added','Pós-treino sugerido adicionado':'Suggested cool-down added','Lista apagada':'List cleared',
 'Apagar esta lista?':'Clear this list?','Os exercícios saem do aquecimento deste treino.':'The exercises are removed from this workout\'s warm-up.',
 'Os exercícios saem do pós-treino deste treino.':'The exercises are removed from this workout\'s cool-down.','Apagar':'Clear',
 '{n} exercícios · cerca de {n} min':'{n} exercises · about {n} min','{n} exercício · cerca de {n} min':'{n} exercise · about {n} min',
 'Treino {n} · ':'Workout {n} · ',
}
dic = '/* traduções da seção de alongamentos (aquecimento e pós-treino) */\nI18N.add(' + json.dumps({h32(k): v for k, v in EN.items()}, ensure_ascii=False) + ');\n'
open(os.path.join(OUT, 'i18n-along.js'), 'w', encoding='utf8').write(dic)
ver = hashlib.sha1(dic.encode()).hexdigest()[:10]
m = re.search(r'<script src="i18n-ex2\.js\?v=[0-9a-f]+"></script>', html)
troca(m.group(0), m.group(0) + f'<script src="i18n-along.js?v={ver}"></script>')
hd = open(os.path.join(OUT, '_headers'), encoding='utf8').read()
open(os.path.join(OUT, '_headers'), 'w', encoding='utf8').write(hd.rstrip('\n') + '\n/i18n-along.js\n  Cache-Control: public, max-age=31536000, immutable\n')
open(P, 'w', encoding='utf8').write(html)
print('alongamentos ok')
