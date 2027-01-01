# Nova versão (React) pronta para publicar

## Pacote do lançamento (remontado em 01/01/2027, ainda não publicado)
Páginas dos **dois apps** no Firebase, com tudo o que entrou no `main` desde 27/12. Netlify e regras do Firestore ficam como estão
(a função `foto-prato.mjs` continua fora do ar: calorias por foto está desligada).
1. Juntar o PR no `main` (isso já atualiza o site de testes) e deixar `nova-versao` igual ao `main`.
2. Testar no iPhone pelo site de testes: diiionas.github.io/meuprato-meutreino/treino/
3. Com o "pode publicar" do Johnny: Firebase, os dois apps (alvos `prato` e `treino`).
4. Conferir no ar: Alongamentos > "Aquecimento sugerido" mostra um X vermelho em cada linha, e a ficha termina com o cardio. No Perfil > Novidades aparece
   "Atualização de janeiro de 2027".

## Pausa das vendas até 3 de janeiro de 2027 (publicado em 27/12/2026)
**Pausa imediata, sem publicar nada:** Admin > Planos e pagamentos > desmarcar "Pagamentos reais (Mercado Pago)". Os botões de
pagar somem e o servidor recusa pagamentos novos. Deixe "Vendas de teste" desmarcado. Reabrir é marcar de novo, à mão, no dia 3.

**Pausa com data, que abre sozinha:**
1. Netlify: funções novas (`lib/pagamentos.mjs`, `mp-assinar.mjs` e `mp-pix.mjs`). Sai junto a tolerância do cartão.
2. Firebase: páginas dos dois apps.
3. Admin > Planos e pagamentos > "Vendas abrem em": 03/01/2027 > "Salvar teste e oferta" (grava `abreEm: "2027-01-03"` em `config/vendas`).
4. Só então marcar de novo "Pagamentos reais", se tiver sido desmarcado. Abre à meia-noite do dia 3, no horário de Brasília.

A pausa só trava compras novas: webhook, consulta, cancelamento e renovação de Pix em dia continuam. Um checkout de cartão já
aberto no Mercado Pago ainda pode ser pago por lá. As regras do Firestore não mudaram.

> **Situação em 26/12/2026.** As páginas dos dois apps vão para o **Firebase Hosting** (`hospedagem/publicar.sh`, que lê o
> branch `nova-versao`); o Netlify fica só com as funções de pagamento. **A cobrança está ligada e as vendas abrem em 3 de janeiro de 2027**:
> o que for publicado aqui atinge clientes de verdade. Trechos abaixo que falam em cobrança desligada são histórico.

## Publicado em 27/12/2026, junto com a pausa das vendas
1. **Netlify** (gasta créditos): `meuprato/netlify/lib/pagamentos.mjs`, com 3 dias de tolerância no cartão. Nenhuma variável nova.
   Só vale para cobranças aprovadas depois da publicação; os vencimentos já gravados não mudam.
2. **Firebase, os dois apps:** aviso do e-mail no cartão, troca de idioma PT/EN e "Ver dicas" do MeuTreino.
   Antes, deixe `nova-versao` igual ao `main`.

As duas partes são independentes: podem ser publicadas em qualquer ordem. As regras do Firestore não mudaram.

Preparada em 14/12/2026 no branch `nova-versao`.

## O que tem aqui
- `meuprato/`: site completo do MeuPrato, com `_headers`, `netlify.toml` e as funções de pagamento (`netlify/`).
- `meutreino/`: site completo do MeuTreino (as 2.195 imagens em `ex/` são as mesmas de hoje).
- `../firebase/firestore.rules`: regras novas do Firestore.

## Atualização de 22/12/2026: cupons de colaboradores (PR 3)
- Trocados nas duas pastas: `index.html`, `assets/`, `i18n/`, `sw.js` e `pwa-build.js` (campo de cupom, painel do colaborador e cupons no admin).
- Funções novas em `meuprato/netlify/functions/`: `cupom-validar.mjs` e `colaborador-painel.mjs`. Mudadas: `mp-assinar`, `mp-pix` e `lib/pagamentos.mjs`.
- Regras do Firestore: coleções novas `cupons` e `comissoes` (só o admin lê; comissão só é criada pelo servidor).
- Publicar juntos: funções no Netlify, regras do Firestore e as páginas. Antes, testar uma compra real de valor baixo com cupom.
- Depois de publicar: no admin, "Criar planos recomendados" aplica a tabela nova de preços.

