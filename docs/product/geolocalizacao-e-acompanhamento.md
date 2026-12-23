# Requisitos de produto — localização e acompanhamento de rota

**Rotas de Malta · Proposta do Product Owner para avaliação e design UI/UX**

## 1. Objetivo

Permitir que o passageiro consulte o mapa com sua posição disponível desde a abertura do app, procure paradas perto de si por decisão própria e acompanhe uma linha desde a preparação para o embarque até a próxima parada durante a viagem. O passageiro deve conseguir realizar essas ações com poucos toques e entender em qual etapa está, mesmo quando o GPS estiver impreciso.

### Contexto do produto atual

- O controle de localização hoje solicita uma posição e abre automaticamente até oito paradas próximas em um raio de 1 km. Essa transição substitui a seleção de linha ou parada.
- A consulta de linha já oferece seleção de sentido, mapa, sequência das paradas, comparação e compartilhamento. A interface também tem busca, histórico do mapa e planejador com opção de utilizar a localização como partida.
- O catálogo estático contém 106 linhas e 205 percursos ordenados por sentido e variante. Na versão analisada, 26 percursos têm geometria indisponível, 23 paradas não têm coordenadas e 41 percursos contêm pelo menos uma parada sem coordenadas.
- O exemplo real será a **13A para San Giljan**, que começa em Valletta A13, passa por Floriani C, Bombi 4, Pieta, Marina e Kullegg. A 13A para Valletta tem sequência e direção próprias.

## 2. Escopo e prioridades

| ID | Prioridade | Requisito | Valor para o passageiro |
| --- | --- | --- | --- |
| RF-01 | P0 | Ativar localização automaticamente ao abrir o app, mediante permissão do navegador. | Encontrar-se no mapa sem executar uma busca. |
| RF-02 | P0 | Separar centralização em minha localização da ação Paradas perto de mim. | Consultar o que deseja sem perder o contexto. |
| RF-03 | P0 | Acompanhar a linha, o sentido e a variante escolhidos. | Preparar o embarque mantendo a rota e a posição visíveis. |
| RF-04 | P0 | Iniciar a viagem mediante confirmação explícita de embarque. | Entrar em viagem no momento decidido pelo usuário. |
| RF-05 | P0 | Mostrar e atualizar o nome da próxima parada durante a viagem. | Saber rapidamente qual parada vem a seguir. |
| RF-06 | P0 | Tratar sinal insuficiente, mudanças de rota e encerramento. | Evitar indicação incorreta e recuperar o acompanhamento. |

O acompanhamento proposto usa a posição do próprio dispositivo em conjunto com o percurso publicado no catálogo. Previsão de chegada, localização em tempo real de veículos, horários do ônibus, notificações com a aplicação fechada e identificação automática de embarque dependem de outros recursos e ficam fora desta entrega. O botão de iniciar viagem representa a confirmação do passageiro.

## 3. Histórias e regras de negócio

### RF-01 — Localização automática

**Como passageiro,** quero que minha posição apareça ao abrir o aplicativo para identificar onde estou em relação ao mapa.

**Regras**

- Iniciar a obtenção de localização na entrada do app. Quando necessário, o navegador apresenta seu fluxo nativo de permissão. Com autorização já concedida, a posição deve ser obtida sem toque adicional.
- A informação de localização fica disponível durante a sessão, com atualizações adequadas ao estado de uso e consumo de bateria. Limpar os recursos de monitoramento ao encerrar a sessão ou desmontar o app.
- Mostrar a posição atual e a precisão quando disponíveis. A simples atualização do GPS preserva seleção de linha, sentido, variante, comparação, lista de paradas, resultados de pesquisa, planejamento e histórico. A chegada de uma posição nunca abre Paradas perto de mim.
- O controle Minha localização centraliza o mapa na posição atual, mantendo seu contexto. Caso a posição ainda esteja sendo obtida, mostrar o estado de espera. A centralização na visão geral também é voluntária.
- A aplicação permanece navegável enquanto solicita localização e quando esta estiver indisponível. A posição é utilizada no dispositivo para os fluxos descritos. Esta entrega dispensa armazenamento persistente do histórico de deslocamento pessoal.

