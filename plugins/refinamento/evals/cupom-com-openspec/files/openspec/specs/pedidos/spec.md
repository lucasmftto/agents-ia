# pedidos Specification

## Purpose
Permite registrar pedidos de clientes e consultar um pedido pelo identificador.

## Requirements
### Requirement: Criar pedido
O sistema SHALL registrar um pedido com cliente e total positivo.

#### Scenario: Pedido valido
- **WHEN** o cliente envia clienteId "c1" e total 100.00
- **THEN** o sistema responde 201 com o id do pedido