## Atualização de 21/12/2026: redesign dos dois apps
- Trocados nas duas pastas: `index.html`, `assets/`, `i18n/`, `sw.js` e `pwa-build.js`.
- Iguais ao que já estava aqui: funções de pagamento (`netlify/`), `netlify.toml`, `_headers`, imagens (`ex/`) e regras do
  Firestore. O redesign não pede nenhuma configuração nova.
- Antes de publicar: mescle no `main` e deixe o branch `nova-versao` igual a ele, porque o `publicar.sh` lê esse branch.
- As telas mudaram de propósito: a comparação pixel a pixel descrita abaixo vale para a versão anterior.

## O que mudou em relação ao site de hoje
1. **Versão React** dos dois apps: mesmas telas e mesmos cálculos. Conferido com 79 testes automáticos e
   comparação das telas pixel a pixel com a versão de hoje.
2. **Sair da conta apaga a cópia offline** que fica no navegador (computador compartilhado). Apagar a conta também.
3. **Termos de uso:** o banco de dados fica em São Paulo; só o login (nome e e-mail) pode ficar fora do Brasil.
4. **Regras do Firestore:**
   - o início do teste grátis (`testes/{uid}`) passa a ser gravado e não pode ser alterado nem apagado pelo navegador;
   - `acesso/{uid}` (resultado do pagamento) pode ser lido pela própria pessoa;
   - com a cobrança ligada, o próprio banco recusa registros novos de quem não está no teste grátis nem pagou
     (antes só a tela barrava). Apagar dados continua sempre liberado.
   Testadas no simulador do console do Firebase: ler dados de outra pessoa (negado), gravar o início do teste
   com a data de hoje (permitido), com uma data futura (negado), registro de refeição com a cobrança desligada (permitido).

## Pix (adicionado em 14/12/2026)
- Função nova `netlify/functions/mp-pix.mjs`: gera o QR Code pela **API de Orders** do Mercado Pago, com validade de
  30 minutos. Cada Pix paga 1 período (1 mês ou 1 ano), sem renovação automática. Pagar de novo antes de vencer soma
  o novo período ao final do atual.
- O acesso só é liberado quando o Mercado Pago confirma: pela tela do QR Code (que consulta sozinha a cada 5 segundos)
  ou pelo aviso (webhook). Avisos repetidos não somam dois períodos. Pix vencido vira "cancelado"; dinheiro devolvido
  retira o acesso daquele Pix.
- `mp-consultar`, `mp-cancelar` e `mp-webhook` agora entendem Pix. O cartão continua igual.
- Testes: `node --test testes-pagamentos/pagamentos.test.mjs` (23 testes de Pix e cartão, com Mercado Pago, Firestore e
  login simulados; nada real é tocado).
- **Teste no Mercado Pago de verdade (ambiente de testes, 14/12/2026):**
  - Pix (`testes-pagamentos/sandbox.mjs`): a função gerou o QR Code pela API real, o Pix de teste foi aprovado e a
    consulta liberou o acesso por 30 dias. O cancelamento de uma order também foi testado na API real.
  - Cartão (`testes-pagamentos/sandbox-cartao.mjs`): `mp-assinar` criou a assinatura e o link do checkout na API real;
    com o cartão de teste, a cobrança foi aprovada, `mp-consultar` liberou o acesso por 30 dias e `mp-cancelar`
    cancelou no Mercado Pago mantendo o acesso até o fim do período pago.
  - Não testado de verdade: o aviso (webhook), porque o Mercado Pago só consegue avisar um site publicado. A
    conferência da assinatura secreta está nos testes simulados.

## Velocidade de abertura (adicionado em 14/12/2026)

Nos dois apps, sem mudar nenhuma tela (comparação pixel a pixel igual, em português e inglês):

