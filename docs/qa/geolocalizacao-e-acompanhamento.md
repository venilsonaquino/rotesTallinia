# Relatório de QA — localização e acompanhamento

**Rotas de Malta · validação independente da implementação**

Escopo de validação: [requisitos PO](../product/geolocalizacao-e-acompanhamento.md), [design UI/UX aprovado](../design/geolocalizacao-e-acompanhamento.md) e aplicação React executada em Chrome com Playwright. A avaliação usa o catálogo real de linhas, sentidos, paradas e traçados de Malta.

## Critérios de aceitação

| ID | Resultado | Evidência funcional |
| --- | --- | --- |
| CA-01 | Aprovado | Chrome com permissão concedida e posição fornecida pelo navegador abriu a 13A para San Giljan, exibiu Localização ativa e manteve a linha selecionada sem toque adicional. |
| CA-02 | Aprovado com simulação | Acesso negado em preparação manteve consulta e Iniciar viagem, exibiu orientação e permitiu selecionar manualmente o embarque e tentar recuperar o GPS. |
| CA-03 | Aprovado | Minha localização centralizou o mapa e informou a ação; a 13A e o sentido permaneceram, sem abrir paradas próximas. |
| CA-04 | Aprovado | Consultou tabela de oito resultados ordenados por distância, serviços de parada, retorno aos resultados e contexto inicial. Nova posição preservou a lista até Atualizar. |
| CA-05 | Aprovado | Posição fora da rede apresentou lista vazia e manteve busca manual e Atualizar disponíveis. |
| CA-06 | Aprovado | Regressões de requisição tardia após troca de linha, remoção de comparação e abertura de busca passaram sem substituir a seleção posterior. |
| CA-07 | Aprovado | Acompanha a 13A selecionada imediatamente; preparação mostra a identidade, o destino, o ponto de embarque e Iniciar viagem. |
| CA-08 | Aprovado | Duas posições distintas durante preparação (Valletta A13 e Floriani C) mantiveram preparação, sem aparecer Próxima parada ou iniciar viagem. |
| CA-09 | Aprovado | Início confirmado a partir de Valletta A13 exibiu Floriani C, Bombi 4 como referência seguinte e 1 de 22 paradas percorridas. |
| CA-10 | Aprovado | Teste de integração injeta pontos do traçado da 13A com tempo e precisão controlados; Floriani C só avança após duas leituras consistentes além da parada. Teste unitário valida também Bombi 4 → Pieta. |
| CA-11 | Aprovado | Saltos, imprecisão de 120–200 m, leitura fora do trecho e perda de sinal mantiveram índice/última referência; a interface mostrou pausa, alerta e correção. |
| CA-12 | Aprovado | Perda por erro de posição preservou Bombi 4, com correção e retomada. Cenário adicional com idade de 34 s exibiu GPS sem atualização, manteve Floriani C, tratou revogação e recuperou o GPS sem avanço indevido. |
| CA-13 | Aprovado | Cancelar troca de sentido manteve Pieta e o sentido inicial. Confirmar troca abriu preparação da 13A para Valletta; início manual em San Giljan apresentou Ross. |
| CA-14 | Aprovado | Linha 47, Qalbiena → Raddet, exibiu a próxima parada sem coordenada, aviso e pausa. Linha 14 para o percurso sem traçado exibiu aviso, próximo ponto St Andrews e correção manual disponível. |
| CA-15 | Aprovado | A partir de Olivier, duas posições conhecidas de San Giljan abriram fim do trajeto. Encerramento confirmado retornou à consulta da mesma 13A e limpou a sessão. Encerramento antecipado também passou. |
| CA-16 | Aprovado | Zoom manual preservou enquadramento na atualização GPS; centralização retomou o mapa. A sessão persistiu após consulta de rota, paradas próximas e serviços; voltar à viagem restaurou Floriani C e identidade. Escolher segunda linha numa comparação e cancelar preservou ambos os sentidos. |
| CA-17 | Aprovado | Abertura por link, histórico do mapa e testes do planejador com origem Minha localização passaram no pacote de regressão. |
| CA-18 | Aprovado com limites | Em 320×640, 390×844, 844×390 e 1280×800, próxima parada e ação de correção permaneceram visíveis, sem rolagem horizontal. Foco inicial, Enter/Escape e restauração de foco foram verificados; rótulos e barra de progresso estão disponíveis por semântica HTML/ARIA. |

## Revisão visual e experiência

Capturas do app implementado, em 390 × 844, com permissão concedida e base cartográfica simulada para testes independentes da rede. Os traçados e paradas são os dados reais do catálogo. A comparação visual confere a hierarquia, os textos e o comportamento; não representa uma captura ao vivo de Malta.

