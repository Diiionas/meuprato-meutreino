/* Gerado por tools/extrair-dados-treino.mjs a partir do MeuTreino original (docs/treino/index.html). Não edite à mão: modalidades de aeróbio (ao ar livre e na academia) e intensidades. */

export const AERO: readonly { id: string; n: string; [k: string]: unknown }[] = [
  {"id":"caminhada","n":"Caminhada","o":"livre","imp":0,"dur":[20,60],"int":"Leve a moderada (PSE 3 a 5): dá para conversar normalmente.","ex":"Caminhe em ritmo firme, balançando os braços. Escolha um percurso plano no começo.","ben":"Melhora o condicionamento, a pressão arterial e o humor, com baixo risco de lesão.","eq":"Tênis confortável.","niv":["20 a 30 min em ritmo confortável","30 a 45 min em ritmo firme, com subidas","45 a 60 min, ou com trechos rápidos de 2 min"],"q":"caminhada rápida técnica"},
  {"id":"corrida","n":"Corrida","o":"livre","imp":1,"dur":[20,50],"int":"Moderada a vigorosa (PSE 5 a 7).","ex":"Passos curtos e leves, apoiando o pé embaixo do corpo. Comece alternando corrida e caminhada.","ben":"Grande ganho de condicionamento em pouco tempo e fortalece os ossos.","eq":"Tênis de corrida.","niv":["Alterne 1 min correndo e 2 min caminhando, 8 vezes","25 a 35 min de corrida contínua leve","40 a 50 min, ou treinos intervalados"],"q":"como começar a correr técnica de corrida"},
  {"id":"ciclismo","n":"Ciclismo","o":"livre","imp":0,"dur":[30,90],"int":"Moderada (PSE 4 a 6).","ex":"Pedale em ritmo constante, com o banco na altura em que o joelho fica quase estendido.","ben":"Trabalha o condicionamento sem impacto nos joelhos.","eq":"Bicicleta e capacete.","niv":["30 min em terreno plano","45 a 60 min com algumas subidas","60 a 90 min ou com tiros em subida"],"q":"ciclismo iniciante postura pedalada"},
  {"id":"natacao","n":"Natação","o":"piscina","imp":0,"dur":[20,45],"int":"Moderada (PSE 4 a 6).","ex":"Nade no estilo que domina, com pausas na borda quando precisar.","ben":"Trabalha o corpo todo sem impacto: ótima para quem tem dor nas articulações.","eq":"Piscina, touca e óculos.","niv":["10 a 15 x 25 m com pausa de 30 s","20 a 30 min contínuos, alternando estilos","30 a 45 min com séries mais rápidas"],"q":"natação nado crawl iniciante"},
  {"id":"hidro","n":"Hidroginástica","o":"piscina","imp":0,"dur":[30,50],"int":"Leve a moderada (PSE 3 a 5).","ex":"Aula com movimentos dentro da água, guiada por professor.","ben":"Sem impacto, boa para idosos, gestantes e quem tem dor no joelho ou na lombar.","eq":"Piscina com aula.","niv":["Aula de 30 min no ritmo leve","Aula de 45 min","Aula de 50 min com movimentos amplos e rápidos"],"q":"hidroginástica aula"},
  {"id":"danca","n":"Dança","o":"casa","imp":1,"dur":[20,45],"int":"Moderada (PSE 4 a 6), com picos mais fortes.","ex":"Siga uma aula em vídeo ou coloque suas músicas favoritas e dance sem parar.","ben":"Melhora coordenação e condicionamento, e é das mais divertidas.","eq":"Espaço livre e música.","niv":["20 min de ritmos lentos","30 a 40 min de aula em vídeo","45 min de aula intensa"],"q":"aula de dança aeróbica para fazer em casa"},
  {"id":"capoeira","n":"Capoeira","o":"aula","imp":1,"dur":[45,60],"int":"Moderada a vigorosa (PSE 5 a 7).","ex":"Movimentos de ginga, esquivas e chutes ao som de música, em aula com mestre.","ben":"Condicionamento, força, flexibilidade e coordenação ao mesmo tempo.","eq":"Roupa confortável e uma roda ou aula.","niv":["Ginga e movimentos básicos por 20 min","Aula de 45 min","Aula completa com jogo na roda"],"q":"capoeira ginga movimentos básicos"},
  {"id":"corda","n":"Pular corda","o":"casa","imp":1,"dur":[10,20],"int":"Vigorosa (PSE 6 a 8).","ex":"Saltos baixos na ponta dos pés, girando a corda com os punhos.","ben":"Muito condicionamento em pouco tempo e melhora a coordenação.","eq":"Corda de pular.","niv":["10 x 30 s pulando e 30 s parado","10 x 1 min pulando e 30 s parado","15 a 20 min com variações"],"q":"como pular corda iniciante"},
  {"id":"esportes","n":"Esportes recreativos","o":"livre","imp":1,"dur":[45,90],"int":"Moderada a vigorosa, com variações.","ex":"Futebol, vôlei, basquete, beach tennis, handebol: jogue com amigos.","ben":"Condicionamento, agilidade e convívio. Ajuda a manter a constância.","eq":"Depende do esporte.","niv":["Jogo leve de 30 a 45 min","Partida de 60 min","Partida intensa ou campeonato"],"q":"beach tennis iniciante"},
  {"id":"circuito","n":"Circuito aeróbio em casa","o":"casa","imp":1,"dur":[15,30],"int":"Moderada a vigorosa (PSE 6 a 7).","ex":"Polichinelo, corrida parada, agachamento e escalador: 40 s de cada, 20 s de pausa, 3 a 5 voltas.","ben":"Treino rápido, sem equipamento, que trabalha o corpo todo.","eq":"Nenhum.","niv":["3 voltas, sem saltos (troque polichinelo por passo lateral)","4 voltas","5 voltas, com burpees"],"q":"circuito aeróbico em casa sem equipamento"},
  {"id":"aula","n":"Aula coletiva (zumba, step, jump)","o":"aula","imp":1,"dur":[45,60],"int":"Moderada a vigorosa.","ex":"Aula em grupo, guiada por professor, com música.","ben":"O grupo e a música ajudam a manter o ritmo e a vontade de voltar.","eq":"Academia ou estúdio com aulas.","niv":["Fique no fundo e faça a versão básica","Aula completa","Aula completa com variações mais fortes"],"q":"aula de zumba completa"},
  {"id":"boxe","n":"Boxe aeróbico (sombra)","o":"casa","imp":0,"dur":[15,30],"int":"Moderada a vigorosa (PSE 5 a 7).","ex":"Socos no ar (jab, direto, gancho) com movimentação de pernas, em rounds de 2 a 3 min.","ben":"Condicionamento e coordenação, sem contato e sem equipamento.","eq":"Nenhum.","niv":["4 rounds de 2 min com 1 min de pausa","6 rounds de 3 min","8 rounds de 3 min com sprints de socos"],"q":"boxe sombra treino aeróbico"},
  {"id":"escadas","n":"Subir escadas","o":"livre","imp":0,"dur":[10,25],"int":"Vigorosa (PSE 6 a 8).","ex":"Suba escadas de um prédio ou arquibancada; desça devagar ou de elevador.","ben":"Muito eficiente para o condicionamento e para as pernas.","eq":"Uma escada.","niv":["5 subidas de 2 a 3 andares","10 subidas","15 subidas ou de 2 em 2 degraus"],"q":"treino de escada"},
  {"id":"trilha","n":"Trilha","o":"livre","imp":0,"dur":[60,180],"int":"Leve a moderada, com subidas fortes.","ex":"Caminhada em trilhas, com subidas e descidas.","ben":"Condicionamento, força das pernas e contato com a natureza.","eq":"Tênis com boa aderência, água e companhia.","niv":["Trilha curta e plana","Trilha de 2 h com subidas","Trilha longa ou com mochila"],"q":"trilha para iniciantes dicas"},
];

