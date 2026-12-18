// Fixture isolada de interface: não monta AppConta, Firebase, motores ou dados de usuários.
import { createRoot } from 'react-dom/client';
import { ShellTreino, type TelaHtml } from '../src/apps/treino/Shell';
import { useViewT, type ViewT } from '../src/apps/treino/rotas';
import '../src/styles/treino/index.css';

const h = (id: ViewT, title: string, content: string): TelaHtml => ({
  html: '<h1 id="h-' + id + '">' + title + '</h1>' + content,
});
const telasHtml: Partial<Record<ViewT, TelaHtml>> = {
  inicio: h('inicio', 'Hoje', '<article class="mt14-workout"><div class="mt14-workout-head"><span>Minhas fichas</span></div><h2>Ficha de exemplo</h2><p class="mt14-workout-meta">Conteúdo fictício para validar a interface</p><a class="btn mt14-primary" href="#treino">Ver fichas</a></article><div class="mt14-shortcuts"><a href="#exercicios">Biblioteca <span>›</span></a><a href="#progresso">Histórico <span>›</span></a></div>'),
  treino: h('treino', 'Fichas', '<div class="card"><h3>Ficha de exemplo</h3><p class="note">Registro fictício</p></div>'),
  exercicios: h('exercicios', 'Exercícios', '<div class="card"><label class="f">Buscar <input id="exBusca" type="search" placeholder="Buscar na biblioteca"></label><div class="fil"><div class="chipsf">' + ['Todos','Grupo A','Grupo B','Grupo C','Grupo D','Grupo E','Grupo F'].map(x => '<button class="cf" type="button">'+x+'</button>').join('') + '</div></div><ul class="exlib">'+['Item de exemplo A','Item de exemplo B','Item de exemplo C'].map(x=>'<li><button class="sw-o"><span class="sw-n"><b>'+x+'</b><small>Categoria</small></span></button></li>').join('')+'</ul></div>'),
  progresso: h('progresso', 'Histórico', '<div class="card"><div class="hist"><ul>' + Array.from({length: 15}, (_,i) => '<li><div class="grow"><b>Registro fictício '+(i+1)+'</b><div class="when">18/12/2026</div></div><button type="button" class="btn ghost sm" data-act="ver-sess">Ver</button></li>').join('') + '</ul></div></div>'),
  perfil: h('perfil', 'Perfil', '<div class="card" style="min-height:360px"><h3>Conta de demonstração</h3><p>Sem dados pessoais.</p></div><div class="card"><h3>Aparência</h3><button type="button" data-act="tema" class="btn sec">Tema</button></div><div class="card"><h3>Privacidade e dados</h3><button type="button" data-act="exportar-dados" class="btn sec">Exportar dados fictícios</button></div>'),
  aerobio: h('aerobio','Cardio','<p>Área de teste da navegação.</p>'),
  alongamentos: h('alongamentos','Alongamentos','<p>Área de teste da navegação.</p>'),
};
function Fixture(){const view = useViewT();return <ShellTreino view={view} demo={false} nome="Conta fictícia" email="" onAcao={() => {}} telas={{}} telasHtml={telasHtml}/>;}
createRoot(document.getElementById('root')!).render(<Fixture/>);
