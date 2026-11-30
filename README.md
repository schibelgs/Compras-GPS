CONTROLE DE DESPESAS — PACOTE MOBILE ATUALIZADO

ARQUIVOS DO PACOTE
- index(3).html: aplicativo completo.
- manifest.webmanifest: identificação e configuração de instalação.
- sw.js: cache do aplicativo e de recursos externos acessados.
- icon-180.png, icon-192.png e icon-512.png: ícones para iPhone/PWA.
- LEIA-ME.txt: estas instruções.

O QUE FOI AJUSTADO NESTA VERSÃO
- A barra inferior permanece escondida enquanto o usuário está em um campo de formulário.
- Ao mudar de um campo para outro, a barra não reaparece momentaneamente.
- A tela só volta a mostrar a navegação quando o foco sai dos campos.
- Em telas com até 380 px, os indicadores financeiros passam a usar duas colunas; o terceiro indicador ocupa a linha inteira.
- O pacote PWA (ícones, manifesto e service worker) foi mantido e a versão do cache foi atualizada.

COMO PUBLICAR EM UM SERVIDOR HTTPS (PASSO A PASSO)
1. No computador, localize o arquivo controle-despesas-mobile.zip.
2. Clique com o botão direito nele e escolha “Extrair tudo...” (Windows).
3. Abra a pasta extraída. Confira se os arquivos listados acima estão juntos, no mesmo nível. Não deixe o HTML separado dos ícones, do manifesto ou do sw.js.
4. Entre no painel da empresa onde seu site/domínio está hospedado e abra o Gerenciador de Arquivos.
5. Abra a pasta pública do site. Ela costuma se chamar public_html, www ou htdocs (o nome depende da hospedagem).
6. Crie uma pasta para o sistema, por exemplo despesas, se quiser manter o aplicativo separado do restante do site.
7. Envie TODOS os arquivos extraídos para dentro dessa mesma pasta. Envie os arquivos, não o ZIP fechado.
8. Confirme que o endereço do site usa HTTPS (começa com https://) e que o certificado SSL está ativo.
9. No navegador, abra o endereço da pasta seguido de /index(3).html. Exemplo ilustrativo: https://seu-dominio.com/despesas/index(3).html
10. Teste se o sistema abre e se as imagens/ícones aparecem. Depois, no iPhone, abra esse mesmo endereço no Safari.
11. No Safari do iPhone, toque em Compartilhar → Adicionar à Tela de Início → Adicionar.

IMPORTANTE SOBRE O NOME DO ARQUIVO
O manifesto e o service worker deste pacote apontam para index(3).html. Não renomeie esse arquivo sem atualizar também manifest.webmanifest e sw.js. Para evitar problemas, mantenha o nome como está.

DADOS JÁ CADASTRADOS
Antes de substituir uma versão publicada, faça backup dos dados pelo próprio sistema. Mantenha o mesmo domínio, protocolo HTTPS e caminho da pasta sempre que possível. Os dados locais do navegador (IndexedDB) dependem da origem do site; mudar de domínio ou endereço pode fazer o sistema parecer vazio, mesmo que os dados antigos continuem no navegador anterior.

OBSERVAÇÕES
- Abrir o HTML com duplo clique no computador permite testar o sistema, mas não habilita instalação PWA/service worker.
- A instalação PWA exige HTTPS (ou localhost para testes no computador).
- O service worker armazena o aplicativo e recursos externos conforme são acessados. O mapa não garante funcionamento offline em áreas que nunca foram carregadas.
- Se você me disser qual empresa/painel hospeda seu site (por exemplo, cPanel, Hostinger, Locaweb ou outro), posso adaptar as instruções exatamente aos botões que aparecerão na sua tela.
