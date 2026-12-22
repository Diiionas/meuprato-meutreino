# Estado atual

Atualizado em 22/12/2026. Mantenha em uma página: substitua o que mudou, não acumule histórico.
Este arquivo é público: não coloque chaves, dados pessoais, preços em estudo nem planos de negócio.

## Pronto
- Os dois apps migrados para React e TypeScript, em `app-react/`.
- Páginas no Firebase Hosting: meuprato-app.web.app e meutreino-br.web.app.
- Funções de pagamento (cartão e Pix) no código, em `pronto-para-publicar/meuprato/netlify/`. Rodam no Netlify.
- Correções feitas pelo Codex em 16 e 17/12 (uso sem internet, navegação, traduções) e registro rápido de alimento,
  já reunidos aqui com os planos por período. A versão montada está em `pronto-para-publicar/`, ainda não publicada.
- Ambiente de testes no GitHub Pages: diiionas.github.io/meuprato-meutreino/ (pagamentos não funcionam lá).

- Redesign dos dois apps (PR 7), já montado em `pronto-para-publicar/`, ainda não publicado. Falta testar em aparelhos reais.
- Descanso do MeuTreino (PR 8): o apito toca junto com a música de outros apps; volume e tela bloqueada ficam em
  Configurações, "Som do descanso". Está no site de testes e em `pronto-para-publicar/meutreino/`. Falta conferir num
  iPhone com música tocando.

## Em andamento (pull requests abertos)
- MeuTreino: sugestão de cardio do dia por nível nas máquinas e no ciclismo. Falta o ok do Johnny; depois, refazer o build e
  copiar para `docs/treino/` e `pronto-para-publicar/meutreino/`.
- PR 2: nova interface do MeuTreino (rascunho). Substituído pelo redesign, já mesclado (PR 7).
- PR 3: planos e cupons de colaboradores. Mexe em pagamento e nas regras do Firestore.

## Pendente
- Publicar as funções do Netlify e as páginas do Firebase, cada passo com a confirmação do Johnny.
- Duas correções de CSS que não chegaram ao repositório: primeira letra das datas e quebra de linha na tela de
  recuperação de senha.
- MeuTreino: "Trocar ou criar" foi para o topo de Treinos no redesign. Falta conferir a escolha do tipo de treino.
- A cobrança continua desligada até decisão do Johnny.

## Atenção
- `npm run dev:treino` abre em branco (o caminho do `main.tsx` não é servido). Para ver o MeuTreino, use `npm run build` e
  `npm run preview:treino`. Um teste de planos também precisa que a pasta `/tmp/visual` exista.
- Os sites no ar (17/12/2026) saíram de uma pasta do Codex no PC, não deste repositório. A cópia dela está no branch
  `backup/pc-codex-2026-12-21`. Não junte esse branch direto no `main`: ele remove a tela de planos por período.
- `hospedagem/publicar.sh` publica o branch `nova-versao`, não o `main`. Atualize esse branch antes de publicar.
- Se o PR 3 entrar, refaça o build e copie para `pronto-para-publicar/` antes de publicar.

## Onde achar detalhes
- Publicação e configuração: `pronto-para-publicar/PUBLICAR.md` e `hospedagem/LEIA.md`
- Arquitetura do código: `app-react/README.md`
- Histórico da migração: `app-react/MIGRACAO.md`
