# Auditoria de UX depois de usar a localização

Rodei o app em `http://localhost:5173/` no Brave com **Simulador de telefone móvel - teste site responsivo** ativo. Complementei os cliques manuais com 11 cenários no Chrome a 390 px, controlando a resposta da geolocalização. Os exemplos da automação usam Valletta A13. O relatório não registra as coordenadas do teste manual.

## Falhas e pontos de atrito

| Prioridade | Reprodução | Comportamento observado | Resultado esperado |
| --- | --- | --- | --- |
| Alta | Abra a linha 13 e a lista do trajeto. Acione **Usar minha localização**, toque em Valletta A13 e só então entregue a resposta da localização. | A parada chega a ser destacada, mas a resposta atrasada apaga o destaque, fecha a rota e abre **Paradas próximas**. | A ação mais recente do usuário deve prevalecer. |
| Alta | Compare 13 e 13A. Acione **Usar minha localização**, remova a segunda linha antes da resposta e entregue a localização. | A tela mantém a linha 13 até a resposta chegar. Depois ela troca para **Paradas próximas**. | Remover a comparação e manter a primeira linha deve encerrar a navegação pendente para outra tela. |
| Média | Compare 13 e 13A e deixe **Usar minha localização** terminar. | Os dois seletores de sentido desaparecem, sem ação para restaurar a comparação. Confirmado na extensão e na simulação controlada. | Oferecer volta para as duas linhas nos sentidos que estavam selecionados. |
| Média | Em **Paradas próximas**, abra uma parada no mapa ou pela lista. | Os serviços aparecem no sentido correto. Não há ação para voltar aos resultados próximos e escolher outra parada. Confirmado no simulador e na automação. | Permitir voltar à lista e ao enquadramento anteriores. |
| Média | Use a localização na rede, abra a busca e digite **13** antes da resposta. | A busca permanece aberta e conserva o texto. O mapa e o painel mudam atrás da busca. A ação **Todas as linhas** fica marcada como ativa mesmo depois de o mapa entrar em **Paradas próximas**. A indicação incorreta também apareceu no simulador. | Distinguir a visão de paradas próximas da rede completa no seletor e na ação de retorno. |

As duas falhas de prioridade alta têm o mesmo padrão de concorrência. A resposta tardia ainda pode trocar de tela depois de o usuário executar uma nova ação.

## Cobertura complementar

- **Localização pendente e escolha de linha:** escolher a linha 13 impede que a resposta atrasada a substitua.
- **Cliques repetidos:** com o botão ocupado, novos toques não iniciam outro pedido.
- **Parada próxima e abertura de serviço:** tocar no marcador de Valletta A13 mostra os serviços, e escolher 13A para San Giljan abre o sentido correto.
- **Permissão negada, posição indisponível, tempo esgotado e nenhuma parada em 1 km:** cada caso mostra seu aviso e preserva a comparação.
- **Erros de JavaScript:** nenhum erro não tratado apareceu nos 11 cenários controlados.

Nesta rodada, o código do app não foi alterado. As falhas de tempo de resposta foram reproduzidas por simulação para garantir a ordem dos eventos.
