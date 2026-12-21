# Escopo e plano de execução — diário fotográfico

Prompt de trabalho: evoluir o registro rápido do MeuPrato com um diário fotográfico independente em React. Preservar a interface atual, os pagamentos, a autenticação, os planos e as demais opções de registro. Não introduzir cálculo de calorias ou macros por foto, classificação automática vinculada aos cálculos atuais, novas dependências, telemetria ou integrações externas.

Critérios:
- Capturar uma foto ou selecionar uma da galeria; exibir prévia e permitir descartar antes de salvar.
- Comprimir a foto localmente de modo a não conservar os metadados do arquivo original.
- Armazenar localmente, por conta, com remoção individual e limite explícito; informar que não há sincronização e que limpar os dados do navegador apaga as fotos.
- Permitir editar a observação de cada foto, baixar a versão JPEG comprimida e confirmar a remoção antes de apagar.
- Usar o modal e identidade existentes, sem edição dos arquivos HTML.
- Tratar foto inválida, armazenamento indisponível e limite atingido.
- Testar isolamento por conta, dados existentes, exclusão, arquivos inválidos e limite.
- Fazer build local e testar uma publicação de prévia do GitHub antes de qualquer alteração do Firebase. Não publicar na produção sem passar por essa etapa.

Pesquisa técnica:
- Captura pela câmera: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture
- Armazenamento local e suas limitações: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
- Limites de armazenamento do navegador: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria

Limitações desta implementação: diário local, sem IA, sem sincronização entre dispositivos e até 10 fotos por conta neste navegador; o armazenamento compartilhado por origem pode acabar antes. O atributo de captura depende do navegador e deve ser verificado em um celular real.

## Como usar

Abra + Registrar → Diário fotográfico. Toque em Fotografar refeição ou Escolher da galeria. Confira a prévia, adicione uma observação opcional e salve. No histórico, é possível editar a observação, baixar uma foto ou confirmar sua remoção. O diário não altera o plano alimentar ou outros registros.

## Validação

Testes direcionados:

```sh
cd app-react
npm ci
npm test -- src/features/registro/diarioFotos.test.ts src/features/registro/DiarioFotos.ui.test.tsx
```

A rotina do GitHub Actions nesta branch executa somente os testes do diário. Ela não publica o site. As fotos de teste devem ser imagens sem dados privados. Antes de considerar a funcionalidade validada em dispositivos reais, testar captura por câmera, permissão recusada e galeria em Android e iPhone, salvar, fechar/reabrir, editar, baixar e remover. Nenhuma integração externa é necessária para esse diário.
