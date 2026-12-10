/* Gerado por tools/extrair-dados-treino.mjs a partir do MeuTreino original (docs/treino/index.html). Não edite à mão: alongamentos e mobilidade (sugestões por treino, cuidados e notas). */

export const AL_SUG: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  "aq": {"inf":["balanco_perna_frente","balanco_perna_lado","maior_alongamento","mob_tornozelo","circulo_quadril"],"sup":["circulo_bracos","circulo_ombros","gato_vaca","inchworm","circulo_punhos"]},
  "pos": {"inf":["alonga_quad_pe","alonga_isquio_sent","alonga_flexor_quadril","alonga_gluteo_4","alonga_panturrilha_parede"],"sup":["alonga_peito","alonga_dorsal","alonga_ombro","alonga_triceps","crianca"]},
};

export const FLEX_COL: readonly string[] = ["joelhos_peito","crianca","inchworm","alonga_isquio_pe","alonga_isquio_sent","torcao_sentado","agacha_profundo"];

export const MOB_NOTA: Readonly<Record<string, string>> = {
  "centr": "<b>Dor que desce pela perna ou pelo braço:</b> se, durante o exercício, a dor diminuir ou subir para a coluna, é bom sinal. Se descer mais, ou aparecer formigamento, pare aquele exercício.",
  "lomb": "<b>Lombar:</b> movimentos lentos, sem forçar o fim da amplitude. Caminhar e levantar a cada 30 a 45 minutos também ajudam a coluna.",
  "joelho": "<b>Joelho:</b> segurar parado (isometria) costuma aliviar a dor. Evite alongamentos que dobram muito o joelho com o peso do corpo.",
  "pescoco": "<b>Pescoço:</b> movimentos pequenos e lentos, sem estalar nem forçar. Soltar o meio das costas também alivia o pescoço.",
  "ombro": "<b>Ombro:</b> fortalecer os rotadores e soltar o meio das costas ajuda mais do que alongar o ombro com força.",
  "cotovelo": "<b>Cotovelo:</b> exercícios de punho leves e lentos. Evite apertar com força enquanto doer.",
  "punho": "<b>Punho:</b> nos exercícios em quatro apoios, apoie com as mãos fechadas ou nos antebraços.",
  "quadril": "<b>Quadril:</b> sem forçar a dobra profunda do quadril. Fortalecer o glúteo ajuda a estabilizar.",
  "tornozelo": "<b>Tornozelo:</b> mobilidade e fortalecimento leve todos os dias, aumentando a amplitude aos poucos.",
  "gest": "<b>Gestação:</b> amplitude confortável, sem forçar, porque as articulações ficam mais soltas. Depois do primeiro trimestre, evite ficar muito tempo deitada de barriga para cima.",
  "hip": "<b>Pressão alta:</b> respire o tempo todo, sem prender o ar. Ao levantar do chão, levante devagar.",
  "osteo": "<b>Osteoporose:</b> evite dobrar e girar a coluna com força. Exercícios de equilíbrio ajudam a prevenir quedas.",
  "idoso": "<b>Equilíbrio:</b> faça os exercícios de equilíbrio perto de uma parede ou cadeira, para se apoiar se precisar.",
  "diab": "<b>Diabetes:</b> se tiver dormência nos pés, evite a liberação da sola do pé com bolinha e confira os pés depois do treino.",
};
