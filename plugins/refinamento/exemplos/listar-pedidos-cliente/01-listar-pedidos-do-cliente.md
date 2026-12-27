---
id: "01"
titulo: Listar os pedidos de um cliente, paginados, do mais novo para o mais antigo
tipo: funcionalidade
status: pronta
tamanho: P
depende_de: []
---

# 01 - Listar os pedidos de um cliente

> Para quem implementa: mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

Quem consome a API precisa ver os pedidos de um cliente, começando pelos mais recentes. Hoje só é possível criar um pedido (`POST /pedidos`) ou buscar um pelo id (`GET /pedidos/{id}`).

Situação do projeto em 27/12/2026:

- Não existe classe com `@SpringBootApplication`. O código compila, mas a aplicação não sobe: `mvn spring-boot:run` falha com "Unable to find a suitable main class". Os testes com contexto do Spring também precisam dela.
- Não existe nenhum teste. `mvn test` passa porque não há o que executar.
- `Pedido` não tem data; só `id`, `clienteId` e `total`.

## Critérios de aceite

- **CA1** - Lista só os pedidos do cliente, do mais novo para o mais antigo
  - Dado que `c1` criou os pedidos A, B e C, nessa ordem, e `c2` criou D, quando `GET /pedidos?clienteId=c1`, então responde 200 com `itens` na ordem C, B, A, sem D, e `pagina` 0, `tamanho` 20, `totalItens` 3, `totalPaginas` 1
- **CA2** - Pagina o resultado
  - Dado que `c1` tem 25 pedidos, quando `GET /pedidos?clienteId=c1&pagina=1&tamanho=10`, então traz do 11º ao 20º mais novo, com `totalItens` 25 e `totalPaginas` 3
  - Dado os mesmos 25 pedidos, quando `pagina=3&tamanho=10`, então responde 200 com `itens` vazio, `totalItens` 25 e `totalPaginas` 3
- **CA3** - Cliente sem pedidos não é erro
  - Dado que não há pedidos de `c9`, quando `GET /pedidos?clienteId=c9`, então responde 200 com `itens` vazio, `totalItens` 0 e `totalPaginas` 0
- **CA4** - Parâmetro inválido responde 400, sem consultar o banco
  - Quando `clienteId` falta ou vem vazio, `pagina=-1`, `pagina=abc`, `tamanho=0` ou `tamanho=101`, então responde 400
  - Quando `tamanho=1` ou `tamanho=100`, então responde 200

## Orientação técnica

- **Onde mexer**: em `src/main/java/com/loja/pedido/`: `PedidoController.java`, `PedidoService.java`, `PedidoRepository.java` e `PaginaPedidosResponse.java` (novo). Também `src/main/java/com/loja/LojaApiApplication.java` (novo) e testes em `src/test/java/com/loja/pedido/` (pasta nova).
- **Seguir o padrão de**: `buscar` em `PedidoController.java` e `PedidoService.java`. O serviço converte para `PedidoResponse` com o `toResponse` que já existe.
- **Contrato**: `GET /pedidos`

  | Parâmetro | Obrigatório | Padrão | Limites |
  |---|---|---|---|
  | `clienteId` | sim | - | não vazio |
  | `pagina` | não | 0 | a partir de 0 |
  | `tamanho` | não | 20 | de 1 a 100 |

  ```json
  {
    "itens": [{ "id": "676f0c...", "clienteId": "c1", "total": 150.00 }],
    "pagina": 0,
    "tamanho": 20,
    "totalItens": 1,
    "totalPaginas": 1
  }
  ```

