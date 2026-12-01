"""Aviso de plano acabando + acesso rápido "Meu plano" (MeuPrato e MeuTreino).
Uso: python3 -I plano.py <pasta_do_site> <app: prato|treino>"""
import sys, os, re, hashlib, json

pasta, app = sys.argv[1], sys.argv[2]
arq = os.path.join(pasta, 'index.html')
s = open(arq, encoding='utf-8').read()

def troca(a, b, n=1):
    global s
    c = s.count(a)
    if c != n:
        raise SystemExit(f'esperava {n}x, achei {c}x: {a[:70]}')
    s = s.replace(a, b)

if 'function avisoPlano' in s:
    raise SystemExit('já aplicado')

# 1) botões de acesso rápido: menu lateral (computador) e barra do topo (celular)
troca('<button class="btn ghost sm" data-act="novidades" style="margin-top:8px;padding-left:0">✨ Novidades</button>',
      '<button class="btn ghost sm" data-act="meu-plano" style="margin-top:8px;padding-left:0"><span aria-hidden="true">💳</span> Meu plano</button>'
      '<button class="btn ghost sm" data-act="novidades" style="margin-top:0;padding-left:0">✨ Novidades</button>')
troca('<div class="acts"><span id="langSlot"></span></div>',
      '<div class="acts"><button type="button" class="btn ghost sm plchip" data-act="meu-plano" aria-label="Meu plano e pagamento" title="Meu plano e pagamento"><span aria-hidden="true">💳</span></button><span id="langSlot"></span></div>')

# 2) aviso aparece a cada render
troca('setTimeout(avisoTeste,0);', 'setTimeout(avisoTeste,0);setTimeout(avisoPlano,0);')

# 3) CSS
css = ('.avplano.erro{border-color:var(--bad)}.avplano .avx{display:flex;gap:6px}'
       '.plchip{font-size:17px;padding:4px 8px;line-height:1}'
       '#dlgBody .card{margin:12px 0}\n')
troca('.avteste{', css + '.avteste{')

