# MeuPrato e MeuTreino

Arquivos dos dois apps e o material de apoio.

## Pastas

- `sites/meuprato/`: site do MeuPrato, igual ao que está publicado em https://meuprato-app.netlify.app. Inclui as funções de pagamento (`netlify/functions`).
- `sites/meutreino/`: site do MeuTreino, igual ao publicado: biblioteca de exercícios (incluindo máquinas, mobilidade, calistenia, gestantes e terceira idade), alongamentos e aviso de plano. O total do catálogo aparece na aba **Exercícios**.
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

## Como publicar um site

No Netlify, abra o projeto, vá em Deploys e arraste a pasta do site (ou um .zip dela). Depois clique em **Publish**.

## Segurança

As chaves (Mercado Pago, Firebase) **não** ficam aqui: estão só nas variáveis de ambiente do Netlify. Nunca coloque chaves ou senhas neste repositório.