- **Traduções sob demanda:** quem usa o app em português não baixa mais os dicionários de inglês (cerca de 690 KB no MeuTreino e 430 KB no MeuPrato, sem compressão). Em inglês, os dicionários continuam chegando antes do app, mas sem travar a primeira pintura. O `i18n-v3.js`, que o MeuTreino baixava 7 vezes, agora vem uma vez só. Trocar o idioma com o app aberto baixa os dicionários antes de traduzir.
- **Código em partes:** a tela de entrada fica no arquivo principal; as telas do app vêm num arquivo à parte (`Telas-*.js` no MeuTreino, `AppConta-*.js` no MeuPrato). Quem já entrou neste aparelho baixa as duas partes juntas, na abertura. Visitantes veem a entrada antes, e as telas chegam logo depois. O painel do administrador do MeuPrato (`TelaAdmin-*.js`) só é baixado por administradores.
- **React e Firebase em arquivos próprios** (`react-*.js`, `firebase-*.js`): numa atualização futura do app, o navegador reaproveita a cópia que já tem (o `_headers` guarda `/assets/*` por 1 ano).
- **Sem internet antes de as telas terem sido guardadas:** aparece "Não foi possível carregar o app" com o botão "Tentar de novo", em vez do carregamento sem fim.

Medição local (celular simulado, processador 4 vezes mais lento, compressão gzip como no Netlify, mediana de 3 aberturas, em português):

| | MeuTreino antes | MeuTreino depois | MeuPrato antes | MeuPrato depois |
|---|---|---|---|---|
| Baixado | 759 KB | 494 KB | 498 KB | 330 KB |
| 1ª pintura no 4G | 1,5 s | 0,8 s | 1,1 s | 0,9 s |
| Tela de entrada no 4G | 1,7 s | 1,1 s | 1,6 s | 1,1 s |
| Tela de entrada no 3G | 4,7 s | 2,1 s | 3,7 s | 2,1 s |
| Início pronto, conta já usada no aparelho, 4G | 2,1 s | 1,8 s | 1,5 s | 1,4 s |
| Início pronto, conta já usada no aparelho, 3G | 5,1 s | 3,3 s | 3,9 s | 2,9 s |

Em inglês o tempo total fica parecido com o de antes (os dicionários continuam necessários); a primeira pintura fica mais rápida.

Depois de publicar, confira: abrir o app em português e ver, na aba Rede do navegador, que nenhum `i18n-dic.js` foi baixado; trocar para inglês e ver os textos traduzidos.

## Modo foco no treino (adicionado em 14/12/2026)

- **Botões − e + da carga** (desde a revisão de 14/12, pequenos e dentro do campo da carga da próxima série, sem linha extra; as próximas séries já mostram a carga da série anterior e, ao concluir sem digitar, repetem essa carga), com o passo do equipamento: barra e halteres 2 kg, kettlebell 4 kg, máquinas e polias 5 kg, caneleira 1 kg (em libras: 5, 10, 10 e 2,5). Partem do que está escrito, da carga sugerida ou da série anterior; na barra vazia, o primeiro + põe 20 kg (45 lb). Digitar continua valendo.
- **Aquecimento específico recolhido** depois da 1ª série do exercício (toque para rever).
- **Ao terminar um exercício, a tela desce sozinha até o próximo.**
- **A foto do próximo exercício já fica baixada** (e guardada para usar sem internet).

## Salvo ou aguardando internet (adicionado em 14/12/2026)

Nos dois apps:
- **As telas não esperam mais o servidor sem internet.** Antes, concluir o treino sem sinal deixava o resumo esperando a confirmação do servidor, que só vinha com a internet de volta. Agora a gravação fica no aparelho na hora e a tela segue. Com internet, o app ainda espera a confirmação por até 4 segundos, para que uma recusa do servidor apareça como erro.
- **Aviso de sem internet com o número de alterações guardadas no aparelho**, "Enviando alterações…" quando o envio passa de 2 s, e "Tudo salvo na sua conta." quando tudo que estava pendente chega. O aviso fica acima da barra do cronômetro durante o treino.
- **Concluir o treino sem internet**: o resumo abre normalmente, com o aviso de que o treino será enviado quando a conexão voltar.
- **Sair da conta com alterações não enviadas** pede confirmação (sair apaga a cópia do aparelho, e elas se perderiam).
- O app nunca recarrega a página no meio do treino; o treino em andamento e o cronômetro continuam guardados no aparelho.