### RF-02 — Paradas perto de mim

**Como passageiro,** quero pedir uma lista de paradas próximas para identificar opções nos arredores e descobrir quais linhas passam por elas.

**Regras**

- Disponibilizar uma ação clara e com rótulo próprio, independente do controle Minha localização. Ela usa a posição válida disponível e solicita nova leitura quando necessário.
- Preservar a regra atual do catálogo. Exibir até oito paradas localizadas dentro de 1 km, ordenadas por distância em linha reta, identificando nome, código e distância aproximada. Coordenadas ausentes não entram no cálculo.
- Mostrar os resultados no mapa e permitir abrir os serviços de cada parada, selecionando um sentido servido por ela. Oferecer retorno à lista de resultados e ao contexto anterior, inclusive linha ou comparação.
- Manter os resultados associados à posição usada na busca. Se o passageiro quiser recalcular os arredores enquanto se desloca, oferecer uma ação explícita de atualização.
- Se outra ação de navegação ocorrer durante uma busca pendente, a última intenção do passageiro prevalece. Uma resposta atrasada de localização pode atualizar o marcador, mas não pode substituir sua nova seleção.
- Quando nenhuma parada estiver no raio, manter acesso à busca manual e permitir repetir a consulta. Indicar que as distâncias são aproximadas e em linha reta.

### RF-03 — Acompanhar a rota

**Como passageiro,** quero poder acompanhar a linha que estou visualizando para me orientar antes e depois do embarque.

**Regras**

- A ação **Acompanhar rota** é visível diretamente na tela de uma linha, junto da identificação do percurso. Deve estar disponível também quando a linha é aberta por um link ou a partir de uma parada.
- O acompanhamento identifica o `lineId`, o `journeyId` e a variante efetivamente escolhida. É uma sessão de acompanhamento de um percurso por vez. Quando houver comparação, o usuário confirma qual das linhas quer acompanhar.
- A primeira etapa é **Preparar embarque**. Exibir de forma persistente linha e destino, o traçado disponível, a posição pessoal e informações relevantes de onde embarcar. A lista do percurso continua acessível.
- Quando o GPS permitir, sugerir um ponto de embarque entre as paradas do sentido selecionado. Essa sugestão considera distância e associação ao percurso, é identificada como estimativa e pode ser alterada. O usuário pode indicar qualquer parada da sequência correspondente ao seu embarque.
- Acompanhar não inicia a viagem e não presume que o passageiro esteja no ônibus. O passageiro pode cancelar a preparação e voltar à consulta da mesma rota.
- Se a pessoa mover ou ampliar o mapa, respeitar a exploração manual. Uma ação de recentralização permite voltar ao acompanhamento da sua posição.

### RF-04 — Iniciar viagem

**Como passageiro,** quero indicar que entrei no ônibus para receber a próxima parada imediatamente.

**Regras**

- A ação primária **Iniciar viagem** fica disponível na etapa de preparação e identifica o percurso que será iniciado. O toque é a declaração de embarque do passageiro.
- Iniciar pode aproveitar o ponto de embarque sugerido quando sua correspondência for confiável. Se não for possível identificar o trecho com consistência, oferecer seleção ou confirmação simples da parada em que a pessoa embarcou. Com GPS ausente, a definição inicial manual continua possível.
- Antes de registrar o início, considerar a ordem da viagem selecionada. Se a pessoa já embarcou em Valletta A13 na 13A para San Giljan, a próxima parada é Floriani C.
- A sessão ativa associa linha, sentido, variante, referência de posição dentro da sequência e a próxima parada esperada. A atualização visual da localização jamais altera o percurso associado automaticamente.
- Ao iniciar, trocar a tela principal de etapas do trajeto para o cartão de viagem ativa, cujo conteúdo prioritário é o nome da próxima parada. A lista completa pode permanecer como detalhe secundário consultável.

### RF-05 — Próxima parada e evolução do trajeto

