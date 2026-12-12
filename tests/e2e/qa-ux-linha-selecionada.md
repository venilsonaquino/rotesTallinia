# Diagnóstico da tela de linha selecionada

Auditoria manual no Brave com a extensão de simulação ativa em `http://localhost:5173/`. Completei a análise com medições no Chrome em 390 × 844, 320 × 568 e 667 × 375, e conferi a cobertura no catálogo estático. Nesta rodada, o app não foi alterado.

## Problemas reproduzidos

| Prioridade | Cenário | Resultado observado | Ajuste proposto |
| --- | --- | --- | --- |
| Alta | Escolher a linha **14** pelo seletor. | Abre em **Para Valletta · Variante 1**, sem traçado destacado. A opção Para Pembroke P+R tem traçado e funciona, mas o seletor não informa antecipadamente a diferença. | Numa seleção sem sentido explícito, iniciar com um percurso que tenha traçado, se houver. Indicar a disponibilidade em cada opção e preservar o sentido explícito recebido de um link ou de uma parada. |
| Alta | Buscar **Xintill 2511** e tocar em **81 para Valletta**. | Abre a variante 1, sem traçado. A variante 2 tem traçado e passa pela mesma parada. A lista de serviços usa a primeira variante com o mesmo destino. | Entre as variantes que realmente atendem à parada, dar preferência a uma com traçado e apresentar as alternativas quando forem relevantes. |
| Média | Abrir a linha **14 para Pembroke P+R**, localizar Valletta A14 pela lista e tocar seu marcador no mapa. | O detalhe da parada abre corretamente, mas não há **Voltar ao trajeto** para retomar o sentido ou a lista que estava aberta. O usuário precisa reconstruir o contexto. | Manter a linha, o sentido e o contexto de mapa e lista ao consultar uma parada. |
| Média | Comparar duas linhas em **320 × 568**. | O mapa continua visível com cerca de 250 px de altura, mas **Remover comparação**, a lista de paradas e **Compartilhar link** ficam fora da área inicialmente visível. Em 390 × 844, abrir a lista numa linha simples reduz o mapa de 506 px para 368 px e desloca **Compartilhar** para baixo. | Fixar a identificação da linha e o sentido no painel compacto. Dar destaque contextual às paradas e agrupar as ações secundárias. |
| Média | Escolher um sentido com variantes da linha **204**. | **Variante 1** e **Variante 2** usam o mesmo traçado, mas têm 43 e 39 paradas. Somente a primeira passa por Industrijali, Serduq, Tigieg e Gewz. O nome atual não ajuda a decidir. | Mostrar o ponto de partida ou uma diferença útil de percurso e paradas no seletor. |

Sete das 106 linhas abrem com um percurso sem traçado. Em **14, 22 e 260**, há pelo menos outro percurso com traçado. Em **49, 209, 303 e 401**, nenhum percurso do catálogo tem traçado. Ao todo, são 26 de 205 percursos sem geometria. Essas lacunas devem ser comunicadas na interface, preservando a lista de paradas.

## Melhorias de hierarquia visual

- Usar um cabeçalho curto como **Linha 14 · Para Pembroke P+R**. A ação de trocar de linha pode continuar no próprio cabeçalho.
- Identificar origem e destino no mapa e usar setas discretas em pontos do traçado. Hoje a rota e os marcadores aparecem, mas a direção depende de ler o seletor.
- Priorizar **Sentido** e **Paradas**, com **Comparar** e **Compartilhar** em ações secundárias. Na comparação, manter visíveis as duas identificações de cor e o controle de saída.

As medições do navegador usam pixels CSS e três tamanhos emulados. A ordem das paradas, o foco no mapa e as opções de sentido foram observados no simulador. A inspeção das variantes da linha 204 e as contagens gerais foram feitas no catálogo.
