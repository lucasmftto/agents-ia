---
id: "01"
titulo: Pedido de exatamente R$ 500,00 recebe 10% de desconto
tipo: bug
status: pronta
tamanho: P
depende_de: []
---

# 01 - Pedido de exatamente R$ 500,00 recebe 10% de desconto

> Para quem implementa: confira se as demandas em `depende_de` estão `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

Um cliente fechou um pedido de R$ 500,00 exatos e não ganhou o desconto. O `README.md` diz "Pedido a partir de R$ 500,00 ganha 10% de desconto", portanto ele tinha direito e pagou R$ 50,00 a mais.

O projeto (`loja-pedidos`, versão 1.4.0) calcula totais em Node, com todos os valores em centavos: R$ 500,00 é `50000`.

## Bug

- **Passos**: chamar `fecharPedido([{ preco: 50000, quantidade: 1 }])`, de `src/pedido.js`
- **Obtido**: `{ subtotal: 50000, desconto: 0, frete: 0, total: 50000 }`
- **Esperado**: `{ subtotal: 50000, desconto: 5000, frete: 0, total: 45000 }`
- **Causa**: confirmada - `src/desconto.js:4` compara com `>` em vez de `>=`, o que exclui o valor igual ao limite. Com `50001` o desconto já é aplicado.
- **Alcance**: todo pedido com subtotal de exatamente `50000`, seja qual for a combinação de itens. A mesma comparação está repetida em `src/orcamento.js:5` (prévia do carrinho): com `50000`, `resumoOrcamento` devolve `temDesconto: false` e "Faltam 0 centavos para 10% de desconto". Os testes atuais não cobrem o limite. Este repositório não grava pedidos; não foi possível saber quantos clientes foram afetados.

## Critérios de aceite

- **CA1** - Pedido de exatamente R$ 500,00 recebe o desconto (caso relatado)
  - Dado um item de `50000`, quando o pedido é fechado, então o desconto é `5000`, o frete é `0` e o total é `45000`
- **CA2** - A prévia do carrinho concorda com o fechamento
  - Dado subtotal `50000`, quando `resumoOrcamento` é chamado, então devolve `temDesconto: true` e a mensagem "Voce ganhou 10%!"
- **CA3** - Abaixo do limite continua sem desconto
  - Dado um item de `49999`, quando o pedido é fechado, então o desconto é `0` e o total é `49999`
  - Dado subtotal `49999`, quando `resumoOrcamento` é chamado, então devolve `temDesconto: false` e a mensagem "Faltam 1 centavos para 10% de desconto"
- **CA4** - Acima do limite continua com desconto
  - Dado um item de `60000`, quando o pedido é fechado, então o total é `54000` (já coberto por teste existente)

## Orientação técnica

- **Onde mexer**: `src/desconto.js`, `src/orcamento.js`, `test/pedido.test.js`, `test/orcamento.test.js` (novo)
- **Seguir o padrão de**: `test/pedido.test.js` para os testes; `src/frete.js`, que já usa `>=` para uma regra "a partir de"
- **Decisões**: corrigir a comparação e manter `LIMITE_DESCONTO` em `50000`, porque o valor está certo e também é usado para calcular quanto falta na prévia

## Atividades

- [ ] 1. Adicionar em `test/pedido.test.js` os casos de `50000` e `49999`; rodar e confirmar que o de `50000` falha com total `50000` em vez de `45000` (CA1, CA3)
- [ ] 2. Criar `test/orcamento.test.js` com os casos de `50000` e `49999`; rodar e confirmar que o de `50000` falha (CA2, CA3)
- [ ] 3. Incluir o valor igual ao limite na comparação de `calcularDesconto`, em `src/desconto.js` (CA1)
- [ ] 4. Fazer o mesmo na comparação de `resumoOrcamento`, em `src/orcamento.js`, e rodar todos os testes, inclusive o existente de `60000` (CA2, CA4)

## Verificação

```bash
npm test
```

Todos os testes passam: os 2 que já existiam e os novos.

## Premissas

- O `README.md` está certo e o código está errado: "a partir de R$ 500,00" inclui R$ 500,00.
- O pedido do cliente tinha subtotal de exatamente `50000` centavos. O pedido real não foi consultado.
- A correção vale para os próximos pedidos. Devolver os R$ 50,00 a quem já pagou é decisão do responsável pela loja.

## Fora do escopo

- Reembolso ou correção de pedidos já fechados.
- Mudar o limite, o percentual, a regra de frete ou os textos da prévia (inclusive "1 centavos").
