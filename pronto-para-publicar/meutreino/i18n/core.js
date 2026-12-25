/* <i18n> */
/* ---------- Idiomas (MeuPrato + MeuTreino) ----------
   Mesma estrutura nos dois apps. O texto-fonte do código fica em português e funciona como identificador da mensagem
   (modelo gettext): cada idioma é um dicionário "texto em português → tradução", guardado de forma compacta (chave =
   hash do texto normalizado). Adicionar um idioma = acrescentar um dicionário; o código dos apps não muda.
   - Tradução aplicada à interface já desenhada (textos, placeholder, title, aria-label, alt) e a alertas/confirmações,
     com observador de mudanças: telas novas, diálogos e mensagens dinâmicas são traduzidos antes de aparecer.
   - Números, datas e nomes (exercícios, alimentos, grupos musculares) viram marcadores na busca: "Faz 9 dias" e
     "Faz 12 dias" usam a mesma tradução; os valores são reaplicados já no formato do idioma (84,2 → 84.2; 27/11/26 → 27 Nov 2026).
   - Os dados guardados não mudam (pesos, refeições, treinos): só a apresentação. As unidades (kg, cm) continuam as do app.
   - Fallback: sem tradução, aparece o texto original; em modo de coleta, o texto ausente é registrado.
   - Preferência: local para visitantes; na conta (users/{uid}.idioma) para quem entra, compartilhada pelos dois apps;
     os links entre os apps levam o idioma junto (?lang=). Padrão para novos usuários e visitantes: o idioma do aparelho (português ou, nos demais, inglês). */
