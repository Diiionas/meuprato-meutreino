/** Textos de cada perfil (blocosPerfil no original): [título em negrito, texto], e as referências. */
import type { PerfilAlimentar } from '../alimentos/restricoes';
import type { Cadastro } from '../cadastro/questoes';
import type { Metas } from './tipos';

const B: Record<string, readonly [string, string]> = {
  gest: ["Gestante ou amamentando:", "as metas não têm déficit e somam a energia extra da fase (nenhuma no 1º trimestre, cerca de 340 kcal no 2º, 450 no 3º e 330 a 400 na amamentação), com 25 g a mais de proteína a partir do 2º trimestre (Institute of Medicine, 2005). Na gestação, evite álcool, carnes, ovos e peixes crus ou malpassados, queijos não pasteurizados e mais de 200 mg de cafeína por dia (cerca de 2 xícaras de café). Tudo isso é orientação geral: siga o pré-natal e, se possível, uma nutricionista."],
  vegano: ["Vegano:", "a proteína do plano vem de soja, tofu, leguminosas e oleaginosas. Com proteína suficiente, o ganho de massa no treino de força é semelhante ao de quem come carne (Hevia-Larraín et al., 2021). A vitamina B12 precisa ser suplementada; vale avaliar também vitamina D, ferro, cálcio, zinco, iodo e ômega-3 com um profissional (Melina et al., 2016; Rogerson, 2017)."],
  veg: ["Vegetariano:", "o plano usa ovos, laticínios, soja e leguminosas como fontes de proteína. Variar leguminosas e cereais ao longo do dia garante todos os aminoácidos. Fique atento ao ferro (coma junto com uma fruta cítrica), à vitamina B12 e ao ômega-3 (Melina et al., 2016)."],
  glp1: ["Mounjaro, Ozempic ou similar:", "esses remédios reduzem muito o apetite, e parte do peso perdido pode ser músculo. Por isso o plano usa refeições menores e mais frequentes e uma meta de proteína entre 80 e 140 g por dia, junto com treino de força pelo menos 3 vezes por semana. Coma devagar, pare ao sentir saciedade, evite frituras e refeições muito gordurosas se tiver enjoo, beba água ao longo do dia e evite álcool. Se não conseguir comer tudo, priorize a proteína. Converse com quem prescreveu sobre exames e suplementos (Mozaffarian et al., 2025)."],
  bariLonga: ["Cirurgia bariátrica:", "o plano usa 6 refeições pequenas e proteína de pelo menos 60 g por dia, até 1,5 g por kg do peso ideal. Coma a proteína primeiro, mastigue bem, beba líquidos fora das refeições e evite doces e bebidas açucaradas, que podem causar dumping. A suplementação de vitaminas e minerais é para a vida toda e deve seguir sua equipe (Mechanick et al., 2020; Parrott et al., 2017)."],
  bariRecente: ["Cirurgia bariátrica há menos de 1 ano:", "a alimentação segue as fases da sua equipe, e o plano automático fica desativado. A meta de proteína mostrada (mínimo de 60 g por dia) serve só de referência (Mechanick et al., 2020)."],
  dm2: ["Diabetes tipo 2:", "o plano prefere carboidratos integrais, leguminosas e frutas inteiras, mantém a fibra alta e distribui o carboidrato entre as refeições, sempre com proteína. Não existe uma porcentagem ideal de carboidrato para todos; qualidade e constância pesam mais (Evert et al., 2019; American Diabetes Association, 2025). Se você usa insulina ou sulfonilureia, mudar a dieta pode causar hipoglicemia: ajuste com seu médico."],
  has: ["Pressão alta:", "o plano segue o padrão DASH, com frutas, verduras, laticínios magros e leguminosas, que reduz a pressão (Appel et al., 1997). Mantenha o sódio abaixo de 2 g por dia, cerca de 5 g de sal, e evite embutidos, enlatados e temperos prontos (World Health Organization, 2012)."],
  lac: ["Intolerância à lactose:", "o plano usa leite e iogurte sem lactose. Muitas pessoas toleram até cerca de 12 g de lactose de uma vez (aproximadamente 1 copo de leite), e queijos curados têm pouca lactose (Misselwitz et al., 2019)."],
  cel: ["Sem glúten:", "o plano troca pão e macarrão de trigo por tapioca, cuscuz, arroz e tubérculos. A aveia só é segura quando certificada sem glúten, por isso fica fora do plano. Na doença celíaca, a exclusão precisa ser total e para a vida toda, inclusive de contaminação cruzada (Rubio-Tapia et al., 2023)."],
  idoso: ["60 anos ou mais:", "distribuir a proteína nas refeições (25 a 30 g em cada) ajuda a conter a perda de músculo com a idade, junto com o treino de força (Bauer et al., 2013)."],
};

