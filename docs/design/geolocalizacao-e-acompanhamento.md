# Design UI/UX — localização e acompanhamento

**Rotas de Malta · Proposta para avaliação · Etapa posterior à especificação do Product Owner**

[Requisitos PO](../product/geolocalizacao-e-acompanhamento.md) · [Abrir protótipo navegável](prototipo-acompanhamento.html)

## 1. Experiência proposta

O aplicativo conserva os padrões visuais já familiares ao passageiro. O mapa mostra a posição do dispositivo desde a abertura com a permissão concedida, enquanto o painel inferior deixa o usuário decidir o que consultar. A localização, a busca de arredores e a viagem são ações independentes.

O momento de embarque exige prioridade especial. Antes de entrar no ônibus, o passageiro precisa saber qual linha seguir e em qual sentido. Depois de confirmar o embarque, a próxima parada assume o maior destaque visual. As demais informações passam a ocupar posições secundárias, disponíveis quando necessárias. Durante a viagem, o passageiro pode conferir a tela rapidamente, com uma mão e pouca atenção disponível.

### Princípios de interação

| Princípio | Decisão de design e efeito esperado |
| --- | --- |
| Controle e liberdade | Recentralizar altera somente o mapa. Ações de consulta preservam a sessão e permitem voltar. Encerrar ou trocar o sentido protege o contexto com confirmação. |
| Visibilidade de estado | Localização e etapa da viagem têm indicadores próprios, sempre nomeados. A pessoa entende quando o GPS está ativo, impreciso ou em pausa. |
| Correspondência com o mundo real | Acompanhar, preparar o embarque e iniciar a viagem correspondem à ordem natural do deslocamento. A passagem por uma parada atualiza o próximo nome. |
| Reconhecimento | Linha e destino tornam-se referências fixas antes e durante a viagem. O nome da próxima parada usa tipografia maior e alto contraste. |
| Prevenção e recuperação de erros | A última referência é preservada quando o sinal é incerto. Seleção de parada e correção do progresso permitem recuperar a orientação. |
| Hierarquia e economia de interação | Uma ação primária por etapa. Informações detalhadas aparecem em lista expansível. A busca e a ação de proximidade são visíveis, sem menus ocultos. |
| Acessibilidade | Rótulos explícitos, alvos de toque amplos e anúncios programáticos dão acesso às mesmas ações por toque, teclado e leitor de tela. |

## 2. Fluxo principal e transições

```mermaid
flowchart TD
  A[Mapa inicial] --> B[GPS solicitado automaticamente]
  B --> C[Posição visível]
  B --> D[Aviso e consulta manual]
  D --> C
  C --> E[Paradas perto de mim]
  E --> F[Parada e linhas atendidas]
  A --> G[Buscar linha 13A]
  F --> H[13A para San Giljan]
  G --> H
  H --> I[Preparar embarque]
  I --> J[Conferir ou alterar parada de embarque]
  J --> K[Iniciar viagem]
  K --> L[Próxima parada Floriani C]
  L --> M[Passagem confirmada]
  M --> N[Próxima parada Bombi 4]
  L --> O[GPS incerto / progresso preservado]
  O --> P[Recuperar GPS ou corrigir progresso]
  P --> L
  N --> Q[Demais paradas]
  Q --> R[Fim do trajeto]
  L --> S[Encerrar viagem]
  R --> S
  S --> H
```

A informação de localização tem vida independente do contexto de consulta. O mapa pode mostrar a posição em qualquer tela, incluindo linha e parada. Uma resposta assíncrona de GPS atualiza o marcador e o status, sem navegar novamente. O único evento que abre a lista de proximidade é o toque em **Paradas perto de mim**.

## 3. Telas e regras de interação

### A — Entrada e posição pessoal

