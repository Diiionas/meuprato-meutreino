# Teste da notificação do descanso

O servidor (`servidor.mjs`) também manda o aviso de fim do descanso do MeuTreino: **não apague este projeto da Cloudflare**.
A página é separada do MeuTreino, só para medir no iPhone: o aviso chega com a tela apagada? Faz som? A música continua? Quanto atrasa?
Usa o plano grátis da Cloudflare. Não gasta créditos do Netlify e não mexe no Firebase.

## Pôr no ar (uma vez, de preferência no computador)
1. Crie uma conta grátis em https://dash.cloudflare.com/sign-up. Não precisa contratar plano pago nem ter domínio.
2. No menu, abra **Workers & Pages** e clique em **Create application**.
3. Escolha **GitHub**, entre na sua conta e autorize só o repositório `meuprato-meutreino`.
4. Escolha o repositório e preencha:
   - Nome do projeto: `teste-notificacao` (tem de ser igual, senão a publicação falha)
   - Root directory (pasta raiz): `teste-notificacao`. Pode estar dentro das configurações avançadas.
   - Build command: deixe vazio
   - Deploy command: `npx wrangler deploy`
5. Clique em **Save and Deploy**. No fim aparece um endereço terminado em `workers.dev`.

Nenhuma chave precisa ser criada ou copiada: o servidor gera a dele na primeira visita e a guarda na Cloudflare.

## Testar no iPhone (iOS 16.4 ou mais novo)
1. Abra o endereço no **Safari**, toque em Compartilhar e em **Adicionar à Tela de Início**.
2. Abra pelo ícone novo e toque em **Permitir notificações**.
3. Ponha uma música, tire o iPhone do modo silencioso, escolha o tempo e apague a tela.
4. Volte, responda as perguntas e repita: metade com a tela apagada, metade em outro app. Uns 10 testes bastam.
5. Toque em **Copiar resultados** e cole na conversa.

## Apagar
O aviso do MeuTreino para de funcionar. Na Cloudflare: Workers & Pages, `teste-notificacao`, Settings, Delete. Isso apaga também a chave e os dados.

## Para quem programa
`npm test` roda os testes do servidor. `npm install && npm run dev` abre tudo localmente (sem enviar avisos de verdade ao iPhone).