export const REFP: Record<string, readonly string[]> = {
  veg: ["Melina V, Craig W, Levin S. Position of the Academy of Nutrition and Dietetics: vegetarian diets. J Acad Nutr Diet. 2016;116(12):1970-80."],
  vegano: ["Hevia-Larraín V et al. High-protein plant-based diet versus a protein-matched omnivorous diet to support resistance training adaptations: a comparison between habitual vegans and omnivores. Sports Med. 2021;51(6):1317-30.", "Rogerson D. Vegan diets: practical advice for athletes and exercisers. J Int Soc Sports Nutr. 2017;14:36."],
  glp1: ["Mozaffarian D et al. Nutritional priorities to support GLP-1 therapy for obesity: a joint Advisory from the American College of Lifestyle Medicine, the American Society for Nutrition, the Obesity Medicine Association, and The Obesity Society. Am J Clin Nutr. 2025;122(1):344-67."],
  bari: ["Mechanick JI et al. Clinical practice guidelines for the perioperative nutrition, metabolic, and nonsurgical support of patients undergoing bariatric procedures – 2019 update. Surg Obes Relat Dis. 2020;16(2):175-247.", "Parrott J et al. American Society for Metabolic and Bariatric Surgery integrated health nutritional guidelines for the surgical weight loss patient 2016 update: micronutrients. Surg Obes Relat Dis. 2017;13(5):727-41."],
  dm2: ["Evert AB et al. Nutrition therapy for adults with diabetes or prediabetes: a consensus report. Diabetes Care. 2019;42(5):731-54.", "American Diabetes Association Professional Practice Committee. Standards of Care in Diabetes—2025. Diabetes Care. 2025;48(Suppl 1)."],
  has: ["Appel LJ et al. A clinical trial of the effects of dietary patterns on blood pressure. N Engl J Med. 1997;336(16):1117-24.", "World Health Organization. Guideline: sodium intake for adults and children. Geneva: WHO; 2012."],
  lac: ["Misselwitz B et al. Update on lactose malabsorption and intolerance: pathogenesis, diagnosis and clinical management. Gut. 2019;68(11):2080-91."],
  cel: ["Rubio-Tapia A et al. American College of Gastroenterology guidelines update: diagnosis and management of celiac disease. Am J Gastroenterol. 2023;118(1):59-76."],
  idoso: ["Bauer J et al. Evidence-based recommendations for optimal dietary protein intake in older people: a position paper from the PROT-AGE Study Group. J Am Med Dir Assoc. 2013;14(8):542-59."],
};

/** Avisos de cada perfil e as referências usadas (na ordem do original). */
export function blocosPerfil(m: Pick<Metas, 'idade'> | null, cad: Cadastro, p: PerfilAlimentar): { a: (readonly [string, string])[]; refs: string[] } {
  const a: (readonly [string, string])[] = [];
  const ks: string[] = [];
  if (p.gest) a.push(B.gest!);
  if (p.vegano) { a.push(B.vegano!); ks.push('veg', 'vegano'); }
  else if (p.veg) { a.push(B.veg!); ks.push('veg'); }
  if (p.glp1) { a.push(B.glp1!); ks.push('glp1'); }
  if (p.bari) { a.push(cad.bariTempo === 'Mais de 1 ano' ? B.bariLonga! : B.bariRecente!); ks.push('bari'); }
  if (p.dm2) { a.push(B.dm2!); ks.push('dm2'); }
  if (p.has) { a.push(B.has!); ks.push('has'); }
  if (p.lac) { a.push(B.lac!); ks.push('lac'); }
  if (p.cel) { a.push(B.cel!); ks.push('cel'); }
  if (m && m.idade >= 60) { a.push(B.idoso!); ks.push('idoso'); }
  return { a, refs: ks.flatMap((k) => REFP[k] || []) };
}
