> **Documento histórico** (até 13/12/2026). Para a situação de hoje, veja `../ESTADO_ATUAL.md`. A função `mp-pix`, citada
> abaixo como inexistente, foi criada em 14/12/2026 e está em `pronto-para-publicar/meuprato/netlify/functions/`.

# Resumo final para o Johnny (revisão final, 13/12/2026)

**Estado:** os dois apps (MeuPrato e MeuTreino) estão migrados para React + TypeScript em `app-react/`, no branch
`migracao-react`. Os arquivos originais (`docs/`, `sites/`) não foram tocados: são idênticos ao `main`.
Nada foi publicado no GitHub Pages nem no Netlify.

**Como foi conferido:**
- Testes automáticos que comparam a versão nova com o código original rodando de verdade (mesmos textos, cálculos,
  planos, dados gravados), em centenas a milhares de situações sorteadas: 41 arquivos, 78 testes, todos passando.
- Comparação de imagens, pixel a pixel, das telas e diálogos nos dois apps (celular, computador, inglês):
  MeuTreino: 157 comparações, 154 idênticas (as 3 restantes: dq_1, invisível, e duas que deram 0 ao repetir — a ilustração
  de 2 quadros e o cursor piscando num campo); MeuPrato: telas de login idênticas e Perfil com 38 pixels a 1/255 (invisível).
- Datas simuladas (sábado, segunda, quarta, outro sábado, janeiro), porque algumas telas mudam com o dia.

**Corrigido na revisão final (faltava na migração):**
1. *MeuTreino, "Começar treino" no Início* só trocava de aba; agora, como o original, inicia o treino e rola até o
   primeiro exercício.
2. *MeuTreino, botão "Registrar"* (Treino, Cardio, Exercícios, Alongamentos) não fazia nada; agora abre a folha
   "O que você quer registrar?" (começar treino, cardio, peso de hoje, dor), igual ao original.
3. *MeuTreino, cartões da tela Treino sobre a dor* ("Como está a dor hoje?", volta gradual, dor que piorou) e sobre a
   *diferença entre os lados*: os botões não faziam nada. Agora gravam a resposta e, quando o original faz isso, refazem
   o treino (ex.: "pior" reduz cerca de 20% da carga da região no próximo treino). Importante para a segurança.
4. *MeuTreino, "Registrar aeróbio"* no dia do calendário e *"Rever respostas"* (perguntas de saúde) estavam sem ação.
5. *MeuTreino, registro de uso:* faltavam 9 tipos de evento (treino iniciado/concluído, treino gerado/novo, cardio
   visto/registrado, peso, exercício visto).
6. *MeuTreino, texto em inglês:* o aviso "N exercícios estão com a carga parada" aparecia meio traduzido (só nos dias
   em que ele aparece; era a "diferença do Início que dependia da data"). O mesmo cuidado na frase da pesagem.
7. *Os dois apps, diálogos de planos:* quando os planos demoravam a carregar, o foco ficava no diálogo e não no botão
   (diferença rara nas imagens). Agora volta ao botão, como o original.
- Nas etapas anteriores também foram corrigidos: monitoramento de erros desligado nos dois apps, registro de uso com o
  app errado no MeuTreino, administrador não reconhecido no MeuTreino e várias telas/diálogos (ver as etapas abaixo).

**Diferenças que ficaram (invisíveis):** Perfil do MeuPrato no celular (38 pixels a 1/255); dq_1 do questionário de dor
(até 21 pixels a 1–2/255, varia de rodada para rodada); em janeiro, a borda arredondada de um dia da semana no Início
do MeuTreino (15 pixels a até 11/255, mesma forma e posição).

**O que não deu para testar sem uma conta real (testar antes da troca, com a sua conta):**
- Pagamentos de verdade: cartão (Mercado Pago) e Pix. **Pix precisa da função `mp-pix` no Netlify, que não existe**
  (ver o passo 2 abaixo). Os sites oficiais de hoje não têm Pix; ele veio das versões de teste.
- Apagar a conta e baixar os dados (usam o Firebase de verdade).
- Consentimento da LGPD numa conta nova (não aparece na demonstração).
- Registro de uso e minutos de uso no painel do Admin, e o próprio painel com dados reais.
- Integração entre os apps (peso e refeições do MeuPrato no MeuTreino e vice-versa) numa conta real.
- "Rever respostas" do MeuTreino (só aparece para quem respondeu "sim" a alguma pergunta de saúde).
- Funcionar sem internet (o service worker só roda no endereço publicado).

**Atenção:** a versão nova é a das *versões de teste* (`docs/`), que já tinham recursos que os sites oficiais
(`sites/`) ainda não têm (ex.: Pix). Trocar os sites oficiais leva também esses recursos.

**Para trocar os sites oficiais:** seção "Como trocar o site oficial pela versão nova" abaixo (MeuPrato) e
"Como trocar o MeuTreino" logo depois dela. Só com a sua aprovação.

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
- Dieta completa (`features/dieta`): TelaDieta (cartão da refeição, água, ajustes com objetivo/refeições/meta/gerar,
  situação, alergias, aviso de alergia no plano, refeições recolhíveis com horário, quantidade, trocar, remover,
  adicionar alimento/bebida com código de barras, remover/adicionar refeição, total do dia, calorias por refeição),
  HistoricoDietas (ver, usar esta, excluir, salvar versão), Comparar, MenuPdf (services/pdf/planoPdf.ts).
  Cartões recolhíveis: `shared/ui/Dobra.tsx` (useDobra) faz o que DOBRA_REGRAS/CORTES faziam depois de desenhar;
  cartões cortados ficam no DOM com `data-cortado` (display:none, como o original).
  Comparação: tela, ajustes, total do dia, troca, adicionar, histórico, PDF, água: computador 0 px (PT e EN);
  celular só 1/255 na barra do topo ou o desfoque da barra fixa na posição de rolagem (até 28/255).
  Comportamento conferido lado a lado (troca, remover, quantidade, adicionar, nova refeição, avisos, alergia,
  gerar com aviso de mudança antecipada, salvar versão): mesmos textos e avisos.
  Diferenças intencionais (correções de defeitos do original, anotadas aqui):
  * No original, tocar no ícone da seta do cartão recolhível não abria o cartão (o clique trocava o desenho do
    botão e o título tratava o clique de novo, fechando). Tocar no título funcionava. Aqui os dois abrem.
  * Em inglês, as opções de Objetivo não têm mais o valor traduzido (o original gravaria "Weight loss" no
    cadastro ao mudar o objetivo em inglês, o que quebra o cálculo das metas). Visual igual.
  ATENÇÃO: `exigir()`/`temAcesso()` (assinaturas) ainda não migrados: PDF (pdf-menu) e novas avaliações dependem disso.
- Progresso (`features/progresso`): sub-abas e "Registrar" (Cabecalho/SubAbas), folha "O que você quer registrar?"
  (`features/registro/FolhaRegistro.tsx`, montada em App.tsx), Visão integrada, planejamento (cortado), Prontidão
  (7/30 dias), gráfico do peso (`GraficoPeso`, mesmo desenho do original), registros (apagar), resumo, relatório.
  Domínio novo com teste contra o original: `domain/progresso/painel.ts` (painelDados, rdMedias7), rdHist.
  Comparação: tela, folha, registros, resumo e relatório iguais (PT e EN). O demo não tem prontidão nem treinos:
  os cartões Prontidão e Visão integrada foram conferidos só pelos números (teste) e pelo código.
  O CSS do celular esconde `.vhead [data-act=peso-modal]`: por isso o botão "Registrar medidas" mantém esse atributo.
