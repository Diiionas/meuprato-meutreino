/** Cadastro (perfil): perguntas, opções e regras de preenchimento — mesmas do app original. */

export type TipoCampo = 'num' | 'sel' | 'txt' | 'time' | 'chk' | 'area';

/** [chave, rótulo, tipo, obrigatório, opções ou placeholder, [mín, máx], passo, ajuda] */
export type CampoCadastro = readonly [
  chave: string,
  rotulo: string,
  tipo: TipoCampo,
  obrigatorio: 0 | 1,
  opcoes: string | readonly string[],
  limites: 0 | readonly [number, number],
  passo: number,
  ajuda: string,
];

export interface EtapaCadastro {
  t: string;
  f: readonly CampoCadastro[];
}

/** Respostas do cadastro (users/{uid}.cad): sempre texto, como no formulário. */
export type Cadastro = Record<string, string | undefined>;

export const PERFIS = [
  ['veg', 'Vegetariano (come ovos e laticínios)'],
  ['vegano', 'Vegano'],
  ['glp1', 'Usa Mounjaro, Ozempic ou similar'],
  ['bari', 'Fez cirurgia bariátrica'],
  ['dm2', 'Diabetes tipo 2'],
  ['has', 'Pressão alta'],
  ['lac', 'Intolerância à lactose'],
  ['cel', 'Doença celíaca ou dieta sem glúten'],
  ['gest', 'Gestante ou amamentando'],
] as const;

export type ChavePerfil = (typeof PERFIS)[number][0];

/** Gestação e amamentação: energia extra por fase (Institute of Medicine, DRI 2005). */
export const GEST_FASES = ['1º trimestre', '2º trimestre', '3º trimestre', 'Amamentando (até 6 meses)', 'Amamentando (6 a 12 meses)'] as const;
export const GEST_KCAL = [0, 340, 452, 330, 400] as const;

export const FORA = ['Sedentário (sentado quase o dia todo)', 'Pouco ativo', 'Ativo (anda bastante)', 'Muito ativo (trabalho físico)'] as const;
export const OBJ = ['Emagrecimento', 'Hipertrofia', 'Manutenção', 'Recomposição corporal', 'Desempenho esportivo'] as const;
/** nome curto do objetivo nos questionários dos dois apps; o valor guardado continua o de OBJ */
export const OBJ_NOME: Readonly<Record<string, string>> = { 'Emagrecimento': 'Emagrecer', 'Hipertrofia': 'Ganhar massa', 'Manutenção': 'Manter o peso', 'Recomposição corporal': 'Perder gordura e ganhar massa', 'Desempenho esportivo': 'Melhorar no esporte' };