**Como passageiro,** quero saber o nome da próxima parada enquanto estou no ônibus para acompanhar o deslocamento e me preparar para descer.

**Regras**

- Mostrar o rótulo **Próxima parada**, o nome da parada com destaque primário, a linha e o destino/sentido da sessão. O mapa mostra onde o dispositivo está, o percurso e a parada em questão quando ela tiver coordenadas.
- Usar a posição atual, precisão do GPS, sequência e, quando existente, geometria do percurso para estimar o avanço. A próxima parada corresponde à próxima ocorrência na sequência ordenada, pois um nome ou código pode se repetir no percurso.
- Aproximar-se de uma parada pode indicar **Aproximando-se**. Avançar para a seguinte somente com evidência suficiente de deslocamento consistente e passagem pela posição esperada. Uma única leitura ruidosa, proximidade de uma via paralela ou parada do sentido oposto não deve provocar avanço.
- A progressão deve respeitar a ordem e se manter estável. Uma amostra de GPS que recue ou salte sem consistência não deve fazer o app mudar de parada arbitrariamente. Quando houver perda longa de GPS, permitir ressincronizar no trecho correto mediante novas posições consistentes ou ação explícita do usuário.
- Se a pessoa selecionar manualmente uma parada para corrigir o progresso, indicar a mudança e atualizar a próxima parada de acordo com o trecho confirmado. A retomada automática só ocorre quando houver sinal suficiente.
- Exibir a última referência confirmada quando o avanço estiver incerto, com aviso visível de que ela pode estar desatualizada. Oferecer correção de progresso, sem exigir que a pessoa encerre a viagem.
- Ao chegar ao terminal, apresentar estado **Fim do trajeto** após confirmação suficiente. Oferecer **Encerrar acompanhamento** e retornar à consulta da linha. O usuário pode encerrar antecipadamente quando desembarcar.

### RF-06 — Continuidade, recuperação e compatibilidade

| Condição | Regra de produto |
| --- | --- |
| Permissão ainda não decidida | Mostrar obtenção pendente sem bloquear outras consultas. |
| Permissão negada ou revogada | Explicar que é necessária para localizar e avançar automaticamente. Orientar a habilitação nas permissões do navegador e oferecer tentativa após a mudança. Manter a busca manual. |
| Navegador sem suporte ou página sem acesso à localização | Indicar a indisponibilidade, conservar consulta e oferecer seleção manual de parada. |
| Tempo de espera excedido ou erro de posição | Permitir tentar novamente, sem criar novas sessões nem substituir o contexto. |
| Posição imprecisa, antiga ou GPS perdido durante a viagem | Informar a situação, preservar sessão e última referência, evitar avanço incerto e oferecer correção. |
| Posição incompatível com o percurso | Informar a dificuldade de correspondência e permitir conferir/corrigir parada e percurso. Evitar escolher outra linha ou avançar automaticamente. |
| Percurso sem geometria, mas com paradas localizadas | Exibir as paradas conhecidas e a limitação. Avançar automaticamente apenas onde houver evidência suficiente, com correção manual disponível. |
| Próxima parada sem coordenadas | Exibir nome e informar indisponibilidade de posição no mapa. Só avançar automaticamente quando houver evidência segura a partir de referências vizinhas. Permitir correção manual. |
| Aplicação em segundo plano ou dispositivo bloqueado | Ao voltar, verificar disponibilidade e atualidade da posição e recuperar a sessão quando possível. Informar quando o acompanhamento estiver desatualizado. |
| Mudança de linha, sentido ou variante durante a viagem | Pedir confirmação antes de substituir a viagem atual. Um novo percurso requer nova preparação e confirmação de embarque. |
| Consulta de parada, busca e exploração do mapa | Preservar sessão em contexto acessível. Voltar à viagem ativa deve recuperar seu progresso. |
| Histórico interno do mapa | Voltar e avançar navega no contexto de consulta. O progresso da viagem e a ativação do GPS continuam independentes. |
| Planejador de viagem | Continuar permitindo Minha localização como partida de forma explícita. O planejamento não inicia uma viagem. |

