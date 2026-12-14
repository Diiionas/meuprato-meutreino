# Nova versão (React) pronta para publicar

Preparada em 14/12/2026 no branch `nova-versao`. **Nada foi publicado** no Netlify nem no Firebase.

## O que tem aqui
- `meuprato/`: site completo do MeuPrato, com `_headers`, `netlify.toml` e as funções de pagamento (`netlify/`).
- `meutreino/`: site completo do MeuTreino (as 2.195 imagens em `ex/` são as mesmas de hoje).
- `../firebase/firestore.rules`: regras novas do Firestore.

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

## Antes de publicar (decisões do Johnny)
- **Pix:** o app novo mostra o botão "Pagar com Pix", mas a função `mp-pix` não existe no Netlify.
  Ou criar a função, ou no Firebase (Firestore › config › vendas) adicionar o campo `pix` = `false` (booleano).
- **Modo de teste de vendas** (`config/vendas.teste = true`): deixa qualquer pessoa criar uma assinatura simulada.
  Desligar antes de começar a cobrar de verdade.

## Como publicar (ordem)
1. **Regras do Firestore:** console do Firebase › Firestore › Regras › colar o conteúdo de `firebase/firestore.rules`
   › Publicar. São compatíveis com o site de hoje e com o novo, então podem ir antes.
2. **MeuPrato:** Netlify › projeto do MeuPrato › Deploys › arrastar a pasta `meuprato/` › Publish.
3. **MeuTreino:** Netlify › projeto do MeuTreino › Deploys › arrastar a pasta `meutreino/` › Publish.
4. Testar com a sua conta: entrar, sair (e entrar de novo), consentimento numa conta nova, um registro de refeição,
   um treino, o painel Admin.
5. Depois de alguns dias sem problemas: copiar estas pastas para `sites/` no GitHub (para `sites/` continuar igual
   ao que está no ar) e juntar o branch `nova-versao` no `main`.

## Se algo der errado
- Netlify: em Deploys, abrir o deploy anterior e clicar em "Publish deploy".
- Firebase: em Regras, a lista à esquerda guarda as versões anteriores (a de hoje é de 25/11/2026).
