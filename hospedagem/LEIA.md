# Hospedagem no Firebase (dez/2026)

Os dois sites (páginas) ficam no Firebase Hosting do projeto `nutricao-johnny`, sem selo e sem limite de publicações.
As funções de pagamento continuam no Netlify (meuprato-app.netlify.app/.netlify/functions/...).

Publicar (no Cloud Shell do console do Firebase, que já entra na conta):

    git clone --depth 1 -b nova-versao https://github.com/Diiionas/meuprato-meutreino.git && cd meuprato-meutreino
    firebase deploy --only hosting --project nutricao-johnny

A configuração fica em `firebase.json`, na raiz do repositório. Os alvos `prato` e `treino` são ligados aos sites `meuprato-app` e `meutreino-br` pelo `publicar.sh`.