export const ACAD: readonly { id: string; n: string; [k: string]: unknown }[] = [
  {"id":"esteira","n":"Esteira","img":"esteira","imp":1,"ex":"Caminhada ou corrida com velocidade e inclinação controladas.","ajuste":"Use a inclinação de 1% para simular a rua. Caminhada inclinada (5 a 10%) é uma boa opção sem impacto da corrida.","bom":"Quem quer controlar o ritmo exato."},
  {"id":"bike","n":"Bicicleta ergométrica","img":"bike","imp":0,"ex":"Pedalada com carga ajustável.","ajuste":"Banco na altura em que o joelho fica quase estendido com o pedal embaixo.","bom":"Quem tem dor no joelho ou está com sobrepeso."},
  {"id":"bike_h","n":"Bicicleta horizontal","img":"bike_h","imp":0,"ex":"Bicicleta com encosto, sentado mais reclinado.","ajuste":"Ajuste a distância do banco para o joelho quase estender.","bom":"Quem tem dor lombar, idosos e iniciantes."},
  {"id":"eliptico","n":"Elíptico (transport)","img":"eliptico","imp":0,"ex":"Movimento de corrida sem impacto, usando braços e pernas.","ajuste":"Mantenha o peso nos calcanhares e o tronco ereto.","bom":"Quem quer o esforço da corrida sem o impacto."},
  {"id":"escada_erg","n":"Escada ergométrica","img":"escada_erg","imp":0,"ex":"Degraus que giram, simulando subir escadas.","ajuste":"Evite se apoiar com força nas barras: só mantenha o equilíbrio.","bom":"Condicionamento intenso e glúteos."},
  {"id":"remo","n":"Remo ergômetro","img":"remo","imp":0,"ex":"Simula a remada: pernas, tronco e braços.","ajuste":"Ordem: pernas, tronco, braços na ida; braços, tronco, pernas na volta. Mantenha a coluna reta.","bom":"Trabalhar o corpo todo sem impacto."},
  {"id":"corda","n":"Corda","img":"corda","imp":1,"ex":"Pular corda na área livre da academia.","ajuste":"Use piso emborrachado e saltos baixos.","bom":"Condicionamento rápido e coordenação."},
];