- Metas (`features/metas/TelaMetas.tsx`, `CardsEnergia.tsx`): meta diária, "De onde vêm os números" com detalhes
  técnicos, estratégia e avisos por perfil, referências (o cartão "Ver referências" é cortado, como no original),
  ajuste manual com prévia ao vivo, gasto pelos dados, gasto em partes, nutrição para o treino, suplementos.
  Domínio: `metas/perfis.ts` (blocosPerfil, REFP), `metas/explicacao.ts` (classeImc, semRefs, exercicioDia,
  cargaSemanal, ajPrevia), `metas/textos.ts` (ESTRATEGIA, SUPL extraídos do original), com testes de equivalência.
  Comparação: igual em PT e EN; ajuste manual conferido lado a lado (prévia, erro, aviso de mudança, salvar).
- Avaliação (`features/avaliacao`): indicadores, evolução das medidas, comparar fotos (pose e datas), cartão de cada
  avaliação (editar, excluir com as fotos), guias "Como medir" com ilustração e 3D (three.js do mesmo CDN, pelo
  importmap que agora está no index.html), formulário em 4 etapas com validação, fotos comprimidas (até 900 px).
  Domínio: `domain/avaliacao` (MED, POSES, indic, classInd, assimAv, avValida, GUIA extraído do original), com teste.
  Comparação: tela, etapas do formulário, guias, cartões abertos: iguais (PT e EN). Criar, validar, salvar agora,
  enviar foto, editar e excluir conferidos lado a lado: mesmos resultados.
  Lição: o original às vezes punha `display:flex` em atributo style num [role=group] dentro do título; isso vencia a
  regra que esconde esses grupos no cartão fechado. A classe nova precisa de seletor mais forte (ver progresso.css).
  ATENÇÃO: "Nova avaliação" (a partir da segunda) e o PDF dependem de `exigir()`, ainda não migrado.
- Perfil (`features/perfil`): resumo das 3 etapas (editar cada uma), assistente do cadastro (Campo = campo(),
  validação, coleta com histórico das mudanças, "Salvar e sair", e ao concluir gera o primeiro plano e vai para a
  Dieta), lembretes .ics (cartão cortado, como no original), aparência, unidade kg/lb, conta, integração com o
  MeuTreino (liga/desliga a leitura dos treinos: `ouvirTreinos` na sessão), privacidade (termos, baixar meus dados,
  apagar conta com senha), idioma (botões tratados pelo núcleo de idiomas), comentários e respostas, histórico (cortado).
  Domínio: `domain/conta/lembretes.ts` (itens e .ics, teste contra o original), `domain/conta/termos.ts` (texto copiado).
  Comparação: tela, cartões abertos, etapas do assistente, termos: iguais (PT e EN). Conferido lado a lado: validação
  (mensagens, foco, aria-invalid), salvar e sair, kg/lb, integração, comentário, apagar conta na demonstração.
  Correções que valem para as telas anteriores:
  * Cartão cortado que tinha título recebe `data-dobra` também (o original dobrava antes de cortar), por causa da regra
    `.card[data-dobra]+.card[data-dobra]{margin-top:-4px}`.
  * Diálogos: usar `data-autofocus` (o Dialogo põe o atributo autofocus de verdade antes do showModal, como o HTML do
    original); o `autoFocus` do React não rolava o conteúdo até o botão.
  Falta nesta tela: "Seu plano" só no caso da demonstração; Novidades e Instalar app (botões sem ação) entram com a
  etapa Novidades/PWA; "Ver planos" com a etapa de assinaturas.
- Novidades e instalação (`features/novidades`): diálogo Novidades (lista copiada do original), "Tenha o MeuPrato na
  tela inicial" com a dica certa (instalado, botão Instalar pelo beforeinstallprompt, iPhone, Android), comentário
  periódico ("Envie um comentário", no máximo a cada 21 dias somando os dois apps) e a decisão ao entrar
  (talvezNovidades → talvezPromo → talvezFeedback), só em conta de verdade (na demonstração nada abre, como no original).
  Botões ligados: Perfil (Novidades, Instalar app) e menu lateral (Novidades).
- Consentimento LGPD (`features/consentimento`): ao entrar numa conta sem consentimento da versão atual (CONSENT_V = 2),
  abre "Antes de continuar"; o diálogo fica travado (Dialogo.travar: sem Esc, sem toque fora, sem outro conteúdo).
  Comparação: Novidades e Instalar iguais (PT e EN). O consentimento e o comentário periódico não aparecem na
  demonstração; foram conferidos pelo código e por teste (consentOk).
- Assinaturas e Pix (`features/assinaturas`, `domain/assinaturas/regras.ts`, `services/pagamentos/funcoes.ts`):
  VendasProvider (config/vendas, teste grátis em testes/{uid} com migração de contas/{uid}, assinaturas da conta com o
  nome e os apps do plano, sincronizar acesso), lista de planos (cartão, Pix, modo de teste, oferta), "Seu plano" no
  Perfil, "Meu plano e pagamento" (menu lateral e barra), Pix com QR Code que confere sozinho, cancelar com motivo,
  consultar status (e consulta automática ao voltar do checkout), avisos de teste e de plano no topo das telas, tela de
  bloqueio quando o teste acaba. `exigir()` ligado como no original: Baixar PDF, Gerar novo plano (com plano já
  existente) e nova avaliação a partir da segunda. As chamadas vão às funções do Netlify que já existem
  (mp-assinar, mp-pix, mp-consultar, mp-cancelar, acesso-sincronizar); nenhuma chave no código.
  Banco: novo `observarDoc` (documento único), no Firestore e no banco da demonstração.
  Testes contra o original: regras (1.500 situações: acesso, teste, oferta, avisos) e o texto da lista de planos e do
  cartão "Seu plano" (336 combinações de vendas, assinatura, admin e teste). Na demonstração não há planos à venda:
  Ver planos e Meu plano iguais ao original (PT e EN); o resto foi conferido pelos testes.
  Não testado de verdade: pagamento no Mercado Pago e Pix (só em produção, com conta real).
- Painel do administrador (`features/admin`, `domain/admin/bi.ts`): abas Visão geral, Usuários (busca), Uso dos apps,
  Conversão, Retenção, Cancelamentos, Planos e pagamentos (cobrança e teste grátis, oferta, planos recomendados, novo
  plano/editar, simular assinatura e pagamento, cancelar/reativar), Financeiro, Comentários (filtros, marcar como lido,
  responder, excluir) e Registro de ações; período 7/30/90 dias ou personalizado; CSV (usuários, eventos, assinaturas,
  pagamentos e resumo). Gráficos sem biblioteca (`Graficos.tsx`), como no original.
  Teste contra o original: os dados fictícios da demonstração (mesma semente) e todos os indicadores (biCalc) em
  5 períodos. Comparação: todas as abas e os diálogos (novo plano, simular, responder) iguais (PT e EN); no celular só a
  barra do topo e a hora "Atualizado às". Comportamento lado a lado (período, busca, criar plano, simular, cancelar,
  vendas de teste, CSV, registro de ações, responder comentário): mesmos resultados.
  Banco: filtro `>=` (eventos dos últimos 400 dias).
- Revisão final do MeuPrato: as 298 funções do módulo original foram conferidas. Sem equivalente porque não aparecem
  na tela do original: o assistente (ASSIST=false: renderAssistente, propostaKcal, aplicarKcal, trocarItem, REFS_TOP…),
  o cartão de prontidão antigo (cardProntidao, rdRecApp, rdInfo: definidos mas nunca chamados), trocaRef, rotinaHtml,
  refHoje e CFG_OK (configuração já preenchida). Faltava e foi migrado: o aviso "Sem internet" (`shared/ui/SemInternet`).
  Comparação final de todas as telas (login, Início, Dieta, Progresso, Metas, Avaliação, Perfil, Admin), PT e EN:
  computador 0 px; celular só 1/255 em 40 pixels da barra do topo.