- Mapa como região principal e painel inferior com **Buscar linha ou parada** e **Paradas perto de mim**. Preservar a opção de destino do app atual e a busca existente.
- Na primeira entrada, iniciar a obtenção. O pedido de permissão é exibido pelo navegador quando necessário. Enquanto aguarda, permitir busca e navegação.
- Marcador pessoal circular azul com contorno branco, halo proporcional à precisão e legenda **Sua localização**. A rota utiliza linha verde-petróleo e as paradas círculos vazados. Formas, rótulos e cores ajudam a distinguir os três elementos.
- Indicador textual pequeno junto ao título do mapa, com as mensagens **Obtendo localização…**, **Localização ativa**, **GPS impreciso**, **GPS sem atualização** ou **Localização desativada**. O indicador resume o estado e um aviso contextual ocupa o painel quando há ação de recuperação.
- O botão circular de alvo mantém o gesto de centralização conhecido. Nome acessível **Minha localização — centralizar mapa**. A centralização altera posição do viewport, preservando zoom adequado, linha, sentido, lista expandida, comparação, seleção de parada, planejador e histórico. Se ainda não há posição, aguardar e explicar o estado. Exibir confirmação breve **Mapa centralizado na sua localização**.

### B — Paradas perto de mim

- Botão textual diretamente disponível na rede e na consulta de linha, incluindo quando o usuário retorna de um serviço. O tamanho mínimo é 48 px e toda a área é clicável.
- Painel **Paradas perto de mim** com ação **Voltar ao mapa** ou **Voltar à rota** conforme a origem, ação **Atualizar** e subtítulo **Até 1 km · Distância aproximada em linha reta**.
- Cada item mostra nome, código da parada e distância em metros. Ordenar por distância, até oito resultados, e desenhar os mesmos pontos no mapa. A lista tem rolagem própria. Tocar no item ou marcador abre os serviços correspondentes, com a linha e o destino de cada sentido.
- A ação **Voltar às paradas perto de mim** recupera os resultados, posição usada e enquadramento anteriores. O retorno à consulta recupera linha, variante, comparação e seleção anterior.
- **Atualizar** usa uma nova posição válida. Manter a última lista enquanto busca quando possível e comunicar o carregamento. Se houver navegação enquanto aguarda, conservar o novo contexto.
- No estado vazio, informar **Nenhuma parada encontrada** e oferecer **Buscar linha ou parada** com entrada direta na busca. Manter o botão de atualização. O usuário poderá tentar novamente em outra posição.

### C — Consulta da linha

- A faixa de identidade utiliza o componente existente de número de linha, com a cor #007b75, e o seletor de sentido. Mostrar o destino completo e, quando houver, uma indicação de variante. O destino escolhido continua associado ao traçado e às paradas oficiais.
- Inserir **Acompanhar rota** como ação primária logo após a identificação. A ação está disponível ao selecionar uma rota pela busca, pelo mapa, por um link ou por um serviço de parada.
- **Paradas do trajeto** continua expansível com número de paradas. **Paradas perto de mim** permanece acessível como ação secundária. Comparação e compartilhamento permanecem no menu de ações auxiliares.
- Se duas linhas estiverem em comparação, tocar **Acompanhar rota** abre uma escolha com ambas as identidades de linha, sentido e variante. Após a escolha, abrir a preparação com o percurso escolhido, conservando a comparação na consulta anterior para um possível retorno.

### D — Preparar embarque

![Prévia móvel da preparação](previa-preparar-embarque.png)

- Mostrar a faixa **13A · Para San Giljan** com indicador **Preparar embarque**, botão **Voltar à rota** e duas etapas, **Preparar embarque** e **Em viagem**.
- Painel do embarque com rótulo **Embarque sugerido**, nome da parada proposta em destaque e ação **Alterar**. A sugestão deve usar somente paradas do sentido selecionado e levar em conta a qualidade do GPS e a associação ao percurso. Se o trecho for incompatível ou a sugestão pouco confiável, pedir escolha manual com o rótulo **Parada de embarque**. A escolha manual recebe o rótulo **Embarque confirmado**.
- Ao tocar **Alterar**, abrir um seletor com a sequência de paradas identificadas por nome, código e ordem. Separar visualmente o item escolhido com indicação textual e borda. A escolha atualiza a preparação e o marcador no mapa.
- Chamada primária **Iniciar viagem**, seguida da mensagem **Toque quando já estiver dentro do ônibus 13A.** Este toque confirma o embarque. A proximidade do ponto, movimento e direção do GPS sozinhos nunca mudam a etapa.
- Se o GPS estiver indisponível e houver dúvida sobre onde a pessoa embarcou, o toque abre a escolha de parada antes de entrar em viagem. O usuário pode indicar a última parada válida percorrida. Um terminal final solicita revisão do embarque.
- Permitir voltar à consulta da mesma rota a qualquer momento. A lista continua disponível para conferência.