export const QS: readonly EtapaCadastro[] = [
  {
    t: 'Dados básicos',
    f: [
      ['idade', 'Idade', 'num', 1, 'Ex.: 28', [12, 99], 1, 'Em anos. Entre 12 e 17 anos, as metas seguem regras próprias para a fase de crescimento.'],
      ['sexo', 'Sexo', 'sel', 1, ['', 'Masculino', 'Feminino'], 0, 0, 'Usado na equação do gasto de repouso (Mifflin-St Jeor).'],
      ['altura', 'Altura (cm)', 'num', 1, 'Ex.: 178', [120, 230], 1, ''],
      ['peso', 'Peso atual (kg)', 'num', 1, 'Ex.: 85', [30, 300], 0.1, 'Depois de registrar pesagens, o site usa sempre a mais recente.'],
      ['objetivo', 'Objetivo principal', 'sel', 1, ['', ...OBJ], 0, 0, 'Define se a meta terá déficit, superávit ou manutenção de calorias.'],
      ['pesoAnt', 'Peso anterior e quando', 'txt', 0, 'Ex.: 90 kg em jan/2026', 0, 0, ''],
      ['prazo', 'Prazo ou expectativa', 'txt', 0, 'Ex.: 6 meses', 0, 0, ''],
      ['gordura', '% de gordura corporal', 'txt', 0, 'Deixe em branco se não souber', 0, 0, 'Preenchido sozinho pela avaliação física (estimativa pela fita). Se medir com bioimpedância, dobras ou DEXA, registre na avaliação e escolha o método: aí ele passa a entrar no cálculo das calorias.'],
      ['circ', 'Circunferências (cm)', 'txt', 0, 'Ex.: cintura 90, abdômen 95', 0, 0, 'A cintura medida na altura do umbigo é ótima para acompanhar a evolução.'],
      ['metodo', 'Método de avaliação', 'sel', 0, ['', 'Bioimpedância', 'Dobras cutâneas', 'DEXA', 'Fita métrica', 'Não avaliei'], 0, 0, ''],
    ],
  },
  {
    t: 'Treino e rotina',
    f: [
      ['treinos', 'Treinos por semana', 'num', 1, 'Ex.: 4', [0, 14], 1, 'Conte musculação, corrida, esportes e aulas.'],
      ['fora', 'Atividade fora do treino', 'sel', 1, ['', ...FORA], 0, 0, 'Pense no trabalho e no deslocamento: quanto você se movimenta no dia a dia?'],
      ['modalidade', 'Modalidade(s)', 'txt', 0, 'Ex.: musculação e corrida', 0, 0, ''],
      ['duracao', 'Duração de cada treino', 'txt', 0, 'Ex.: 60 min', 0, 0, ''],
      ['intensidade', 'Intensidade', 'sel', 0, ['', 'Leve', 'Moderada', 'Alta'], 0, 0, ''],
      ['horaTreino', 'Horário do treino', 'time', 0, '', 0, 0, 'Usado para marcar as refeições de pré e pós-treino.'],
      ['aerobico', 'Aeróbico (vezes e duração)', 'txt', 0, 'Ex.: 3x, 30 min', 0, 0, ''],
      ['acorda', 'Horário em que acorda', 'time', 0, '', 0, 0, 'Usado para montar os horários das refeições.'],
      ['dorme', 'Horário em que dorme', 'time', 0, '', 0, 0, ''],
      ['trabalho', 'Horário de trabalho ou estudo', 'txt', 0, 'Ex.: 8h–17h', 0, 0, ''],
      ['sono', 'Qualidade do sono', 'sel', 0, ['', 'Ruim', 'Regular', 'Boa', 'Ótima'], 0, 0, ''],
    ],
  },
  {
    t: 'Alimentação e saúde',
    f: [
      ['refeicoes', 'Refeições por dia', 'sel', 1, ['', '3', '4', '5', '6'], 0, 0, 'Quantas refeições cabem na sua rotina.'],
      ['gosta', 'Alimentos preferidos', 'txt', 0, 'Ex.: arroz, feijão, frango, ovos', 0, 0, 'O plano automático dá preferência a eles quando possível.'],
      ['naoGosta', 'Alimentos que não come', 'txt', 0, 'Ex.: peixe, ovo', 0, 0, 'Separe por vírgula. Esses alimentos ficam fora do plano automático.'],
      ['perfis', 'Perfil alimentar e situações de saúde', 'chk', 0, PERFIS.map((x) => x[1]), 0, 0, 'Marque o que se aplica. O plano e as metas se adaptam a cada situação.'],
      ['bariTempo', 'Se fez bariátrica: há quanto tempo?', 'sel', 0, ['', 'Menos de 3 meses', '3 a 12 meses', 'Mais de 1 ano'], 0, 0, 'Preencha só se marcou cirurgia bariátrica.'],
      ['gestFase', 'Se está gestante ou amamentando: qual fase?', 'sel', 0, ['', ...GEST_FASES], 0, 0, 'Preencha só se marcou gestante ou amamentando. As calorias e a proteína se ajustam à fase.'],
      ['alergias', 'Alergias ou intolerâncias', 'txt', 0, 'Ex.: nenhuma', 0, 0, 'Informe tudo o que precisa ser evitado.'],
      ['orcamento', 'Orçamento', 'sel', 0, ['', 'Econômico', 'Médio', 'Flexível'], 0, 0, ''],
      ['cozinhar', 'Tempo para cozinhar', 'sel', 0, ['', 'Pouco tempo', 'Moderado', 'Gosto de cozinhar'], 0, 0, ''],
      ['suplementos', 'Suplementos em uso', 'txt', 0, 'Ex.: nenhum', 0, 0, ''],
      ['medicamentos', 'Medicamentos em uso', 'txt', 0, 'Ex.: nenhum', 0, 0, ''],
      ['condicoes', 'Condições de saúde (opcional)', 'txt', 0, 'Deixe em branco se preferir', 0, 0, ''],
      ['dietas', 'Dietas que já fez (e como foi)', 'area', 0, '', 0, 0, ''],
      ['dificuldades', 'Maiores dificuldades', 'area', 0, 'Ex.: belisco à noite', 0, 0, ''],
    ],
  },
];

/** Campos sem os quais não dá para calcular metas e plano. */
export const ESSENC = ['idade', 'sexo', 'altura', 'peso', 'objetivo', 'treinos', 'fora', 'refeicoes'] as const;

export const LABEL: Readonly<Record<string, string>> = Object.fromEntries(QS.flatMap((s) => s.f.map((f) => [f[0], f[1]])));

const preenchido = (cad: Cadastro, k: string) => String(cad[k] ?? '').trim() !== '';
export const essOk = (cad: Cadastro): boolean => ESSENC.every((k) => preenchido(cad, k));
export const etapasOk = (cad: Cadastro): boolean[] => QS.map((s) => s.f.filter((f) => f[3]).every((f) => preenchido(cad, f[0])));
export const gestFase = (cad: Cadastro): number => (GEST_FASES as readonly string[]).indexOf(cad.gestFase ?? '');
