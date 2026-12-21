# MeuPrato e MeuTreino

Dois apps web (PWA) integrados: dieta (MeuPrato) e treino (MeuTreino). O dono é o Johnny, iniciante em programação.
Responda sempre em português do Brasil, de forma objetiva, explicando os termos técnicos.

## Antes de começar
- Leia `ESTADO_ATUAL.md` (uma página). Abra outros documentos só se a tarefa precisar.
- Mude só o que foi pedido. Se achar outro problema, avise em vez de corrigir.
- Este repositório é **público**: nada de chaves, dados pessoais ou planos de negócio aqui.

## Regras fixas
1. Não publique nada (Netlify, Firebase Hosting, GitHub Pages, funções de pagamento, regras do Firestore) sem um
   "pode publicar" explícito do Johnny. Atenção: mudar `docs/` no `main` já publica no GitHub Pages.
2. Nunca escreva, mostre ou guarde chaves. Elas ficam só nas variáveis de ambiente do Netlify.
3. A variável `MP_TESTE_NOME` nunca pode existir no Netlify (ela aprova pagamentos de teste).
4. Não ligue a cobrança (campo `bloquear` em `config/vendas`) sem decisão explícita dele.
5. Pagamento, login, regras do Firestore e dados de usuários: explique o risco e peça confirmação antes de mudar.
6. Economize créditos do Netlify: teste localmente ou no GitHub Pages primeiro.
7. É um app educativo de saúde: mantenha os avisos e os bloqueios do plano automático (menores de 12 anos, 1º ano
   após bariátrica). Na dúvida, segurança primeiro.
8. Imagens e vozes de IA não podem se passar por pessoas reais nem por depoimentos.
9. Preço, jurídico, marca e cobrança: apresente 2 ou 3 opções com uma recomendação e espere a decisão dele.

## Onde fica cada coisa
- `app-react/`: código atual dos dois apps (React 19, TypeScript, Vite). É aqui que se programa.
  - `src/domain`: regras puras; `src/domain/treino`: regras do MeuTreino.
  - `src/features`: telas do MeuPrato e partes comuns; `src/apps/treino`: telas do MeuTreino.
  - `src/services`: Firebase; `src/shared`: componentes comuns; `src/styles`: CSS.
- `pronto-para-publicar/`: o que vai ao ar. As funções de pagamento atuais estão em `meuprato/netlify/`.
- `firebase/firestore.rules`: regras do banco. `testes-pagamentos/`: testes de pagamento.
- `docs/`: site de testes do GitHub Pages (é público; não guarde documentação aqui).
- `sites/`: versão antiga, só referência. `materiais/` e `ferramentas/`: apoio (imagens, planilha, scripts).

## Comandos (dentro de `app-react/`)
- `npm install`, `npm run dev` (MeuPrato), `npm run dev:treino` (MeuTreino)
- `npm test` e `npm run build`: rode os dois depois de mudar código e relate o resultado real.
- Pagamentos, na raiz do repositório: `node --test testes-pagamentos/*.test.mjs`

## Cuidados no código
- CSS: a ordem de importação importa, e um teste compara os arquivos com o CSS original.
- Texto com valores deve ser um único nó: {`Água: ${x} de ${y} L`}. Separar quebra a tradução.

## Para gastar menos tokens
- Procure com busca antes de abrir arquivos e leia só o trecho necessário.
- Não abra sem necessidade: `*.map`, `package-lock.json`, `index-antigo.html`, pastas `assets/` e `ex/`,
  `materiais/Pedido_imagens_ChatGPT.txt` e `app-react/src/domain/treino/dados/` (arquivos enormes).
- Não apague `docs/*/index-antigo.html`: os testes comparam o código novo com eles.
- `app-react/MIGRACAO.md` é histórico: busque nele, não leia inteiro.

## Ao terminar
Atualize `ESTADO_ATUAL.md` se algo mudou e diga: o que mudou, como conferir, o que falta e o próximo passo.