### E — Viagem ativa

![Prévia móvel da viagem ativa](previa-viagem-ativa.png)

- Cabeçalho compacto com 13A, Para San Giljan e **Em viagem**. O cartão central recebe o rótulo **Próxima parada** e o nome em 32–38 px (peso 750–800). O nome pode quebrar em linhas sem truncar. A linha, o próximo nome e o estado de GPS devem ser visíveis mesmo priorizando o espaço do mapa.
- Exibir imediatamente **Floriani C** quando o passageiro iniciar em Valletta A13. Mostrar **Depois · Bombi 4** como referência discreta de sequência. O contador **1 de 22 paradas percorridas** usa o índice da sequência, com barra de progresso discreta e leitura textual. O contador representa a posição na sequência do trajeto, incluindo paradas anteriores ao embarque quando ele ocorre a meio da linha.
- GPS continua independente. Quando confiável, o mapa acompanha a posição do usuário e dá destaque à próxima parada. Ao arrastar ou ampliar, o passageiro assume controle manual do enquadramento. **Minha localização** restaura o seguimento de sua posição e do trecho seguinte.
- Na aproximação, complementar o rótulo com **Aproximando-se**. Manter o mesmo nome até o mecanismo de acompanhamento confirmar a passagem. Em seguida, atualizar para o próximo nome e anunciar a mudança uma única vez. A interface preserva a área total do cartão para reduzir saltos visuais.
- Só avançar automaticamente mediante evidência consistente de passagem e ordem válida. Distância geográfica isolada, uma leitura súbita e recuo do GPS não são eventos suficientes. Horário e estimativa de chegada ficam fora da interface porque esta sessão usa a posição do passageiro e a sequência publicada.
- A lista inteira fica recolhida em **Paradas do trajeto**. A pessoa pode expandir, ver a ocorrência atual marcada como **Próxima parada**, consultar as demais e voltar sem perder o foco de viagem.
- **Corrigir progresso** abre a escolha do último ponto já percorrido, ordenado pelo percurso. Confirmar o novo próximo nome no cartão e por anúncio acessível. **Encerrar viagem** abre confirmação, com **Continuar viagem** como retorno seguro. Encerramento confirmado devolve a consulta da 13A no mesmo sentido.

### F — GPS incerto, perda de localização e recuperação

![Prévia móvel com GPS sem sinal](previa-gps-sem-sinal.png)

O cartão continua no mesmo lugar e mantém o último próximo nome conhecido. Sua superfície muda de verde claro para neutro de alerta e aparece **Avanço em pausa**. O aviso informa **GPS sem atualização** e **Sua posição e a referência da viagem podem estar desatualizadas.** Oferecer **Tentar recuperar GPS** e manter **Corrigir progresso** disponível. O enquadramento do mapa é preservado quando o GPS é perdido. A última posição é identificada como tal no mapa, usando halo e legenda próprios. As ações Corrigir progresso e Encerrar viagem aparecem imediatamente após o cartão, antes do aviso detalhado e da lista. Quando a localização voltar, avaliar sua confiabilidade para retomar o avanço e comunicar **GPS ativo**. Não saltar paradas apenas porque um sinal reapareceu.

### G — Consulta secundária, mudança de sentido e fim