## Como trocar o site oficial pela versão nova (só com a aprovação do Johnny)
A versão React copia o **ambiente de teste** (`docs/prato`), que está à frente do oficial (`sites/meuprato`). Trocar o
oficial publica também tudo o que ainda só existe no teste (por exemplo, o Pix).

1. Testar antes, com a conta real:
   `cd app-react && npm ci && npm test && npm run build && npx vite preview` e abrir o endereço mostrado. Conferir
   entrar, criar conta nova (cadastro e primeiro plano), consentimento, uma assinatura de teste, Admin e, se a cobrança
   estiver ligada, um pagamento de verdade (cartão e Pix).
2. Pix: o app chama a função `mp-pix`, que **não existe** em `sites/meuprato/netlify/functions` (lá só há mp-assinar,
   mp-cancelar, mp-consultar, mp-webhook e acesso-sincronizar). Antes da troca, criar essa função ou deixar
   `config/vendas.pix = false` no Firebase (o botão "Pagar com Pix" some).
3. Ambiente de teste primeiro (GitHub Pages): copiar `app-react/dist/*` para `docs/prato/` (guardando o
   `index.html` antigo como `docs/prato/index-antigo.html`), enviar e testar no endereço do GitHub Pages.
4. Oficial (Netlify): copiar `app-react/dist/*` para `sites/meuprato/`, **mantendo** `_headers`, `netlify.toml` e a
   pasta `netlify/` (funções). Os arquivos `i18n-dic.js` e `i18n-plano.js` da raiz deixam de ser usados (agora ficam em
   `i18n/`). No `_headers`, trocar as regras desses dois arquivos por:
   `/assets/*` → `Cache-Control: public, max-age=31536000, immutable` e `/i18n/*` → `Cache-Control: public, max-age=604800`.
   Mudar o nome do cache no `sw.js` (ex.: `prato-v2026-12r`) para os celulares pegarem a versão nova.
5. Nada muda no Firebase: mesmos caminhos (users/{uid}, dados/plano, registros, dias, dietas, avaliacoes, fotos,
   comentarios, assinaturas, testes, contas, config/vendas, planos, pagamentos, adminlog, eventos) e as mesmas regras.
6. Se algo der errado: no Netlify, em Deploys, publicar de novo o deploy anterior ("Publish deploy"); no repositório,
   reverter o commit da troca.
7. Depois de uns dias sem problemas, apagar o `index.html` antigo e as cópias que não forem mais usadas.

## Como trocar o MeuTreino (só com a aprovação do Johnny)
1. Testar antes com a conta real: `cd app-react && npm ci && npm test && npm run build` e
   `npm run preview:treino`; conferir entrar, consentimento, montar treino, começar e concluir
   um treino, cardio, peso, dor e uma assinatura de teste.
2. Ambiente de teste (GitHub Pages): copiar `app-react/dist-treino/*` para `docs/treino/` (guardando o `index.html`
   antigo como `docs/treino/index-antigo.html`), enviar e testar lá.
3. Oficial (Netlify): copiar `app-react/dist-treino/*` para `sites/meutreino/`, **mantendo** `_headers`. A pasta `ex/`
   (2195 imagens) é a mesma. Os `i18n-*.js` da raiz deixam de ser usados (agora ficam em `i18n/`): no `_headers`,
   trocar as regras deles por `/assets/*` → `Cache-Control: public, max-age=31536000, immutable` e
   `/i18n/*` → `Cache-Control: public, max-age=604800`. O `sw.js` novo já tem outro nome de cache.
4. As funções de pagamento ficam no site do MeuPrato (o MeuTreino chama `meuprato-app.netlify.app`): fazer a troca do
   MeuPrato junto ou antes, e criar a `mp-pix` se o Pix for ficar ligado.
5. Se algo der errado: no Netlify, publicar de novo o deploy anterior; no repositório, reverter o commit da troca.

- Ferramenta: `python3 tools/comparar_telas.py inicio "inicio:.hj-selo"` (tela e tela:clique1|clique2), `LANG_APP=en` para inglês.

## MeuTreino — etapa 1 (estrutura, dados e regras de escolha)
- Estrutura decidida: o mesmo projeto `app-react`, com uma segunda entrada (`treino.html` + `src/apps/treino`) que
  reaproveita o que é comum (login, moldura, assinaturas, privacidade, novidades, idioma). A entrada é criada junto com
  o login e a moldura do treino, na próxima etapa.
- `tools/oraculo-treino.mjs`: carrega o MeuTreino original no JSDOM e expõe **todos** os nomes de primeiro nível
  (749, incluindo os de `const a=1,b=2` e `...;const c=3` na mesma linha) em `window.__O`.
- CSS do treino separado em `src/styles/treino/` (37 arquivos), com teste de que a soma é igual ao original.
- `tools/extrair-dados-treino.mjs` gera `src/domain/treino/dados/` a partir do original carregado (mesma regra do
  MeuPrato: não editar à mão): `biblioteca.ts` (734 exercícios já com as marcas S/X/F aplicadas, ordem da lista,
  reforços por região, locais, equipamentos, grupos), `ficha.ts` (fichas) e `regras.ts` (dores, modelos de treino,
  estilos, notas extras, listas de exercícios simples/especiais, funcional e cross).
- Regras portadas, com o estado global S trocado por um contexto (`CtxTreino`: cad, cfg, plano, hoje, gerando):
  - `prescricao.ts`: nivelN, presc, ciclo; `perfil.ts`: temEsp, idoso, jovem;
  - `dor.ts`: provAuto, provEf, exclDe, dorAlerta, dores, letrasDor, exclDor (com a mesma memória), dorBloqueia;
  - `escolha.ts`: novoOk, eqDe, temEq, limLetras, limExcl, limOk, baseLista, candidatos;
  - `nota.ts`: estiloT, ehCorpo, semElastico, bonusPref, bonusEq, bonusSimples, nota, notaBase, notaCiencia,
    intercalarVf, autoEx, exsDoDia, zonaEx, mesmaZona, mesmoEquip.
- Testes de equivalência (`src/domain/treino/__tests__`): dados iguais aos do original; presc em todos os padrões ×
  P/A/R para 300 perfis; 400 dores; bloqueios da biblioteca inteira em 60 perfis; candidatos por padrão × local ×
  opções em 40 perfis; nota da biblioteca inteira em 5 estilos; 3000 escolhas automáticas e 600 dias completos.
  Conferido que o teste falha quando um peso da nota é alterado de propósito.

## MeuTreino — etapa 2 (montagem do plano, entrada, login e moldura)
- `src/domain/treino/montagem.ts`: divisao, divRecomendada, estiloAviso, divisaoEstilo, estiloDia, somaVol, volGrupos,
  circuitoEx, tempoDia, cardioPlano, adaptarModalidade, conjugar, bisetar, tirarSlot, normalizarPares, caberNoTempo,
  pairPA, conjugarMax, wodDe, aplicarEstiloT, blocosDe, tempoCirc, montarMotor, montarCirc, repararBracos,
  fundirRepetidos e gerarPlano (com `gerando` no lugar de BIB_GERANDO). divRecomendada não mexe mais na configuração
  (o original trocava `S.cfg.estilo` e desfazia em seguida; aqui usa uma cópia, mesmo resultado).
- Teste: o plano inteiro gerado é igual ao do original em 800 perfis sorteados (estilos, dias, duração, foco,
  modalidades, dores, situações especiais, locais, preferências); conferido que falha com um valor alterado de propósito.
