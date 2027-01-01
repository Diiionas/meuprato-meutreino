/**
 * Correções da revisão de 1º/1/2027 nos exercícios que vieram do app original: músculo principal trocado ou genérico e
 * passo a passo de uma frase só. Ficam separadas para os testes continuarem provando que o resto é idêntico ao original.
 */
import { COMPAT } from '../compat';
import { FICHA } from './ficha';
import { IMG_NOTA, IMG_SRC } from './midia';
import { MUSC, PASSOS } from './textos';

type Musculos = readonly [readonly string[], readonly string[]];

const MUSC_OK: Readonly<Record<string, Musculos>> = {
  afundo: [['Quadríceps', 'Glúteos'], ['Posteriores de coxa', 'Panturrilhas']],
  terra: [['Glúteos', 'Posteriores de coxa', 'Lombar'], ['Quadríceps', 'Trapézio', 'Meio das costas', 'Antebraços']],
  escalador: [['Core'], ['Flexores do quadril', 'Ombros', 'Quadríceps']],
  corda: [['Panturrilhas'], ['Quadríceps', 'Posteriores de coxa']],
  prancha_lat: [['Oblíquos'], ['Abdômen', 'Ombros']],
  lenhador: [['Oblíquos'], ['Abdômen', 'Ombros']],
  rot_ext_el: [['Manguito rotador'], ['Ombros (parte de trás)']],
  rot_ext_h: [['Manguito rotador'], ['Ombros (parte de trás)']],
  rot_ext_parede: [['Manguito rotador'], ['Ombros (parte de trás)']],
  crucifixo_inv: [['Ombros (parte de trás)'], ['Meio das costas', 'Trapézio']],
  voador_inv: [['Ombros (parte de trás)'], ['Meio das costas', 'Trapézio']],
  face_pull: [['Ombros (parte de trás)'], ['Meio das costas', 'Manguito rotador']],
  ext_iso: [['Quadríceps'], []],
  mcgill: [['Abdômen'], ['Core']],
  punho_el: [['Antebraços'], []],
  step_down: [['Quadríceps', 'Glúteos'], ['Panturrilhas']],
};

const PASSOS_OK: Readonly<Record<string, readonly string[]>> = {
  flexora_el: ['Deitado de bruços, elástico no tornozelo e preso em um ponto baixo e firme, atrás dos pés.', 'Dobre o joelho levando o calcanhar em direção ao glúteo.', 'Volte devagar.'],
  thruster_h: ['Em pé, pés na largura dos ombros, pesos apoiados na altura dos ombros.', 'Agache com o tronco firme e os calcanhares no chão.', 'Suba com força e aproveite o impulso para empurrar os pesos acima da cabeça.', 'Traga os pesos de volta aos ombros e emende a próxima repetição.'],
  push_press_b: ['Em pé, barra apoiada na frente dos ombros, mãos pouco além da largura deles.', 'Flexione um pouco os joelhos, com o tronco reto.', 'Estenda as pernas com força e empurre a barra acima da cabeça.', 'Desça a barra aos ombros com controle, amortecendo com os joelhos.'],
  remada_renegada: ['Em posição de flexão, mãos segurando os halteres no chão e pés afastados.', 'Puxe um halter até a cintura sem girar o quadril.', 'Apoie de volta e repita com o outro braço.'],
  subida_h: ['Em pé de frente para um banco firme, um halter em cada mão.', 'Apoie o pé inteiro no banco e suba empurrando com essa perna.', 'Desça devagar, sem impulso da perna de trás. Complete e troque de perna.'],
  turco_k: ['Deitado de costas, kettlebell em uma mão com o braço estendido para cima; joelho desse lado dobrado.', 'Apoie o cotovelo do outro braço, depois a mão, e sente-se olhando para o peso.', 'Eleve o quadril, passe a perna estendida para trás e fique de joelhos.', 'Levante-se com o braço sempre estendido acima da cabeça.', 'Faça o caminho de volta, um passo de cada vez, até deitar.'],
  lenhador: ['De lado para a polia ou o elástico preso no alto, segure com as duas mãos.', 'Gire o tronco puxando na diagonal, do alto até o lado do quadril oposto, com os braços quase estendidos.', 'Volte devagar. Complete e troque de lado.'],
  hollow: ['Deitado de costas, braços estendidos atrás da cabeça e pernas esticadas.', 'Cole a lombar no chão e tire do chão as pernas e os ombros.', 'Segure respirando. Se a lombar descolar, suba as pernas ou dobre os joelhos.'],
  lsit: ['Mãos nas paralelas, braços estendidos e ombros longe das orelhas.', 'Tire os pés do chão e estique as pernas à frente, na altura do quadril.', 'Segure o tempo indicado. Se for difícil, mantenha os joelhos dobrados.'],
  pike_elev: ['Mãos no chão e pés em um banco, quadril alto e pernas quase retas.', 'Dobre os cotovelos e desça a cabeça em direção ao chão, entre as mãos.', 'Empurre o chão até estender os braços.'],
  parada_parede: ['Mãos no chão na largura dos ombros, perto de uma parede livre.', 'Suba os pés pela parede até o corpo ficar alinhado, com os braços estendidos.', 'Segure com o abdômen firme e respirando.', 'Desça um pé de cada vez, com controle.'],
  pistol_assist: ['Em pé em uma perna, segurando em um apoio firme, a outra perna à frente.', 'Agache devagar, levando o quadril para trás, até onde controlar.', 'Suba empurrando com o pé inteiro, usando o apoio só para ajudar. Troque de perna.'],
  flexao_arqueiro: ['Posição de flexão com as mãos bem mais abertas que os ombros.', 'Desça levando o peito em direção a uma das mãos, com o outro braço quase estendido.', 'Empurre de volta ao centro e repita para o outro lado.'],
};

/** dica curta que estava errada no original */
const DICA_OK: Readonly<Record<string, string>> = { flexora_el: 'Deitado de bruços, elástico no tornozelo e preso em um ponto baixo atrás dos pés.' };

export const musculosEx = (id: string): Musculos | undefined => ((!COMPAT.original && MUSC_OK[id]) || FICHA[id]?.m || MUSC[id]) as Musculos | undefined;
export const passosEx = (id: string): readonly string[] | undefined => (!COMPAT.original && PASSOS_OK[id]) || FICHA[id]?.p || PASSOS[id];
export const dicaEx = (x: { id: string; dica: string }): string => (!COMPAT.original && DICA_OK[x.id]) || x.dica;

/** ilustrações do movimento errado, trocadas pela do mesmo exercício com elástico (com o aviso na tela) */
const IMG_OK: Readonly<Record<string, string>> = { rot_ext_polia: 'rot_ext_el', rot_int_polia: 'rot_int_el' };
/** imagem emprestada de um exercício igual com outro equipamento */
export const imgId = (id: string): string => (!COMPAT.original && IMG_OK[id]) || IMG_SRC[id] || id;
export const notaImg = (id: string): string | undefined => (!COMPAT.original && IMG_OK[id] ? 'A ilustração mostra com elástico; na polia o movimento é o mesmo.' : IMG_NOTA[id]);