- Ao consultar rota, parada, arredores ou explorar o mapa durante uma sessão, preservar linha, sentido, índice de progresso e estado de GPS. Mostrar uma faixa persistente **Voltar à viagem · 13A** no painel secundário. A faixa devolve exatamente o cartão de viagem ativa.
- Tentar trocar o sentido ou uma linha durante viagem abre confirmação **Trocar sentido?** (ou **Trocar rota?**). A mensagem identifica a viagem que será encerrada. Oferecer continuidade da viagem atual e a opção de troca. Confirmar abre a preparação do novo percurso. O seletor original mantém o valor anterior caso a pessoa cancele.
- Se o terminal final for reconhecido com evidência suficiente, mostrar **Fim do trajeto** e seu nome, substituir a progressão por **Encerrar acompanhamento**, e preservar a rota até confirmar. Encerrar limpa a referência da viagem, preservando a localização geral autorizada.

## 4. Estados e feedback das ações

| Estado | Elemento principal | Mensagem e recuperação |
| --- | --- | --- |
| Permissão pendente | Mapa e consulta utilizáveis | Obtendo localização… · aguardar e permitir conforme o pedido do navegador |
| Negada | Indicador neutro com texto, aviso no painel | Localização desativada · Permita o acesso nas configurações do navegador e tente novamente. |
| Sem suporte/HTTPS | Consulta normal, preparação manual | Localização indisponível · Busque linha ou parada e selecione o embarque manualmente. |
| Tempo de espera excedido | Aviso contextual após o pedido | A localização demorou demais · Tentar novamente |
| Posição pronta | Marcador azul e halo | Localização ativa |
| Posição imprecisa | Halo maior, progresso em pausa se necessário | GPS impreciso · Aguardando uma posição mais precisa para atualizar o percurso. |
| Posição antiga ou perdida | Última posição e cartão preservados | GPS sem atualização · Tentar recuperar GPS ou Corrigir progresso |
| Fora do traçado | Próximo nome preservado | Localização fora do trajeto · Confira a linha e o sentido ou corrija a parada. |
| Traçado ausente | Sequência com paradas localizadas | Traçado indisponível neste sentido. Acompanhe pelas paradas disponíveis. |
| Próxima parada sem coordenada | Próximo nome em destaque, sequência preservada | Localização da parada indisponível no mapa · Corrigir progresso |
| Retorno do segundo plano | Sessão acessível e estado atualizado | Conferir sinal antes de atualizar a sequência · aviso de GPS desatualizado quando necessário |
| Sem paradas em 1 km | Estado vazio preservando o mapa | Nenhuma parada encontrada · Buscar linha ou parada ou Atualizar |

A indicação de localização usa informação breve e textual. Avisos recuperáveis são incluídos dentro do contexto atual. Eles não exigem fechar um modal para continuar consultando as linhas. Modais ficam reservados à escolha de uma parada ou confirmação que altera a sessão.

## 5. Componentes e especificação visual

| Componente | Base visual e dimensão | Comportamento |
| --- | --- | --- |
| Fundo do painel | #FFFFFF, canto superior 20 px, padding 16 px | Sobrepõe visualmente o mapa no mobile. Rolagem independente quando o conteúdo cresce. |
| Texto principal | #153139, fonte de sistema, 15–16 px | Leitura sem perder identidade do app. |
| Texto auxiliar | #4A6369, 12–14 px | Reservar para códigos, rótulos e explicações. Evitar informações críticas pequenas. |
| Ações primárias | #006961, texto branco, altura mínima 48 px, raio 12 px | Uma principal por contexto, feedback de foco e estado ocupado. |
| Ações secundárias | #E0F3EF ou fundo branco com borda #D3E2E0 | Texto verde-petróleo, altura de 44–48 px. |
| Linha 13A | #007B75, 50 × 44 px, número em 16–18 px | Identidade estável em consulta, preparação e viagem. Comparação mantém a cor existente. |
| Localização pessoal | #245AC4, halo translúcido e contorno branco | O halo representa precisão do dispositivo. O estado antigo recebe legenda textual. |
| Próxima parada | Fundo #F2FAF7, borda #C1E0D9, nome #123D3B | Maior hierarquia do painel, nome responsivo, rótulo sempre presente. |
| Estado de alerta | Fundo #FFF4DE, texto #754814 | Comunicar a situação e a ação possível por texto e contraste. |
| Diálogo | Largura máxima 440 px, altura limitada à área visível, cantos 20 px | Modal sem rolagem da tela anterior, foco inicial e botão fechar acessível. |