Encerrar a viagem limpa os dados daquela sessão de acompanhamento. A localização geral pode continuar disponível enquanto o app estiver aberto e autorizado. Uma atualização completa da página inicia uma nova sessão de acompanhamento nesta versão.

## 4. Estados de produto

Os estados de localização e de uso do percurso são independentes. Exemplo: Viagem iniciada pode coexistir com GPS sem sinal, preservando o progresso registrado.

| Fluxo de uso | Entrada | Próxima decisão |
| --- | --- | --- |
| Consulta de mapa ou linha | Abertura, pesquisa ou retorno | Centralizar, procurar paradas, consultar linha ou planejar viagem |
| Paradas perto de mim | Ação explícita | Abrir parada/serviço, atualizar, voltar |
| Preparar embarque | Acompanhar rota | Conferir sentido, ajustar parada de embarque, iniciar ou cancelar |
| Viagem iniciada | Iniciar viagem | Ver próxima parada, consultar mapa, corrigir progresso ou encerrar |
| Fim do trajeto | Terminal reconhecido | Encerrar e retornar à linha |

| Localização | Significado |
| --- | --- |
| Solicitando | Aguardando permissão ou primeira leitura |
| Disponível | Posição atual com precisão adequada para a ação |
| Imprecisa | Posição recebida, mas com margem de erro relevante |
| Desatualizada | Sem atualização confiável recente |
| Indisponível | Acesso negado, suporte ausente, erro ou falta de sinal |

## 5. Critérios de aceitação para validação

| ID | Dado / Quando | Resultado esperado |
| --- | --- | --- |
| CA-01 | Acesso já autorizado; abrir app | Posição é solicitada automaticamente e aparece no mapa. A rede/linha aberta permanece. |
| CA-02 | Primeira visita sem permissão decidida | O fluxo de autorização é iniciado. Recusar mantém a consulta funcional e mostra uma maneira de recuperar acesso. |
| CA-03 | Linha 13A aberta; tocar Minha localização | O mapa centraliza no passageiro quando disponível. A linha, o sentido e o painel permanecem selecionados. |
| CA-04 | Usuário toca Paradas perto de mim | Visualiza até oito paradas dentro de 1 km, ordenadas e com distância. Pode abrir uma parada, serviços e voltar aos resultados. |
| CA-05 | Posição válida, sem paradas próximas | Visualiza estado vazio com busca manual e nova tentativa. A posição ainda está disponível no mapa. |
| CA-06 | Pesquisa de proximidade pendente; usuário escolhe linha ou sentido diferente | A resposta atrasada não substitui a seleção nova. |
| CA-07 | Linha 13A para San Giljan aberta; tocar Acompanhar rota | Entra em preparação, com identidade do percurso e ação Iniciar viagem. |
| CA-08 | Durante preparação, não tocar Iniciar viagem | Nenhuma viagem é presumida, mesmo que haja deslocamento ou proximidade de uma parada. |
| CA-09 | Embarque confirmado em Valletta A13; iniciar 13A para San Giljan | A tela destaca **Floriani C** em Próxima parada e mantém a identificação da 13A para San Giljan. |
| CA-10 | Em viagem para San Giljan; aproximação e passagem confiável de Floriani C | Após a confirmação da passagem, o destaque muda para **Bombi 4**, respeitando a sequência. |
| CA-11 | Em viagem; leitura isolada fora da rota, regressiva ou salto de GPS | Mantém progresso consistente, sinaliza incerteza quando necessário e oferece correção. |
| CA-12 | Em viagem; GPS deixa de atualizar ou permissão é revogada | Mantém a sessão e a última parada confirmada com aviso. O usuário pode corrigir progresso ou tentar recuperar o sinal. |
| CA-13 | Na 13A para San Giljan; tentar trocar para 13A para Valletta | Se houver viagem ativa, uma confirmação protege a sessão. O novo sentido apresenta sua própria preparação. |
| CA-14 | Próxima parada sem coordenadas ou percurso sem traçado | Nome e ordem continuam acessíveis. O app comunica a limitação e não simula avanço sem evidência. |
| CA-15 | Chegada confirmada ao terminal ou encerramento antecipado | O usuário consegue encerrar. Volta à consulta do percurso e o progresso da sessão é limpo. |
| CA-16 | Viagem ativa; abrir detalhe de outra parada ou explorar mapa e voltar | Recupera a sessão e seu progresso, mantendo a identidade da linha e sentido. |
| CA-17 | Abrir link de uma linha/sentido ou usar localização no planejador | O pedido automático de localização mantém o conteúdo de entrada. O uso explícito da posição como origem continua funcional. |
| CA-18 | Utilização em tela pequena, teclado ou leitor de tela | Ações primárias, estados e próxima parada permanecem perceptíveis e operáveis sem depender de cor, gesto ou ícone isolado. |

