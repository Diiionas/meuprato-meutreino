# Estado atual

Atualizado em 01/01/2027. Mantenha em uma página: substitua o que mudou, não acumule histórico.
Este arquivo é público: não coloque chaves, dados pessoais, preços em estudo nem planos de negócio.

## No ar hoje (conferido em 01/01/2027)
- **A cobrança está LIGADA** desde 24/12, por decisão do Johnny: sem plano ativo, o app fica bloqueado (sem teste grátis).
- **As vendas estão abertas** desde 29/12, por decisão do Johnny (Admin > Planos e pagamentos > "Vendas abrem em"). Lançamento na segunda, 4 de janeiro.
- Páginas no Firebase e funções de pagamento no Netlify: versão do PR 24, publicada em 27/12 a partir de `nova-versao`
  (`index-B0jZZrqU.js` no MeuPrato e `index-BCvg8Pe2.js` no MeuTreino).
- Evento "Pagamentos" ligado no Mercado Pago; compra e estorno reais já feitos.

## Pronto
- Os dois apps migrados para React e TypeScript, em `app-react/`.
- Páginas no Firebase Hosting: meuprato-app.web.app e meutreino-br.web.app.
- Funções de pagamento (cartão e Pix) no código, em `pronto-para-publicar/meuprato/netlify/`. Rodam no Netlify.
- Correções feitas pelo Codex em 16 e 17/12 (uso sem internet, navegação, traduções) e registro rápido de alimento,
  já reunidos aqui com os planos por período. Publicado em 23/12.
- Ambiente de testes no GitHub Pages: diiionas.github.io/meuprato-meutreino/ (pagamentos não funcionam lá).
- Redesign dos dois apps (PR 7), publicado em 23/12. Falta testar em aparelhos reais.
- Descanso do MeuTreino (PR 8 e ajuste de 22/12): no ar desde 27/12 está sem som no fim
  do descanso; o apito volta com o pacote do lançamento. No celular, carga e repetições usam um teclado do próprio app, com − e +. Montado em
  `docs/treino/` e publicado no Firebase em 23/12. Falta conferir num iPhone com música tocando.
- Correções do diagnóstico de 22/12 (PR 10, com o cardio por nível do PR 9): cardio sem trechos fortes para gestantes e
  pressão alta; apps abrem no idioma do aparelho; textos de Pix, termos e demonstração; Story e Reel da oferta com a
  abertura das vendas em 4 de janeiro. Publicado em 23/12.
- Pagamento (PR 11): compra do segundo app, estorno no cartão e vagas da oferta. Publicado em 23 e 24/12.
- Cupons de colaboradores (PR 3, no `main` e montado em `pronto-para-publicar/`): 10% de desconto no 1º período,
  comissão de 20% só na 1ª compra confirmada pelo Mercado Pago, estorno cancela, painel no admin e no Perfil.
  Funções, regras do Firestore e páginas publicadas em 23/12. Falta um teste de compra real com cupom.

- Publicação de 23/12/2026: tudo saiu do commit `c269316` (`main` igual a `nova-versao`). No admin, foram criados os planos
  recomendados e a oferta de lançamento com vagas limitadas.
- Publicado em 27/12 (PR 24, com os PRs 21, 22 e 23): 3 dias de tolerância no cartão, aviso do e-mail do Mercado Pago, troca de
  idioma PT/EN, "Ver dicas", pausa das vendas com data, termo de 12 a 17 anos (o responsável autoriza, contrata e paga),
  "Dados de quem vende" no Admin e nomes em inglês.

## Em andamento
- **Pacote completo montado em 01/01/2027: `docs/` e `pronto-para-publicar/` estão iguais ao código.** Tudo o que os itens abaixo
  listam como "falta `pronto-para-publicar/`" já está lá. Falta o Johnny testar e dizer "pode publicar" (só Firebase, os dois apps).
