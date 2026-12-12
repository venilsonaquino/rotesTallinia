# Auditoria funcional no simulador de celular

Teste manual em `http://localhost:5173/`, no Brave com a extensão **Simulador de telefone móvel - teste site responsivo** ativa. Usei o aparelho da extensão nos modos vertical e horizontal e o catálogo real do projeto. Esta rodada foi de diagnóstico.

## Problemas reproduzidos

### P1 · O mapa desaparece ao comparar com a lista de paradas aberta

1. Selecione a linha **13**, sentido **Caghaq**.
2. Abra **Paradas do trajeto**.
3. Toque em **Comparar linha** e escolha **13A**.

O painel ocupa a área do mapa. O título **Rotas de Malta** fica sobre o seletor da primeira linha. Ao fechar a lista, o mapa reaparece, mas os traçados podem ficar fora do enquadramento. Ao mudar o sentido da segunda linha, os traçados voltaram a aparecer. O mapa precisa continuar utilizável durante a comparação e manter os trajetos enquadrados após mudanças no tamanho do painel.

### P1 · A orientação horizontal deixa o mapa e as ações sem espaço

1. Abra a linha **301** para **Victoria**.
2. Gire o aparelho para a horizontal pelo controle da extensão.
3. Abra **Comparar linha** e digite **13**.

Mesmo com a janela do Brave maximizada, o mapa ficou reduzido a uma faixa e ações ficaram abaixo da área visível do simulador. Com o teclado virtual aberto, os resultados da busca ficaram encobertos. Mapa, controles e resultados precisam manter uma área utilizável em telas baixas.

### P2 · O primeiro toque pode ser perdido com o teclado aberto

1. Abra o seletor e foque a busca.
2. Digite **13** na escolha da segunda linha ou **9994** na aba **Paradas**.
3. Toque no resultado enquanto o teclado virtual estiver visível.

O primeiro toque recolheu o teclado e deslocou o painel. O resultado precisou de um segundo toque. O mesmo aconteceu com o **X** em uma busca de parada. O comportamento foi reproduzido na extensão. Ainda precisa ser confirmado em aparelhos físicos.

### P2 · Selecionar pelo mapa pode deixar o trajeto cortado

1. Em **Todas as linhas**, toque num trecho da rede na região de Valletta.
2. No cartão **Linhas neste trecho**, escolha **TD3**.

O painel da linha abriu e reduziu a altura do mapa. O traçado ficou junto à borda inferior e parte dele saiu da área visível. O painel deve abrir sem perder o ponto tocado ou o contexto do trajeto selecionado.

### P2 · Consultar uma parada descarta uma comparação

1. Compare **13** e **13A**, com sentidos escolhidos.
2. Toque no ponto **Valletta A13**.

O detalhe da parada exibiu corretamente as linhas **13**, **13A** e **N13**. A comparação saiu de cena e a tela da parada não apresentou uma ação para voltar às duas linhas nos sentidos anteriores. Para conferir uma parada sem perder o trabalho, é necessário hoje reconstruir a comparação.

### P3 · A aba anterior esconde a volta para a rede

1. Use a aba **Paradas** e selecione uma parada.
2. Abra uma linha a partir dos serviços da parada.
3. Reabra **Linha ou parada** para voltar à rede.

O seletor reabriu em **Paradas**. A opção **Todas as linhas** só apareceu depois de trocar para **Linhas**. A memória da aba é consistente, mas aumenta os passos de retorno à rede.

## Fluxos exercitados

- Rede completa, abertura do seletor, seleção de linha, retorno a todas as linhas.
- Lista em ordem do trajeto, centralização e identificação da parada no mapa.
- Comparação, mudança independente de sentido, lista expandida e colapsada.
- Botão **Compartilhar link**, com confirmação visual **Link copiado**.
- Toque em uma parada no mapa e abertura de um serviço no sentido listado.
- Busca por nome, por código, por termo sem resultado e limpeza com o **X**.
- Parada **Victoria 9994**, com serviços disponíveis e localização indisponível.
- Cartão de trecho compartilhado e seleção de uma linha a partir dele.
- Rotação do aparelho simulado para horizontal e retorno à vertical.

A geolocalização real, a reabertura do link copiado e o comportamento em aparelhos físicos ficaram fora desta rodada manual.
