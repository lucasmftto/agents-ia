# loja-api
Java 21, Spring Boot 3, MongoDB. Rodar testes: `mvn test`.
- DTOs sao records. Injecao por construtor. Controller sem regra de negocio.
- Excecoes de negocio herdam de RuntimeException e sao tratadas em GlobalExceptionHandler.
- Entidade nunca sai na API.
