# Cenários de ponta a ponta

A suíte abre a versão compilada no Chromium em dois perfis: celular de 390 × 844 com toque e desktop de 1280 × 800 com mouse e teclado. Os casos de layout redimensionam a mesma página para telas compactas e baixas. As afirmações sobre rotas, ordem das paradas e sentidos usam o catálogo real do projeto.

| Grupo | Cenários |
| --- | --- |
| Rede | Abertura, etiquetas clicáveis, zoom, toque num trecho compartilhado, troca de contexto e retorno a todas as linhas. |
| Bottom sheet | Abertura, foco, rolagem da grade, fechar pelo botão, por Escape, pelo fundo e pelo gesto de arrastar. |
| Busca de linha | Catálogo completo, correspondência exata e prefixada, busca alfanumérica, Enter, nenhum resultado e limpar sem fechar. |
| Busca de parada | Nome com e sem acento, código com zero inicial, nomes repetidos, parada sem coordenada, serviços e abertura no sentido escolhido. |
| Percurso | Troca de sentido, ordem e contagem pelo JSON, marcador selecionado, parada sem coordenada e percurso sem traçado. |
| Varredura do catálogo | Seleciona as 106 linhas e os 205 percursos e confere a contagem de marcadores mapeados para cada opção no perfil mobile. |
| Comparação | Seleção de duas linhas distintas, desenho simultâneo, sentidos independentes, troca e remoção da segunda linha. |
| Compartilhamento | Cópia e reabertura para uma ou duas linhas, fallback manual, parâmetros inválidos, remoção da comparação e ausência de dados de geolocalização no link. |
| Localização | Permissão, ordenação de distâncias, mapa e lista, erros e fora da cobertura. Também verifica respostas atrasadas depois de escolher uma linha, focar uma parada ou remover a comparação, retorno à lista sem novo pedido, restauração dos dois sentidos e busca aberta sem marcar a rede como ativa. |
| Falhas e layout | Carregamento, JSON indisponível ou inválido, falha no mapa-base, largura compacta e visibilidade dos controles em tela baixa. |

O mapa-base é simulado na suíte para não depender de rede externa. O caso de falha interrompe explicitamente os pedidos das imagens. A suíte simula coordenadas do navegador e permissões, sem consultar a localização real de quem executa.

```sh
npm ci
npx playwright install chromium
npm run test:e2e
```

Para usar um Chrome instalado, defina `ROUTE_TEST_BROWSER_CHANNEL=chrome`. O relatório HTML fica em `playwright-report/`. Evidências de falha ficam em `test-results/`.