- Entrada própria do MeuTreino no mesmo projeto: `treino/index.html` + `vite.treino.config.ts` (arquivos públicos em
  `public-treino/`: ícones, manifesto, service worker e dicionários do original; saída em `dist-treino/`).
  Comandos: `npm run dev:treino`, `npm run build:treino`, `npm run preview:treino`; `npm run build` gera os dois.
- `src/apps/treino/`: main, App (carregando / entrada / moldura), Shell (menu, topo, barra inferior), rotas, sessão
  (mesmo iniciar() do original: perfil, configuração, plano, dieta com a integração ligada, ouvintes de sessões,
  aeróbios, treinos e dias, reparo de tríceps ao entrar) e demonstração (`semearDemoTreino`, igual ao original — teste).
- Tela de entrada compartilhada: `TelaLogin` recebe `app="treino"` (textos, logotipo e desenho do MeuTreino, aviso
  "Já usa o MeuPrato?", mensagem de conta já existente citando o MeuPrato; o MeuTreino não rola até a mensagem de erro).
- Comparação em pixels (`APP=treino python3 tools/comparar_visual.py`): entrada no celular, no computador, em inglês,
  criar conta e erros: 0 pixels diferentes. Moldura na demonstração (menu lateral, barra inferior): 0 pixels; barra do
  topo no celular: 41 pixels com diferença 1/255 (o mesmo desfoque da barra fixa já visto no MeuPrato). MeuPrato
  conferido de novo depois da mudança na tela de entrada: 0 pixels.
- Ainda não migrado: as telas dentro da moldura (aparecem vazias), meu plano, novidades e a pergunta de prontidão.

## MeuTreino — etapa 3 (Início)
- `src/domain/treino/sessoes.ts`: integ, pronto, parqSim, cautela, sessL, aeroL, proximoDia, volSess, seriesSess,
  semanaSess, segDe, seqSemanas, rm1, estagnados, pedeLeve, nRefPlano, diaInfo, diasSemPeso e assimMedida, com teste
  de equivalência em 150 perfis (histórico da demonstração com variações sorteadas).
- `src/apps/treino/telas/TelaInicio.tsx` (renderInicio): saudação e selo de prontidão, treino de hoje/próximo ou
  concluído, aviso de saúde, pesagem da semana, semana leve, cargas paradas, cuidados especiais, "Sua semana" com o
  calendário integrado (diaBtnI) e, sem plano, o convite para montar o treino e o resumo do MeuPrato.
  Ícones do MeuTreino gerados do objeto I do original (`src/apps/treino/icones.tsx`).
- A sessão do MeuTreino agora lê também a prontidão, as pesagens e as avaliações do MeuPrato (integração ligada).
  `rdId`/`rdDia` (compartilhados) recebem o app, para as respostas não compartilhadas ({data}_treino).
- Comparação em pixels na demonstração (computador, celular e inglês): 1 pixel com diferença de 6/255 na borda
  arredondada do dia de hoje no calendário (antisserrilhado), o resto idêntico.
- Ainda sem ação: os botões da tela (começar, pergunta de prontidão e o pop-up diário, semana leve, pesagem,
  calendário do mês e do dia, liberação médica) entram junto com as telas e diálogos que abrem; medalhas também.

## MeuTreino — etapa 4 (regras da tela Treino)
- `src/domain/treino/progressao.ts`: ultimo, sugestao (progressão de carga com repetições na reserva, dor e cautela,
  em kg ou lb), dorRegsEx, dorPiorou, diasEntre, RD_AJ, rdDominios, rdSug (ajuste do treino pela prontidão), rdAj,
  grupoEx, ladosEx, fmtR, ehBarra, fmtDesc e kgf.
- Testes de equivalência: sugestão de carga para cada exercício do plano em 60 históricos sorteados (kg e lb, com
  folga, dor, séries extras e cautela; mais de 500 sugestões comparadas), rdSug em 3000 análises sorteadas e os
  detalhes de toda a biblioteca.
- A tela Treino e os diálogos do Início ficaram para a próxima etapa. Motivo: a tela depende de partes grandes ainda
  não portadas (demonstrações animadas dos exercícios, alongamentos do treino, métodos e aquecimento, dor no exercício,
  WOD) e o formulário de prontidão compartilhado precisa deixar de depender da sessão do MeuPrato
  (receber a resposta do dia e a função de gravar) para servir aos dois apps.

## MeuTreino — etapa 5 (diálogos do Início)
- `FormProntidao` agora é `FormProntidaoBase` + uma fonte (`FonteProntidao`: respostas, compartilhamento, app e como
  gravar). O MeuPrato continua usando `FormProntidao` (mesma sessão de antes); o MeuTreino passa a fonte dele.
  `rdId`/`rdDia` usam o app da fonte nas respostas não compartilhadas. O Dialogo já não dependia da sessão.
- Sessão do MeuTreino: `salvarCfg` e `gravar` (com a segunda tentativa do put() original); DialogoProvider na entrada.
- Início do MeuTreino com as ações do original: pergunta de prontidão (selo) e abertura sozinha uma vez por dia
  (rdPopAuto), calendário do mês (‹ ›) e do dia (`DialogosInicio.tsx`: dlgMesT, dlgDiaI, nomeMod, intLabel),
  pesagem (salvar no histórico do MeuPrato / "Mais tarde"), semana leve (ligar/encerrar) e liberação médica
  (confirmação). Tabelas de aeróbio extraídas para `dados/aerobio.ts`.
- Comparação em pixels: diálogos de prontidão, mês e dia no computador, celular e inglês: 0 pixels (1 pixel 1/255
  na prontidão do celular); Início: 0 pixels. MeuPrato conferido de novo (testes, entrada e Início com a prontidão):
  sem mudança.
- Ainda sem ação: "Começar treino" só abre a aba Treino (a execução vem depois); "Registrar aeróbio" no dia e
  "Rever respostas" esperam as telas de Cardio e Perfil; o registro de uso (evento 'peso') e as medalhas também.

## MeuTreino — etapa 6, parte 1 (demonstrações dos exercícios)
- `src/domain/treino/animacao.ts`: o motor das animações próprias (boneco em SVG com SMIL: anEsq, anIK, anAplicaIK,
  anFixa, anSeg, anMusc, anProp, anCena, anQuadros, anSvg) e figSvg (quadros de traço), em TypeScript.
- `src/domain/treino/demonstracao.ts`: animEx (animação, quadros ou as 2 imagens de `ex/`), imgId, thumbEx e o laço
  que alterna os 2 quadros (exAnimLoop). Dados extraídos em `dados/midia.ts` (ANIMS já com os apelidos e sem as que
  viraram ilustração própria, FIG, IMG*, DEMOS).
- Teste: o HTML/SVG da demonstração é idêntico ao do original para os 734 exercícios (com e sem classe) e as
  animações paradas também.
- Imagens dos exercícios: `public-treino/ex` é um link para `docs/treino/ex` (uma cópia só no repositório; o Vite
  copia os 2195 arquivos de verdade para `dist-treino/ex` no build — conferido).

## MeuTreino — etapa 6, parte 2 (textos da tela Treino)
- Geradores de texto (mesma marcação do original), todos com teste de igualdade contra o original:
  - `info.ts`: infoEx, modsEx, modsEx0, subsEx, passos7, passos7Html (toda a biblioteca);
  - `detalhes.ts`: metodoHtml, aquecHtml, dorExecHtml, blocoLetra (mais de 1000 exercícios em planos de todos os
    estilos, níveis, durações, circuito, kg/lb, dores e ajuste da prontidão);
  - `alongamentos.ts`: mobPlano, mobNotasHtml, alSugestao, alDe, alDose, alMin, alThumb, alTreinoHtml (300 perfis
    com dores, situações especiais, idade e listas próprias);
  - `blocos.ts`: subAbas, vhead, bannerRd, wodExs/wodHtml/wodHist/wodMelhor/wodTxt, barraMontar, nomeEstiloT,
    dorRespHtml, dorVoltaHtml, dorTitulo, assimSugHtml, calHtml (300 perfis).