- **Correções do diagnóstico de 01/01** (testes em `lancamento0101.test.ts`): MeuTreino mostra o Perfil (termos, plano, apagar conta) a
  quem ainda não respondeu o questionário; assinatura trimestral e semestral com o período certo no Perfil; "Como você está hoje?" não
  abre mais por cima de outra janela; convite para instalar volta a cada 14 dias, não a cada abertura; Novidades de janeiro; botão
  "Começar agora" visível; título "Recuperação" sem sobreposição; altura em metros aceita; `robots.txt` do pacote libera a busca.
- **Revisão dos exercícios (01/01)**, em `src/domain/treino/dados/correcoes.ts`: 16 músculos principais e 13 passo a passo
  corrigidos, 8 ilustrações trocadas e tradução conferida em toda a biblioteca (`correcoes.test.ts`). Ilustrações ainda fracas:
  `pant_balanco`, `flexao_relogio` e `alonga_quad_deitado`. No MeuPrato, alergia a soja e a glúten também tira produtos prontos
  que costumam levar (hambúrguer, linguiça, óleo de soja).
- O Admin publicado (versão de 27/12) lê os dados várias vezes ao abrir; corrigido no PR 38, chega com o pacote.
- Decisões de 01/01: os termos citam o CPF na lista de dados; a demonstração não mostra mais o "Painel do admin".
- **Pacote do lançamento (29/12), montado em `pronto-para-publicar/meutreino/` e ainda não publicado.** No MeuPrato só
  saem o campo do aviso no Admin e uma frase dos termos. Netlify e regras do Firestore não mudam. Contém:
  - apito do descanso de volta (decisão do Johnny em 29/12): toca junto com a música, só com o app aberto. A notificação saiu.
    No teste de 29/12 num iPhone o apito não tocou com música; em 30/12 o áudio passou a ser refeito ao voltar de outro app, mas continuou falhando no site de testes. Em 01/01 a troca
    do áudio passou a esperar um toque (o iPhone só liga áudio novo assim) e, sem toque, o áudio antigo é reativado. Montado em
    `docs/treino`; falta testar no iPhone e levar para `pronto-para-publicar/`;
  - cardio junto ao treino (PR 27): última linha da ficha, no Hoje e no treino em andamento, com botão de registrar. Sem trechos
    fortes; não aparece para quem marcou que não quer cardio. Regras em `src/domain/treino/cardioTreino.ts`;
  - aviso de exercício em branco ao tocar em "Concluir treino" (PR 28). Regra em `src/domain/treino/exerciciosEmBranco.ts`;
  - perto de 10 séries por músculo na semana, na musculação tradicional (PR 26, `src/domain/treino/equilibrio.ts`). Treinos já
    salvos só mudam quando a pessoa monta outro;
  - Alongamentos: o botão de remover mostrava "undefined" (faltava o ícone "x"), em português e em inglês.
  - resultado do cupom em letra grande na tela de planos dos dois apps ("Cupom aplicado", "Cupom recusado" com o motivo, ou
    "Cupom não conferido" quando falta internet ou login), também em inglês. Só a tela; as funções de pagamento não mudaram.
- PR 1: diário fotográfico (rascunho).
- **Correções de 30/12 (PR 31, junto com o cupom):** "Cargas paradas" só mostra exercícios do treino atual; o pós-treino não
  repete a prancha nem o que já está no treino; na barra assistida, progredir passou a ser diminuir a ajuda (e ela não conta
  recorde nem kg levantados); posições paradas não falam mais em subir e descer; aviso "Procure um profissional" legível no
  tema escuro; cartão do colaborador também no Perfil do MeuTreino. O MeuPrato do site de testes voltou a ficar em dia.
