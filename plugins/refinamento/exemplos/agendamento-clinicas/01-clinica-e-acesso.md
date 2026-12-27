---
id: "01"
titulo: Administrador cadastra clínica e o gestor entra
tipo: projeto
status: pronta
tamanho: G
depende_de: []
---

# 01 - Administrador cadastra clínica e o gestor entra

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

O dono da plataforma precisa colocar uma clínica no sistema e dar acesso ao gestor dela. Esta demanda também cria a base do projeto (a pasta está vazia) e a separação entre clínicas, que todas as outras usam.

## Critérios de aceite

- **CA1** - O primeiro administrador nasce da configuração
  - Dado o banco sem nenhum `ADMIN` e as variáveis `ADMIN_EMAIL` e `ADMIN_SENHA`, quando a aplicação sobe, então ele é criado e consegue entrar
  - Dado que já existe um `ADMIN`, quando a aplicação sobe de novo, então nada é criado nem alterado
  - Dado o banco sem `ADMIN` e sem as variáveis, então a aplicação não sobe e diz o que falta
- **CA2** - O administrador cadastra uma clínica com seu gestor
  - Dado o administrador logado, quando envia nome `Clínica Sol`, slug `clinica-sol` e gestor `ana@sol.com`, então recebe 201 com o id da clínica e um convite que vale 7 dias
- **CA3** - Cadastro inválido não deixa nada gravado
  - Dado o slug `clinica-sol` já usado, quando cadastra outra com ele, então recebe 409 `SLUG_EM_USO`
  - Dado o e-mail `ana@sol.com` já usado, quando cadastra outra clínica com ele, então recebe 409 `EMAIL_EM_USO` e a clínica não é criada
  - Dado o e-mail `ana@`, então recebe 400 `DADOS_INVALIDOS`
- **CA4** - O gestor define a senha pelo convite, uma única vez
  - Dado um convite válido, quando envia a senha `segredo-123`, então recebe 204 e consegue entrar
  - Dado um convite já usado, vencido ou inexistente, então recebe 410 `CONVITE_INVALIDO`
  - Dada uma senha com 9 caracteres, então recebe 400 (mínimo 10 caracteres, máximo 64 e até 72 bytes, limite do bcrypt)
- **CA5** - Entrar e sair
  - Dados e-mail e senha corretos, quando entra, então recebe 200 com token válido por 12 horas
  - Dada senha errada ou e-mail inexistente, então recebe 401 `CREDENCIAIS_INVALIDAS`, com a mesma resposta nos dois casos
  - Dadas 5 senhas erradas seguidas para o mesmo e-mail, quando tenta de novo em menos de 15 minutos do quinto erro, então recebe 429, mesmo com a senha certa. Vale também para e-mail inexistente. Aos 15 minutos, ou depois de entrar com sucesso, a contagem zera
  - Dado um token, quando sai, então o mesmo token passa a receber 401
- **CA6** - Cada papel só acessa o que é seu
  - Dado o gestor da Clínica Sol, quando consulta `/api/clinica`, então vê a Clínica Sol; o da Clínica Lua vê a Clínica Lua
  - Dado um gestor, quando chama `/api/admin/clinicas`, então recebe 403; sem token, 401
- **CA7** - O administrador pode gerar outro convite
  - Dado um gestor que perdeu o link ou a senha, quando o administrador gera outro, então o convite anterior deixa de valer
  - Dado que o gestor aceita o novo convite, então a senha é trocada e as sessões abertas dele são encerradas; até lá, a senha antiga vale

## Orientação técnica

- **Onde mexer** (tudo novo): `pom.xml`, `mvnw`, `compose.yaml`, `.gitignore`, `.env.example`, `README.md` do projeto, `src/main/resources/application.yml` e os pacotes `comum`, `acesso` e `clinica`.
- **Dependências**: starters `webmvc`, `validation`, `security`, `data-mongodb`, `artemis`, `actuator` e os `-test` correspondentes; `springdoc-openapi-starter-webmvc-api` 3.3.1; `testcontainers-junit-jupiter`, `testcontainers-mongodb` e `testcontainers-activemq`. Conferimos que todas existem no Maven Central nas versões usadas pelo Spring Boot 4.2.1.
- **Contrato**:

