# MeuPrato e MeuTreino

Arquivos dos dois apps e o material de apoio.

## Pastas

- `sites/meuprato/`: site do MeuPrato, igual ao que está publicado em https://meuprato-app.netlify.app. Inclui as funções de pagamento (`netlify/functions`).
- `sites/meutreino/`: site do MeuTreino, com 645 exercícios, alongamentos, aviso de plano e 501 ilustrações novas. **Ainda não publicado** (falta a troca das 14 imagens a refazer).
- `materiais/Exercicios_MeuTreino.xlsx`: planilha com todos os exercícios, instruções e o prompt de imagem de cada um.
- `materiais/correcoes_imagens/`: prompts e fotos de referência das 14 imagens a refazer e lista das 130 que faltam.
- `materiais/previa/`: prints e animação da prévia do MeuTreino.
- `ferramentas/`: scripts usados para montar o MeuTreino (exercícios, alongamentos, aviso de plano, ilustrações).

## Como publicar um site

No Netlify, abra o projeto, vá em Deploys e arraste a pasta do site (ou um .zip dela). Depois clique em **Publish**.

## Segurança

As chaves (Mercado Pago, Firebase) **não** ficam aqui: estão só nas variáveis de ambiente do Netlify. Nunca coloque chaves ou senhas neste repositório.