# 4) JS
js = r'''
/* ===== aviso de plano acabando + janela "Meu plano e pagamento" ===== */
function assRecente(){return (S.minhas||[]).filter(x=>!testeProprio(x)||(S.vendas&&S.vendas.teste)||S.demo).filter(x=>(x.apps&&x.apps.length?x.apps:['prato','treino']).includes(APP_ID)).sort((x,y)=>(x.criado||x.inicio||'')<(y.criado||y.inicio||'')?1:-1)[0]}
function diasAte(v){return v?Math.round((dt(String(v).slice(0,10))-dt(hoje()))/864e5):null}
function avisoPlanoInfo(){if(S.demo)return null;const a=assRecente();if(!a)return null;const st=stAss(a),d=diasAte(a.vencimento),mp=a.gateway==='mercadopago';
  if(st==='recusado')return{k:'rec'+a.id,cls:'erro',t:'Pagamento não aprovado.',s:'Confira o cartão no Mercado Pago ou assine com outro cartão para não perder o acesso.'};
  if(st==='pendente'&&mp)return{k:'pen'+a.id,t:'Pagamento em análise.',s:'O acesso é liberado assim que o Mercado Pago confirmar.'};
  if(st==='pausada')return{k:'pau'+a.id,cls:'erro',t:a.vencimento&&d>=0?'Assinatura pausada no Mercado Pago. Acesso até':'Assinatura pausada no Mercado Pago.',dt:d>=0?a.vencimento:null,s:'Não haverá cobranças até ser retomada lá.'};
  if(st==='cancelada_acesso'&&d!=null&&d<=7)return{k:'can'+a.id+a.vencimento,cls:d<=2?'erro':'',t:'Seu plano foi cancelado e termina em',dt:a.vencimento,s:'Depois disso, o app fica bloqueado até você assinar de novo.'};
  if(st==='ativa'&&!mp&&d!=null&&d<=5)return{k:'ven'+a.id+a.vencimento,cls:d<=1?'erro':'',t:'Seu plano vence em',dt:a.vencimento,s:a.simulada?'Assinatura de teste: não renova sozinha.':'Renove para continuar usando.'};
  if(st==='ativa'&&mp&&a.proximaCobranca){const c=diasAte(a.proximaCobranca);if(c!=null&&c>=0&&c<=3)return{k:'cob'+a.id+a.proximaCobranca,so:'inicio',t:'Próxima cobrança automática em',dt:a.proximaCobranca,s:'Renovação automática pelo Mercado Pago.'}}
  if(st==='expirada'&&d!=null&&d>=-30&&!assAtiva(APP_ID))return{k:'exp'+a.id,cls:'erro',t:'Seu plano venceu em',dt:a.vencimento,s:'Assine de novo para continuar.'};
  return null}
function avisoPlano(){if(['perfil','admin'].includes(S.view))return;const el=$('v-'+S.view);if(!el)return;const old=el.querySelector('.avplano');if(old)old.remove();const i=avisoPlanoInfo();if(!i||(i.so&&i.so!==S.view))return;
  let dis='';try{dis=localStorage.getItem('avpl')||''}catch(_){}if(dis===i.k+'|'+hoje())return;
  el.insertAdjacentHTML('afterbegin',`<div class="avteste avplano ${i.cls||''}" role="status"><span>💳 <b>${i.t}</b>${i.dt?` <b>${br(i.dt)}</b>.`:''}${i.s?` <span>${i.s}</span>`:''}</span><span class="avx"><button class="btn sm" data-act="meu-plano">Meu plano</button><button class="btn ghost sm" data-act="avpl-x" data-k="${esc(i.k)}" aria-label="Dispensar aviso por hoje" title="Dispensar aviso por hoje">✕</button></span></div>`)}
async function dlgMeuPlano(){abrir('<h3 id="dlgTit">Meu plano e pagamento</h3><p class="note">Carregando planos…</p>');let L=[];try{L=(await carregarPlanos()).filter(p=>!p.apps||!p.apps.length||p.apps.includes(APP_ID))}catch(_){}
  const a=assRecente(),card=meuPlanoHtml()||`<div class="card"><div class="chead"><h3>Seu plano</h3></div><p>${S.admin?'Você é administrador: acesso liberado.':temAcesso(APP_ID)?'Acesso liberado.':'Sem plano ativo.'}</p></div>`;
  const forma=!a?'':a.gateway==='mercadopago'?'Cartão pelo Mercado Pago, com renovação automática. Para trocar o cartão, use sua conta do Mercado Pago ou cancele e assine de novo com o cartão novo.':a.simulada?'Assinatura de teste: nada é cobrado.':'';
  abrir(`<h3 id="dlgTit">Meu plano e pagamento</h3>${card.replace(/<button class="btn sec sm" data-act="ver-planos">[^<]*<\/button>/,'')}${forma?`<div class="card"><div class="chead"><h3>Forma de pagamento</h3></div><p class="note">${forma}</p></div>`:''}<div class="card"><div class="chead"><h3>Planos</h3></div>${planosHtml(L,APP_ID)}</div><div class="dlgbtns"><button class="btn sec" data-act="dlg-no">Fechar</button></div>`)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="meu-plano"],[data-act="avpl-x"]');if(!b)return;e.preventDefault();e.stopPropagation();
  if(b.dataset.act==='meu-plano'){dlgMeuPlano();return}try{localStorage.setItem('avpl',b.dataset.k+'|'+hoje())}catch(_){}const x=b.closest('.avplano');if(x)x.remove()},true);
'''
m = re.search(r'\nfunction avisoTeste\(\)', s)
s = s[:m.start()] + js + s[m.start():]

# 5) traduções (arquivo próprio, igual aos outros dicionários)
def h32(t):
    h = 0x811c9dc5; b = t.encode('utf-16-le')
    for i in range(0, len(b), 2):
        h ^= int.from_bytes(b[i:i+2], 'little'); h = (h * 0x01000193) & 0xffffffff
    d = '0123456789abcdefghijklmnopqrstuvwxyz'; o = ''
    while True:
        h, r = divmod(h, 36); o = d[r] + o
        if h == 0: return o
