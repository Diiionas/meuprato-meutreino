/** Guias de medição (OMS/STEPS, ISAK, Marinha dos EUA), copiados do original. */
export interface Guia { t: string; o: string; mat: string; pos: string; ponto?: string; como: string; vezes: string; erros: string[]; y3?: number }
export const GUIA: Readonly<Record<string, Guia>> = {
 "peso": {
  "t": "Peso",
  "o": "O peso mostra a tendência ao longo das semanas. Uma pesagem isolada pode variar 1 a 2 kg só por água e intestino.",
  "mat": "Balança digital em piso firme e reto, sempre a mesma.",
  "pos": "De pé no centro da balança, parado, com o peso dividido entre os dois pés, olhando para a frente.",
  "como": "Pela manhã, depois de ir ao banheiro e antes de comer ou beber, com pouca roupa.",
  "vezes": "1 pesagem. Se o número oscilar, desça, suba de novo e use o valor que se repetir.",
  "erros": [
   "Pesar em horários diferentes",
   "Balança em cima de tapete ou piso irregular",
   "Comparar balanças diferentes"
  ]
 },
 "altura": {
  "t": "Altura",
  "o": "Usada no IMC, na relação cintura/altura e na estimativa de gordura. Em adultos, basta medir uma vez.",
  "mat": "Parede lisa, fita métrica ou trena e um livro ou esquadro.",
  "pos": "Descalço, calcanhares juntos e encostados na parede, assim como glúteos, costas e parte de trás da cabeça. Olhe reto para a frente.",
  "ponto": "Topo da cabeça.",
  "como": "Inspire fundo e fique o mais alto possível. Outra pessoa apoia o livro no topo da cabeça, encostado na parede, e marca. Meça do chão até a marca.",
  "vezes": "2 medidas. Se diferirem mais de 0,5 cm, faça uma terceira e use a média das duas mais próximas.",
  "erros": [
   "Medir de calçado ou com o cabelo preso no alto",
   "Queixo levantado ou abaixado",
   "Livro inclinado"
  ]
 },
 "cintura": {
  "t": "Cintura",
  "o": "Mostra a gordura na região da barriga, ligada ao risco de doenças do coração e diabetes. É usada nas relações cintura/altura e cintura/quadril.",
  "mat": "Fita métrica flexível que não estica (de costura). Um espelho ou outra pessoa ajuda.",
  "pos": "De pé, pés afastados na largura do quadril, braços soltos ao lado do corpo e barriga relaxada, sem encolher.",
  "ponto": "Ponto médio entre a última costela e o topo do osso do quadril, na lateral do corpo. Costuma ficar um pouco acima do umbigo.",
  "como": "Passe a fita em volta do corpo nesse ponto, paralela ao chão, justa mas sem apertar a pele. Leia o valor no fim de uma expiração normal.",
  "vezes": "2 medidas seguidas. Se a diferença passar de 1 cm, meça de novo e use a média das duas mais próximas.",
  "erros": [
   "Prender a respiração ou encolher a barriga",
   "Fita mais alta nas costas do que na frente",
   "Medir por cima da roupa"
  ],
  "y3": 1.08
 },
 "abdomen": {
  "t": "Abdômen",
  "o": "Medida na altura do umbigo. Nos homens, é a usada para estimar o % de gordura pelo método da Marinha dos EUA.",
  "mat": "Fita métrica flexível que não estica (de costura). Um espelho ou outra pessoa ajuda.",
  "pos": "De pé, pés afastados na largura do quadril, braços soltos e barriga relaxada.",
  "ponto": "Na altura do umbigo.",
  "como": "Passe a fita em volta do corpo passando pelo umbigo, paralela ao chão, sem apertar. Leia no fim de uma expiração normal.",
  "vezes": "2 medidas seguidas. Se a diferença passar de 1 cm, meça de novo e use a média das duas mais próximas.",
  "erros": [
   "Encolher a barriga",
   "Fita inclinada",
   "Medir por cima da roupa"
  ],
  "y3": 1.01
 },
 "quadril": {
  "t": "Quadril",
  "o": "Usada na relação cintura/quadril e, nas mulheres, na estimativa do % de gordura.",
  "mat": "Fita métrica flexível que não estica (de costura). Um espelho ou outra pessoa ajuda.",
  "pos": "De pé, pés juntos, braços ao lado do corpo e glúteos relaxados, com roupa íntima fina.",
  "ponto": "A parte mais larga dos glúteos, olhando de lado.",
  "como": "Passe a fita em volta do quadril na altura de maior volume dos glúteos, paralela ao chão, sem apertar.",
  "vezes": "2 medidas seguidas. Se a diferença passar de 1 cm, meça de novo e use a média das duas mais próximas.",
  "erros": [
   "Medir na altura do osso do quadril, que fica mais alto",
   "Contrair os glúteos",
   "Fita inclinada"
  ],
  "y3": 0.92
 },
 "pescoco": {
  "t": "Pescoço",
  "o": "Junto com cintura e altura, permite estimar o % de gordura sem aparelhos (método da Marinha dos EUA).",
  "mat": "Fita métrica flexível que não estica (de costura). Um espelho ou outra pessoa ajuda.",
  "pos": "De pé ou sentado, olhando para a frente, ombros relaxados e cabeça reta.",
  "ponto": "Logo abaixo do \"pomo de Adão\" (a saliência da garganta).",
  "como": "Passe a fita em volta do pescoço logo abaixo dessa saliência, um pouco inclinada para baixo na frente. Encoste sem apertar.",
  "vezes": "2 medidas seguidas. Se a diferença passar de 1 cm, meça de novo e use a média das duas mais próximas.",
  "erros": [
   "Apertar a fita",
   "Abaixar o queixo",
   "Medir em cima da saliência da garganta"
  ],
  "y3": 1.49
 },
 "braco": {
  "t": "Braço",
  "o": "Acompanha o ganho de massa muscular no braço.",
  "mat": "Fita métrica flexível que não estica (de costura). Um espelho ou outra pessoa ajuda. Uma caneta para marcar o ponto.",
  "pos": "De pé, braço relaxado ao lado do corpo, sem contrair. Meça sempre o mesmo lado.",
  "ponto": "Metade da distância entre a ponta do ombro e a ponta do cotovelo, marcada com o cotovelo dobrado a 90°.",
  "como": "Marque o ponto com o cotovelo dobrado, depois solte o braço e passe a fita em volta dele nessa marca, reta em relação ao braço.",
  "vezes": "2 medidas seguidas. Se a diferença passar de 1 cm, meça de novo e use a média das duas mais próximas.",
  "erros": [
   "Contrair o bíceps",
   "Medir um lado em cada avaliação",
   "Fita inclinada"
  ],
  "y3": 1.26
 },
 "coxa": {
  "t": "Coxa",
  "o": "Acompanha o ganho de massa muscular nas pernas.",
  "mat": "Fita métrica flexível que não estica (de costura). Um espelho ou outra pessoa ajuda. Uma caneta para marcar o ponto.",
  "pos": "De pé, pés afastados na largura do quadril, peso igual nas duas pernas e coxa relaxada. Meça sempre o mesmo lado.",
  "ponto": "Metade da distância entre a dobra da virilha e a borda de cima do joelho.",
  "como": "Passe a fita em volta da coxa nessa marca, paralela ao chão, sem apertar.",
  "vezes": "2 medidas seguidas. Se a diferença passar de 1 cm, meça de novo e use a média das duas mais próximas.",
  "erros": [
   "Contrair a coxa",
   "Colocar mais peso em uma perna",
   "Medir um lado em cada avaliação"
  ],
  "y3": 0.7
 }
};