## Sem teste grátis (adicionado em 14/12/2026)

O padrão passou a ser **0 dias de teste**, nos dois apps, nas funções de pagamento (`mp-assinar`, `mp-pix`) e nas regras do Firestore. Com a cobrança ligada, a conta nova vê direto a tela "Assine para continuar" ("Escolha um plano para usar o MeuPrato/MeuTreino"); o aviso "Teste grátis: faltam X dias" não aparece; a oferta para novos assinantes vale pelos dias configurados a partir da criação da conta. O Perfil e a demonstração continuam livres.

**Atenção:** se o documento `config/vendas` do Firestore já tiver `diasTeste: 7` gravado (o painel grava esse campo ao salvar "Teste e oferta"), o valor gravado vence o padrão. Para valer de fato: em Admin > Planos e pagamentos, ponha **Dias de teste grátis = 0** e salve. Isso muda o site no ar na hora; o ideal é fazer junto com a publicação desta versão (a versão atual do Netlify mostraria "Seu teste grátis terminou" para contas novas). Quem estiver no meio do teste nesse momento perde os dias restantes.

## CPF obrigatório para pagar (adicionado em 14/12/2026)

- Antes do Pix ou do cartão, o app confere o CPF da conta (`privado/{uid}`). Sem CPF válido, abre "Informe seu CPF para pagar" e só segue depois de salvar; Cancelar não paga.
- `mp-pix` e `mp-assinar` também recusam sem CPF válido (erro 400 "Para pagar, informe seu CPF."), antes de falar com o Mercado Pago. No Pix, o CPF vai como identificação do pagador.
- Criar conta, usar a demonstração e as vendas de teste do administrador continuam sem CPF.
- O Perfil do MeuPrato ganhou o cartão "Dados para pagamento" (ver, alterar ou apagar o CPF), como o do MeuTreino.
- As regras do Firestore para `privado/{uid}` (já nesta pasta) precisam estar publicadas antes desta versão, senão salvar o CPF falha e ninguém consegue pagar.

## Tela de entrada no celular (adicionado em 14/12/2026)

No celular, o formulário e a demonstração ficavam abaixo da primeira tela. Agora o topo tem "Criar conta" (leva ao formulário já em criar conta), "Ver a demonstração" e "Já tenho conta: entrar". No computador nada muda (comparação pixel a pixel igual).

## Acabamento visual (adicionado em 14/12/2026)

Feito com o ChatGPT (auditoria das telas) e o Nano Banana (proposta em imagem), em `src/styles/components/visual-2026-12.css` (um por app). Só aparência:
- Card da aba Treinos que ficava branco no tema escuro agora segue o tema.
- Horário e calorias da refeição (Plano) legíveis no tema escuro.
- Botões com cantos de 12 px (cápsula só em chips, tags e seletores), toque com leve retorno e contorno de foco para teclado.
- Aviso da demonstração discreto e com o texto inteiro (antes cortado com "…").
- Próxima refeição no Início do MeuPrato com botões brancos/contorno no lugar do verde-limão.
- Figura decorativa menor na tela de entrada do celular; números alinhados em cronômetros e metas.
Comparação: `materiais/visual-2026-12/Visual antes e depois.jpg`.

## Apito com a tela bloqueada (adicionado em 14/12/2026)

Botão de cadeado na barra do cronômetro (opcional, desligado por padrão). Ligado, cada descanso toca uma faixa de áudio silenciosa que termina no apito: o áudio continua com a tela bloqueada, então o apito toca. Pausar, pular ou mudar o tempo refaz ou para a faixa. Efeito colateral avisado na tela: pausa a música de outros apps durante o descanso. No iPhone, o app instalado na tela de início pode parar o áudio ao bloquear (limitação do iOS); pelo Safari funciona melhor. A tela continua ligada durante o treino (já existia; no app instalado no iPhone, só a partir do iOS 18.4).

