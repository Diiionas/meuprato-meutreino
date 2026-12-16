# MeuTreino: relatório das melhorias de dezembro de 2026

Feito em 14/12/2026, no branch `nova-versao` (versão React). **Nada foi publicado no Netlify nem nas regras do Firebase.**
As fotos de antes e depois estão nesta pasta.

## Resumo

| Item | Situação anterior | Agora |
|---|---|---|
| 1. CPF | Não existia | Campo opcional no Perfil, com máscara, validação, guardado em documento privado e usado só no Pix |
| 2. Barra de tempo | Só a contagem do descanso, com "Pular" | Tempo total do treino, descanso com barra de progresso, pausar/retomar, −15/+15/pular, apito; continua contando em segundo plano e depois de recarregar a página |
| 3. Variedade | Mesmos exercícios o tempo todo (só braços e core giravam) | Acessórios trocam a cada bloco de 4 semanas por opções equivalentes; principais ficam 12 semanas |
| 4. Técnicas automáticas | Drop/rest-pause/myo sugeridos, mas a pessoa escolhia numa lista | O treino já vem com a técnica certa, conforme nível, objetivo, semana do ciclo, exercício e segurança |
| 5. Visual das técnicas | Uma lista escondida em "detalhes" | Nome discreto no cartão, uma linha do que fazer, botão "i" com as etapas, última série marcada e campos próprios para as minisséries |
| 6. Conjugados | Etiqueta "conjugado · 1º/2º" em cartões separados | Um bloco só (A1 → A2), rodadas concluídas, "agora" no exercício da vez, troca curta entre eles e descanso só depois do último |
| 7. kg/lb | Uma unidade para o app inteiro | Cada exercício pode ter a sua; a unidade geral continua como padrão |

## 1. CPF

**Decisão:** o Mercado Pago já coleta o CPF no checkout do cartão e o Pix funciona sem ele (testado no ambiente de testes). Por isso, e pela minimização de dados da LGPD (art. 6º, III), o CPF ficou **opcional**: só serve para identificar o pagador no Pix e para nota fiscal. Ele não é pedido no cadastro.

- Perfil › "Dados para pagamento": adicionar, alterar e apagar. A máscara é automática (000.000.000-00) e os dígitos verificadores são conferidos.
- Na tela, aparece sempre mascarado (•••.982.247-••).
- Ele fica no documento `privado/{uid}`, separado do perfil. Pelas regras novas do Firestore, só a própria pessoa lê, grava e apaga, e o administrador **não** lê pelo app. O documento aceita só `cpf` (11 dígitos) e `atualizado`.
- A função `mp-pix` lê o CPF no servidor e manda para o Mercado Pago como `payer.identification`. O CPF nunca volta para o navegador, não é copiado para a assinatura e é apagado das mensagens de erro e do log.
- Ele entra em "Baixar meus dados" e é apagado em "Apagar minha conta".

## 2. Barra de tempo

- O tempo do treino começa a contar sozinho ao iniciar. O descanso começa sozinho ao marcar a série.
- A barra fica na faixa fixa do fim da tela, junto de "Cancelar/Concluir". São 2 linhas no celular e 1 no computador.
- **Pausar** congela o tempo total e o descanso. O tempo pausado não entra no tempo do treino salvo.
- **−15 / +15 / Pular** no descanso. O apito no fim continua (sintetizado e offline), com vibração.
- **Em segundo plano e com o app minimizado:** o relógio é calculado pela hora real, então nada se perde. O descanso é guardado no aparelho e volta depois de recarregar a página. O apito já fica agendado no relógio de áudio quando o navegador permite. *Limite do navegador:* com a aba suspensa, o iPhone pode não tocar o apito na hora exata; ao voltar ao app, o aviso aparece na hora.

## 3. Variedade

Regra nova (em `nota.ts`, `autoEx`), sempre no início de um bloco de 4 semanas, nunca no meio:

- **Acessórios:** trocam a cada bloco a partir do intermediário, e a cada 2 blocos para iniciantes (tempo para aprender o movimento).
- **Principais:** ficam 3 blocos (12 semanas) para intermediários e avançados, e fixos para iniciantes, porque a progressão de carga depende de repetir o exercício.
- A troca é sempre por um equivalente: mesmo padrão de movimento, nota perto da melhor opção (tolerância de 1,4 pontos), mesmos filtros de equipamento, local, limitações e dor, sem repetir exercício no dia e respeitando os exercícios que a pessoa já trocou ou evitou.
- Braços e core continuam girando a cada bloco, como antes.
- Referência: variação sistemática (Kassiano et al., 2022).
- Os estilos já mudavam a seleção. Um teste novo confirma que tradicional, funcional, calistenia e circuito têm menos de 80% de exercícios em comum e organizações diferentes (o circuito em blocos).