| Rota | Entrada | Sucesso |
|---|---|---|
| `POST /api/admin/clinicas` | `{nome, slug, telefone, gestor: {nome, email}}` | 201 `{id, slug, convite: {token, expiraEm}}` |
| `GET /api/admin/clinicas` | - | 200 `[{id, nome, slug, telefone, gestor: {nome, email}}]` |
| `POST /api/admin/clinicas/{id}/convite` | - | 201 `{token, expiraEm}` |
| `POST /api/equipe/convites/aceitar` | `{token, senha}` | 204 |
| `POST /api/equipe/login` | `{email, senha}` | 200 `{token, expiraEm, papel, clinicaId}` (`clinicaId` nulo para `ADMIN`) |
| `POST /api/equipe/sair` | - | 204 |
| `GET /api/clinica` | - | 200 `{id, nome, slug, telefone, fusoHorario}` |

- `login` e `convites/aceitar` são públicas. `GET /api/clinica` aceita `GESTOR` e `RECEPCAO`.
- **Coleções**: `clinicas` (`slug` único), `usuarios` (equipe; `email` único, em minúsculas), `convites` e `sessoes` (com hash do token e índice TTL).
- `slug`: 3 a 40 caracteres, letras minúsculas sem acento, números e hífen. `telefone` no formato `+5511987654321`. `fusoHorario` nasce `America/Sao_Paulo`.
- **Decisões**:
  - O convite volta na resposta e o administrador o repassa, porque ainda não há envio de e-mail.
  - A validade da sessão e do convite é conferida no código; o índice TTL só limpa, porque o MongoDB demora a apagar.
  - Clínica, gestor e convite são gravados em uma transação, para não sobrar clínica sem gestor.
  - A tentativa de login é contada com atualização atômica antes de conferir a senha, para palpites simultâneos não passarem do limite.
  - Cada variável de ambiente é ligada no `application.yml` com `${NOME}`; só estar no `.env` não basta para virar uma propriedade como `whatsapp.modo`.
  - Senha com `PasswordEncoder` do Spring Security (bcrypt).
  - O Artemis já entra no `compose.yaml` e na configuração (`spring.artemis.mode: native`), mas só é usado a partir da demanda 04.
  - A conexão do MongoDB usa `spring.mongodb.uri`, nome da propriedade no Spring Boot 4.
- **CORS**: origens permitidas na variável `CORS_ORIGENS`, porque as telas ficam em outro endereço.
- **Arquivo `.env`**: o Spring Boot não o lê sozinho; use `spring.config.import=optional:file:.env[.properties]` e inclua `.env` no `.gitignore`.

## Atividades

- [ ] 1. [usuário] Abrir o Docker Desktop; ele está instalado, mas estava parado durante o refinamento
- [ ] 2. Criar o projeto Maven com wrapper, `application.yml`, `.env.example` e `compose.yaml` com `mongo:8.0` (replica set de um nó, iniciado sozinho) e `apache/artemis:2.57.0`, ambos com volume e verificação de saúde (CA1)
- [ ] 3. Criar a classe base de testes `TesteDeIntegracao`, com MongoDB (`withReplicaSet()`) e Artemis em Testcontainers, `Clock` ajustável, valores de teste para as variáveis e limpeza do banco entre testes (CA1)
- [ ] 4. Criar em `comum` o tratamento de erros com `ProblemDetail` e `codigo`, o `Clock` e a criação dos índices na subida, com teste (CA3)
- [ ] 5. Criar em `acesso` usuários, sessões, filtro do token, regras por papel e CORS, com teste (CA5, CA6)
- [ ] 6. Criar o administrador inicial na subida, com teste das três situações (CA1)
- [ ] 7. Criar login, saída e bloqueio após 5 erros, com teste (CA5)
- [ ] 8. Criar cadastro e listagem de clínicas com gestor e convite na mesma transação, com teste (CA2, CA3)
- [ ] 9. Criar aceite e nova geração de convite, com teste (CA4, CA7)
- [ ] 10. Criar `GET /api/clinica` com a clínica tirada da sessão, com teste de duas clínicas (CA6)
- [ ] 11. Expor `/v3/api-docs` sem login e escrever o `README.md` do projeto: requisitos, variáveis e comandos (CA2)

## Verificação

```bash
docker compose up -d
./mvnw verify
ADMIN_EMAIL=admin@teste.local ADMIN_SENHA=troque-esta-senha ./mvnw spring-boot:run
```

Os testes passam. Com a API no ar, em outro terminal, `curl -i localhost:8080/api/clinica` responde 401 e `curl localhost:8080/v3/api-docs` lista as rotas. Os comandos nascem nesta demanda e ainda não foram executados.

## Fora do escopo

Editar ou desativar clínica, envio de e-mail e recuperação de senha pelo próprio usuário (o administrador gera outro convite).