## Botão "Registrar" no centro da barra (adicionado em 15/12/2026)

Nos dois apps, um botão "+" no centro da barra de baixo (celular) e "Registrar" no topo do menu lateral (computador) abrem a folha "O que você quer registrar?". Os botões "Registrar" que ficavam nas sub-abas (Treino/Cardio/Exercícios e Progresso/Avaliação/Metas) foram retirados.

## "Trocar ou criar dieta" (adicionado em 15/12/2026)

Na aba Plano do MeuPrato, logo acima de "Ajustes: refeições, alergias e novo plano", um cartão no mesmo formato do "Trocar ou criar treino" do MeuTreino ("Atual: kcal · refeições · objetivo"). Ele chama a mesma geração de plano (com os avisos e a confirmação de sempre; o plano atual vai para o histórico). O botão "Gerar novo plano" dentro de Ajustes continua no lugar.

## Antes de publicar
- **Mercado Pago › Suas integrações › sua aplicação › Webhooks:** além dos eventos de assinatura que já estão ligados,
  marcar os eventos **Pagamentos** (sem ele, um estorno no cartão pode não retirar o acesso) e **Order (Mercado Pago)**. A URL continua a mesma (`.../.netlify/functions/mp-webhook`). Sem isso o Pix
  ainda funciona enquanto a pessoa está com a tela do QR Code aberta, mas não libera sozinho se ela fechar a tela.
- **Nunca** cadastrar a variável `MP_TESTE_NOME` no Netlify: ela só existe nos testes (faz o Pix de teste ser aprovado).
- **Modo de teste de vendas** (`config/vendas.teste = true`): deixa qualquer pessoa criar uma assinatura simulada.
  Desligar antes de começar a cobrar de verdade.
- Depois de publicar: fazer um Pix de verdade de um valor baixo (ex.: um plano de teste de R$ 1,00) e conferir que o
  acesso foi liberado e que apareceu em Pagamentos no painel Admin.

## Como publicar (ordem)
1. **Regras do Firestore:** console do Firebase › Firestore › Regras › colar o conteúdo de `firebase/firestore.rules`
   › Publicar. São compatíveis com o site de hoje e com o novo, então podem ir antes.
2. **Funções de pagamento:** Netlify, projeto do MeuPrato. Gasta créditos. Em 23/12 foi enviado um
   arquivo .zip com o conteúdo de `meuprato/` em Deploys, e as 9 funções foram publicadas junto.
3. **Páginas dos dois apps:** deixe `nova-versao` igual ao `main` e rode `hospedagem/publicar.sh` no Cloud Shell.
4. Testar com a sua conta: entrar, sair (e entrar de novo), consentimento numa conta nova, um registro de refeição,
   um treino, o painel Admin.

## Se algo der errado
- Netlify: em Deploys, abrir o deploy anterior e clicar em "Publish deploy".
- Firebase: em Regras, a lista à esquerda guarda as versões anteriores (a de hoje é de 25/11/2026).

## Dez/2026: "Ajustes" saiu da aba Plano; "Trocar ou criar" no mesmo lugar nos dois apps
- MeuPrato: o cartão "Ajustes: refeições, alergias e novo plano" saiu da tela. O botão "Trocar ou criar dieta" abre uma janela com objetivo, refeições por dia, meta diária, alergias e "Gerar novo plano". O aviso de alimentos alérgicos no plano continua na tela, com "Atualizar o plano".
- MeuTreino: "Trocar ou criar treino" agora fica logo abaixo do cartão do treino (antes ficava no fim da lista de exercícios).

## Dez/2026: botão para ver a senha
- Login dos dois apps e janela "Apagar minha conta": botão de olho no campo de senha para mostrar ou esconder o que foi digitado.

## Dez/2026: correção do erro nas funções de pagamento (MeuTreino não conseguia pagar)
- O pré-voo do navegador (OPTIONS) respondia 204 com corpo '' e o Node recusava ("Invalid response status code 204"). Como o MeuTreino chama as funções do MeuPrato de outro endereço, o navegador bloqueava o pagamento. Agora o corpo é `null`. Teste novo em testes-pagamentos.