(function(){
const I={lang:'en',D:Object.create(null),E:Object.create(null),P:[],onChange:[],coletar:false,falta:new Set(),nomes:{en:'English','pt-BR':'Português (Brasil)'},curto:{en:'EN','pt-BR':'PT'}};
window.I18N=I;
const norm=l=>/^pt/i.test(l||'')?'pt-BR':'en';
(function inicial(){let q=null;try{const u=new URL(location.href);q=u.searchParams.get('lang')||((location.hash.match(/[?&]lang=([a-zA-Z-]+)/)||[])[1])}catch(_){}
  try{if(q){localStorage.setItem('idioma',norm(q))}I.lang=norm(localStorage.getItem('idioma')||navigator.language||'en');I.escolhido=!!localStorage.getItem('idioma')}catch(_){I.lang='en'}
  if(q){try{const u=new URL(location.href);u.searchParams.delete('lang');history.replaceState(null,'',u.pathname+u.search+location.hash.replace(/[?&]lang=[a-zA-Z-]+/,''))}catch(_){}}})();
document.documentElement.lang=I.lang;
/* hash FNV-1a 32 bits (chave compacta do dicionário) */
const h32=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}return (h>>>0).toString(36)};
I.h=h32;
I.add=d=>{for(const k in d)I.D[k]=d[k];I._cache=new Map();I._bc=null};
I.ent=d=>{for(const k in d)I.E[k]=d[k];I._re=null;I._cache=new Map();I._bc=null};
I.pat=a=>{I.P.push(...a);I._cache=new Map();I._bc=null};
const MES=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DATA=/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g,NUM=/\d+(?:[.,]\d+)*/g;
const fmtData=(d,m,y)=>{const mi=+m-1;if(mi<0||mi>11||+d>31)return null;return `${+d} ${MES[mi]}${y?' '+(y.length===2?'20'+y:y):''}`};
const fmtNum=s=>{if(s.includes(',')){return s.replace(/\./g,'\u0001').replace(/,/g,'.').replace(/\u0001/g,',')}if(/^\d{1,3}(\.\d{3})+$/.test(s))return s.replace(/\./g,',');return s};
function entRe(){if(I._re!==null&&I._re!==undefined)return I._re;const ks=Object.keys(I.E).filter(k=>k.length>2).sort((a,b)=>b.length-a.length);
  I.EL=Object.create(null);for(const k of ks)I.EL[k.toLowerCase()]=I.E[k];
  I._re=ks.length?new RegExp('(^|[^A-Za-zÀ-ÿ])('+ks.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?=$|[^A-Za-zÀ-ÿ])','gi'):false;return I._re}
/* nome traduzido; nome em minúscula no texto ("trocar pão francês") vira minúscula na tradução */
const nomeEn=n=>{let v=I.E[n];if(v===undefined)v=I.EL[n.toLowerCase()];if(v===undefined)return n;if(n[0]===n[0].toLowerCase()&&n[0]!==n[0].toUpperCase()&&/^[A-Z][a-z]/.test(v))v=v[0].toLowerCase()+v.slice(1);return v};
const numTxt=t=>t.replace(DATA,(m,d,mo,y)=>fmtData(d,mo,y)||m).replace(NUM,fmtNum);
const look0=k=>{const v=I.D[h32(k)];return v===undefined?(I.E[k]):v};
/* textos com libras usam a tradução da versão em kg */
const look=k=>{const v=look0(k);if(v!==undefined||!/\blb\b/.test(k))return v;const w=look0(k.replace(/\blb\b/g,'kg'));return typeof w==='string'?w.replace(/\bkg\b/g,'lb'):w};
function encher(t,vals){const cont={};return t.replace(/\{([dne])(\d?)\}/g,(m,tp,ix)=>{const L=vals[tp]||[];if(ix)return L[+ix-1]??m;cont[tp]=(cont[tp]||0);return L[cont[tp]++]??m})}
/* traduz um texto (sem mexer nos espaços das pontas) */
function tr(s){if(I.lang!=='en'||!s)return s;const core=s.replace(/\s+/g,' ').trim();if(!core)return s;if(!/[A-Za-zÀ-ÿ]/.test(core)){if(!/\d[.,/]\d/.test(core))return s;const lead=s.match(/^\s*/)[0],trail=s.match(/\s*$/)[0];return lead+core.replace(DATA,(m,d,mo,y)=>fmtData(d,mo,y)||m).replace(NUM,fmtNum)+trail}
  if(!I._cache)I._cache=new Map();let r=I._cache.get(core);
  if(r===undefined){r=busca(core);I._cache.set(core,r)}
  if(r===null)return s;if(r!==core)lembra(r,core);const lead=s.match(/^\s*/)[0],trail=s.match(/\s*$/)[0];return lead+r+trail}
function busca(core,nv){nv=nv||0;if(!I._bc)I._bc=new Map();const ck=nv+'\u0001'+core;if(I._bc.has(ck))return I._bc.get(ck);const r=busca0(core,nv);if(r!=null&&r!==core)lembra(r,core);if(I._bc.size>20000)I._bc.clear();I._bc.set(ck,r);return r}
function busca0(core,nv){let v=look(core);if(v!==undefined)return v;
  const vals={d:[],n:[],e:[]};let k=core.replace(DATA,(m,d,mo,y)=>{const f=fmtData(d,mo,y);if(!f)return m;vals.d.push(f);return '{d}'});
  k=k.replace(NUM,m=>{vals.n.push(fmtNum(m));return '{n}'});
  if(k!==core){v=look(k);if(v!==undefined)return encher(v,vals);
    if(vals.d.length){const seq=[];k.replace(/\{([dn])\}/g,(m,t)=>{seq.push(t);return m});const ix={d:0,n:0},todos=seq.map(t=>vals[t][ix[t]++]);
      const kd=k.replace(/\{d\}/g,'{n}');v=look(kd);if(v!==undefined)return encher(v,{n:todos,d:[],e:[]})}}
  let kc=k;const re=entRe();if(re){const ve={d:vals.d,n:vals.n,e:[]};const k2=k.replace(re,(m,pre,nome)=>{ve.e.push(nomeEn(nome));return pre+'{e}'});
    if(k2!==k){kc=k2;v=look(k2);if(v!==undefined)return encher(v,ve);
      /* só nomes (com separadores ou "ou"/"e" entre eles): "Peito · Halteres + Banco", "Máquinas e polias ou Elásticos" */
      if(/^(\{[en]\}|[\s,·+/–():-]| ou | e )+$/.test(k2)&&k2.includes('{e}'))return encher(k2.replace(/ ou /g,' or ').replace(/ e /g,' and '),ve)}}
  if(/^(\{[nd]\}|[\s,.:/×x%°+−–-]|kg|cm|g|ml|L|kcal|min|s|km|bpm|h|rpm|m)+$/.test(k)&&k!==core)return encher(k,vals);
  for(const [rx,f] of I.P){const m=core.match(rx);if(m){const o=typeof f==='function'?f(m,tr,parte):f;if(o!=null)return o}}
  /* maiúscula/minúscula na primeira letra e pontuação final: "evite: abrir os cotovelos" usa a tradução de "Abrir os cotovelos" */
  if(nv<4){const f=core[0],up=f.toUpperCase(),lo=f.toLowerCase();
    if(f!==up&&f===lo){const r=busca(up+core.slice(1),3.5);if(r!=null)return r[0].toLowerCase()+r.slice(1)}
    if(!/[.:;!?…]$/.test(core)){const r=look(core+':')??look(core+'.');if(r!==undefined)return r.replace(/[:.]$/,'')}
    const pm=core.match(/^(.*?)([.:;!?…]+)$/);if(pm&&pm[1]){const r=busca(pm[1],Math.max(nv,3.5));if(r!=null)return r+pm[2]}}
  /* símbolo ou emoji nas pontas: "🚶 Caminhada", "· pós-treino", "Abrir ↗" */
  if(nv<3){const sm=core.match(/^([^\p{L}\p{N}({"“'¿¡]+?)\s*(\p{L}.*)$/u)||core.match(/^(.*?\p{L}.*?)\s*([^\p{L}\p{N}).!?…"”'%°]+)$/u);
    if(sm){const a=sm[1],b=sm[2];if(/\p{L}/u.test(a)&&!/\p{L}/u.test(b)){const r=busca(a,nv+1);if(r!=null)return r+core.slice(a.length)}else if(!/\p{L}/u.test(a)){const r=busca(b,nv+1);if(r!=null)return core.slice(0,core.length-b.length)+r}}}
  /* texto composto (frases unidas, listas, rótulo: valor): traduz cada parte */
  if(nv<3){for(const sep of [/(?<=[.!?])\s+(?=\S)/,/\s·\s/,/\s—\s/,/;\s+/,/:\s+/,/,\s+/]){const ps=core.split(sep);if(ps.length<2)continue;
      const seps=core.match(new RegExp(sep.source,'g'))||[];
      /* junta o maior trecho seguido que tenha tradução (uma chave pode ter várias frases) */
      const junta=(a,b)=>{let o=ps[a];for(let x=a+1;x<=b;x++)o+=seps[x-1]+ps[x];return o};
      let out='',a=0,ok=true;
      while(a<ps.length){let r=null,b=ps.length-1;for(;b>=a;b--){if(a===0&&b===ps.length-1)continue;r=parte(junta(a,b),nv+1);if(r!=null)break}
        if(r==null){ok=false;break}out+=(a?seps[a-1]:'')+r;a=b+1}
      if(ok)return out}}
  if(I.coletar&&!nv&&!(I.R&&I.R.has(core)))I.falta.add(kc);return null}
/* parte de um texto composto: sem letras passa direto; senão precisa de tradução */
function parte(p,nv){const c=p.trim();if(!c)return p;if(!/[A-Za-zÀ-ÿ]/.test(c))return numTxt(p);const r=busca(c,nv||1);if(r==null)return null;const lead=p.match(/^\s*/)[0],trail=p.match(/\s*$/)[0];return lead+r+trail}
I.parte=parte;
/* reverso inglês → português (para nós copiados de textos já traduzidos), também sem emoji/símbolos nas pontas */
function lembra(en,pt){if(!I.R)I.R=new Map();I.R.set(en,pt);const lim=x=>x.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.!?)]+$/gu,'').trim();const a=lim(en),b=lim(pt);if(a&&b&&a!==en)I.R.set(a,b)}
I.t=s=>tr(String(s));
/* ---------- interface ---------- */
const ATTR=['placeholder','title','aria-label','alt'],FORA='script,style,textarea,[contenteditable],[data-i18n-off],code,pre';
const FORA_A='script,style,[data-i18n-off],code,pre';
const OT=new WeakMap(),OA=new WeakMap();
/* com o app em português ainda não se conhece a tradução: não memoriza (memorizar "inglês = português" impedia a troca para inglês) */
const semTrad=(v,pt,en)=>I.lang!=='en'&&en===v&&pt===v;
function noTexto(n){const p=n.parentElement;if(!p||p.closest(FORA))return;const v=n.data,o=OT.get(n);
  if(o&&(v===o.en||v===o.pt)){const w=I.lang==='en'?o.en:o.pt;if(v!==w)n.data=w;return}
  const en=tr(v);let pt=v;if(en===v&&I.R){const c=v.replace(/\s+/g,' ').trim(),b=I.R.get(c);if(b)pt=v.replace(v.trim(),b)}if(semTrad(v,pt,en)){OT.delete(n);return}OT.set(n,{pt,en});if(I.lang==='en'&&en!==v)n.data=en;else if(I.lang!=='en'&&pt!==v)n.data=pt}
function noAttr(el){if(el.closest(FORA_A))return;let m=OA.get(el);for(const a of ATTR){const v=el.getAttribute(a);if(v==null)continue;const o=m&&m[a];
    if(o&&(v===o.en||v===o.pt)){const w=I.lang==='en'?o.en:o.pt;if(v!==w)el.setAttribute(a,w);continue}
    const en=tr(v);let pt=v;if(en===v&&I.R){const b=I.R.get(v.trim());if(b)pt=b}if(semTrad(v,pt,en)){if(m)delete m[a];continue}if(!m){m={};OA.set(el,m)}m[a]={pt,en};if(I.lang==='en'&&en!==v)el.setAttribute(a,en);else if(I.lang!=='en'&&pt!==v)el.setAttribute(a,pt)}
  if(el.tagName==='INPUT'&&/^(button|submit)$/i.test(el.type)&&el.value){const v=el.value,o=m&&m.value;if(o&&(v===o.en||v===o.pt)){const w=I.lang==='en'?o.en:o.pt;if(v!==w)el.value=w}else if(I.lang!=='en'){if(m)delete m.value}else{const en=tr(v);if(!m){m={};OA.set(el,m)}m.value={pt:v,en};if(I.lang==='en')el.value=en}}}
function varre(root){if(!root)return;if(root.nodeType===3){noTexto(root);return}if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
  if(root.nodeType===1){if(root.matches(FORA)){if(!root.matches(FORA_A))noAttr(root);return}noAttr(root)}
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode:n=>{if(n.nodeType===1&&n.matches(FORA)){if(!n.matches(FORA_A))noAttr(n);return NodeFilter.FILTER_REJECT}return NodeFilter.FILTER_ACCEPT}});
  let n;while((n=w.nextNode())){if(n.nodeType===3)noTexto(n);else noAttr(n)}}
I.varre=varre;
/* HTML montado como texto (janela de impressão, document.write): traduz antes de escrever */
I.html=str=>{if(I.lang!=='en'||!str)return str;try{const full=/<html[\s>]/i.test(str);
  if(full){const d=new DOMParser().parseFromString(str,'text/html');varre(d.documentElement);return '<!DOCTYPE html>'+d.documentElement.outerHTML}
  const t=document.createElement('template');t.innerHTML=str;varre(t.content);return t.innerHTML}catch(_){return str}};
const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==='childList')m.addedNodes.forEach(varre);else if(m.type==='characterData')noTexto(m.target);else if(m.type==='attributes')noAttr(m.target)}});
function liga(){mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR});varre(document.documentElement)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',liga);else liga();
/* alertas nativos */
for(const f of ['alert','confirm','prompt']){const o=window[f]&&window[f].bind(window);if(o)window[f]=(msg,...r)=>o(tr(String(msg??'')),...r)}
/* troca de idioma: sem recarregar, mantendo a tela atual */
/* dicionários sob demanda (dez/2026): o português é o texto-fonte e não precisa de dicionário, então só quem usa o app em
   inglês baixa as traduções. Na abertura da página elas entram como scripts "defer" (não travam a primeira pintura e
   rodam antes do app); se o idioma mudar depois (botão de idioma ou preferência da conta), são baixadas antes da troca. */