- `icones.ts` (domínio): o objeto I do original e ico(k, cls) em texto; o componente IcoT usa o mesmo mapa.
- Novos dados extraídos: `dados/textos.ts` (PADI, PADI_X, FASES, FASES_X, MUSC, PASSOS, MODS_X) e
  `dados/mobilidade.ts` (AL_SUG, FLEX_COL, MOB_NOTA).
- Observação de teste: metodoHtml/aquecHtml do original acham o espaço no dia pelo próprio objeto; o teste passa o
  espaço e o dia da mesma cópia.

## MeuTreino — etapa 6, parte 3 (tela Treino antes de começar)
- `src/domain/treino/telaTreino.ts`: treinoHtml (renderTreino sem treino em andamento), cardMontarHtml, cardLeveHtml,
  notasEspHtml, assimHtml, ytEx e as transformações feitas depois de desenhar: tcHero, dobrarTreino (regra "treino":
  .cal e .albloco), cortarTreino (.cal), prepDobra (botão de abrir/fechar, estado guardado enquanto o app está aberto)
  e a troca dos emojis por ícones (`src/shared/lib/emojisDom.ts`, trocarEmojis do original).
- Decisão: as telas do MeuTreino feitas de marcação em texto no original são geradas pelo mesmo texto (com teste de
  igualdade) e inseridas pela moldura (`TelaHtml` no Shell, com ouvintes nativos de clique e mudança, porque o React
  não entrega "change" de elementos que ele não desenhou). Assim a fidelidade é verificável caractere a caractere.
- Teste: a marcação é idêntica à do original em 120 perfis (todos os estilos, níveis, durações, locais, kg/lb,
  prontidão, semana leve, situações especiais, dores e lado mais fraco), antes e depois das transformações
  (a classe "on" que o laço das demonstrações alterna sozinha fica fora da comparação).
- Ações ligadas: escolher o treino (dias), local de hoje (guardado só para hoje, com o aviso), "O que é folga?",
  semana leve e "Voltar ao plano" (prontidão). O laço das demonstrações em 2 quadros roda desde a entrada.
- Comparação em pixels na demonstração: tela Treino no computador, celular e inglês, outro dia, outro local e
  detalhes abertos: 0 pixels de diferença. Início continua com 0.
- Ainda sem ação: Iniciar (execução), Trocar, Anilhas, Baixar ficha, "Como fazer" dos alongamentos, editar
  alongamentos, perguntas sobre a dor e lado mais fraco, Registrar.

## MeuTreino — etapa 7, parte 1 (treino em andamento)
- `treinoHtml` também gera a tela com o treino em andamento (cabeçalho "em andamento", barra de progresso, foco no
  exercício atual, séries com carga/reps/folga, minissérie extra, técnica, dor no exercício, WOD anotado, alongamentos
  marcados, barra final com cronômetro, Cancelar e Concluir); kgVal, TEC, tecPode, tecPresc, tecDe, tecHtml, dorHtml.
  Teste: marcação idêntica à do original em 150 treinos em andamento sorteados (séries, folga, técnica, dor, foco,
  kg/lb, WOD, alongamentos, prontidão, menor de 18).
- `src/apps/treino/descanso.ts`: cronômetro de descanso (caixa atualizada direto na página, como no original),
  apito sintetizado (Web Audio e áudio "destravado" no primeiro toque), vibração, botão do apito e tela ligada.
- Ações ligadas: Iniciar (com "Antes de começar" quando há "sim" na saúde), treino em andamento guardado no aparelho
  (mt_ativo_), digitar carga/reps/folga (só guarda, sem redesenhar, como no original), marcar série (completa carga
  e reps pela sugestão e inicia o descanso pelo tipo de par/técnica), foco, alongamentos feitos, Pular descanso,
  apito ligado/desligado, kg/lb, técnica, dor, resultado do WOD e Cancelar (com confirmação).
- Correção de fidelidade: o build do MeuTreino passa a não minificar o CSS. O minificador juntava
  ".unbtn{font:600 11px inherit;font-family:inherit}" (a primeira declaração é inválida e o navegador ignora) e apagava
  a que vale; o botão kg/lb aparecia com outra fonte. O MeuPrato não tem esse caso.
- Comparação em pixels (demonstração): treino iniciado no celular, computador e inglês, série marcada e foco em
  outro exercício: 0 pixels; todas as comparações anteriores do MeuTreino continuam com 0.

## MeuTreino — etapa 7, parte 2 (fim do treino e diálogos do exercício)
- `domain/treino/conquistas.ts`: recordes (eventosPR), medalhas (conquistas, medalha, medalhasNovas), resumo do
  treino (resumoTreino) e o diálogo do resumo (dlgResumoHtml). `montarSessao` (telaTreino.ts) monta a sessão gravada.
- `domain/treino/dialogosExercicio.ts`: "como fazer" com biomecânica (dlgComoHtml) e trocar exercício com busca
  (dlgTrocar, swLista). `domain/treino/anilhas.ts`: anilhas por lado e aquecimento (lb e kg).
  `domain/treino/fichaPdf.ts` + `services/pdf/fichaTreinoPdf.ts`: ficha em PDF (html2pdf só quando precisa; sem ele,
  impressão do navegador), mesmas opções do original.
- Tela do treino: Concluir (nota do treino → grava `sessoes/{id}`, marca o dia no MeuPrato se integrado, volta ao
  Início e abre o resumo), Trocar (vale para os próximos treinos no local), Anilhas, Baixar ficha. O Início confere
  medalhas novas (cfg.medVistas) e avisa.
- O resumo só abre depois que a tela do Início entrou: a troca de tela leva o foco ao conteúdo e o botão "Fechar"
  perdia o foco (o anel de foco aparecia no original e não aqui).
- PROVISÓRIO: `exigir()` da sessão do MeuTreino libera sempre (como o original com a cobrança desligada). A verificação
  da assinatura para o PDF entra na etapa das assinaturas do MeuTreino.
- Testes de igualdade com o original: 80 treinos concluídos (sessão, resumo, recordes, medalhas, HTML do resumo);
  "como fazer" da biblioteca inteira; troca e 8 buscas em 60 perfis; anilhas (1.200 cargas, 3 barras, kg e lb) e o
  diálogo de todos os exercícios com barra; ficha em PDF em 60 perfis e todos os locais. Suíte: 29 arquivos, 57 testes.
- Pixels (demonstração), todos 0: trocar (celular, computador, com busca), nota do treino, resumo, anilhas (vazio e
  com carga e outra barra) e todas as comparações anteriores (38 casos). O "como fazer" não abre pela tela do treino
  da demonstração (só pelos alongamentos, que a demonstração não tem); ele é coberto pelo teste de igualdade.

## MeuTreino — etapa 8 (Exercícios e Alongamentos)
- `domain/treino/telaExercicios.ts`: biblioteca com busca e filtros (grupo, equipamento, objetivo, complexidade,
  local), "Mostrar mais", Recordes (recDados, recordesHtml, diálogo da força estimada), métodos de treino
  (cardMetodos; METODOS_T entrou no extrator de dados) e Alongamentos (alongamentosHtml, alSecao) com as mudanças
  no plano (alToggle, alSugerir, alLimpar), que devolvem um plano novo em vez de mexer no estado.
- `apps/treino/telas/TelaExercicios.tsx`: as duas telas por TelaHtml. A parte da aba (Biblioteca/Recordes) e o treino
  escolhido nos alongamentos ficam no App, porque as duas telas e o link "Adicione aquecimento" do treino usam o mesmo
  estado (S.exSec e S.alDia no original). A busca redesenha a cada letra e devolve o foco e o cursor ao campo, como
  no original. `apps/treino/comoFazer.ts`: o "como fazer" agora é aberto do treino, da biblioteca e dos alongamentos.
