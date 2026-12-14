/**
 * Oráculo de equivalência do MeuTreino: carrega o MeuTreino ORIGINAL (docs/treino/index.html) num JSDOM,
 * com o Firebase trocado por stubs, e devolve a janela para chamar as funções originais.
 * Os testes comparam a versão React/TypeScript com o resultado do original.
 */
import { JSDOM } from 'jsdom';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

// caminho a partir deste arquivo (sem new URL: no ambiente jsdom o URL global é outro e o fileURLToPath recusa)
const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/treino') + '/';
const ORIGINAL = base + (existsSync(base + 'index-antigo.html') ? 'index-antigo.html' : 'index.html'); // depois da troca no GitHub Pages o original ficou em index-antigo.html
const PUB = base;

const STUB = `
const initializeApp=()=>({});
const getAuth=()=>({}),onAuthStateChanged=(a,cb)=>{setTimeout(()=>cb(null),0);return()=>{}},signInWithEmailAndPassword=async()=>{},createUserWithEmailAndPassword=async()=>{},sendPasswordResetEmail=async()=>{},signOut=async()=>{},updateProfile=async()=>{},reauthenticateWithCredential=async()=>{},deleteUser=async()=>{};const EmailAuthProvider={credential:()=>({})};
const getFirestore=()=>({}),initializeFirestore=()=>({}),persistentLocalCache=()=>({}),persistentMultipleTabManager=()=>({}),fDoc=()=>({}),fGetDoc=async()=>({exists:()=>false,data:()=>({})}),fSetDoc=async()=>{},fAddDoc=async()=>({id:'x'}),fDelDoc=async()=>{},fCol=()=>({}),fSnap=()=>()=>{},fQuery=()=>({}),fWhere=()=>({}),fGetDocs=async()=>({docs:[]}),increment=()=>0;
`;

/** Nomes declarados numa linha `const a=1,b=2` (vírgulas fora de parênteses, colchetes, chaves e textos). */
function nomesDaDeclaracao(code, ini) {
  const nomes = [];
  let prof = 0, q = null;
  for (let i = ini; i < code.length; i++) {
    const c = code[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    if (c === '/' && code[i + 1] === '*') { i = code.indexOf('*/', i + 2) + 1; continue; }
    if ('([{'.includes(c)) prof++;
    else if (')]}'.includes(c)) prof--;
    else if (prof === 0 && c === ';') {
      // outra declaração na mesma linha: `const a=1;const b=2`
      const m = /^[ \t]*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/.exec(code.slice(i + 1));
      if (!m) break;
      nomes.push(m[1]);
      i += m[0].length;
    }
    else if (prof === 0 && c === '\n' && !/[,=(\[{+\-*?:&|]\s*$/.test(code.slice(Math.max(0, i - 40), i)) && !/^\s*[.,?:&|+\-*]/.test(code.slice(i + 1, i + 40))) break;
    else if (prof === 0 && c === ',') { const m = /^\s*([A-Za-z_$][\w$]*)\s*=(?!=)/.exec(code.slice(i + 1)); if (m) nomes.push(m[1]); }
  }
  return nomes;
}

/** Expõe TODOS os nomes de primeiro nível do módulo original (function, const, let), cada um por um getter. */
function expoe(code) {
  const nomes = new Set(code.matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm).map((m) => m[1]));
  for (const m of code.matchAll(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/gm)) {
    nomes.add(m[1]);
    for (const n of nomesDaDeclaracao(code, m.index + m[0].length)) nomes.add(n);
  }
  // declarados depois de outra instrução na mesma linha (ex.: "for(...)...;const ANIM_ALIAS=")
  for (const n of ['ANIM_ALIAS']) nomes.add(n);
  return ';window.__O={};' + [...nomes].map((n) => `try{Object.defineProperty(window.__O,${JSON.stringify(n)},{get(){return ${n}},set(v){${n}=v},enumerable:true})}catch(e){}`).join('');
}

export function carregarOriginal({ lang = 'pt-BR' } = {}) {
  let html = readFileSync(ORIGINAL, 'utf8');
  // módulo → script clássico: tira os imports do Firebase e coloca stubs
  html = html.replace(/<script type="module">([\s\S]*?)<\/script>/, (_, code) => {
    code = code.replace(/^import [^\n]*\n/gm, '');
    return '<script>' + STUB + code + expoe(code) + '</script>';
  });
  // scripts externos (dicionários de idioma) inline, porque o JSDOM não busca arquivos
  html = html.replace(/<script src="([^"?]+)(\?[^"]*)?"><\/script>/g, (_, f) => '<script>' + readFileSync(PUB + f, 'utf8') + '</script>');
  html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, '');
  const dom = new JSDOM(html, {
    url: 'https://meutreino.test/?lang=' + lang,
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(w) {
      w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
      w.HTMLDialogElement.prototype.close = function () { this.open = false; };
      w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.scrollTo = () => {};
      w.fetch = async () => ({ ok: false, json: async () => ({}) });
      w.IntersectionObserver = class { observe() {} disconnect() {} };
      w.ResizeObserver = class { observe() {} disconnect() {} };
    },
  });
  return dom.window;
}
