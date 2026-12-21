# MeuPrato e MeuTreino em React

Código atual dos dois apps em **React 19 + TypeScript (strict) + Vite 8**. A migração terminou em 13/12/2026; o
histórico está em `MIGRACAO.md`. A versão antiga em HTML fica em `sites/`; os testes
comparam o código novo com `docs/prato/index-antigo.html` e `docs/treino/index-antigo.html`.

## Comandos

```bash
npm install
npm run dev        # MeuPrato no servidor local
npm run dev:treino # MeuTreino no servidor local
npm run build      # checagem de tipos + build em dist/ e dist-treino/
npm test           # testes (inclui equivalência com o app original)
python3 tools/comparar_visual.py   # compara a tela de entrada, pixel a pixel, com o original
python3 tools/comparar_moldura.py  # compara a moldura do app (menus e barras) no modo demonstração
```

## Arquitetura

```
src/
  app/            moldura (Shell), sessão (conta e dados), rotas por #endereço
  apps/treino/    telas, moldura e sessão do MeuTreino
  features/       telas do MeuPrato e partes comuns, uma pasta por funcionalidade
  domain/         regras de negócio puras, sem React e sem Firebase
    alimentos/    base de 180 alimentos (gerada do original), restrições, trocas, reconhecimento
    cadastro/     perguntas do perfil e validação
    metas/        calorias e macros, adolescentes, situações especiais, tendência e conselho
    plano/        gerador do plano automático
    treino/       regras e dados do MeuTreino
  services/       Firebase (mesmos caminhos do Firestore) e banco em memória da demonstração
  shared/         formatação, unidades kg/lb, componentes de interface (ícones, diálogo, avisos)
  styles/         CSS original dividido por assunto, importado NA MESMA ORDEM (a cascata depende dela)
public/i18n/      núcleo de idiomas e dicionários, iguais ao original (compartilhados com o MeuTreino)
tools/            oráculo (roda o app original para os testes), extração de dados e comparação visual
```

Decisões:
- **Fidelidade verificada, não presumida.** `tools/oraculo.mjs` carrega o app original num navegador simulado; os testes
  rodam as mesmas entradas nas duas versões e exigem resultado idêntico (600 cadastros aleatórios para metas e planos).
- **Domínio sem estado global.** O original lia tudo do objeto `S`; aqui cada regra recebe os dados de que precisa.
- **CSS intocado.** Um teste garante que os arquivos de `src/styles` somam exatamente o CSS original. As únicas regras
  novas substituem atributos `style` do HTML (blocos "Antes em atributos style").
- **Idiomas:** o núcleo de tradução original é mantido como está (traduz a interface desenhada, também para o MeuTreino).