- Testes de igualdade: biblioteca, filtros e recordes em 150 combinações (kg e lb, com e sem histórico);
  alongamentos em 120 perfis (dores, situações especiais, sem plano, "todos os treinos") com 3 mudanças seguidas no
  plano por perfil, comparando o plano salvo. Suíte: 30 arquivos, 59 testes.
- Pixels (demonstração), todos 0: Exercícios (celular, computador, inglês, busca, filtros, mostrar mais, recordes),
  "como fazer" pela biblioteca e pelos alongamentos, força estimada, Alongamentos (celular, computador, inglês,
  todos os treinos, adicionar, sugestão, apagar a lista) e o treino com o aquecimento adicionado.
- `tools/comparar_visual.py`: `SO=prefixo1,prefixo2` roda só esses casos.

## MeuTreino — etapa 9 (Cardio)
- `domain/treino/cardio.ts`: prescrição por modalidade e nível (corrida, caminhada, aparelhos, atividades por blocos),
  sugestão do dia (contexto, nota de cada atividade, intensidade, escolha e alternativas), plano de corrida (semanas,
  zonas de FC), evolução na corrida e a marcação da tela e dos diálogos (registrar, preferências, plano de corrida,
  treino de uma atividade). A validação dos formulários virou funções puras (lerRapido, lerAeroReg, lerCorrida).
  As constantes do cardio (METODOS, CR_META, ZDESC, CD_FAM, CD_ICO, INT_T...) entraram no extrator de dados.
- `domain/treino/dobra.ts`: dobrarAuto e cortarAuto genéricos com as regras do original (DOBRA_REGRAS e CORTES de
  todas as telas). No Cardio, todos os cartões menos a sugestão do dia ficam recolhíveis e "Outras ideias" fica
  escondido, como no original.
- `apps/treino/telas/TelaCardio.tsx`: cliques e formulários (registro rápido sem redesenhar enquanto escolhe, salvar
  com marcação do dia no MeuPrato, apagar com confirmação, preferências, plano de corrida). O local de hoje vem da tela
  Treino (S.local no original).
- Testes de igualdade: tela Cardio e 5 diálogos em 200 perfis (histórico aleatório de até 25 registros, dores,
  gestação, preferências, modalidades, plano de corrida, nível escolhido, esteira, troca de sugestão); cartões
  recolhíveis/escondidos depois de desenhar em 40 perfis; semanas do plano de corrida em todas as metas, níveis e dias.
  Suíte: 31 arquivos, 62 testes.
- Pixels (demonstração), todos 0: Cardio (celular, computador, inglês, cartões abertos, registro rápido, salvo,
  erro, nível, trocar sugestão, esteira, plano de corrida criado) e os diálogos de registro (também com esforço e
  sensação marcados), preferências e plano de corrida. Conferido também que salvar soma no histórico e na semana
  igual ao original.
- Comparação completa: 66 casos com 0 pixels. Dois casos variavam de uma rodada para outra por tempo (o aviso
  "Aquecimento sugerido adicionado" sumindo no meio da foto, e 12 pixels de um campo do plano de corrida); o caso do
  aviso agora espera ele sumir nos dois apps, e os dois repetidos deram 0.

## MeuTreino — etapa 10 (Progresso)
- `domain/treino/telaProgresso.ts`: visão integrada (painelDadosT, cardIntegrado), prontidão em 7 ou 30 dias
  (rdHistHtml, com os dias de treino e aeróbio), treinos por semana, séries por músculo (cardVolume, esta semana ou a
  passada), cargas paradas, condicionamento (WOD com gráfico), recordes, histórico e os diálogos: treino feito
  (dlgSessHtml, com apagar), conquistas e recordes por exercício (dlgConquistasHtml) e o relatório de 30 dias.
  Mantém os detalhes do original, como "semana passada" do volume sem converter para lb.
- `apps/treino/telas/TelaProgresso.tsx`: cliques (conquistas, relatório com imprimir, ver e apagar treino com
  confirmação e desmarcação do dia no MeuPrato, semana do volume, período da prontidão, explicações).
- `shared/ui/Dialogo.tsx`: o diálogo de confirmação ganhou data-act="dlg-no"/"dlg-ok" nos botões, como no original
  (sem mudança visual; as telas do MeuPrato não usam esses atributos e o login dele segue com 0 pixels).
- Testes de igualdade: tela, treino feito, conquistas e relatório em 200 perfis (até 30 treinos com séries extras,
  WOD, aeróbios, prontidão com e sem integração, pesagens, dieta e refeições do MeuPrato, kg e lb); transformações
  depois de desenhar em 50 perfis. Observação: o original tem tarefas assíncronas no oráculo que zeram parte do estado
  depois de desenhar, então o teste coloca o estado de novo antes dos diálogos. Suíte: 32 arquivos, 63 testes.
- Pixels (demonstração), todos 0: Progresso (celular, computador, inglês, cartões abertos, 30 dias, semana passada,
  depois de apagar um treino) e os diálogos de conquistas, relatório, treino feito, confirmação de apagar e séries.
  Comparação completa do MeuTreino: 86 casos, todos com 0 pixels.

## MeuTreino — etapa 11 (Perfil e assistente "Montar meu treino")
- `domain/treino/telaPerfil.ts`: tela Perfil inteira (dores, modalidades, dicas para complementar, conquistas, seu
  treino, idioma, seu plano, comentários, lembretes, aparência, unidade, treinos anteriores, integração, privacidade,
  ligação com o MeuPrato e metodologia), o assistente de 3 etapas (etapaHtml, wizHtml) e a leitura do formulário
  (coletaEtapa, função pura que devolve o erro ou o que muda no cadastro e nas preferências). Detalhe do original
  mantido: o peso digitado em lb vira kg sem o arredondamento intermediário do MeuPrato.
- `apps/treino/telas/TelaPerfil.tsx`: cliques (conquistas, ficha em PDF, tema, unidade, apito, modalidades e
  "refazer com os ajustes", treinos anteriores ver/usar, remover dor, sair), integração com o MeuPrato (liga/desliga e
  passa a ler ou deixa de ler dieta, pesagens e avaliações: `salvarIntegra` na sessão do MeuTreino) e o assistente
  (etapas, voltar, cancelar, erros e, no fim, salvar cadastro e preferências e montar o treino). `useAcoesPlano`
  guarda o treino anterior (arquivarPlano), cria o novo mantendo as escolhas de exercícios (novoPlano) e volta a um
  antigo (usarAntigo).
- `features/assinaturas/Vendas.tsx`: `VendasProviderBase` recebe a conta, o modo e o banco (MeuPrato ou MeuTreino);
  o MeuPrato continua usando `VendasProvider` como antes. O MeuTreino já mostra "Seu plano" com o mesmo estado do
  original (na demonstração: teste grátis).
- Ainda não ligados nesta etapa (botões aparecem iguais ao original, a ação vem nas próximas): adicionar/editar dor
  (questionário com o mapa do corpo), comentários, lembretes no calendário, novidades, instalar app, ciência e
  metodologia, termos, baixar meus dados, apagar conta e as ações de assinatura (ver planos, Pix, cancelar).
- Testes de igualdade: tela, transformações, treinos anteriores e as 3 etapas do assistente com formulário
  preenchido ao acaso (comparando o erro ou o cadastro e as preferências resultantes) em 120 perfis; "Seu plano" em
  400 situações de assinatura. Suíte: 33 arquivos, 65 testes.