## 4 e 5. Técnicas avançadas

Catálogo novo em `tecnicas.ts`: drop-set, rest-pause, myo-reps, série cluster, pirâmide crescente, conjugado, bi-set e tri-set. Cada um tem instrução de uma linha, etapas, explicação com referência e campos de registro.

**Seleção automática** (a pessoa não escolhe nada):

1. **Nunca:** menores de 18 anos, iniciantes, gestação, fratura vertebral, cautela clínica, prontidão reduzida, isometria, reforço, equilíbrio, potência, habilidade e cardio.
2. **Sem técnicas de falha:** no 1º bloco (base), na semana 4 de cada bloco (alívio), em semana leve, com pressão alta e acima de 65 anos.
3. **Técnicas de falha só em exercícios estáveis** (máquina, polia ou halteres). Nunca em agachamento, terra ou exercício unilateral.
4. **Objetivo:**
   - hipertrofia/recomposição: drop-set em isolados, rest-pause nos outros e myo-reps para avançados;
   - desempenho: cluster (intermediário) ou pirâmide (avançado) no 1º exercício principal, e rest-pause num acessório.
5. **Dose:** no máximo 1 técnica de falha por treino para intermediários e 2 para avançados, sempre na última série.

**Na tela:**
- A técnica aparece no cartão com nome discreto e uma linha do que fazer. A última série ganha o número em vermelho.
- As minisséries têm linhas próprias ("Drop 1", "Drop 2", "+ 15 s", "Mini 1…"). Quando a carga é a mesma, aparece "mesma carga" e ela é copiada sozinha.
- A pausa entre minisséries também conta na barra de tempo.
- O botão "i" mostra as etapas e a explicação, e tem "Fazer séries normais hoje".
- A minissérie é salva no histórico com o rótulo (`lab`). Ela não entra na progressão de carga, como antes.

## 6. Conjugados

- Os exercícios do par ficam num bloco com cabeçalho ("Conjugado 1 · A1 → A2 · descanso 90 s depois do A2"), contador de rodadas e botão "i".
- Os cartões trazem A1/A2 (B1/B2 no segundo grupo) no lugar do número.
- **Sequência automática:**
  - ao marcar a série do A1, a barra conta "Troca para A2" (30 s no conjugado, 15 s no bi-set) e a tela vai para o A2;
  - ao fechar a rodada, vem o descanso normal e a tela volta ao A1.
- Só o exercício da vez fica destacado. Carga e repetições continuam registradas separadamente em cada exercício, e cada um tem as próprias fotos e instruções.
- **Academia lotada:** a montagem já prefere, para o 2º exercício do par, o mesmo tipo de equipamento do 1º. Tri-sets estão no catálogo e na tela, mas a montagem não cria tri-sets sozinha (ver recomendações).

## 7. kg/lb por exercício

- Agora o botão "kg ⇄" no cabeçalho das séries muda só aquele exercício. A preferência fica salva em `treino/config.unidEx` e vale nos próximos treinos.
- Se a escolha voltar a ser igual à unidade geral, ela é apagada, e o exercício volta a seguir o padrão do Perfil.
- A carga continua guardada **sempre em kg** (histórico, gráficos, volume e recordes). O que foi digitado em lb é guardado junto (`u`/`uv`), então o número digitado reaparece igual, sem erro de arredondamento.

## Alterações no banco (Firestore)

| Onde | O que muda |
|---|---|
| `privado/{uid}` (novo) | `cpf` (11 dígitos) e `atualizado`. Só o dono lê e grava |
| `users/{uid}/treino/config` | campo novo `unidEx` (`{ idExercicio: 'kg' \| 'lb' }`) |
| `users/{uid}/sessoes/*` | minisséries agora têm `lab` (ex.: "Drop 1") |
| treino em andamento (no aparelho) | `pausa: { tot, em }` e o descanso em `mt_descanso` |
| `firebase/firestore.rules` | regra nova de `privado/{uid}` |

## Arquivos