export const MODS: readonly (readonly string[])[] = [
  ["corrida","Corrida ou caminhada"],
  ["bike","Bicicleta"],
  ["eliptico","Elíptico"],
  ["remo","Remo"],
  ["natacao","Natação"],
  ["corda","Corda"],
  ["outro","Outra"],
];

export const AQ_MODS: readonly (readonly [string, string, string, number])[] = [
  ["caminhada","Caminhada","🚶",1],
  ["corrida","Corrida","🏃",1],
  ["esteira","Esteira","🎽",1],
  ["bike","Bicicleta","🚴",1],
  ["eliptico","Elíptico","♾️",0],
  ["escada_erg","Escada","🪜",0],
  ["remo","Remo","🚣",1],
  ["natacao","Natação","🏊",1],
  ["corda","Corda","🪢",0],
  ["outro","Outro","✨",0],
];

export const INTS: readonly (readonly [string, string, string, number])[] = [
  ["leve","Leve","Conversa fácil",3],
  ["moderado","Moderado","Frases curtas",5],
  ["intenso","Intenso","Poucas palavras",7],
];

export const METODOS: Readonly<Record<string, readonly [string, string]>> = {"continuo":["Contínuo","Mesmo ritmo do começo ao fim."],"intervalado":["Intervalado","Tiros fortes alternados com recuperação."],"fartlek":["Fartlek","Mudanças de ritmo livres, à vontade, durante o treino."],"progressivo":["Progressivo","Começa leve e termina forte."],"longo":["Rodagem longa","Mais tempo em ritmo leve."],"subidas":["Subidas","Trechos com inclinação."]};

