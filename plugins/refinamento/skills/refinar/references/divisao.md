# Como dividir em demandas

## Antes de dividir

Confira se o item tem valor sozinho. Se não tem, ele é uma atividade: junte com o resto até formar uma entrega. Só depois pergunte se está grande.

## Por onde cortar

Tente nesta ordem e fique com o primeiro corte que servir:

1. **Fluxo**: primeiro o caminho simples do início ao fim, depois as etapas intermediárias e exceções. Não corte uma etapa por vez do começo ao fim: nada funciona até a última.
2. **Operações**: "gerenciar X" vira criar e consultar, depois editar, depois excluir.
3. **Regras**: a regra básica primeiro, cada variação depois.
4. **Dados**: um tipo ou formato primeiro, os demais depois.
5. **Interface**: a forma simples de entrada primeiro, a elaborada depois.
6. **Esforço concentrado**: se a primeira variante carrega a infraestrutura, ela vai sozinha e as outras ficam pequenas.
7. **Simples e complexo**: isole a versão mais simples e trate cada complicação à parte.
8. **Qualidades**: faça funcionar, depois faça rápido. Não adie segurança nem integridade dos dados: funcionar errado não é uma entrega.
9. **Investigação**: último recurso, com limite de tempo e perguntas a responder.

Entre dois cortes possíveis, prefira o que permite adiar ou descartar uma parte de pouco valor, e o que deixa tamanhos parecidos.

## Conferência da demanda

- **Independente**: poucas dependências, sem ciclo.
- **Negociável**: descreve o resultado e deixa espaço para a solução.
- **Valiosa**: alguém percebe quando fica pronta.
- **Estimável**: nenhuma dúvida impede dizer P, M ou G.
- **Pequena**: cabe em uma sessão.
- **Testável**: cada critério pode falhar.

## Dividir ou juntar?

Pergunte: "se só esta parte ficasse pronta, alguém conseguiria usá-la ou conferi-la?"

- Admin cadastra cupom; cliente usa o cupom no pedido: **duas**. O cadastro é conferido sozinho, e a segunda depende da primeira.
- Tabela de cupons; API de cupons: **uma**. A tabela sozinha não se confere.
- Usar o cupom; impedir o segundo uso pelo mesmo cliente: **uma** se for pequeno, porque sem a trava o uso causa prejuízo.

## Exemplo

Pedido: "sistema de agendamento para barbearia".

Por camadas (evite): banco de dados; API; telas; notificações.

Por entrega:

1. Cliente vê horários livres e agenda, com um barbeiro e serviços fixos (M)
2. Barbeiro vê a agenda do dia e cancela um horário (P, depende da 1)
3. Dono cadastra barbeiros e serviços (M, depende da 1)
4. Cliente recebe lembrete na véspera (P, depende da 1)

A barbearia já pode usar o sistema depois da demanda 1, e a 4 pode ser descartada sem afetar as outras.