I.dics=[];I.dicOk=false;
I.dic=L=>{I.dics=L.slice();if(I.lang==='pt-BR')return;
  if(document.readyState==='loading'){for(const s of L)document.write('<script defer src="'+s+'"><\/script>');I.dicOk=true}else I.carregar()};
I.carregar=()=>{if(I.dicOk||!I.dics.length)return Promise.resolve(true);if(I._dicP)return I._dicP;
  const um=s=>new Promise(r=>{const e=document.createElement('script');e.src=s;e.async=false;e.onload=()=>r(true);e.onerror=()=>{e.remove();r(false)};document.head.appendChild(e)});
  I._dicP=Promise.all(I.dics.map(um)).then(ok=>{I._dicP=null;if(ok.every(Boolean))I.dicOk=true;I._cache=new Map();I._bc=null;I._re=null;return I.dicOk});return I._dicP};
const trocar=(l,origem)=>{l=norm(l);const mudou=l!==I.lang;I.lang=l;I.escolhido=true;try{localStorage.setItem('idioma',l)}catch(_){}document.documentElement.lang=l;
  varre(document.documentElement);if(mudou)for(const f of I.onChange)try{f(l,origem)}catch(_){}
  if(origem!=='conta'&&I.salvarConta)try{I.salvarConta(l)}catch(_){}};