export const CR_META: Readonly<Record<string, readonly [string, number, number]>> = {"base":["Começar a correr / base",8,30],"5k":["5 km",8,50],"10k":["10 km",10,75],"21k":["Meia maratona (21 km)",12,120],"42k":["Maratona (42 km)",16,150]};

export const CR_NIV: readonly string[] = ["Ainda não corro 20 minutos seguidos","Corro de 20 a 30 minutos","Corro com frequência, 30 minutos ou mais"];

export const ZDESC: readonly string[] = ["Muito leve: aquecimento e volta à calma","Leve (zona 2): dá para conversar com frases completas","Moderado: conversa só com frases curtas","Forte: perto do limite que dá para manter por 20 a 40 min","Muito forte: tiros curtos, não dá para falar"];

export const CR_WR: readonly (readonly [number, number, number])[] = [[8,1,2],[6,2,2],[5,3,2],[5,2,2],[4,5,2],[3,8,2],[2,12,2],[1,25,0]];

export const MET_C: Readonly<Record<string, readonly [string, string]>> = {"continuo":["Contínuo","Ritmo constante do começo ao fim: constrói a base aeróbia."],"intervalado":["Intervalado","Tiros fortes com recuperação: melhora o condicionamento máximo."],"fartlek":["Fartlek","Mudanças de ritmo ao longo da corrida: trabalha velocidade sem a rigidez dos tiros."],"progressivo":["Progressivo","Começa leve e termina forte: ensina a controlar o ritmo."],"longo":["Rodagem longa","Mais tempo em ritmo leve: aumenta a resistência."],"subidas":["Subidas","Trechos inclinados: força de pernas e potência com menos impacto."]};

export const CD_DICA: Readonly<Record<string, string>> = {"caminhada":"Ótima para começar, recuperar entre treinos fortes e somar minutos na semana sem impacto.","bike":"Sem impacto nas articulações; boa para quem tem dor no joelho ao correr ou está acima do peso.","ciclismo":"Na rua, mantenha a cadência e use marchas leves nas subidas.","eliptico":"Movimento de corrida sem impacto, trabalhando braços e pernas juntos.","remo":"Trabalha costas, pernas e braços; a força vem das pernas, não dos braços.","escada_erg":"Intensa para pernas e glúteos com pouco impacto; comece com blocos curtos."};

export const CD_FAM: Readonly<Record<string, string>> = {"corrida":"corrida","esteira":"corrida","caminhada":"caminhada","trilha":"caminhada","bike":"bike","bike_h":"bike","ciclismo":"bike","eliptico":"eliptico","remo":"remo","escada_erg":"escada","escadas":"escada","natacao":"agua","hidro":"agua","corda":"corda","danca":"danca","aula":"danca","boxe":"luta","capoeira":"luta","circuito":"circuito","esportes":"esporte"};

export const CD_ICO: Readonly<Record<string, string>> = {"corrida":"🏃","caminhada":"🚶","ciclismo":"🚴","bike":"🚴","bike_h":"🚴","eliptico":"⚙️","remo":"🚣","escada_erg":"🪜","escadas":"🪜","natacao":"🏊","hidro":"🏊","corda":"🪢","danca":"💃","aula":"💃","boxe":"🥊","capoeira":"🥋","circuito":"🔁","trilha":"🥾","esportes":"⚽"};

export const INT_T: Readonly<Record<string, readonly [string, string, readonly [number, number]]>> = {"leve":["Leve","conversa fácil",[0.6,0.7]],"mod":["Moderado","dá para falar frases curtas",[0.7,0.8]],"forte":["Forte","só poucas palavras",[0.8,0.9]],"max":["Muito forte","não dá para falar",[0.9,0.95]]};
