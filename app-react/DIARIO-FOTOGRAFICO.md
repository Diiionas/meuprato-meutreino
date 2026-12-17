# Escopo e plano de execu�ao - di�rio fotogr�fico

Prompt de trabalho: evoluir o registro r�pido do MeuPrato com um di�rio fotogr�fico independente em React. Preservar a interface atual, os pagamentos, a autentica�ao, os planos e as demais op�oes de registro. Nao introduzir c�lculo de calorias ou macros por foto, classifica�ao autom�tica vinculada aos c�lculos atuais, novas depend�ncias, telemetria ou integra�oes externas.

Crit�rios:
- Capturar uma foto ou selecionar uma da galeria; exibir pr�via e permitir descartar antes de salvar.
- Comprimir a foto localmente de modo a nao conservar os metadados do arquivo original.
- Armazenar localmente, por conta, com remo�ao individual e limite expl�cito; informar que nao h� sincroniza�ao e que limpar os dados do navegador apaga as fotos.
- Usar o modal e identidade existentes, sem edi�ao dos arquivos HTML.
- Tratar foto inv�lida, armazenamento indispon�vel e limite atingido.
- Testar isolamento por conta, dados existentes, exclusao, arquivos inv�lidos e limite.
- Fazer build local e testar uma publica�ao de pr�via do GitHub antes de qualquer altera�ao do Firebase. Nao publicar na produ�ao sem passar por essa etapa.

Pesquisa t�cnica:
- Captura pela c�mera: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture
- Armazenamento local e suas limita�oes: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
- Limites de armazenamento do navegador: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria

Limita�oes desta implementa�ao: di�rio local, sem IA, sem sincroniza�ao entre dispositivos e at� 10 fotos por conta neste navegador; o armazenamento compartilhado por origem pode acabar antes. O atributo de captura depende do navegador e deve ser verificado em um celular real.
