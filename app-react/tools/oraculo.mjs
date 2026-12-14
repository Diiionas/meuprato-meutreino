/**
 * Oráculo de equivalência: carrega o MeuPrato ORIGINAL (docs/prato/index.html) num JSDOM,
 * com o Firebase trocado por stubs, e devolve a janela para chamar as funções originais.
 * Os testes comparam a versão React/TypeScript com o resultado do original.
 */
import { JSDOM } from 'jsdom';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

// caminho a partir deste arquivo (sem new URL: no ambiente jsdom o URL global é outro e o fileURLToPath recusa)
const base = resolve(dirname(fileURLToPath(import.meta.url)), '../../docs/prato') + '/';
const ORIGINAL = base + (existsSync(base + 'index-antigo.html') ? 'index-antigo.html' : 'index.html'); // depois da troca no GitHub Pages o original ficou em index-antigo.html
const PUB = base;

const STUB = `
const initializeApp=()=>({});
const getAuth=()=>({}),onAuthStateChanged=(a,cb)=>{setTimeout(()=>cb(null),0);return()=>{}},signInWithEmailAndPassword=async()=>{},createUserWithEmailAndPassword=async()=>{},sendPasswordResetEmail=async()=>{},signOut=async()=>{},updateProfile=async()=>{},reauthenticateWithCredential=async()=>{},deleteUser=async()=>{};const EmailAuthProvider={credential:()=>({})};
const getFirestore=()=>({}),initializeFirestore=()=>({}),persistentLocalCache=()=>({}),persistentMultipleTabManager=()=>({}),fDoc=()=>({}),fGetDoc=async()=>({exists:()=>false,data:()=>({})}),fSetDoc=async()=>{},fAddDoc=async()=>({id:'x'}),fDelDoc=async()=>{},fCol=()=>({}),fSnap=()=>()=>{},fQuery=()=>({}),fWhere=()=>({}),fGetDocs=async()=>({docs:[]}),increment=()=>0;
`;

/** Expõe nomes do escopo do módulo original. */
const EXPOE = `
;window.__O={S,F,QS,PERFIS,metas,perf,situacaoPeso,bloqueioPlano,gerarPlano,tot,nf,n0,num,hm,fmtH,r10,vazio,br,iso,dt,sugestoes,substituto,equivalentes,acharAlimentos,migrarPlano,tagsTreino,conselho,tendencia,adesao,bloqueado,alergToggle,fatorAuto,zImc,eerAdo,mk,rot,porcaoOk,arred,aguaBase,aguaMeta,minTreino,inicioMacro,semanasMacro,ciclos,marcadores,fracDia,seqDias,rdScore,rdAnalise,rdBase,cargaApp,treinouApp,revisoes,gastoReal,riscoREDs,painelDados,rdMedias7,rdHist,exercicioDia,cargaSemanal,blocosPerfil,clsAdo,ajPrevHtml,indic,classInd,assimAv,itensLembrete,gerarICS,stAss,assAtiva,temAcesso,emTeste,fimTeste,diasRestantes,promoAtiva,assRecente,avisoPlanoInfo,diasAte,planosHtml,meuPlanoHtml,biDemo,biCalc,
 get refs(){return refs},set refs(v){refs=v},usarMemoria,semearDemo};
`;

export function carregarOriginal({ lang = 'pt-BR' } = {}) {
  let html = readFileSync(ORIGINAL, 'utf8');
  // módulo → script clássico: tira os imports do Firebase e coloca stubs
  html = html.replace(/<script type="module">([\s\S]*?)<\/script>/, (_, code) => {
    code = code.replace(/^import [^\n]*\n/gm, '');
    return '<script>' + STUB + code + EXPOE + '</script>';
  });
  // scripts externos (dicionários de idioma) inline, porque o JSDOM não busca arquivos
  html = html.replace(/<script src="([^"?]+)(\?[^"]*)?"><\/script>/g, (_, f) => '<script>' + readFileSync(PUB + f, 'utf8') + '</script>');
  html = html.replace(/<script type="importmap">[\s\S]*?<\/script>/, '');
  const dom = new JSDOM(html, {
    url: 'https://meuprato.test/?lang=' + lang,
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