- **Decisões**:
  - Ordenar por `id` decrescente, porque o id gerado pelo MongoDB (ObjectId) começa com o instante da criação. Funciona para os pedidos que já existem, sem campo novo nem migração. Limite aceito: a precisão é de segundos, então pedidos criados no mesmo segundo por instâncias diferentes da API podem sair trocados entre si.
  - Rota `/pedidos?clienteId=` em vez de `/clientes/{id}/pedidos`, porque não existe recurso de cliente no projeto. Pelo mesmo motivo, a API não distingue cliente inexistente de cliente sem pedidos (CA3).
  - Resposta em um record próprio, e não o `Page` do Spring, porque o Spring não garante a estabilidade do JSON de `Page`.
  - Validar com anotações de `jakarta.validation` direto nos parâmetros, sem `@Validated` na classe: assim o Spring já responde 400 sem mudar o `GlobalExceptionHandler`. Com `@Validated`, a exceção é outra e viraria 500.
- **Livre para quem implementa**: o corpo das respostas 400 e os nomes dos métodos.

## Atividades

- [ ] 1. Criar `LojaApiApplication` em `com.loja`, para a aplicação subir e os testes web carregarem o contexto (CA1)
- [ ] 2. Criar `PaginaPedidosResponse`, a consulta paginada por `clienteId` em `PedidoRepository` e a listagem em `PedidoService`. Teste do serviço com repositório simulado: confere cliente, página, tamanho e ordenação por `id` decrescente enviados ao repositório, a conversão dos itens e totais, e a página vazia (CA1, CA2, CA3)
- [ ] 3. Expor `GET /pedidos` em `PedidoController`, com padrões e limites. Teste com `@WebMvcTest`: JSON da resposta, valores padrão, cada caso de 400 sem chamar o serviço, e os limites 1 e 100 (CA1, CA3, CA4)
- [ ] 4. Conferir a ordem e a paginação com um MongoDB de verdade, pelo roteiro abaixo; o repositório simulado não prova a ordenação (CA1, CA2)

## Verificação

```bash
mvn test
```

Os testes novos aparecem na contagem e passam.

Depois, com um MongoDB em `localhost:27017` (padrão do Spring; o projeto não configura outro endereço), suba a aplicação em um terminal:

```bash
mvn spring-boot:run
```

E em outro:

```bash
CLIENTE="teste-$(date +%s)"
for t in 10 20 30; do curl -s -X POST localhost:8080/pedidos -H 'Content-Type: application/json' -d "{\"clienteId\":\"$CLIENTE\",\"total\":$t}"; done
curl -s "localhost:8080/pedidos?clienteId=$CLIENTE&tamanho=2"
curl -s "localhost:8080/pedidos?clienteId=$CLIENTE&tamanho=2&pagina=1"
```

A primeira consulta traz os totais 30 e 20, com `totalItens` 3 e `totalPaginas` 2; a segunda traz só o 10. Use um banco de desenvolvimento, pois o roteiro grava três pedidos.

No refinamento, um protótipo fora do projeto confirmou que a aplicação sobe com a classe principal e que os casos do CA4 respondem como descrito. A consulta com MongoDB não foi executada, porque não havia um disponível.

## Premissas

- **Sem controle de acesso.** O projeto não tem login, então quem alcançar a API e souber um `clienteId` lista os pedidos dele. A demanda segue assim, como os endpoints atuais.
- **A resposta não mostra a data do pedido**, porque `Pedido` não a guarda e ela não foi pedida.
- Todos os pedidos têm id gerado pelo MongoDB, como faz o `POST /pedidos` atual. Se houver pedidos importados com id próprio ou com data original diferente, a ordenação por `id` não serve e será preciso um campo de data.
- A classe principal não existe em outro lugar; ela não está nesta pasta.

## Antes de colocar no ar

- Criar o índice na coleção `pedidos`, para a consulta não percorrer a coleção inteira: `db.pedidos.createIndex({ clienteId: 1, _id: -1 })`. O Spring Boot não cria índices sozinho por padrão.
- Definir quem pode chamar a API, se ela for acessível fora da rede interna.

## Fora do escopo

- Login e permissões, campo de data em `Pedido`, cadastro de clientes, filtros e outras ordenações.