- **Treinos por estilo (30/12), montado em `docs/treino/`:** falta conferir, montar em
  `pronto-para-publicar/` e publicar. Calistenia sem polia nem
  halter e com pistola/shrimp no avançado; Funcional com um par a mais (braços + glúteo ou posterior) e circuito final diferente
  a cada dia; saltos fora para quem tem bloqueio (gestação, joelho, impacto), também em treinos já salvos. As outras regras só
  valem em planos novos (`bib` 3). Testes em `estilos3012.test.ts`. Cross, Híbrido e Circuito esperam decisão.
- **Cuidados no seu treino:** o quadro pode ser fechado (o título continua na tela). Volta aberto a cada 14 dias e quando a
  saúde informada ou o treino mudarem.
- **Trocar treino só pelo estilo e textos enxutos (30 e 31/12), montado em `docs/`; falta `pronto-para-publicar/` e publicar:** a
  pessoa escolhe só o estilo e o app monta o resto com o perfil. A tela mostra uma frase por estilo e o selo "sugerido" (regras em
  `src/domain/treino/sugestao.ts`; com cuidado de saúde, sempre o Tradicional). Explicações longas foram cortadas nos dois apps;
  avisos de saúde ficaram. No MeuTreino, o texto antigo segue em `enx()` só para a comparação com o original.
- **Questionário rápido nos dois apps (31/12), montado em `docs/`; falta o Johnny testar, `pronto-para-publicar/` e publicar:** uma pergunta
  por tela e o plano pronto no fim (MeuTreino 7, MeuPrato 6). Pula o que o outro app já respondeu. No MeuTreino, o estilo sugerido já vem
  escolhido no primeiro treino e dá para trocar; quem já tem treino cai num resumo e muda só um item. No MeuPrato, os campos
  opcionais ficam nos cartões do Perfil. Perguntas de segurança e bloqueios iguais. Regras em `src/domain/treino/questionario.ts` e
  `src/domain/cadastro/questionario.ts`.
- **Correções da ronda (31/12), montado em `docs/`; falta o Johnny testar, `pronto-para-publicar/` e publicar:** painel conta só
  assinatura contratada e não entra em laço; treino esquecido pergunta antes de recomeçar; nível da corrida vem das corridas
  registradas (`nivelCorrida`); dor lombar que desce tira corrida e saltos (`lombarDesce`). Testes em `ronda3112.test.ts`.
  Falta um nutricionista conferir a faixa de carboidrato e um profissional de Educação Física os cortes da corrida.
- **Ajustes restantes da ronda (31/12), montado em `docs/`; falta o Johnny aprovar o PR e publicar:** na escolha de plano o
  Pix vem primeiro e em destaque (cartão ao lado, só a ordem e a cor dos botões mudaram); `robots.txt` dos dois apps libera a
  busca. Séries de peito medidas em 600 planos novos do estilo tradicional: com 60 min ou mais e 3 dias ou mais, de 9 a 12 por
  semana. Com 2 dias ou 30 min ficam abaixo de 10, porque não cabem no tempo. Plano já salvo não muda sozinho.
- **"Revisões sugeridas" fora da tela Hoje (31/12), montado em `docs/prato`; falta `pronto-para-publicar/` e publicar:** peso antigo
  vira "Atualizar peso" no quadro de peso; as sugestões ficam em uma linha no alto de Metas, com um ponto na aba Progresso e um X que
  dispensa por 2 semanas. As regras não mudaram. Tela em `src/features/metas/Revisoes.tsx`.
- **Código de barras pela câmera no iPhone (31/12), montado em `docs/prato`; falta o Johnny testar, `pronto-para-publicar/` e publicar:**
  o iPhone não tem leitor de código no navegador; agora o app usa o ZXing (biblioteca aberta `zxing-wasm`, cerca de 1 MB, baixada só ao abrir
  a câmera), e a imagem não sai do aparelho. Código em `src/features/dieta/leitorCodigo.ts`.