Manter espaçamento sistemático de 8–16 px entre controles, pelo menos 44 × 44 px nos controles interativos e separação suficiente para reduzir toques acidentais. A navegação em movimento mantém a CTA de embarque na zona inferior e o nome da próxima parada no painel próximo ao centro visual. O botão de encerrar usa aparência secundária de alerta para evitar confusão com a ação principal.

## 6. Responsividade e acessibilidade

- **320–759 px em retrato**. Mapa acima e painel de informações abaixo. A altura do painel acompanha o conteúdo, limitado a aproximadamente 58% da janela para preservar o mapa. Elementos críticos estão antes da lista expansível. O texto longo quebra em linhas, as listas rolam dentro do painel e a área segura do dispositivo é respeitada. Evitar rolagem horizontal.
- **Paisagem baixa e desktop a partir de 760 px**. Mapa à esquerda e painel de 34–40% à direita. Cabeçalho, marcador e nomes permanecem visíveis com área maior de mapa. A área de ações não depende da rotação.
- **Alterações de viewport**. Teclado virtual, zoom de leitura e nomes longos devem ampliar o conteúdo verticalmente. Garantir que o painel possa rolar, que a próxima parada continue acessível e que o mapa não encubra as ações.
- **Teclado e leitores de tela**. Ordem de tabulação da região do mapa aos controles do painel. Botões são elementos nativos com nomes acessíveis. Definir o foco após uma transição de etapa e, ao fechar diálogo, devolvê-lo ao elemento que o acionou. Usar `aria-current="step"` na referência próxima, `aria-valuenow` na barra, `aria-expanded` ou `details` nas listas. O nome da próxima parada deve ter anúncio `aria-live="polite"` quando muda. Eventos repetidos de GPS sem mudança de estado ficam silenciosos.
- **Contraste**. Almejar WCAG AA para texto e elementos não textuais essenciais, com foco visível e contraste verificado nas combinações finais. Reconhecimento de rota, posição, erro e progresso combina cor, forma e texto.
- **Movimento**. Respeitar `prefers-reduced-motion`. Atualização de posição ou próxima parada mantém transições discretas e não modifica a ordem dos controles. Pan/zoom manuais suspendem o enquadramento automático. Evitar usar somente gestos para sair, selecionar ou restaurar o mapa.
- **Inclusão**. Nomes de paradas conservam o conteúdo oficial de Malta e Gozo. Mensagens de interface em português claro. Descrever distâncias aproximadas e o sentido do percurso; o mapa tem acesso equivalente por pares de nomes e sequência nas listas.

## 7. Protótipo navegável para avaliação

Abra [prototipo-acompanhamento.html](prototipo-acompanhamento.html) em Chrome, Edge ou outro navegador moderno. O arquivo funciona localmente, com os dados do catálogo incorporados. O mapa é esquemático, projetado com o traçado real e os pontos de parada da 13A. A faixa superior **Cenários** contém somente as ferramentas de simulação para a avaliação.

### Roteiro de teste

1. Aguarde o indicador **Localização ativa**. Toque no alvo de localização e observe o centro do mapa. A lista de arredores permanece fechada.
2. Toque **Paradas perto de mim**. Abra **Valletta A13** e confira **13A Para San Giljan**. Volte à rede ou à rota e verifique a continuidade. As oito paradas iniciais têm coordenadas reais do catálogo e distância calculada da posição simulada junto ao terminal de Valletta.
3. Busque **13A** ou toque no número da linha desenhado no mapa. Abra **Acompanhar rota**. Confira o sentido, a parada de embarque e a possibilidade de alteração. A sessão de viagem começa com **Iniciar viagem**.
4. Inicie em Valletta A13. A próxima parada deve ser **Floriani C**. Abra **Cenários** e toque **Aproximar próxima** para visualizar o estado de aproximação. Use **Passar próxima** para ver **Bombi 4**.
5. Em Cenários, toque **Perder sinal GPS**. Verifique a pausa sem perda de referência. Abra **Corrigir progresso**, escolha **Bombi 4** como última parada e confira **Pieta**. Use **Restaurar GPS** para retomar.
6. Expanda **Paradas do trajeto** e clique **Consultar rota**. Verifique a faixa **Voltar à viagem · 13A**. Tente mudar o seletor de sentido para Valletta e cancele. A viagem original deve persistir. Repita e confirme para observar a nova preparação.
7. Use **Encerrar viagem**, primeiro cancelando e depois confirmando. Confira se a consulta da linha retorna. Para avaliar o terminal, inicie e corrija o progresso para **San Giljan** neste sentido.
8. Explore **Pedir permissão**, **GPS impreciso** e **Sem paradas perto** em Cenários. Negue a localização na simulação e teste a busca e a retomada.

