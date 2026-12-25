# Estado atual

Atualizado em 25/12/2026. Mantenha em uma página: substitua o que mudou, não acumule histórico.
Este arquivo é público: não coloque chaves, dados pessoais, preços em estudo nem planos de negócio.

## Pronto
- Os dois apps migrados para React e TypeScript, em `app-react/`.
- Páginas no Firebase Hosting: meuprato-app.web.app e meutreino-br.web.app.
- Funções de pagamento (cartão e Pix) no código, em `pronto-para-publicar/meuprato/netlify/`. Rodam no Netlify.
- Correções feitas pelo Codex em 16 e 17/12 (uso sem internet, navegação, traduções) e registro rápido de alimento,
  já reunidos aqui com os planos por período. Publicado em 23/12.
- Ambiente de testes no GitHub Pages: diiionas.github.io/meuprato-meutreino/ (pagamentos não funcionam lá).
- Redesign dos dois apps (PR 7), publicado em 23/12. Falta testar em aparelhos reais.
- Descanso do MeuTreino (PR 8 e ajuste de 22/12): o apito toca junto com a música e nunca a para; a opção de apitar com a
  tela bloqueada saiu, porque parava a música. No celular, carga e repetições usam um teclado do próprio app, com − e +. Montado em
  `docs/treino/` e publicado no Firebase em 23/12. Falta conferir num iPhone com música tocando.
- Correções do diagnóstico de 22/12 (PR 10, com o cardio por nível do PR 9): cardio sem trechos fortes para gestantes e
  pressão alta; apps abrem no idioma do aparelho; textos de Pix, termos e demonstração; Story e Reel da oferta com a
  abertura das vendas em 4 de janeiro. Publicado em 23/12.
- Pagamento (PR 11): compra do segundo app, estorno no cartão e vagas da oferta. Funções publicadas no Netlify em
  23/12, mas testadas só em simulação: falta uma compra real.
- Cupons de colaboradores (PR 3, no `main` e montado em `pronto-para-publicar/`): 10% de desconto no 1º período,
  comissão de 20% só na 1ª compra confirmada pelo Mercado Pago, estorno cancela, painel no admin e no Perfil.
  Funções, regras do Firestore e páginas publicadas em 23/12. Falta um teste de compra real com cupom.

- Publicação de 23/12/2026: tudo saiu do commit `c269316` (`main` igual a `nova-versao`). No admin, foram criados os planos
  recomendados e a oferta de lançamento com vagas limitadas.

## Em andamento (pull requests abertos)
- MeuTreino, "Ver dicas" da tela Hoje: abre uma janela com os exercícios de carga parada e as dicas (antes levava ao topo do
  Progresso). Já montado em `pronto-para-publicar/meutreino/`; falta mesclar e publicar.
- Troca de idioma PT/EN, nos dois apps: o menu abria atrás da janela de Configurações, e quem abria o app em português
  continuava vendo português depois de escolher inglês. Corrigido e montado em `pronto-para-publicar/`; falta mesclar e publicar.
- PR 1: diário fotográfico (rascunho).
- Teste da notificação do descanso com a tela apagada: `teste-notificacao/` (Cloudflare, plano grátis), separado dos apps. Já
  está publicado; falta o Johnny medir no iPhone. Passo a passo em `teste-notificacao/LEIA.md`.

## Pendente
- Antes de abrir as vendas (4 de janeiro): ligar o evento "Pagamentos" nos webhooks do Mercado Pago e testar compra e
  estorno reais de valor baixo.
- Duas correções de CSS que não chegaram ao repositório: primeira letra das datas e quebra de linha na tela de
  recuperação de senha.
- MeuTreino: "Trocar ou criar" foi para o topo de Treinos no redesign. Falta conferir a escolha do tipo de treino.
- A cobrança continua desligada até decisão do Johnny.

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