EN = {
 'Meu plano':'My plan','Meu plano e pagamento':'My plan and payment','Forma de pagamento':'Payment method','Planos':'Plans',
 'Carregando planos…':'Loading plans…','Dispensar aviso por hoje':'Dismiss for today','Fechar':'Close',
 'Pagamento não aprovado.':'Payment not approved.',
 'Confira o cartão no Mercado Pago ou assine com outro cartão para não perder o acesso.':'Check your card in Mercado Pago or subscribe with another card so you don\'t lose access.',
 'Pagamento em análise.':'Payment under review.',
 'O acesso é liberado assim que o Mercado Pago confirmar.':'Access unlocks as soon as Mercado Pago confirms.',
 'Assinatura pausada no Mercado Pago. Acesso até':'Subscription paused in Mercado Pago. Access until',
 'Assinatura pausada no Mercado Pago.':'Subscription paused in Mercado Pago.',
 'Não haverá cobranças até ser retomada lá.':'No charges until it is resumed there.',
 'Seu plano foi cancelado e termina em':'Your plan was cancelled and ends on',
 'Depois disso, o app fica bloqueado até você assinar de novo.':'After that, the app stays locked until you subscribe again.',
 'Seu plano vence em':'Your plan expires on',
 'Assinatura de teste: não renova sozinha.':'Test subscription: it does not renew on its own.',
 'Renove para continuar usando.':'Renew to keep using the app.',
 'Próxima cobrança automática em':'Next automatic charge on',
 'Renovação automática pelo Mercado Pago.':'Automatic renewal through Mercado Pago.',
 'Seu plano venceu em':'Your plan expired on',
 'Assine de novo para continuar.':'Subscribe again to continue.',
 'Você é administrador: acesso liberado.':'You are an administrator: access unlocked.',
 'Acesso liberado.':'Access unlocked.','Sem plano ativo.':'No active plan.',
 'Cartão pelo Mercado Pago, com renovação automática. Para trocar o cartão, use sua conta do Mercado Pago ou cancele e assine de novo com o cartão novo.':
   'Card through Mercado Pago, with automatic renewal. To change cards, use your Mercado Pago account or cancel and subscribe again with the new card.',
 'Assinatura de teste: nada é cobrado.':'Test subscription: nothing is charged.',
}
norm = lambda t: re.sub(r'\s+', ' ', t).strip()
dic = {h32(norm(k)): v for k, v in EN.items()}
conteudo = '/* traduções do aviso de plano e da janela "Meu plano" */\nI18N.add(' + json.dumps(dic, ensure_ascii=False) + ');\n'
open(os.path.join(pasta, 'i18n-plano.js'), 'w', encoding='utf-8').write(conteudo)
v = hashlib.md5(conteudo.encode()).hexdigest()[:10]
m = re.search(r'<script src="i18n-dic\.js\?v=[0-9a-f]+"></script>', s)
s = s[:m.end()] + f'<script src="i18n-plano.js?v={v}"></script>' + s[m.end():]
open(arq, 'w', encoding='utf-8').write(s)

# cabeçalho de cache igual ao do dicionário principal
hp = os.path.join(pasta, '_headers'); hd = open(hp, encoding='utf-8').read()
bloco = re.search(r'/i18n-dic\.js\n((?:[ \t]+.*\n)+)', hd)
if bloco and '/i18n-plano.js' not in hd:
    hd = hd.rstrip('\n') + '\n/i18n-plano.js\n' + bloco.group(1)
    open(hp, 'w', encoding='utf-8').write(hd)
# nova versão do cache offline
sp = os.path.join(pasta, 'sw.js'); sw = open(sp, encoding='utf-8').read()
sw = re.sub(r"const C='([a-z]+)-v[^']*'", lambda m: f"const C='{m.group(1)}-v2026-12p'", sw, count=1)
open(sp, 'w', encoding='utf-8').write(sw)
print('ok', app)
