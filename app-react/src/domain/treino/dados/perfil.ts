/* Gerado por tools/extrair-dados-treino.mjs a partir do MeuTreino original (docs/treino/index.html). Não edite à mão: opções do perfil e do assistente (modalidades, conjugados, lados diferentes, integração, motivos de troca). */

export const CONJ_OPC: readonly (readonly [string, string])[] = [["auto","Só se faltar tempo"],["sim","Sempre que der"],["nao","Nunca"]];

export const ASSIM_T: readonly (readonly [string, string])[] = [["nao","Não"],["forca","Um lado mais fraco"],["tamanho","Um lado com músculo menor"],["dismetria","Uma perna mais curta (dismetria)"]];

export const ASSIM_R: readonly (readonly [string, string])[] = [["pernas","Pernas"],["bracos","Braços"],["tronco","Peito, costas ou ombros"]];

export const MODALIDADES: readonly (readonly [string, string])[] = [["musc","Musculação"],["corrida","Corrida ou caminhada"],["ciclismo","Ciclismo"],["natacao","Natação"],["lutas","Lutas e artes marciais"],["coletivos","Esportes coletivos"],["calistenia","Calistenia"],["cross","Funcional ou cross-training"],["danca","Dança"],["outro","Outros"]];

export const MOD_DICA: Readonly<Record<string, string>> = {"corrida":"Força de pernas e panturrilha 2 vezes por semana melhora a economia de corrida. Evite treino pesado de pernas na véspera do intervalado ou do longão.","ciclismo":"Fortaleça glúteos, quadríceps e o core, e compense a postura da bike com remadas e alongamento do quadril.","natacao":"Inclua exercícios para os ombros (rotação externa, escápulas) e puxadas; o core ajuda a manter a posição na água.","lutas":"Priorize potência (movimentos rápidos com cargas leves a moderadas), pegada e core. Não chegue cansado ao treino técnico ou ao combate.","coletivos":"Trabalhe força em uma perna só, saltos e frenagens. Reduza o volume do treino de força nos 2 dias antes dos jogos.","calistenia":"Evolua por progressões (da mais fácil para a mais difícil) e cuide de punhos e ombros.","cross":"Técnica antes de carga e velocidade. Controle o número de saltos e de levantamentos olímpicos na semana.","danca":"Força de pernas e core, e mobilidade de quadril e tornozelo, ajudam no controle dos movimentos."};

export const MOD_ICO: Readonly<Record<string, string>> = {"musc":"🏋️","corrida":"🏃","ciclismo":"🚴","natacao":"🏊","lutas":"🥋","coletivos":"⚽","calistenia":"🤸","cross":"🔥","danca":"💃","outro":"✨"};

export const INTEGRA_ITENS: readonly (readonly [string, string, string])[] = [["prontidao","Prontidão diária","Uma só resposta por dia vale para os dois apps."],["treino","Treinos","O MeuPrato vê seus treinos (dias, minutos e volume) para contextualizar a nutrição."],["nutricao","Alimentação e peso","O MeuTreino vê seu plano alimentar, as refeições marcadas, a evolução do peso e as medidas do corpo."]];

export const MOTIVOS: readonly (readonly [string, string])[] = [["rotina","Quero mudar minha rotina"],["repetitivo","Meu treino atual está repetitivo"],["grupos","Quero trabalhar outros grupos musculares"],["estilo","Quero outro tipo de treino (fullbody, upper/lower, push/pull/legs, funcional…)"],["freq","Quero alterar a frequência semanal"],["horario","Minha disponibilidade de horários mudou"],["desconforto","Estou sentindo desconforto em alguns exercícios"],["objetivo","Meu objetivo mudou"],["outro","Outro motivo"]];

export const ETAPAS: readonly string[] = ["Você","Rotina","Saúde"];

export const DSEML: readonly string[] = ["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