- **Calorias por foto (31/12): pronta no código e DESLIGADA, por decisão do Johnny.** Ninguém vê o botão. A IA (Claude) sugere alimentos e
  gramas, a pessoa corrige e a tabela do app calcula. Só assinantes de 18 anos ou mais, 5 fotos por dia, com autorização; a foto não é
  guardada. Função `foto-prato.mjs`, tela `src/features/registro/FotoDoPrato.tsx`. Ainda não foi testada com a IA de verdade. Para ligar: `PUBLICAR.md`.
- **Busca de alimento e código de barras fora da tela Hoje (31/12), montado em `docs/prato`:** a barra fixa cobria a refeição; agora ficam
  só no botão + do topo. O Johnny vai decidir depois onde a busca volta a aparecer.
- **Troca de exercício (01/01), montado em `docs/treino`; falta o Johnny testar, `pronto-para-publicar/` e publicar:** a lista abre com os
  mais parecidos (músculo, movimento, equipamento, nível) e marca o que já está no treino. A faixa de repetições só muda quando a do treino não
  serve ao exercício novo (ex.: 6–8 no supino vira 10–12 no crucifixo), só naquele local, e volta ao desfazer. Circuitos, reforços e séries por
  tempo não mudam. Regras em `src/domain/treino/troca.ts`. Falta um profissional de Educação Física conferir as faixas.
- **Segunda opinião (ChatGPT, 01/01), corrigido:** tirar uma alergia apagava outra escrita junto ("leite e ovo"); plurais e outros nomes
  ("camarões", "ovos", "caseína") não tiravam o alimento; alergia não reconhecida agora gera aviso; prancha e outros exercícios por tempo
  sugeriam segurar mais mesmo com dor alta; "1h30" de treino contava 60 min (20 min no MeuTreino) na água; ajuste manual recusa proteína que
  não cabe nas calorias. Testes em `segundaOpiniao0101.test.ts`.
- **Privacidade (01/01), falta publicar:** a frase "só você tem acesso" virou a versão exata (o administrador vê nome, e-mail, uso, assinatura e
  comentários). Apagar a conta remove também os comentários e para com aviso se algo falhar (`src/services/dados/apagarConta.ts`). Exige publicar
  `firebase/firestore.rules` **antes** dos apps; sem isso a conta é apagada, mas os comentários ficam e o app avisa.
- **Ilustrações:** `alonga_quad_pe` já foi trocada. `alonga_quad_deitado`, `pant_balanco` e `flexao_relogio` ficam como estão (decisão do Johnny).

## Pendente
- Testar o apito do descanso num iPhone, com música.
- Antes do lançamento: testar no iPhone a tela de bloqueio com uma conta sem plano e fazer a compra de teste.
- `docs/divulgacao/` (textos, Story e Reel) ainda diz 4 de janeiro: a arte e a narração precisam ser refeitas junto com o texto.
- Duas correções de CSS que não chegaram ao repositório: primeira letra das datas e quebra de linha na tela de
  recuperação de senha.
- MeuTreino: "Trocar ou criar" foi para o topo de Treinos no redesign. Falta conferir a escolha do tipo de treino.

## Atenção
- `npm run dev:treino` abre em branco (o caminho do `main.tsx` não é servido). Para ver o MeuTreino, use `npm run build` e
  `npm run preview:treino`.
- Os sites no ar desde 23/12/2026 saíram deste repositório. A versão de 17/12, feita numa pasta do Codex no PC, está no branch
  `backup/pc-codex-2026-12-21`. Não junte esse branch direto no `main`: ele remove a tela de planos por período.
- `hospedagem/publicar.sh` publica o branch `nova-versao`, não o `main`. Atualize esse branch antes de publicar.

## Onde achar detalhes
- Publicação e configuração: `pronto-para-publicar/PUBLICAR.md` e `hospedagem/LEIA.md`
- Arquitetura do código: `app-react/README.md`
- Histórico da migração: `app-react/MIGRACAO.md`
