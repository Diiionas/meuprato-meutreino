# Diário da migração (para continuar de onde parou)

Fonte original: `docs/prato/index.html` (módulo principal, ~2560 linhas). Para ler: extraia o `<script type="module">`
para um arquivo e leia por seções (os comentários `/* ---- seção ---- */` marcam as partes).

Regras de trabalho:
1. Regra de negócio → `src/domain` (funções puras que recebem `Contexto`), com teste de equivalência contra o original
   via `tools/oraculo.mjs` (adicione o nome da função original na lista `__O` do oráculo).
2. Tela → `src/features/<tela>/`, mesmo HTML/classes do original; estilos inline viram classes em `src/styles`
   (bloco "Antes em atributos style" no fim do arquivo do assunto).
3. Emojis do texto → `<Emo e="…"/>` (o original trocava por ícones Lucide depois de desenhar).
4. Comparar com o original: `python3 tools/comparar_visual.py` e `tools/comparar_moldura.py` (adicionar casos por tela).
5. `npm test`, `npx tsc -b --noEmit`, `npx vite build`; commit e push na branch `migracao-react`.

## Feito
- Base, estilos, alimentos, cadastro, metas, plano, acompanhamento, situação, demo, login, moldura.
- Domínio: água, calendário (ciclos e marcadores), prontidão, gasto real, revisões, REDs (testes de equivalência).
- Serviços: uso (eventos, contas, erros). Sessão: integração, prontidão e treinos do MeuTreino.
- Prontidão: formulário (FormProntidao).
- Tela Início completa: próxima refeição, anel de calorias, REDs, semana (calendário), água, revisões, conselho,
  diálogos de mês e dia (refeição/dia livre), registro de peso, prontidão automática uma vez por dia.
  Comparação: idêntica ao original (PT e EN, celular e computador; só 1/255 em bordas da barra do topo).
  Diálogos de mês/dia: iguais; diferença só no desfoque da barra do topo atrás do diálogo (rolagem da página).
- Dieta (em andamento): componentes de macros (Mp, Mps, MStack, Donut, LegendaMacros, Barra), usePlano
  (planoMudou com gravação em 600 ms, guardarVersao, guarda com AvisoGuarda, gerar), AvisoSituacao (textos das
  situações especiais), sessão com dadosAtuais() e diálogo com aoFechar. Falta: TelaDieta (renderDieta ~769-804),
  CardAgua (aguaHtml ~2027 + aguaInfo, agua-treino, agua-clima), PainelTroca (~2196-2215), AdicionarAlimento com
  código de barras (~2216-2249), HistoricoDietas (ver/restaurar/excluir/salvar versão), Comparar (~1922-1932),
  PDF (~2151-2176, html2pdf via carregarH2P), ações de config (cfg-obj com guarda, cfg-ref com gerar), alergias (alg-tg).
  ATENÇÃO: `exigir()`/`temAcesso()` (assinaturas) ainda não migrados: PDF e "gerar novo plano" dependem disso.
- Ferramenta: `python3 tools/comparar_telas.py inicio "inicio:.hj-selo"` (tela e tela:clique1|clique2), `LANG_APP=en` para inglês.

## Próximo
1. Folha "O que você quer registrar?" (`b-reg`, usada nas sub-abas de Progresso) e card de prontidão (Progresso).
2. Dieta (`renderDieta` ~769-954): refeições, troca de alimentos, código de barras, comparar, PDF.
3. Avaliação (~955-985 + seção avaliação física), Progresso (~986-1016), Metas (~1017-1111), Perfil (~1112-1318).
4. Admin (`renderBI`, ~1371-1575), assinaturas e Pix (~1576-1671), lembretes .ics (~1672-1701), LGPD (~1702-1775).
5. Cartões recolhíveis e cortes automáticos (script `<icones>` no fim do HTML: `DOBRA_REGRAS`, `CORTES`).
6. Novidades e instalação (PWA), avisos de plano/teste (~1951-2011).
7. Depois: MeuTreino (`docs/treino/index.html`) com a mesma base.

## Regra importante aprendida (Início)
Texto com valores deve virar **um único nó de texto** (template string em JSX: {`Água: ${x} de ${y} L`}).
O original gerava um nó só; separar em vários nós muda a renderização (kerning) e quebra a tradução (o i18n traduz por nó).