- Pixels (demonstração), todos 0: Perfil (celular, computador, inglês, cartões abertos, tema escuro, lb, apito,
  modalidades, integração, treino refeito), assistente (3 etapas, erro, voltar, fim) e diálogos (treino anterior,
  conquistas). No MeuPrato, a tela Perfil no celular tem 38 pixels com diferença máxima de 1/255 no topo, igual no
  commit anterior (já existia; não vem desta etapa). Comparação completa do MeuTreino: 105 casos com 0 pixels.

## MeuTreino — etapa 12 (dor, lembretes e Trocar treino)
- `domain/treino/questionarioDor.ts`: questionário de dor em 6 etapas com o mapa do corpo (frente e costas), leitura
  de cada etapa (dorColeta, mesmos erros do original) e o resumo do que muda no treino com o "por que". Ligado no
  Perfil e no assistente (adicionar, editar, voltar, salvar e refazer o treino com o motivo certo).
- `domain/treino/lembretes.ts`: itens (treino nos dias marcados e cardio nos dias livres) e o diálogo; o arquivo .ics
  usa o mesmo gerador do MeuPrato (`domain/conta/lembretes.ts`).
- `domain/treino/telaMontar.ts` + `apps/treino/telas/TelaMontar.tsx`: tela "Trocar ou criar treino" (estilo,
  equipamentos, divisão com o aviso de rodízio), aviso de troca cedo demais (menos de 4 semanas ou 2 trocas em 30 dias,
  com a avaliação de cada motivo e os atalhos: deixar mais intenso, semana leve, registrar dor, refazer o
  questionário), motivo da troca, prévia (outra opção, usar este treino) e os caminhos que levam ao assistente ou ao
  questionário de dor.
- Corrigido: o aviso de divisão (estiloAviso) tinha só a primeira regra no Perfil; agora vem do mesmo código testado da
  montagem.
- `shared/ui/Dialogo.tsx`: o foco do diálogo espera o conteúdo novo entrar na página, e `aposAbrir(f)` roda depois
  de mostrar e focar (a ordem do abrir() do original). Antes, ao abrir um diálogo logo depois de fechar outro (o aviso
  de troca e em seguida o motivo ou a prévia), o foco se perdia, a rolagem mudava e campos podiam ficar sem resposta.
  Os diálogos do MeuTreino que voltam a rolagem ao topo ou ligam campos (como fazer, prévia, motivo, questionário de
  dor, lembretes, cardio, anilhas, trocar exercício) passaram a usar `aposAbrir`. MeuPrato conferido: casos de login
  com 0 pixels e testes passando.
- Testes de igualdade: 150 dores (6 etapas e a leitura com formulário preenchido ao acaso), lembretes em 60 perfis e a
  tela Trocar treino em 120 perfis (tela, transformações, aviso, avaliação dos 7 motivos, extras dos 9 motivos, ids
  atuais, prévia e o treino candidato). Suíte: 35 arquivos, 68 testes.
- Pixels (demonstração), todos 0: questionário (etapas, mapa, erro, resumo, salvo no Perfil), lembretes, Trocar treino
  (celular, computador, inglês, estilo, equipamentos e divisão), aviso (com motivos), prévia, outra opção, treino
  usado, motivo (com extra de estilo), prévia pelo motivo e ida ao assistente. Um caso do questionário varia de 0 a 21
  pixels (diferença de 1 a 2/255) entre rodadas, por tempo. Comparação completa: 117 casos com 0 pixels.
- Para a revisão final: hoje (sábado, 12/12) o Início tem 73 pixels diferentes no computador (máximo 59/255) e 2 no
  celular, na faixa da semana. Visualmente igual, e a mesma diferença aparece com o build do commit anterior: depende
  da data, não desta etapa. Investigar na revisão final.
- Comentários e novidades ficaram para a etapa de novidades (o módulo é o mesmo nos dois apps).

