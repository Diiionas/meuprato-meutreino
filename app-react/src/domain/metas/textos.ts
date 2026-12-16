/** Textos fixos da tela Metas, copiados do original. */
export const ESTRATEGIA: Readonly<Record<string, string>> = {
 "Emagrecimento": "Déficit calórico moderado (~20%), proteína alta para preservar a massa magra e musculação mantida. Em quem treina, perdas de 0,5–1% do peso por semana tendem a preservar melhor a massa magra (Helms et al., 2014).",
 "Recomposição corporal": "Déficit leve a moderado, com proteína alta e treino de força progressivo. Pessoas com gordura a perder ou iniciantes conseguem perder gordura e ganhar músculo ao mesmo tempo (Barakat et al., 2020).",
 "Hipertrofia": "Superávit pequeno (~5%) para ganhar massa com pouco acúmulo de gordura, com 1,6–2,2 g/kg de proteína distribuída ao longo do dia (Morton et al., 2018; Iraki et al., 2019).",
 "Manutenção": "Calorias no nível do gasto estimado, proteína de cerca de 1,6 g/kg e foco em qualidade e variedade.",
 "Desempenho esportivo": "Calorias para sustentar o treino, carboidratos ajustados ao volume e proteína de cerca de 1,6 g/kg. Energia suficiente evita queda de rendimento (Kerksick et al., 2018)."
};

export const SUPL: readonly (readonly [string, string, string])[] = [
 [
  "Creatina",
  "Boa",
  "Mais força e massa magra junto com o treino de força. Segura em pessoas saudáveis; quem tem doença nos rins deve falar com o médico."
 ],
 [
  "Cafeína",
  "Boa",
  "Melhora o desempenho em vários esportes. Evite à tarde e à noite por causa do sono; gestantes têm limite menor."
 ],
 [
  "Proteína em pó (whey e outras)",
  "Boa, como alimento",
  "Prática para bater a meta de proteína. Não é melhor que comida."
 ],
 [
  "Beta-alanina",
  "Moderada",
  "Ajuda em esforços intensos de 1 a 4 minutos. Pode dar formigamento."
 ],
 [
  "Bicarbonato de sódio",
  "Moderada",
  "Ajuda em esforços intensos e repetidos; costuma dar desconforto no estômago."
 ],
 [
  "Nitrato (suco de beterraba)",
  "Moderada",
  "Pode ajudar em provas de resistência, principalmente em quem não é atleta de elite."
 ],
 [
  "BCAA",
  "Fraca",
  "Sem benefício extra quando a proteína do dia é suficiente."
 ],
 [
  "Glutamina",
  "Fraca",
  "Sem efeito comprovado em força ou massa muscular em pessoas saudáveis."
 ],
 [
  "Colágeno",
  "Limitada",
  "Pouca evidência para músculo; estudos sobre tendões e articulações ainda são iniciais."
 ],
 [
  "Termogênicos e \"queimadores\"",
  "Sem benefício, com risco",
  "Efeito pequeno ou nenhum; podem ter estimulantes em excesso e substâncias não declaradas."
 ],
 [
  "Pró-hormônios e \"boosters\" de testosterona",
  "Não use",
  "Risco à saúde e de doping. O app não recomenda hormônios nem medicamentos."
 ]
];
