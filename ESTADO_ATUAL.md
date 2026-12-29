# Estado atual

Atualizado em 28/12/2026. Mantenha em uma página: substitua o que mudou, não acumule histórico.
Este arquivo é público: não coloque chaves, dados pessoais, preços em estudo nem planos de negócio.

## No ar hoje (conferido em 26/12/2026)
- **A cobrança está LIGADA** desde 24/12, por decisão do Johnny: sem plano ativo, o app fica bloqueado (sem teste grátis).
- **As vendas estão abertas** para qualquer pessoa, com cartão e Pix de verdade. O Johnny decidiu
  em 27/12 pausar as vendas até **3 de janeiro de 2027**; a pausa só vale depois dos passos de "Pausa das vendas" em `PUBLICAR.md`.
- Páginas no Firebase: versão do PR 20 (`index-C24KWqGZ.js` no MeuPrato e `index-Crxgs9p_.js` no MeuTreino).
- Funções de pagamento no Netlify: versão do PR 19 (24/12). A cópia das páginas que fica lá está uma versão atrás do Firebase.
- Evento "Pagamentos" ligado no Mercado Pago; compra e estorno reais já feitos.

## Pronto
- Os dois apps migrados para React e TypeScript, em `app-react/`.
- Páginas no Firebase Hosting: meuprato-app.web.app e meutreino-br.web.app.
- Funções de pagamento (cartão e Pix) no código, em `pronto-para-publicar/meuprato/netlify/`. Rodam no Netlify.
- Correções feitas pelo Codex em 16 e 17/12 (uso sem internet, navegação, traduções) e registro rápido de alimento,
  já reunidos aqui com os planos por período. Publicado em 23/12.
- Ambiente de testes no GitHub Pages: diiionas.github.io/meuprato-meutreino/ (pagamentos não funcionam lá).
- Redesign dos dois apps (PR 7), publicado em 23/12. Falta testar em aparelhos reais.
- Descanso do MeuTreino (PR 8 e ajuste de 22/12): no ar ainda está o apito dentro do app (veja "Aviso do fim do
  descanso" abaixo). No celular, carga e repetições usam um teclado do próprio app, com − e +. Montado em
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

## Em andamento (pull requests abertos)
- Correções antes do lançamento (26/12), montadas em `pronto-para-publicar/` e **ainda não publicadas**:
  - cartão: 3 dias de tolerância no acesso depois do período pago (`TOLERANCIA_CARTAO` em `lib/pagamentos.mjs`). Vai para o Netlify;
  - aviso, antes de pagar no cartão, para usar no Mercado Pago o mesmo e-mail da conta. Vai para o Firebase;
  - troca de idioma PT/EN nos dois apps (inclui o PR 22). Vai para o Firebase. Falta testar num iPhone.
- Pausa das vendas, termo e inglês (27/12), também montado e **não publicado**:
  - campo `abreEm` em `config/vendas` (Admin > Planos e pagamentos > "Vendas abrem em"): antes do dia, a tela e o servidor
    recusam planos novos; no dia, abre sozinho. Precisa das funções no Netlify e das páginas no Firebase;
  - termos e consentimento: de 12 a 17 anos, o responsável legal autoriza, contrata e paga; menores de 12 continuam fora;
  - "Dados de quem vende" no Admin (nome, CPF ou CNPJ, endereço, e-mail), mostrados na tela de planos quando preenchidos;
  - nomes e textos que faltavam em inglês. O teste `nomesIngles.test.ts` acusa exercício ou alimento novo sem tradução.
- Cardio junto ao treino (28/12, no site de testes, **não publicado** no oficial): última linha da ficha, no Hoje e no treino em andamento, com botão de
  registrar. Sem trechos fortes; não aparece para quem marcou que não quer cardio nem em treino que já termina com
  condicionamento. Regras em `src/domain/treino/cardioTreino.ts`. A tela Cardio continua igual.
- Aviso de exercício em branco (28/12, no site de testes, **não publicado** no oficial): ao tocar em "Concluir treino", o MeuTreino lista o que ficou sem
  série feita, preenchido sem marcar ou sem carga, e deixa voltar ou concluir. Regra em `src/domain/treino/exerciciosEmBranco.ts`.
- "Ver dicas" do MeuTreino (PR 21): já no `main`, falta publicar no Firebase. Sai junto com o item acima.
- PR 1: diário fotográfico (rascunho).
- Aviso do fim do descanso (27/12): o apito saiu do MeuTreino. No lugar, uma notificação do celular, que chega com a tela
  apagada ou em outro app. Quem agenda e envia é o servidor em `teste-notificacao/` (Cloudflare, plano grátis, atualizado
  a cada mudança no `main`). O app fala com ele por `src/apps/treino/avisoDescanso.ts`; a pessoa liga em Configurações.
  Só aparece depois de preencher Admin > Planos e pagamentos > "Aviso do descanso" (`servidorAviso` em `config/vendas`).
  No iPhone exige iOS 16.4, app na Tela de Início e internet. Som e atraso num iPhone real ainda não foram medidos.

## Pendente
- Antes de 3 de janeiro: preencher "Dados de quem vende" no Admin, testar no iPhone a tela de bloqueio com uma conta sem
  plano e fazer uma compra com cupom.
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