## MeuTreino — etapa 13 (assinaturas)
- `features/assinaturas`: `VendasProviderBase` recebe o app (`'prato'` ou `'treino'`, o APP_ID do original) e expõe
  `app` e `fonte`; `Planos.tsx` deixou de depender da sessão do MeuPrato (usa a conta e o banco da fonte) e usa o app
  do provedor em planos, "Meu plano", Pix, cancelar, aviso de teste, aviso do plano e tela de bloqueio ("voltar a usar
  o MeuTreino"). O MeuPrato continua com `VendasProvider` como antes.
- MeuTreino: `VendasTreino` fica por fora do diálogo (como no MeuPrato), para os planos abrirem nele. A sessão do
  MeuTreino ganhou `definirExigir`: as telas registram o exigir das assinaturas, e o que era provisório (liberar
  sempre) acabou. Pedem assinatura, como no original: baixar a ficha em PDF, registrar treinos aeróbios e criar ou
  trocar de treino.
- Ligados: "Meu plano" no menu lateral e no topo, "Seu plano" no Perfil (ver planos, Pix, ver QR Code, atualizar
  status, cancelar), aviso do teste grátis e do plano no Início, aviso do plano no topo das telas em texto (mesmo
  texto, com "Meu plano" e dispensar por hoje) e a tela de bloqueio quando não há acesso (Perfil continua livre).
- Estilos: as classes das telas compartilhadas (as-n10, nv-seg, cs-alerta...) entraram também no CSS do MeuTreino;
  sem elas o diálogo de planos ficava 4 px mais baixo.
- Testes: além do teste do MeuPrato, a lista de planos e "Seu plano" com app 'treino' comparados ao texto do original
  do MeuTreino em 24 situações, e o exigir (com acesso segue; sem acesso abre "Recurso do plano pago" com o texto e os
  planos do original). Suíte: 35 arquivos, 69 testes.
- Pixels (demonstração), todos 0: Perfil, diálogo de planos (celular e computador) e "Meu plano" (topo no celular e
  menu lateral no computador). A demonstração não tem planos à venda, então assinar, Pix e cancelar não dá para
  comparar em pixels aqui; o texto desses passos está coberto pelos testes. O MeuPrato segue igual (login 0 pixels,
  Perfil com os mesmos 38 pixels de 1/255 de antes). Comparação completa do MeuTreino: 127 casos com 0 pixels; os
  outros são o caso do questionário que varia por tempo e o Início (computador, celular e, agora, em inglês com 23 px
  a mais de altura), iguais com o build do commit anterior: dependem da data. Ficam para a revisão final.

## MeuTreino etapa 14 — novidades, comentários e instalar app
- `features/novidades/Novidades.tsx` ficou genérico: `useNovidadesBase(fonte)` recebe o app ('prato' | 'treino'),
  a conta, se é demonstração, o banco e `temDados()` (MeuPrato: peso no cadastro; MeuTreino: treino montado,
  como `S.plano` no original). `useNovidades()` do MeuPrato continua igual por cima dele.
- `features/novidades/dadosTreino.ts`: VERSAO_T '2026-11f', NOV_KEY_T 'nov_treino' e as 39 novidades, copiadas do original.
- Os textos com o nome do app ("Novidades do …", "Tenha o … na tela inicial", "Você já está usando o … como app",
  o comentário e o tipo de reserva "… · Tipo") usam o nome do app; o comentário grava `app: 'treino'`.
- Ligado no MeuTreino: botão Novidades do menu lateral, botões Novidades / Instalar app / Enviar comentário do
  Perfil e o aviso automático ao entrar (novidades da versão → comentário periódico → convite para instalar).
- Teste `features/novidades/__tests__/novidadesTreino.test.tsx`: texto, botões e campos dos 3 diálogos iguais ao original.
- Pixels: 5 casos novos (dlg_novidades, dlg_novidades_pc pelo menu lateral, dlg_promo, dlg_feedback, dlg_feedback_tipo), todos 0.
  Comparação completa: 139 linhas, 136 com 0 px; as outras 3 são as do Início que dependem da data (já conhecidas).

## MeuTreino etapa 15 — consentimento, termos, baixar dados, apagar conta e metodologia
- `features/consentimento/Consentimento.tsx`: `usePedirConsentimento()` abre o pedido da LGPD para qualquer app
  (`FonteConsentimento`: app, banco, uid, aoGravar). O texto usa o nome do app e o consentimento grava `app` certo.
  O `AoEntrar` do MeuPrato usa o mesmo pedido.
- `features/perfil/Privacidade.tsx`: `usePrivacidade(fonte)` → termos(), exportar(), apagar() para qualquer app
  (`FontePrivacidade`: app, banco, usuário, demo). O `CardPrivacidade` do MeuPrato usa o mesmo.
- MeuTreino:
  - a sessão agora marca `consentLido` (S.consentLido do original): o pedido só abre se o perfil foi lido;
  - ao entrar: novidades (etapa 14) e, 400 ms depois, o consentimento se faltar (trava o diálogo; "Sair da conta" sai);
  - Perfil: termos, exportar-dados, apagar-conta e metodo-ver (diálogo "Ciência e metodologia" com as
    referências do cartão "Como seu treino foi montado", como no original).
- Teste `features/consentimento/__tests__/consentTreino.test.tsx`: texto, botões (e se estão desligados), campos,
  links e details dos diálogos de consentimento, termos e apagar conta iguais ao original do MeuTreino.
- Pixels: 4 casos novos (dlg_termos, dlg_termos_pc, dlg_metodo, dlg_metodo_pc), todos 0. O consentimento não abre
  na demonstração (nem no original), então fica coberto pelo teste de igualdade e pelas classes cs-alerta/cs-chk,
  que têm os mesmos valores dos estilos do original.
- Comparação completa: 143 linhas, 138 com 0 px. Fora as do Início (data) e dq_1 (tempo), `dlg_meu_plano` deu
  diferença 1 vez em 8 rodadas (a foto às vezes sai antes de os dados da assinatura chegarem); ver na revisão final.

## MeuTreino etapa 16 — registro de uso e administrador
- `services/uso.ts`: o registro sabe de qual app vem (`configurarUso({ app })`, padrão 'prato'). Assim eventos/,
  `ult_treino`, `app_origem` e as chaves "uma vez por dia" saem com 'treino' no MeuTreino — inclusive os eventos das
  partes compartilhadas (planos, Pix, assinatura de teste, cancelamento).
- MeuTreino, como no original:
  - ao entrar: `registrarConta` (contas/{uid}, minutos de uso a cada 2 min com a tela visível, conta_criada, acesso);
  - Como fazer: evento `biblioteca` (o `exercicio_visto` do original), uma vez por dia;
  - lembretes baixados: `lembretes_baixados` com o número de lembretes;
  - ao sair: para de registrar (o original zera S.uid).
- **Corrigido nos dois apps** (faltava na migração): o monitoramento de erros (`monitorarErros`, até 3 erros diferentes
  por sessão como evento `erro_js`) não era ligado em nenhum dos dois, e a tela atual não era informada ao registro.
  Agora os dois `main.tsx` ligam o monitoramento e os dois App informam a tela. O MeuPrato também para de registrar ao sair.
- Administrador: o MeuTreino original **não tem tela de admin** (só o MeuPrato tem). O que existe é o S.admin, que
  libera o acesso e mostra detalhes dos erros de pagamento. Antes o MeuTreino em React passava sempre `admin: false`;
  agora a sessão marca `admin` como o original (UID do dono ou admins/{uid}; nunca na demonstração, ao contrário do
  MeuPrato, que trata a demonstração como admin).
- Teste `services/__tests__/usoTreino.test.ts`: os documentos gravados (caminho e campos) iguais aos do original para
  eventos comuns, eventos por dia repetidos, dados cortados, erros repetidos e registrarConta; nada na demonstração
  nem sem conta.
- Sem mudança visual nesta etapa. Comparação completa (13/12): 143 linhas, 141 com 0 px — as do Início deram 0 com a
  data de hoje, o que confirma que aquela diferença depende da data. Diferiram só dq_1 (5 px a 2/255) e dlg_planos_pf
  (864 px a 233/255, região do topo), que deu 0 nas 3 rodadas seguintes. É a mesma assinatura do dlg_meu_plano da
  etapa 15: nos diálogos de assinatura, às vezes a foto sai antes de os dados chegarem num dos lados. Investigar na revisão final.

## Revisão final (13/12)
- Diferenças que variavam com o tempo: `dlg_meu_plano`/`dlg_planos_pf` eram o foco. Quando os planos demoravam a
  carregar, o diálogo ficava com o foco (o original faz um segundo abrir() que foca o botão). Novo
  `dlg.refocar()` em `shared/ui/Dialogo.tsx`, chamado quando os planos chegam (`DlgMeuPlano`, `DlgPlanos`).
  Teste `features/assinaturas/__tests__/focoPlanos.test.tsx` (falha sem a correção nos 4 casos). `dq_1`: no máximo
  2/255 numa faixa fina, dentro do limite de antisserrilhado da ferramenta.
- Início que dependia da data: era texto dividido em vários nós (regra do topo deste arquivo) no aviso de carga parada
  (`CardEstagCurto`), que só aparece em alguns dias; em inglês ficava meio traduzido. Mesmo ajuste na frase da
  pesagem. Ferramenta: `DATA=2026-12-12T15:00:00` simula a data. Conferido em 12/12, 13/12, 14/12, 16/12, 19/12 e
  15/01: só sobra em 15/01 o antisserrilhado da borda de um dia (15 px a até 11/255).
- Ações sem tratamento, achadas comparando os `data-act` desenhados com os tratados:
  - "Começar treino" (`comecar`): `useTelaTreino().comecar(k)` = `iniciar(rolar, dia)` como `iniciarSessao(true)`;
  - folha Registrar (`b-reg`): `domain/treino/folhaRegistro.ts` (teste em 16 situações) + `apps/treino/FolhaRegistro.tsx`;
    peso compartilhado em `useSalvarPesoT` (Início e folha);
  - cartões de dor e lado mais fraco: `domain/treino/perguntasDor.ts`; `dorAplicarCfg` do Perfil (generaliza o
    `dorAplicar`). Teste `perguntasDor.test.ts`: 504 cliques no original comparados (config gravada, mensagem e aviso);
  - "Registrar aeróbio" do dia (`aq-abrir`): `useTelaCardio().abrirAqRapido(d)`; "Rever respostas" (`ver-saude`):
    `abrirWiz(2)`.
- Registro de uso: o original do MeuTreino também registra por `evento(...)`; faltavam treino_iniciado,
  sessao_concluida, treino_gerado, treino_novo (2 lugares), aerobio_visto, aerobio_registrado e peso.
- Pixels novos, todos 0: inicio_comecar (celular/computador), dlg_dia_aq (3 estados), folha_reg (9 casos).
- Conferido: `docs/` e `sites/` idênticos ao `main`; `sw.js` dos dois apps só guarda arquivos que existem e já tem
  nome de cache novo; as 2195 imagens de `ex/` iguais.

## Próximo
1. Troca dos sites oficiais (Netlify) só com a aprovação do Johnny (passos acima).
Lembrete: dobrarAuto também embrulha em `.chead` o h2/h3 que abre qualquer cartão (mesmo os que ficam abertos).

## Regra importante aprendida (Início)
Texto com valores deve virar **um único nó de texto** (template string em JSX: {`Água: ${x} de ${y} L`}).
O original gerava um nó só; separar em vários nós muda a renderização (kerning) e quebra a tradução (o i18n traduz por nó).