## Dez/2026: hospedagem no Firebase + troca Prato/Treino
- Páginas no Firebase Hosting (meuprato-app.web.app e meutreino-br.web.app), sem selo e sem limite de publicações. Ver hospedagem/LEIA.md.
- A troca "Prato / Treino" no topo agora leva ao site certo em cada hospedagem (antes só funcionava no ambiente de teste do GitHub).
- Funções de pagamento aceitam também meuprato-app.web.app e meutreino-br.web.app, e o checkout do cartão volta para o mesmo site de onde a pessoa veio.
- Firebase Authentication: domínios meuprato-app.web.app e meutreino-br.web.app autorizados (15/12/2026).
- MeuTreino com um laranja só (#C2410C no claro, #E8551F no escuro); vermelho só para erro. Vendas de teste desligadas em config/vendas (15/12/2026).

## Dez/2026: "Continuar com Google"
- Botão na tela de entrar dos dois apps (entra ou cria a conta). Google ligado em Firebase Authentication (nome público "MeuPrato e MeuTreino").
- Conta só com Google não tem senha: em "Apagar minha conta" a confirmação é pela janela do Google.
- Endereço oficial das páginas (canonical e og) agora é o do Firebase (web.app).

## Dez/2026: aviso do Pix sem precisar do painel do Mercado Pago (PUBLICAR NO NETLIFY DEPOIS DE 23/12)
- mp-pix manda `notification_url` em cada Pix: o Mercado Pago avisa o mp-webhook quando o Pix é pago, mesmo com o app fechado. Assinado com a mesma MP_WEBHOOK_SECRET que já está no Netlify.
- Gasta 15 créditos do Netlify: publicar só depois que os créditos renovarem (23/12).

## Dez/2026: tema "Impact" (EM AVALIAÇÃO, não está ligado no site principal)
- Estilo brutalista (papel, preto, bordas de 2px, cantos retos, Barlow Condensed + Space Grotesk; limão no MeuPrato, vermelho no MeuTreino).
- Liga sozinho só no ambiente de teste (github.io) ou com ?tema=impact; ?tema=padrao volta ao normal. No Firebase continua o visual atual até decidir.
- Arquivos: styles/components/tema-impact.css (nos dois apps) e o script no começo do index.html.

## Dez/2026: navegação (no ambiente de teste; ainda não no Firebase)
- Título de cada tela na aba do navegador ("Plano · MeuPrato"), anunciado por leitores de tela.
- Voltar a uma aba devolve a pessoa ao ponto onde estava nela (menos na tela de treino, que vai ao exercício da vez).
- Tocar na aba que já está aberta leva ao topo.
- No celular, a barra do topo se recolhe ao rolar para baixo e volta ao rolar para cima; as sub-abas (Treino/Cardio/Exercícios e Progresso/Avaliação/Metas) ficam fixas ao rolar.
- Áreas de toque de pelo menos 44 px (troca Prato/Treino, sub-abas, idioma, Sair da demonstração, campos, botões de abrir refeição, ícones de ajuda).
- Código: shared/ui/navegacao.ts (+ testes) e o fim de components/partes.css.

## Calorias por foto: como ligar (hoje está DESLIGADA)
Só funciona com as duas travas abertas: a variável `ANTHROPIC_API_KEY` no Netlify **e** o campo `fotoPrato` = `true` (booleano) no documento
`config/vendas` do Firestore. Sem elas, o botão não aparece e o servidor recusa qualquer pedido. Cada passo precisa do ok do Johnny:
1. Conta paga em platform.claude.com, com um limite mensal de gasto, e a chave cadastrada só no Netlify.
2. Atualizar os termos: envio da foto à Anthropic (Estados Unidos) e o registro de uso `foto_uso` (código da conta e dia), que fica depois de apagar a conta.
3. Publicar as funções no Netlify (gasta créditos) e as páginas no Firebase.
4. Testar com fotos reais, conferindo gramas, tempo de resposta e custo, e só então deixar `fotoPrato` ligado. O campo vale para todos os assinantes adultos.
Para desligar na hora: `fotoPrato` = `false`.
