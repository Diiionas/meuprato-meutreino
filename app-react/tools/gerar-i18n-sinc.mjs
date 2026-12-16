// gera i18n-sinc.js (MeuPrato e MeuTreino): traduções do envio para a conta, do aviso de sem internet da assinatura sem teste grátis e do CPF para pagar (dez/2026)
// chave = FNV-1a do texto com números em {n}, como no núcleo de idiomas (public/i18n/core.js)
import fs from 'node:fs';
const h32 = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
const T = {
  'Sem internet. {n} alteração está guardada neste aparelho e será enviada quando a conexão voltar.': 'No internet. {n} change is stored on this device and will be sent when the connection is back.',
  'Sem internet. {n} alterações estão guardadas neste aparelho e serão enviadas quando a conexão voltar.': 'No internet. {n} changes are stored on this device and will be sent when the connection is back.',
  'Enviando alterações…': 'Sending changes…',
  'Tudo salvo na sua conta.': 'Everything is saved to your account.',
  'Uma alteração não foi aceita pela sua conta. Confira e tente de novo.': 'A change was not accepted by your account. Check it and try again.',
  'Há alterações que ainda não foram enviadas para a sua conta, porque está sem internet. Se sair agora, elas se perdem. Sair mesmo assim?': 'Some changes have not been sent to your account yet because you are offline. If you sign out now, they will be lost. Sign out anyway?',
  'Sem internet: o treino ficou guardado neste aparelho e será enviado quando a conexão voltar.': 'No internet: the workout is stored on this device and will be sent when the connection is back.',
  // sem teste grátis por padrão (dez/2026)
  'Escolha um plano para usar o MeuPrato. Seus dados ficam guardados na sua conta.': 'Choose a plan to use MeuPrato. Your data stays saved in your account.',
  'Escolha um plano para usar o MeuTreino. Seus dados ficam guardados na sua conta.': 'Choose a plan to use MeuTreino. Your data stays saved in your account.',
  'Oferta para novos assinantes: plano': 'Offer for new subscribers: plan',
  'Oferta válida por (dias após o teste ou, sem teste, após criar a conta)': 'Offer valid for (days after the trial or, with no trial, after sign-up)',
  'todas as funcionalidades são pagas (depois do teste grátis, se houver dias de teste). Sem plano ativo, o app mostra a tela de assinatura (o Perfil continua acessível).': 'all features are paid (after the free trial, if there are trial days). Without an active plan, the app shows the subscription screen (Profile stays available).',
  'A oferta aparece no aviso de dias restantes, na tela de assinatura e na lista de planos, só para quem nunca assinou. Você, como administrador, nunca é bloqueado: teste com outra conta.': 'The offer shows in the days-left notice, on the subscription screen and in the plan list, only for people who never subscribed. As the admin, you are never blocked: test with another account.',
  // CPF obrigatório para pagar (dez/2026)
  'Informe seu CPF para pagar': 'Enter your CPF to pay',
  'O Mercado Pago pede o CPF de quem paga, e ele também vai na nota fiscal. Você só informa uma vez.': 'Mercado Pago asks for the payer\'s CPF (Brazilian tax ID), and it also goes on the invoice. You only enter it once.',
  'Usado só no pagamento (Pix ou cartão) e na nota fiscal. Guardado separado do seu perfil, sem acesso pela equipe no app.': 'Only used for payments (Pix or card) and invoices. Stored separately from your profile, with no access by the team in the app.',
  'Salvar e continuar': 'Save and continue',
  'Para fazer um novo pagamento, será preciso informar o CPF de novo.': 'To make a new payment, you will need to enter your CPF again.',
  'O CPF é obrigatório para pagar com Pix ou cartão. Ele só é usado para identificar você no pagamento pelo Mercado Pago e na nota fiscal. Não aparece para outras pessoas nem para a equipe no app, e você pode apagar quando quiser.': 'Your CPF (Brazilian tax ID) is required to pay with Pix or card. It is only used to identify you in the Mercado Pago payment and on invoices. It is not shown to other people or to the team in the app, and you can delete it at any time.',
  'Para pagar, informe seu CPF.': 'To pay, enter your CPF.',
  // atalhos da tela de entrada no celular (dez/2026)
  'Ver a demonstração': 'See the demo', 'Já tenho conta: entrar': 'I have an account: sign in',
  // botão central de registro (dez/2026)
  'Registrar peso, refeição ou água': 'Log weight, a meal or water',
  // "Trocar ou criar dieta" (dez/2026)
  'Trocar ou criar dieta': 'Change or create a diet', 'Criar minha dieta': 'Create my diet',
  'Atual: {n} kcal · {n} refeições': 'Current: {n} kcal · {n} meals', 'Atual: {n} refeições': 'Current: {n} meals',
  'Com seu objetivo e o número de refeições': 'With your goal and number of meals',
  'Ajuste o objetivo, as refeições e as alergias e gere um novo plano. O plano atual vai para o histórico de dietas e pode ser restaurado.': 'Adjust your goal, meals and allergies and generate a new plan. Your current plan goes to the diet history and can be restored.',
  'Confira o objetivo, as refeições e as alergias e gere o seu plano.': 'Check your goal, meals and allergies and generate your plan.',
  'Mostrar senha': 'Show password', 'Esconder senha': 'Hide password',
  'Continuar com Google': 'Continue with Google', 'ou com e-mail': 'or with email',
  'Comido': 'Eaten', 'Restam': 'Left', 'Buscar alimento': 'Search food',
  'Semana': 'Week', '{n} de {n} na meta': '{n} of {n} on target', 'Peso': 'Weight', 'Registrar': 'Log', 'Refeições': 'Meals',
  'Comi isso': 'I ate this', 'Trocar': 'Swap', 'Sugerido · {n} kcal': 'Suggested · {n} kcal', '· agora': '· now', '· agora, {n}:{n}': '· now, {n}:{n}',
  'Prot': 'Prot', 'Carb': 'Carb', 'Gord': 'Fat', 'Ler código de barras': 'Scan barcode', 'Feita': 'Done', 'Você ainda não tem um plano.': 'You don\'t have a plan yet.',
  'Recuperação': 'Recovery', 'pronto para o treino de hoje': 'ready for today\'s workout', 'estimativa': 'estimate',
  'Estimativa pelo tempo desde o último treino de cada grupo (cerca de 72 h para recuperar).': 'Estimate based on the time since each group was last trained (about 72 h to recover).',
  'Ver os {n} exercícios': 'See all {n} exercises', 'treinos · {n} min': 'workouts · {n} min', 'Buscar exercício': 'Search exercise', 'semana leve': 'deload week',
  'Começar Treino A': 'Start Workout A', 'Começar Treino B': 'Start Workout B', 'Começar Treino C': 'Start Workout C', 'Começar Treino D': 'Start Workout D', 'Começar Treino E': 'Start Workout E', 'Começar Treino F': 'Start Workout F',
  'Exercício {n} de {n}': 'Exercise {n} of {n}', 'Últimos detalhes': 'Final details', 'A seguir': 'Up next', 'feita': 'done', 'Quantas reps ainda faria?': 'How many more reps could you do?',
  'Toque fora da imagem para fechar': 'Tap outside the image to close',
  'Oferta de lançamento': 'Launch offer', 'no 1º mês': 'for the 1st month', 'Mensal': 'Monthly', 'Trimestral': 'Quarterly', 'Semestral': 'Semiannual', 'Anual': 'Yearly',
  'por mês': 'per month', 'Cobrado todo mês': 'Billed every month', 'Melhor custo-benefício': 'Best value', 'Período do plano': 'Plan period',
  'Sua alimentação organizada': 'Your nutrition, organized', 'Seus treinos acompanhados': 'Your workouts, tracked', 'Alimentação e treino juntos, um ajustando o outro': 'Nutrition and training together, each adjusting the other',
  'Resta {n} vaga de {n}.': '{n} spot left of {n}.', 'Restam {n} vagas de {n}.': '{n} spots left of {n}.',
  'renova sozinho no mesmo período; cancele quando quiser no Perfil.': 'renews automatically for the same period; cancel anytime in Profile.',
  'paga um período por vez, sem renovação automática; para continuar, pague de novo.': 'pays one period at a time, with no automatic renewal; to continue, pay again.',
  'Depois, R$ {n},{n} por mês.': 'Then R$ {n},{n} per month.', 'Depois, R$ {n},{n} a cada {n} meses.': 'Then R$ {n},{n} every {n} months.', 'Depois, R$ {n},{n} por ano.': 'Then R$ {n},{n} per year.',
  'R$ {n},{n} a cada {n} meses': 'R$ {n},{n} every {n} months', 'R$ {n},{n} por ano': 'R$ {n},{n} per year',
  'Economia de R$ {n},{n} em relação aos dois separados.': 'Save R$ {n},{n} compared with buying both separately.',
  'série': 'set', 'anterior': 'previous', 'Exercício': 'Exercise', 'Última vez': 'Last time', 'primeira vez': 'first time',
  'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente de novo.': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
  'Entrar com Google ainda não está disponível. Use e-mail e senha.': 'Google sign-in is not available yet. Use email and password.',
  'Entrar com Google não funciona neste endereço. Use e-mail e senha.': 'Google sign-in does not work on this address. Use email and password.',
  'Escolha a mesma conta do Google com que você entrou.': 'Choose the same Google account you signed in with.',
  'Ao confirmar, o Google vai pedir para você escolher sua conta de novo.': 'When you confirm, Google will ask you to choose your account again.',
  'Seu plano atual tem alimentos que você marcou:': 'Your current plan has foods you marked:',
};
const D = Object.fromEntries(Object.entries(T).map(([k, v]) => [h32(k), v]));
const txt = '/* traduções do envio para a conta, do aviso de sem internet da assinatura sem teste grátis e do CPF para pagar (dez/2026); gerado por tools/gerar-i18n-sinc.mjs */\nI18N.add(' + JSON.stringify(D) + ');\n';
for (const d of ['public/i18n', 'public-treino/i18n']) fs.writeFileSync(d + '/i18n-sinc.js', txt);
console.log(Object.keys(D).length, 'traduções');
