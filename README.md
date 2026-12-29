# Controle de Despesas (Compras GPS)

Aplicativo web (PWA) para registrar despesas pessoais e profissionais pelo celular, com localização GPS, compras parceladas, relatórios e backup. Tudo fica salvo **somente no aparelho** (IndexedDB do navegador). Não há servidor nem conta.

Endereço publicado: https://schibelgs.github.io/Compras-GPS/

## Funcionalidades
- **Painel:** lançamento numa tela só, com teclado próprio para o valor, loja sugerida pelo GPS e categorias em botões. Compra à vista ou parcelada (2x a 48x), com data e horário editáveis, categoria, estabelecimento, tipo (pessoal/profissional), observações e GPS com endereço.
- **Navegação:** pela barra de baixo ou deslizando o dedo para os lados (Painel, Histórico, Parcelas, Estab., Mapa, Relatórios, Auditoria).
- **Histórico:** filtros por período, categoria, tipo e forma, além de busca por estabelecimento. Permite editar, excluir (com opção de desfazer).
- **Parcelas:** total já lançado e próximas parcelas. Como a compra é no cartão, cada parcela entra sozinha na soma no dia dela, sem precisar marcar como paga.
- **Estabelecimentos:** ranking por valor gasto e detalhes de cada local.
- **Mapa:** compras com GPS no mapa (OpenStreetMap).
- **Relatórios:** por mês ou por período personalizado, com comparativo, gráficos e exportação em Excel (.xlsx), CSV e PDF.
- **Backup:** download e restauração de um arquivo JSON. O arquivo é validado antes da restauração, e uma cópia de segurança é baixada antes de restaurar ou de apagar tudo.
- **Categorias:** é possível criar, renomear e remover categorias próprias (menu Mais → Categorias).
- **Auditoria:** histórico de criações, edições, exclusões e pagamentos.
- **Temas:** 11 temas de cores (o padrão é Moderna), mais o modo automático (claro/escuro do sistema).

## Arquivos
| Arquivo | Função |
|---|---|
| `index.html` | O aplicativo completo (HTML, CSS e JavaScript) |
| `sw.js` | Service worker: funcionamento offline e cache |
| `manifest.webmanifest` | Dados de instalação do PWA |
| `icon-*.png` | Ícones (cifrão com a logomarca) |
| `logomarca.png` | Logomarca do topo do app |
| `vendor/` | Bibliotecas Leaflet 1.9.4 (mapa), Chart.js 4.4.1 (gráficos), PP-OCRv6 com ONNX Runtime Web 1.31.1 (leitura da foto do comprovante, feita no próprio celular; modelos reduzidos aos caracteres do português) Tesseract.js 5.1.1 (leitor reserva) e a fonte Manrope, servidas pelo próprio site para o app funcionar offline. As licenças estão em cada pasta. |

## Publicar uma nova versão
1. Envie os arquivos alterados para a branch `main`, mantendo a mesma estrutura de pastas e incluindo `vendor/`.
2. O GitHub Pages (Settings → Pages → Deploy from a branch → `main` / root) publica em 1 ou 2 minutos.
3. Não é preciso alterar o `sw.js`: o app busca os arquivos novos sempre que há conexão. Altere `CACHE_VERSION` apenas se mudar a lista de arquivos em `APP_SHELL`.
4. No iPhone, se a versão antiga continuar aparecendo, feche e abra o app de novo.

## Dados
- Os dados ficam no navegador e dependem do endereço (domínio). Ao trocar de domínio ou de aparelho, use **Baixar backup** e depois **Restaurar**.
- O GPS exige HTTPS. O endereço é obtido no serviço Nominatim (OpenStreetMap), que recebe as coordenadas capturadas.

## Instalar no iPhone
Abra o endereço no Safari e toque em Compartilhar → Adicionar à Tela de Início.