I.set=(l,origem)=>{if(norm(l)!=='pt-BR'&&!I.dicOk&&I.dics.length){I.carregar().then(()=>trocar(l,origem));return}trocar(l,origem)};
/* conta: a preferência da conta vale para os dois apps; contas que já existiam antes do inglês ficam em português */
I.daConta=(idConta,contaAntiga,salvar)=>{I.salvarConta=salvar;if(idConta){if(norm(idConta)!==I.lang)I.set(idConta,'conta');return}
  const l=I.escolhido?I.lang:(contaAntiga?'pt-BR':I.lang);if(l!==I.lang)I.set(l,'conta');try{salvar&&salvar(l)}catch(_){}};
/* links entre os apps levam o idioma */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');if(!/meuprato-app\.netlify\.app|meutreino-br\.netlify\.app|meuprato-app\.web\.app|meutreino-br\.web\.app/.test(h))return;
  try{const u=new URL(h);if(/\/\.netlify\//.test(u.pathname))return;u.searchParams.set('lang',I.lang==='en'?'en':'pt');a.href=u.toString()}catch(_){}},true);
/* seletor */
I.botao=()=>`<button type="button" class="langbtn" data-i18n-off data-lang-menu aria-haspopup="true" aria-label="${I.lang==='en'?'Language':'Idioma'}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg><span>${I.curto[I.lang]}</span></button>`;
I.opcoes=()=>`<div class="langopts" role="radiogroup" aria-label="Language / Idioma" data-i18n-off>${Object.keys(I.nomes).map(l=>`<button type="button" role="radio" aria-checked="${l===I.lang}" data-lang="${l}">${I.nomes[l]}</button>`).join('')}</div>`;
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lang]');if(b){e.preventDefault();I.set(b.dataset.lang);document.querySelectorAll('.langpop').forEach(x=>x.remove());return}
  const m=e.target.closest&&e.target.closest('[data-lang-menu]');document.querySelectorAll('.langpop').forEach(x=>x.remove());
  if(m){e.preventDefault();const r=m.getBoundingClientRect(),p=document.createElement('div');p.className='langpop';p.setAttribute('data-i18n-off','');p.innerHTML=I.opcoes();
    /* dentro de uma janela modal (Configurações), o menu precisa nascer nela: fora, fica atrás e não recebe toque */
    const jan=m.closest('dialog[open]');(jan||document.body).appendChild(p);const w=p.offsetWidth,x=Math.max(8,Math.min(window.innerWidth-w-8,r.right-w));
    if(jan){const j=jan.getBoundingClientRect(),h=p.offsetHeight,y=r.bottom+6+h>Math.min(j.bottom,window.innerHeight)?r.top-6-h:r.bottom+6;p.style.top=(y-j.top-jan.clientTop+jan.scrollTop)+'px';p.style.left=(x-j.left-jan.clientLeft+jan.scrollLeft)+'px'}
    else{p.style.top=(r.bottom+6+window.scrollY)+'px';p.style.left=x+'px'}
    p.querySelector('[aria-checked="true"]')?.focus()}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.langpop').forEach(x=>x.remove())});
/* coleta de textos sem tradução (testes) */
if(/[?&]i18ncoleta=1/.test(location.search)||(()=>{try{return localStorage.getItem('i18n_coleta')==='1'}catch(_){return false}})()){I.coletar=true;
  setInterval(()=>{if(!I.falta.size)return;const a=[...I.falta];I.falta.clear();try{fetch('http://localhost:8765/i18n',{method:'POST',body:JSON.stringify({app:document.title,k:a}),mode:'no-cors'})}catch(_){}},1500)}
})();

/* </i18n> */
