# Rotas de Malta

Mapa mobile-first para consultar a rede de ônibus, selecionar uma linha e ver o percurso e as paradas de cada sentido. O site é estático. React organiza a interface em componentes, Styled Components mantém os estilos junto da interface e Leaflet renderiza o mapa.

## Rodar localmente

Com Node.js 22, execute:

```sh
npm ci
npm run dev
```

Abra o endereço que o Vite imprimir no terminal. Use `npm run build` para gerar a pasta `dist/`, que pode ser publicada em uma hospedagem estática. Use `npm run preview` para conferir essa versão localmente. O mapa-base do OpenStreetMap precisa de conexão à internet. O JSON é servido como um arquivo do próprio site.

## Publicar no GitHub Pages

No repositório, abra **Settings → Pages** e selecione **GitHub Actions** como fonte de publicação. O workflow em `.github/workflows/pages.yml` compila e publica o site após um push para `master`. Também pode ser iniciado na aba **Actions**. O endereço publicado aparece na etapa de deploy.

O build usa caminhos relativos, por isso funciona na raiz ou na pasta do repositório. O catálogo JSON é copiado para `dist/data/routes.json` durante a compilação.

## Estrutura

```text
index.html                     # Documento HTML de entrada
package.json                   # Dependências e comandos do projeto
package-lock.json              # Versões instaladas pelo npm ci
vite.config.js                 # Build para hospedagem estática
public/
  data/routes.json             # Catálogo público de linhas, percursos e paradas
src/
  main.jsx                     # Entrada do JavaScript
  data/
    route-repository.js        # Carregamento e validação do JSON
  map/
    route-map.js               # Adaptador Leaflet, camadas e marcadores
    route-map.styles.js        # Aparência do mapa e dos marcadores
  ui/
    app.jsx                    # Coordenação do estado da tela
    app.styles.js              # Layout mobile-first
    global.styles.js           # Tipografia, cores e foco
    route-map-view.jsx         # Liga o ciclo de vida do mapa ao React
    route-panel.jsx            # Seletores de linha e de sentido
    route-panel.styles.js      # Aparência dos seletores e do painel
```

## Dados

- `illustrative` indica se o catálogo contém dados de exemplo e controla o aviso na interface.
- `stops` guarda cada parada uma única vez, com `id`, `name` e `coordinates`.
- `lines` guarda `id`, `number` e `journeys`. Guarde o número como texto para suportar nomes como `TD2`.
- Cada item de `journeys` guarda `id`, `destination`, `coordinates` e `stopIds`. Ordene os pontos do traçado e os IDs das paradas no sentido da viagem. A primeira opção da lista é selecionada ao abrir uma linha.
- Use `[longitude, latitude]` tanto nas paradas quanto nos pontos do traçado. O adaptador converte essa ordem para a API do Leaflet.

Os traçados e as sequências vêm do [índice da Malta Public Transport](https://www.publictransport.com.mt/routes-timetables/RA/). As coordenadas das paradas vêm do [OpenStreetMap, via Geofabrik](https://download.geofabrik.de/europe/malta/), © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

O gerador `scripts/build-mpt-catalog.mjs` recebe o extrato PBF, um JSON com os números de linha do índice e uma pasta com as páginas oficiais salvas como `NUMERO.html`. Para executar localmente, instale o leitor com `npm install --no-save --package-lock=false osm-pbf-parser`. O quarto argumento é o caminho do catálogo de saída. O gerador prefere o nome oficial do sentido para associar a geometria e usa as coordenadas dos terminais quando há uma correspondência espacial distinta. Um percurso com `coordinates: null` oferece as paradas localizadas e exibe um aviso de traçado indisponível. Paradas com `coordinates: null` ficam na sequência oficial e não recebem marcadores. As linhas sem sentidos publicados ficam no campo `unavailable`.

## Convenções para mudanças

Para converter um ZIP GTFS da operadora com Python 3, execute
`python scripts/import-gtfs.py tallinja.zip public/data/routes.json`.
O importador agrupa viagens repetidas e mantém os percursos com traçados ou
sequências de paradas diferentes. Ele exige a geometria de cada percurso no
GTFS e verifica as referências às paradas antes de gravar o JSON. Use um
arquivo que cubra Malta e Gozo e cuja licença permita redistribuição.
A conversão é feita localmente e não faz parte da execução do site.

- Mantenha a seleção de linha e percurso no `App`. Mapa e painel recebem a seleção e emitem escolhas por callbacks.
- Valide o formato e as referências do catálogo no repositório. Concentre as chamadas do Leaflet no adaptador do mapa.
- Coloque estilos de um componente junto dele em `*.styles.js`. Comece pelo layout para telas estreitas e use media queries para os ajustes de desktop.
