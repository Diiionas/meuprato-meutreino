# MeuPrato e MeuTreino

Arquivos dos dois apps e o material de apoio.

Comece por `ESTADO_ATUAL.md` (o que está pronto e o que falta). As regras para o Claude ficam em `CLAUDE.md`.

## Pastas

- `app-react/`: código atual dos dois apps, em React e TypeScript.
- `pronto-para-publicar/`: o que vai ao ar, com as funções de pagamento atuais (`meuprato/netlify/functions`) e o guia `PUBLICAR.md`.
- `firebase/` e `firebase.json`: regras do banco e configuração da hospedagem.
- `hospedagem/`: como publicar as páginas no Firebase.
- `testes-pagamentos/`: testes das funções de pagamento.
- `sites/meuprato/`: versão antiga do MeuPrato (HTML), mantida como referência. As funções de pagamento daqui também são antigas.
- `sites/meutreino/`: versão antiga do MeuTreino (HTML), mantida como referência: 729 exercícios (incluindo máquinas, mobilidade, calistenia, gestantes e terceira idade), alongamentos, aviso de plano e ilustração própria em todos os 729.
- `materiais/Exercicios_MeuTreino.xlsx`: planilha com todos os exercícios, instruções e o prompt de imagem de cada um.
- `materiais/correcoes_imagens/` e `correcoes_imagens_lote2/`: prompts e fotos de referência usados para corrigir imagens.
- `materiais/Pedido_imagens_ChatGPT.txt`: prompts usados para pedir as imagens dos exercícios novos.
- `materiais/previa/`: prints e animação da prévia do MeuTreino.
- `ferramentas/`: scripts usados para montar o MeuTreino (exercícios, alongamentos, aviso de plano, ilustrações).

## Ambiente de testes (GitHub Pages)

- `docs/treino/` e `docs/prato/`: versões novas (modelo A), para testar antes de ir ao Netlify. Não gastam créditos.
- Endereço: https://diiionas.github.io/meuprato-meutreino/ (depois de ativar o Pages em Settings › Pages, branch `main`, pasta `/docs`).
- Login: o domínio `diiionas.github.io` precisa estar em Firebase › Authentication › Settings › Authorized domains.
- Pagamentos não funcionam aqui (dependem da função do Netlify).

## Como publicar

- Páginas dos dois apps: Firebase Hosting. Veja `hospedagem/LEIA.md`.
- Funções de pagamento: Netlify. Veja `pronto-para-publicar/PUBLICAR.md`.

## Segurança

As chaves (Mercado Pago, Firebase) **não** ficam aqui: estão só nas variáveis de ambiente do Netlify. Nunca coloque chaves ou senhas neste repositório.