## 6. Passagem para Design UI/UX

O design deve apresentar uma tela ou estado navegável para cada etapa principal e para os casos de recuperação, com rótulos reais do app e cenário 13A. Priorizar a experiência em smartphone, em movimento, com uma mão e pouca atenção disponível.

- **Localização automática e centralização** — estado inicial, solicitação, posição disponível, erro, interação ao mover mapa.
- **Paradas perto de mim** — acesso explícito, carregamento, resultados com distância, lista vazia e retorno.
- **Rota selecionada** — ação de acompanhar descoberta sem abrir menu de ações secundárias, distinção do sentido e consulta de paradas.
- **Preparação** — rota, opção de ajustar ponto de embarque, cancelar e iniciar viagem. Explicar claramente o efeito de Iniciar viagem.
- **Viagem ativa** — próxima parada em destaque máximo, identificação persistente da sessão, progresso, estado de aproximação, recuperação de GPS e correção manual, encerramento. Definir o comportamento do mapa durante o acompanhamento e quando o usuário explora manualmente.
- **Continuidade** — troca de percurso, consulta secundária, retorno à sessão e chegada ao terminal.

O projeto deve apresentar hierarquia de informações, feedback de ação, alvos de toque adequados, contraste, foco, suporte a leitor de tela, comportamento em telas estreitas e orientação horizontal. Rótulos e mensagens precisam ser curtos e consistentes. A posição pessoal deve ser visualmente diferenciada das paradas e das rotas. Evitar induzir a pessoa a interpretar a posição como informação da operadora.

### Decisões propostas para avaliação

1. Manter a visão inicial do mapa, com posição visível quando houver autorização. Centralizar é uma ação própria.
2. Preservar o raio de 1 km e oito resultados de proximidade, com atualização explícita.
3. Adotar uma etapa de preparação e uma confirmação de embarque para separar o acompanhamento da rota da viagem em curso.
4. Manter uma única sessão ativa no app aberto. Usar monitoramento do dispositivo e permitir correção manual em caso de incerteza.
5. Priorizar Próxima parada durante viagem, oferecer encerramento voluntário e preservar o acesso secundário à lista do trajeto.

### Refinamentos para engenharia após avaliação do design

- Calibrar e testar as tolerâncias de precisão, distância, direção e tempo para passagem e recuperação de sinal com trajetórias controladas e percursos reais de Malta.
- Validar desempenho e consumo de bateria do monitoramento contínuo no navegador em dispositivos móveis e comportamento ao suspender e retomar a aplicação.
- Validar a correspondência entre geometria e sequência de paradas, inclusive variações, retornos, coordenadas ausentes e trechos em sentidos opostos. A qualidade dessa associação determinará quando o avanço poderá ser automático.

## 7. Referências internas

- [README do projeto](../../README.md) e [catálogo de rotas](../../public/data/routes.json).
- [Fluxo e localização atuais](../../src/ui/app.jsx), [cálculo de proximidade](../../src/data/nearby-stops.js) e [painel da rota](../../src/ui/route-panel.jsx).
- [Auditoria de localização](../../tests/e2e/qa-ux-localizacao.md) e [auditoria da tela de linha](../../tests/e2e/qa-ux-linha-selecionada.md).

**Status** · Proposta de requisitos documentada para Design UI/UX e avaliação do usuário antes da implementação.