O protótipo demonstra a experiência de interação com dados selecionados do catálogo. O progresso e a recuperação de GPS são eventos acionados manualmente na faixa Cenários. A captura real de localização, cálculo de precisão e evidência de passagem, consulta das demais linhas do catálogo, planejamento, comparação, armazenamento de sessão, permissões nativas e associação à geometria em todos os percursos são definidos nos requisitos e na especificação para implementação posterior. Os estados raros de traçado ou coordenadas ausentes estão especificados acima e não aparecem nesta amostra de 13A, que possui coordenadas em todas as paradas.

## 8. Avaliação antes da implementação

| Cenário | Critério de avaliação UX |
| --- | --- |
| Entrada | Perceber que a posição está ativa automaticamente, sem mudança indesejada do painel. |
| Centralização e arredores | Identificar claramente a diferença entre o controle de mapa e a busca de paradas. |
| Consulta da 13A | Conseguir encontrar Acompanhar rota sem abrir um menu. |
| Preparação | Reconhecer linha, sentido e parada de embarque, e entender quando deve tocar Iniciar viagem. |
| Viagem | Ler a próxima parada em uma olhada, identificar estado do GPS e perceber a transição Floriani C → Bombi 4. |
| Incerteza | Entender que o nome permanece como última referência e localizar a ação de recuperação. |
| Controle da sessão | Consultar detalhes, retornar e encerrar ou trocar o percurso sem perda acidental do progresso. |
| Acessibilidade | Operar os botões com teclado ou toque, localizar foco e reconhecer estados por texto independentemente da cor. |

### Validação do protótipo

Teste funcional em Chrome via Playwright com viewport 390 × 844. Foram validados fluxo de GPS automático, separação da recentralização, oito resultados de proximidade, serviço de parada, preparação, avanço Floriani C → Bombi 4, aproximação, pausa de GPS, correção manual para Pieta, recuperação, cancelamento e confirmação de encerramento, permissão negada e recuperação, estado vazio, consulta secundária e proteção para troca de sentido. Nenhum erro de JavaScript ocorreu na execução final. Também foram testados viewports 320 × 640, 844 × 390 e 1280 × 800, sem rolagem horizontal, com a ação de correção visível antes de rolar o painel. A interação por teclado confirmou foco no próximo ponto ao iniciar a viagem, abertura do diálogo por Enter, fechamento por Escape e devolução do foco ao botão de correção. A acessibilidade integral com leitor de tela e a conformidade WCAG AA deverão ser verificadas na implementação.

### Decisões para aprovação

- A preparação funciona como etapa intermediária entre acompanhar a rota e iniciar a viagem.
- Tela de viagem usa cartão destacado com o próximo ponto e referência discreta do seguinte; lista de todas as paradas permanece recolhida.
- Progressão com confiabilidade incerta preserva a informação e permite ação manual.
- Identidade atual do app é mantida e adaptada à nova hierarquia, com localização azul, rota verde-petróleo e tratamento textual dos estados.

Após a avaliação, engenharia deve validar o GPS real, os limiares de avanço e recuperação, o consumo de bateria, as exceções de todas as variantes de rota e a conformidade de acessibilidade no dispositivo. O protótipo permite validar o comportamento e a hierarquia, enquanto o código de produção permanece na versão atual para esta etapa.