- [Preparação de embarque](qa-13a-preparacao-390.png) — linha, sentido, escolha de parada e ação primária imediatamente disponíveis.
- [Viagem ativa](qa-13a-viagem-390.png) — próxima parada em destaque, sequência seguinte, progresso, estado GPS e ações de correção e término antes da lista expansível.
- [Viagem com GPS desatualizado](qa-13a-sem-gps-390.png) — referência mantida, última posição identificada, estado em pausa e ações de correção/recuperação legíveis.

O painel fica abaixo do mapa em retrato e ao lado em telas largas/paisagem. O nome da próxima parada apresenta destaque tipográfico equivalente ao protótipo aprovado; os controles principais estão acessíveis em uma mão. Os testes verificaram que o rastreamento não assume controle do zoom após intervenção manual e que a consulta secundária não reinicia a viagem.

## Achados e regressões

| ID | Severidade | Sintoma e encaminhamento | Situação |
| --- | --- | --- | --- |
| QA-01 | P2 — média | O marcador de posição pessoal azul estava encoberto pelo círculo verde da parada quando as coordenadas coincidiam, e os rótulos de localização/embarque se sobrepunham. Caso reproduzido em Valletta A13 com GPS autorizado, em preparação e viagem ativa. As camadas foram ajustadas, os rótulos separam-se quando próximos e o clique da parada continua funcional. | Corrigido e revalidado visualmente; regressão automatizada passou. |
| QA-02 | P3 — baixa | O aviso de GPS desatualizado repetia a informação sobre referência desatualizada. O texto foi consolidado sem remover a possibilidade de recuperar o GPS. | Corrigido e revalidado em mobile e desktop, com asserção de texto e captura final. |

## Resultado das execuções

| Execução | Resultado |
| --- | --- |
| Build de produção | Aprovado após os ajustes finais. |
| Unitários (desenvolvimento) | 7 aprovados, zero falhas. |
| Regressão geral (desenvolvimento, anterior ao ajuste visual) | 102 aprovados em 104 casos listados, dois skips deliberados, zero falhas. |
| Regressões direcionadas após o ajuste de camadas (desenvolvimento) | 28 casos aprovados. |
| QA independente após ajuste de camadas | 15 casos aprovados, um skip intencional de viewport repetido no desktop, zero falhas. |
| Revalidação final da mensagem de GPS antigo (QA) | 2 casos aprovados em mobile/desktop e captura visual atualizada. |

As execuções acima têm casos em comum e são registradas separadamente. No runner Windows, em algumas execuções, o Playwright listou todos os resultados e permaneceu esperando o encerramento do servidor Vite. Foi interrompida somente essa espera final, após conferir que já não havia teste pendente. A regressão de zoom utilizou o relógio de teste com execução contínua dos quadros de animação para medir apenas o enquadramento estabilizado.

## Evidências e cobertura automática

- [Teste independente de QA](../../tests/e2e/qa-journey-tracking.spec.js), com oito cenários cobrindo mobile/desktop e quatro dimensões de viewport.
- [Viagem e progressão GPS](../../tests/e2e/journey-tracking.spec.js) — fluxo completo de início, passagem, correção, recuperação e encerramento.
- [Transições de localização](../../tests/e2e/location-transitions.spec.js) — intenção recente, comparação, seleção, consulta e retorno.
- [Localização e resiliência](../../tests/e2e/location-and-resilience.spec.js) — proximidade, falhas de localização/base do mapa e telas compactas.
- [Cálculo da progressão](../../tests/unit/journey-tracking.test.js) — sequência/precisão, salto, sinal e coordenadas ausentes.

## Limites da validação

- Os deslocamentos foram simulados com leituras do GPS injetadas ou posição fornecida ao navegador, usando o catálogo real. O ensaio de precisão em ônibus em movimento e consumo de bateria requer um dispositivo físico e trajetos reais.
- A solicitação automática com permissão concedida foi exercitada pelo navegador. O aplicativo foi testado com respostas de erro e revogação simuladas; a aparência e interação da janela nativa de permissão variam por dispositivo/navegador.
- Teclado, foco e semântica de controles foram conferidos. A avaliação não incluiu um leitor de tela físico nem auditoria integral de conformidade WCAG AA.
- A base de mapa externa foi emulada na suíte para isolar a disponibilidade da internet; a falha de mapa-base também possui teste específico. A validação inclui os percursos com geometria e coordenadas ausentes selecionados, e a varredura regressiva do catálogo. A progressão GPS física de cada variante não foi ensaiada.

**Conclusão:** os 18 critérios foram avaliados com os resultados e limites descritos. Os dois achados de QA foram corrigidos e revalidados, sem pendência bloqueante nos testes de navegador. A validação de GPS na rua, bateria e acessibilidade integral em dispositivos assistivos permanece como verificação de campo.
