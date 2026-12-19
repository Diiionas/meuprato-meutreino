// Fixture isolada de interface: não monta AppConta, Firebase, motores ou dados de usuários.
import { createRoot } from 'react-dom/client';
import { ShellTreino, type TelaHtml } from '../src/apps/treino/Shell';
import { useViewT, type ViewT } from '../src/apps/treino/rotas';
import '../src/styles/treino/index.css';

const h = (id: ViewT, title: string, content: string): TelaHtml => ({
  html: '<h1 id="h-' + id + '">' + title + '</h1>' + content,
});
// Amostra visual de nomes observados no catálogo público; miniaturas neutras e metadados de exemplo.
const catalogSample = [
  ['Dumbbell step-up', 'Pernas · Halteres + banco'],
  ['Cable or band woodchop (rotation)', 'Abdômen · Cabos ou elástico'],
  ['Machine chest press', 'Peitoral · Máquina'],
  ['Incline dumbbell bench press', 'Peitoral · Halteres + banco'],
  ['Incline push-up (hands elevated)', 'Peitoral · Peso do corpo'],
  ['Standing banded chest press', 'Peitoral · Elástico'],
  ['Decline push-up (feet elevated)', 'Peitoral · Peso do corpo'],
];
const catalogHtml = '<div class="card"><label class="f">Buscar<input id="exBusca" type="search" placeholder="Buscar na biblioteca"></label><div class="fil"><span class="lab">Grupo</span><div class="chipsf">' +
  ['Todos','Peitoral','Costas','Ombros','Trapézio','Bíceps','Tríceps','Quadríceps','Abdômen'].map((x,i) => '<button class="cf" type="button" aria-pressed="'+(i===0)+'">'+x+'</button>').join('') +
  '</div></div><details class="maisf"><summary>Mais filtros</summary><div class="fil"><span class="lab">Equipamento</span><div class="chipsf"><button class="cf">Todos</button><button class="cf">Máquinas e cabos</button><button class="cf">Halteres</button></div></div></details></div><p class="note">734 exercícios · amostra de interface</p><ul class="exlib">' +
  catalogSample.map(([name,meta])=>'<li><button class="sw-o" type="button"><span class="exth vazio" aria-hidden="true"></span><span class="sw-n"><b>'+name+'</b><small>'+meta+'</small></span><span class="sw-q" aria-hidden="true">●●<span class="dim">●</span></span></button></li>').join('') +
  '</ul><dialog id="qaCatalogDetail" aria-labelledby="qaCatalogTitle"><div class="dlg"><h3 id="qaCatalogTitle">Detalhes do exercício</h3><div class="exfig" aria-label="Espaço da ilustração"></div><p class="note">Amostra de apresentação, sem instruções de treino.</p><form method="dialog" class="dlgbtns"><button class="btn sec">Fechar</button></form></div></dialog>';
const telasHtml: Partial<Record<ViewT, TelaHtml>> = {
  inicio: h('inicio', 'Hoje', '<article class="mt14-workout"><div class="mt14-workout-head"><span>Minhas fichas</span></div><h2>Ficha de exemplo</h2><p class="mt14-workout-meta">Conteúdo fictício para validar a interface</p><a class="btn mt14-primary" href="#treino">Ver fichas</a></article><div class="mt14-shortcuts"><a href="#exercicios">Biblioteca <span>›</span></a><a href="#progresso">Histórico <span>›</span></a></div>'),
  treino: h('treino', 'Fichas', '<div class="card tc-hero"><div class="tc-sum"><h3>Minha ficha</h3><h2 class="tc-big">Ficha de exemplo com um nome longo</h2><p class="note">Registro fictício</p></div><div class="tc-dias"><button aria-pressed="true">A</button><button aria-pressed="false">B</button><button aria-pressed="false">C</button></div></div>'),
  exercicios: {
    ...h('exercicios', 'Exercícios', catalogHtml),
    onClick: (event) => {
      const row = (event.target as HTMLElement).closest('.exlib .sw-o');
      if (!row) return;
      const dialog = document.querySelector<HTMLDialogElement>('#qaCatalogDetail');
      if (!dialog) return;
      dialog.querySelector('h3')!.textContent = row.querySelector('.sw-n b')!.textContent;
      dialog.showModal();
    },
  },
  progresso: h('progresso', 'Histórico', '<div class="card"><div class="hist"><ul>' + Array.from({length: 15}, (_,i) => '<li><div class="grow"><b>Registro fictício '+(i+1)+'</b><div class="when">18/12/2026</div></div><button type="button" class="btn ghost sm" data-act="ver-sess">Ver</button></li>').join('') + '</ul></div></div>'),
  perfil: h('perfil', 'Perfil', '<div class="card" style="min-height:360px"><h3>Conta de demonstração</h3><p>Sem dados pessoais.</p></div><div class="card"><h3>Aparência</h3><button type="button" data-act="tema" class="btn sec">Tema</button></div><div class="card"><h3>Privacidade e dados</h3><button type="button" data-act="exportar-dados" class="btn sec">Exportar dados fictícios</button></div>'),
  aerobio: h('aerobio','Cardio','<p>Área de teste da navegação.</p>'),
  alongamentos: h('alongamentos','Alongamentos','<p>Área de teste da navegação.</p>'),
};
function Fixture(){const view = useViewT();return <ShellTreino view={view} demo={false} nome="Conta fictícia" email="" onAcao={() => {}} telas={{}} telasHtml={telasHtml}/>;}
// Simula somente o contrato do seletor de idioma, sem carregar dados ou serviços.
const qaIdioma = { english:false, onChange:[] as (()=>void)[], t:(s:string):string => qaIdioma.english ? (({'Hoje':'Today','Treino':'Workout','Exercícios':'Exercises','Progresso':'Progress'} as Record<string,string>)[s] ?? s) : s };
(window as unknown as { I18N: typeof qaIdioma }).I18N=qaIdioma;
createRoot(document.getElementById('root')!).render(<Fixture/>);
