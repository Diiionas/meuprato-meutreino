// gera public-treino/i18n/i18n-sessao.js com as traduções dos textos novos (chave = FNV-1a do texto com números em {n})
import fs from 'node:fs';
const h32 = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
const T = {
  'Tempo de treino': 'Workout time', 'pausado': 'paused', 'Descanso': 'Rest', 'Pausa': 'Pause', 'Pular': 'Skip',
  'Diminuir {n} segundos': 'Remove {n} seconds', 'Aumentar {n} segundos': 'Add {n} seconds', 'Pausar o treino': 'Pause the workout', 'Retomar o treino': 'Resume the workout',
  'Troca para A{n}': 'Switch to A{n}', 'Troca para B{n}': 'Switch to B{n}', 'Troca para C{n}': 'Switch to C{n}', 'Troca para D{n}': 'Switch to D{n}',
  'Descanso terminado: próxima série!': 'Rest over: next set!',
  'Drop-set': 'Drop set', 'Rest-pause': 'Rest-pause', 'Myo-reps': 'Myo-reps', 'Série cluster': 'Cluster set', 'Pirâmide crescente': 'Ascending pyramid', 'Conjugado': 'Superset', 'Bi-set': 'Compound set', 'Tri-set': 'Tri-set',
  'Conjugado {n}': 'Superset {n}', 'Bi-set {n}': 'Compound set {n}', 'Tri-set {n}': 'Tri-set {n}',
  'Na última série, ao chegar perto da falha, tire 20–30% da carga e continue sem descanso. Faça isso 2 vezes.': 'On the last set, when you get close to failure, remove 20–30% of the weight and keep going without rest. Do this twice.',
  'Na última série, pare perto da falha, respire 15–20 s e faça mais repetições com a mesma carga. Repita 2 vezes.': 'On the last set, stop close to failure, breathe for 15–20 s and do more reps with the same weight. Repeat twice.',
  'Depois da última série, faça minisséries de 3–5 repetições com a mesma carga e 5 respirações (≈10 s) entre elas.': 'After the last set, do mini-sets of 3–5 reps with the same weight and 5 breaths (≈10 s) between them.',
  'Divida cada série em blocos de 2–3 repetições com 20 s de pausa entre eles. Anote o total da série.': 'Split each set into blocks of 2–3 reps with a 20 s pause between them. Log the set total.',
  'A cada série, aumente um pouco a carga e faça menos repetições (ex.: 10 → 8 → 6).': 'Each set, add a little weight and do fewer reps (e.g., 10 → 8 → 6).',
  'Faça uma série de cada exercício em sequência. Descanse só depois do último.': 'Do one set of each exercise in a row. Rest only after the last one.',
  'Dois exercícios do mesmo músculo em sequência, sem pausa. Descanse depois do segundo.': 'Two exercises for the same muscle in a row, no pause. Rest after the second.',
  'Três exercícios em sequência, quase sem pausa. Descanse depois do terceiro.': 'Three exercises in a row, almost no pause. Rest after the third.',
  'Drop {n}': 'Drop {n}', 'Mini {n}': 'Mini {n}', '+ {n} s': '+ {n} s', 'mesma carga': 'same weight', 'agora': 'now', 'troca {n} s': 'switch {n} s',
  'Fazer séries normais hoje': 'Do regular sets today', 'Voltar à técnica sugerida': 'Back to the suggested technique', 'Entendi': 'Got it',
  'Séries normais hoje': 'Regular sets today', 'Você trocou para esta técnica.': 'You switched to this technique.',
  'Rodadas concluídas': 'Rounds done',
  'Dados para pagamento': 'Payment details', 'Adicionar CPF': 'Add CPF', 'Alterar': 'Change', 'Apagar': 'Delete', 'CPF para pagamentos': 'CPF for payments',
  'O CPF é opcional. Ele só é usado para identificar você no pagamento com Pix pelo Mercado Pago e na nota fiscal. Não aparece para outras pessoas nem para a equipe no app, e você pode apagar quando quiser.': 'Your CPF (Brazilian tax ID) is optional. It is only used to identify you when paying with Pix through Mercado Pago and on invoices. It is not shown to other people or to the team in the app, and you can delete it at any time.',
  'Usado só no pagamento com Pix e na nota fiscal. Guardado separado do seu perfil, sem acesso pela equipe no app.': 'Only used for Pix payments and invoices. Stored separately from your profile, with no access by the team in the app.',
  'Digite os {n} números do CPF.': 'Enter the {n} digits of the CPF.', 'CPF inválido. Confira os números.': 'Invalid CPF. Check the numbers.', 'CPF salvo.': 'CPF saved.', 'CPF apagado.': 'CPF deleted.',
  'Apagar o CPF?': 'Delete the CPF?', 'Ele deixa de ser usado nos próximos pagamentos com Pix.': 'It will no longer be used in future Pix payments.',
  'Unidade padrão para cargas, anilhas, recordes e peso corporal, aqui e no MeuPrato. Na tela do treino, o botão kg ⇄ lb muda só aquele exercício. O que já foi registrado é convertido automaticamente.': 'Default unit for weights, plates, records and body weight, here and in MeuPrato. On the workout screen, the kg ⇄ lb button changes only that exercise. What you already logged is converted automatically.',
  'Não consegui salvar a unidade.': 'I could not save the unit.',
  'descanso {n} s depois do A{n}': 'rest {n} s after A{n}', 'descanso {n} min depois do A{n}': 'rest {n} min after A{n}', 'A{n} → A{n}': 'A{n} → A{n}', 'A{n} → A{n} → A{n}': 'A{n} → A{n} → A{n}',
  'descanso {n} s depois do B{n}': 'rest {n} s after B{n}', 'descanso {n} min depois do B{n}': 'rest {n} min after B{n}', 'B{n} → B{n}': 'B{n} → B{n}', 'B{n} → B{n} → B{n}': 'B{n} → B{n} → B{n}',
  'descanso {n} s depois do C{n}': 'rest {n} s after C{n}', 'descanso {n} min depois do C{n}': 'rest {n} min after C{n}', 'C{n} → C{n}': 'C{n} → C{n}', 'C{n} → C{n} → C{n}': 'C{n} → C{n} → C{n}',
  'descanso {n} s depois do D{n}': 'rest {n} s after D{n}', 'descanso {n} min depois do D{n}': 'rest {n} min after D{n}', 'D{n} → D{n}': 'D{n} → D{n}', 'D{n} → D{n} → D{n}': 'D{n} → D{n} → D{n}',

  'Faça a série normal até ficar a 1 repetição da falha.': 'Do the regular set until you are 1 rep from failure.',
  'Sem descansar, reduza a carga em 20–30% e repita até perto da falha.': 'Without resting, reduce the weight by 20–30% and repeat until close to failure.',
  'Reduza de novo e faça a última minissérie.': 'Reduce again and do the last mini-set.',
  'O drop-set junta mais repetições perto da falha em pouco tempo. Em estudos, ele produziu ganho de massa parecido com séries tradicionais usando menos tempo de treino (Coleman et al., 2023). Por ser cansativo, entra só na última série de um exercício de máquina, polia ou halteres, e não em todos os treinos.': 'A drop set packs more reps close to failure into little time. In studies, it produced muscle gains similar to traditional sets in less training time (Coleman et al., 2023). Because it is tiring, it is used only on the last set of a machine, cable or dumbbell exercise, and not in every workout.',
  'Solte a carga e respire 15–20 s.': 'Put the weight down and breathe for 15–20 s.',
  'Com a mesma carga, faça o máximo de repetições com boa técnica.': 'With the same weight, do as many reps as you can with good form.',
  'Mais 15–20 s e a última minissérie.': 'Another 15–20 s and the last mini-set.',
  'O rest-pause usa pausas curtas para somar repetições eficazes com a mesma carga. Mantém o estímulo da série pesada em menos tempo (Prestes et al., 2019). A técnica entra só na última série, em exercícios estáveis.': 'Rest-pause uses short pauses to add effective reps with the same weight. It keeps the stimulus of a heavy set in less time (Prestes et al., 2019). It is used only on the last set, in stable exercises.',
  'Série de ativação: 12–20 repetições, a 1–2 da falha.': 'Activation set: 12–20 reps, 1–2 from failure.',
  'Respire 5 vezes (cerca de 10 s).': 'Take 5 breaths (about 10 s).',
  'Faça 3–5 repetições. Repita até 3 minisséries ou até não completar 3 repetições.': 'Do 3–5 reps. Repeat for up to 3 mini-sets or until you cannot complete 3 reps.',
  'Myo-reps é uma variação do rest-pause com pausas ainda menores. As repetições finais de cada minissérie são as mais exigentes, o que torna o método eficiente para hipertrofia com pouco tempo (Krzysztofik et al., 2019). Indicada para quem já treina há bastante tempo.': 'Myo-reps are a rest-pause variation with even shorter pauses. The last reps of each mini-set are the hardest, which makes the method efficient for muscle growth in little time (Krzysztofik et al., 2019). For people who have been training for a long time.',
  'Faça 2–3 repetições rápidas e com técnica perfeita.': 'Do 2–3 fast reps with perfect form.',
  'Pausa de 20 s, ainda no aparelho.': 'Pause for 20 s, still at the station.',
  'Repita até completar as repetições da série.': 'Repeat until you complete the reps of the set.',
  'Nas séries cluster, pequenas pausas dentro da série mantêm a velocidade e a técnica das repetições pesadas. São usadas para força e potência, porque a qualidade de cada repetição importa mais que o cansaço (Tufano et al., 2017).': 'In cluster sets, short pauses within the set keep the speed and form of heavy reps. They are used for strength and power, because the quality of each rep matters more than fatigue (Tufano et al., 2017).',
  '1ª série: carga moderada, mais repetições.': '1st set: moderate weight, more reps.',
  'Aumente 5–10% a carga e faça menos repetições.': 'Add 5–10% to the weight and do fewer reps.',
  'Última série: a mais pesada, ainda com 1–2 repetições de folga.': 'Last set: the heaviest, still with 1–2 reps in reserve.',
  'A pirâmide crescente aproxima gradualmente a carga mais pesada do dia, o que serve de preparação e permite trabalhar força com menos risco. Força e massa evoluem de forma parecida à de cargas fixas com o mesmo esforço (Fink et al., 2018).': 'The ascending pyramid gradually works up to the heaviest weight of the day, which prepares you and lets you train strength with less risk. Strength and muscle improve much like with fixed loads at the same effort (Fink et al., 2018).',
  'Série do 1º exercício.': 'Set of the 1st exercise.',
  'Troque de aparelho (até 30 s) e faça a série do 2º.': 'Switch stations (up to 30 s) and do the set of the 2nd.',
  'Descanse e comece a próxima rodada.': 'Rest and start the next round.',
  'No conjugado, os exercícios trabalham músculos diferentes (normalmente opostos, como empurrar e puxar). Um descansa enquanto o outro trabalha, então o treino rende o mesmo volume em bem menos tempo, sem perder carga (Iversen et al., 2021).': 'In a superset, the exercises work different muscles (usually opposite ones, like pushing and pulling). One rests while the other works, so you get the same volume in much less time, without losing strength (Iversen et al., 2021).',
  'Sem pausa, série do 2º (pode usar um pouco menos de carga).': 'With no pause, set of the 2nd (you can use a little less weight).',
  'O bi-set junta dois exercícios para o mesmo músculo. Aumenta o tempo do músculo sob tensão e economiza tempo de treino. O segundo exercício rende menos: reduzir a carga é esperado.': 'A compound set pairs two exercises for the same muscle. It increases time under tension and saves training time. The second exercise performs worse: using less weight is expected.',
  'Logo em seguida, o 2º.': 'Right after, the 2nd.',
  'Logo em seguida, o 3º. Descanse e repita.': 'Right after, the 3rd. Rest and repeat.',
  'O tri-set encadeia três exercícios para economizar tempo. Exige boa condição e só entra para quem já treina há bastante tempo, com exercícios do mesmo aparelho ou próximos, para não ocupar vários aparelhos na academia.': 'A tri-set chains three exercises to save time. It requires good conditioning and is only used for people who have been training for a long time, with exercises at the same or nearby stations, so you do not tie up several machines at the gym.',

  // modo foco (dez/2026): botões − e + da carga
  'Ajustar a carga da série {n}': 'Adjust the weight for set {n}', 'Diminuir {n} kg na série {n}': 'Remove {n} kg on set {n}', 'Aumentar {n} kg na série {n}': 'Add {n} kg on set {n}',
  // carga dentro do campo e apito com a tela bloqueada (dez/2026)
  'Carga da série {n}': 'Weight for set {n}', 'Apito com a tela bloqueada': 'Beep with the screen locked',
  'Durante o descanso, o app toca um áudio silencioso que termina no apito, para ele tocar mesmo com a tela bloqueada. Como todo áudio, isso pausa a música de outros apps (Spotify, YouTube…) até o fim de cada descanso. No iPhone, funciona melhor pelo Safari do que pelo app instalado na tela de início.': 'During rest, the app plays silent audio that ends in the beep, so it sounds even with the screen locked. Like any audio, this pauses music from other apps (Spotify, YouTube…) until each rest ends. On iPhone, it works best in Safari rather than the app installed on the Home Screen.',
  'Apito com a tela bloqueada ligado.': 'Beep with the screen locked is on.', 'Apito com a tela bloqueada desligado.': 'Beep with the screen locked is off.', 'Ligar': 'Turn on',
  // estilos de treino (30/12/2026)
  'Sem peso: desça em {n} segundos, suba rápido e pare quando ainda daria para fazer {n} ou {n} repetições.': 'No weights: lower for {n} seconds, come up fast and stop when you could still do {n} or {n} more reps.',
  '+ {n} min de circuito no final': '+ {n}-min circuit at the end', '+ {n} min de condicionamento no final': '+ {n} min of conditioning at the end',
};
const D = Object.fromEntries(Object.entries(T).map(([k, v]) => [h32(k), v]));
fs.writeFileSync('public-treino/i18n/i18n-sessao.js', '/* traduções do treino em andamento (barra de tempo, técnicas, conjugados), unidade por exercício e CPF (dez/2026) */\nI18N.add(' + JSON.stringify(D) + `);
/* circuito final do funcional: frase com uma lista de exercícios que muda a cada dia */
I18N.pat([[/^Faça em sequência, (\\d+) segundos de esforço e (\\d+) de descanso, e repita até fechar o tempo: (.+)\\. Ritmo forte, mas com a técnica sempre limpa\\.$/, ([, a, b, l], tr) => 'Do these in a row, ' + a + ' seconds of work and ' + b + ' of rest, and repeat until time is up: ' + l.split(' → ').map((x) => tr(x)).join(' → ') + '. Strong pace, but always with clean technique.']]);
`);
console.log(Object.keys(D).length, 'traduções');
