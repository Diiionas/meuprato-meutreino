# MeuPrato em React (migração em andamento)

Versão do MeuPrato em **React 19 + TypeScript (strict) + Vite 8**. O app original (`docs/prato/` e `sites/meuprato/`)
continua intacto e é a referência: nada dele foi apagado ou alterado.

## Comandos

```bash
npm install
npm run dev        # servidor local
npm run build      # checagem de tipos + build em dist/
npm test           # testes (inclui equivalência com o app original)
python3 tools/comparar_visual.py   # compara a tela de entrada, pixel a pixel, com o original
python3 tools/comparar_moldura.py  # compara a moldura do app (menus e barras) no modo demonstração
```

## Arquitetura

```
src/
  app/            moldura (Shell), sessão (conta e dados), rotas por #endereço
  features/       uma pasta por funcionalidade (login, conta, demo; as telas entram aqui)
  domain/         regras de negócio puras, sem React e sem Firebase
    alimentos/    base de 180 alimentos (gerada do original), restrições, trocas, reconhecimento
    cadastro/     perguntas do perfil e validação
    metas/        calorias e macros, adolescentes, situações especiais, tendência e conselho
    plano/        gerador do plano automático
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

## O que já está migrado e verificado

| Parte | Como foi verificado |
|---|---|
| Estilos (83 KB de CSS, temas claro/escuro) | teste de igualdade com o original |
| Base de alimentos, restrições, alergias, trocas, equivalentes, reconhecimento de alimentos | equivalência com o original |
| Metas (Mifflin/Katch-McArdle, adolescentes, gestação, baixo peso, ajustes manuais) | 600 cadastros aleatórios |
| Plano automático (preferências, refeições, balanceamento) | 600 cadastros aleatórios, plano idêntico |
| Tendência do peso, adesão e conselho da semana | 150 históricos aleatórios |
| Dados da demonstração e banco em memória | documento a documento |
| Tela de entrada (entrar, criar conta, esqueci a senha, demonstração, erros) | pixel a pixel (5 cenários, PT e EN) + testes de comportamento |
| Moldura do app (menu lateral, barra do topo, barra inferior, barra de demonstração) | pixel a pixel (diferença máxima 1/255 em bordas) |

## Pendente (próximas etapas)

As **telas** ainda não foram migradas; hoje aparecem vazias nesta versão:
Início, Dieta (troca de alimentos, código de barras, PDF), Progresso (gráficos, relatório), Metas (ajuste manual,
nutrição esportiva, suplementos), Avaliação física (fotos, câmera), Perfil (cadastro em etapas, privacidade, lembretes .ics),
Admin (indicadores e finanças), Assistente (desativado no original), assinaturas e Pix, consentimento LGPD, prontidão
e visão integrada com o MeuTreino, Novidades, cartões recolhíveis. Também falta o MeuTreino.

**Não publique esta versão no lugar da original** até todas as telas estarem migradas e comparadas.