- **Novos:**
  - `app-react/src/domain/treino/tecnicas.ts`
  - `app-react/src/domain/treino/compat.ts`
  - `app-react/src/shared/lib/cpf.ts`
  - `app-react/src/styles/treino/pages/treino-sessao.css`
  - `app-react/public-treino/i18n/i18n-sessao.js` (105 traduções para o inglês)
  - `app-react/tools/gerar-i18n-sessao.mjs`
  - `app-react/src/domain/treino/__tests__/treinoSessao.test.ts`
- **Alterados:**
  - `telaTreino.ts`, `TelaTreino.tsx`, `descanso.ts`, `nota.ts`, `telaPerfil.ts`, `TelaPerfil.tsx`
  - `Privacidade.tsx`, `styles/treino/index.css`, `treino/index.html`
  - `firebase/firestore.rules`, `pronto-para-publicar/meuprato/netlify/functions/mp-pix.mjs`
  - `testes-pagamentos/pagamentos.test.mjs`
  - 9 testes de equivalência (ver abaixo)
- `pronto-para-publicar/` foi refeito com o build novo.

## Testes

- **App:** 100 testes passando (79 que já existiam e 21 novos), checagem de tipos sem erros e build OK.
- **Pagamentos:** 25 testes passando (23 de antes e 2 novos, de CPF no Pix).
- **Novos (21):**
  - segurança das técnicas em 9 situações;
  - limite por treino e técnicas só em exercício estável;
  - técnica conforme o objetivo;
  - catálogo completo;
  - grupo, rótulos e descanso dos conjugados, mais a tela do conjugado;
  - variedade: estável dentro do bloco, troca entre blocos, regra do iniciante, equivalência e estilos;
  - unidade por exercício: regra, conversão, tela e histórico;
  - barra de tempo: início sozinho, descanso ±15, pular, fim, pausa, recarregar a página e segundo plano;
  - CPF: máscara, dígitos e ocultação.
- **Equivalência com o app original:** os 9 testes que comparam com o app antigo continuam passando no "modo original" (`compat.ts`). Ele desliga só as regras novas de variedade, técnicas e textos, e prova que o resto continua idêntico. Nos testes da tela de treino, a lista de exercícios e a barra ficam fora da comparação, porque mudaram de propósito e têm testes próprios.
- **Visual:** fotos no navegador (celular claro e escuro, computador) no modo demonstração, e a tela do conjugado.

## Problemas encontrados e corrigidos

1. A gestação não bloqueava técnicas de falha. Agora bloqueia, assim como fratura vertebral; pressão alta e acima de 65 anos ficam sem técnicas de falha.
2. O rótulo "Drop 1" ficava cortado nas minisséries. As linhas ganharam layout próprio.
3. Nos conjugados, os dois cartões ficavam destacados. Agora só o exercício da vez fica.
4. A barra de tempo ocupava 3 linhas no celular e quebrava no computador. Agora são 2 linhas no celular e 1 no computador.
5. O botão do apito aparecia vermelho como se estivesse "ativo". Agora fica neutro.

## Limitações

- O apito com a aba em segundo plano depende do navegador; no iPhone pode atrasar até o app voltar.
- As regras do Firestore não puderam ser testadas no emulador daqui. **Antes de publicar, teste no simulador do console:** ler `privado/{outro uid}` (negado), gravar `{cpf:'52998224725', atualizado:'2026-12-14'}` no próprio uid (permitido) e gravar com `cpf:'123'` (negado).
- O envio do CPF no Pix foi testado com o Mercado Pago simulado, não no ambiente de testes real, porque o token de teste foi apagado depois do teste anterior.
- Tri-sets não são criados automaticamente pela montagem.
- O perfil de demonstração (60 min) não tem conjugados. A foto do conjugado foi feita com um treino de 30 minutos.
- A pasta `pronto-para-publicar/` ainda usa os ícones antigos (os novos estão só em `docs/`).

## Melhorias recomendadas

1. Criar tri-sets automáticos para avançados com pouco tempo, só com exercícios da mesma zona da academia.
2. Usar a carga estagnada (já detectada no app) para antecipar a troca de um acessório antes do fim do bloco.
3. Notificação do sistema no fim do descanso, opcional e pedindo permissão, para quem usa o app minimizado.
4. Mostrar a técnica também na ficha em PDF.
5. Usar a variedade por bloco também no MeuPrato (trocar receitas equivalentes).
