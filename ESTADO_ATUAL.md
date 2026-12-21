# Estado atual

Atualizado em 21/12/2026. Mantenha em uma página: substitua o que mudou, não acumule histórico.
Este arquivo é público: não coloque chaves, dados pessoais, preços em estudo nem planos de negócio.

## Pronto
- Os dois apps migrados para React e TypeScript, em `app-react/`.
- Páginas no Firebase Hosting: meuprato-app.web.app e meutreino-br.web.app.
- Funções de pagamento (cartão e Pix) no código, em `pronto-para-publicar/meuprato/netlify/`. Rodam no Netlify.
- Ambiente de testes no GitHub Pages: diiionas.github.io/meuprato-meutreino/ (pagamentos não funcionam lá).

## Em andamento (pull requests abertos)
- PR 1: diário fotográfico do MeuPrato (rascunho).
- PR 2: nova interface do MeuTreino (rascunho).
- PR 3: planos e cupons de colaboradores. Mexe em pagamento e nas regras do Firestore.

## Pendente
- Publicar as funções do Netlify e as páginas do Firebase, cada passo com a confirmação do Johnny.
- Duas correções de CSS que não chegaram ao repositório: primeira letra das datas e quebra de linha na tela de
  recuperação de senha.
- MeuTreino: "criar novo treino" está escondido demais e falta poder escolher o tipo de treino.
- A cobrança continua desligada até decisão do Johnny.

## Atenção
- `hospedagem/publicar.sh` publica o branch `nova-versao`, não o `main`. Em 21/12/2026 ele estava 3 commits atrás.
  Confira os dois antes de publicar.

## Onde achar detalhes
- Publicação e configuração: `pronto-para-publicar/PUBLICAR.md` e `hospedagem/LEIA.md`
- Arquitetura do código: `app-react/README.md`
- Histórico da migração: `app-react/MIGRACAO.md`
