# Plataforma de agendamento para clínicas

## Problema

Clínicas perdem horário quando o paciente marca e não aparece. O paciente não consegue marcar sozinho pela internet, e a clínica não tem um lugar para ver quantas faltas teve e quanto faturou.

## Objetivo

Várias clínicas usam o mesmo sistema, sem ver os dados umas das outras. O paciente marca online e paga um sinal por Pix, recebe um lembrete no WhatsApp, e a clínica acompanha agenda, faltas e faturamento.

Piloto: duas clínicas e cerca de 8 médicos. Este projeto entrega **só a API**; as telas são de outro projeto.

## Demandas

| Ordem | Demanda | Entrega | Tamanho | Depende de |
|---|---|---|---|---|
| 01 | [Clínica cadastrada e gestor com acesso](01-clinica-e-acesso.md) | O administrador cadastra a clínica e o gestor entra | G | - |
| 02 | [Médicos e recepcionistas](02-medicos-e-recepcao.md) | O gestor monta a equipe | M | 01 |
| 03 | [Horários livres](03-horarios-livres.md) | A clínica define a grade e o público vê os horários | M | 02 |
| 04 | [Paciente entra com código](04-acesso-do-paciente.md) | O paciente entra pelo celular, com código no WhatsApp | M | 01 |
| 05 | [Reserva por 15 minutos](05-reserva-de-horario.md) | O paciente segura um horário, sem risco de duplicidade | M | 03, 04 |
| 06 | [Conta do Mercado Pago](06-conta-mercado-pago.md) | A clínica conecta a conta que receberá os sinais | M | 01 |
| 07 | [Sinal por Pix](07-sinal-por-pix.md) | O paciente paga e a consulta é confirmada | G | 05, 06 |
| 08 | [Agenda da clínica](08-agenda-da-clinica.md) | A equipe vê as consultas do dia e da semana | P | 05 |
| 09 | [Cancelamento e devolução](09-cancelamento-e-devolucao.md) | Cancelar segue a regra das 24h | M | 07 |
| 10 | [Comparecimento e falta](10-comparecimento-e-falta.md) | A recepção marca quem veio e quem faltou | P | 07, 08 |
| 11 | [Lembrete no WhatsApp](11-lembrete-whatsapp.md) | O paciente é avisado 48h antes | M | 04, 07 |
| 12 | [Faltas e faturamento](12-faltas-e-faturamento.md) | O gestor vê os números por período e médico | M | 09, 10 |

Com 01 a 08 a clínica já recebe agendamentos pagos. Para o piloto, inclua também a 09.

## Como implementar

1. Leia este arquivo e depois só a demanda da vez.
2. Pegue a primeira com `status: pronta` cujas dependências estejam `concluida`. O status fica no topo de cada demanda, não nesta tabela.
3. Uma demanda por sessão. Siga as atividades, marque as concluídas e rode a verificação antes de mudar o status.
4. Se a implementação mudar uma decisão, atualize este arquivo e as demandas afetadas.
5. Textos de mensagens e logs, nomes de classes e o que não estiver escrito e não afetar outra demanda ficam a critério de quem implementa.

## Contexto comum

- **Tecnologia**: Java 21, Spring Boot 4.2.1, Maven (com wrapper), MongoDB 8.0, ActiveMQ Artemis 2.57.0. Testes com JUnit e Testcontainers 2.0.5.
- **Comandos** (criados na demanda 01, ainda não executados): `cp .env.example .env` prepara as variáveis, que você preenche; `docker compose up -d` sobe MongoDB e Artemis; `./mvnw spring-boot:run` sobe a API; `./mvnw verify` roda todos os testes. Os testes também precisam do Docker aberto.
- **Organização**: um pacote por assunto em `src/main/java/com/agendaclinicas/`: `comum`, `acesso`, `clinica`, `medico`, `agenda`, `paciente`, `consulta`, `mensagem`, `pagamento`, `relatorio`. Os testes seguem os mesmos pacotes em `src/test/java/com/agendaclinicas/`.

### Papéis

| Papel | Quem é | Como entra |
|---|---|---|
| `ADMIN` | Dono da plataforma | E-mail e senha |
| `GESTOR` | Responsável pela clínica | E-mail e senha |
| `RECEPCAO` | Recepcionista da clínica | E-mail e senha |
| `PACIENTE` | Quem marca a consulta | Código no celular |

### Convenções da API

- JSON em português, `camelCase`. Rotas: `/api/admin/**` (`ADMIN`), `/api/clinica/**` (`GESTOR` e, quando a demanda disser, `RECEPCAO`), `/api/pacientes/**` (`PACIENTE`), `/api/equipe/**` (entrada e saída da equipe), `/api/publico/**` (sem login). As exceções públicas, como login e avisos do Mercado Pago, estão marcadas na demanda que as cria.
- Autenticação por `Authorization: Bearer` com o token da sessão. Sem token válido: 401. Papel errado: 403.
- **Dinheiro** em centavos, número inteiro, com sufixo `Centavos`: R$ 50,00 é `5000`.
- **Instantes** gravados em UTC. Na API, saem com o deslocamento da clínica: `2027-03-01T08:00:00-03:00`. Datas sem hora são interpretadas no fuso da clínica.
- **Erros** em `ProblemDetail`, com o campo extra `codigo`, em maiúsculas (exemplo: `HORARIO_INDISPONIVEL`). Entrada inválida responde 400 com `codigo: DADOS_INVALIDOS` e a lista `campos`. Códigos gerais: 401 `NAO_AUTENTICADO`, 403 `ACESSO_NEGADO`, 404 `NAO_ENCONTRADO` e 429 `MUITAS_TENTATIVAS`.
- A hora atual vem sempre de um `java.time.Clock` injetado, para os testes controlarem o tempo.
- **Configuração** por variáveis de ambiente, também lidas do arquivo `.env`, que fica fora do git. Toda variável nova entra no `.env.example` e no `README.md` do projeto. Se faltar uma obrigatória, a aplicação não sobe e diz qual é. Os testes usam valores próprios, em `TesteDeIntegracao`.

### Isolamento entre clínicas

- Todo documento de uma clínica tem `clinicaId`.
- Nas rotas `/api/clinica/**`, a clínica vem **da sessão**, nunca de parâmetro ou corpo.
- Toda busca por id nessas rotas filtra também por `clinicaId`. Recurso de outra clínica responde 404, como se não existisse.
- Toda demanda que cria rota `/api/clinica/**` testa esse caso com duas clínicas.

### Estados da consulta

| Estado | Significa | Criado na demanda |
|---|---|---|
| `AGUARDANDO_PAGAMENTO` | Horário reservado por 15 minutos | 05 |
| `EXPIRADA` | Não pagou a tempo; horário livre | 05 |
| `CONFIRMADA` | Sinal pago | 07 |
| `CANCELADA` | Cancelada pelo paciente ou pela clínica; horário livre | 09 |
| `COMPARECEU` / `FALTOU` | Marcado pela recepção | 10 |

## Decisões

| Decisão | Motivo | Alternativa descartada |
|---|---|---|
| Uma aplicação só, dividida em pacotes | Duas clínicas no piloto; vários serviços só trariam custo de operação | Microsserviços |
| Um banco para todas as clínicas, com `clinicaId` | Cadastrar uma clínica não exige criar infraestrutura | Um banco por clínica |
| O MongoDB guarda a verdade; o Artemis só avisa que há trabalho | O banco e a fila não gravam juntos: se a aplicação cair entre um e outro, a mensagem se perde. Uma varredura periódica no banco encontra e refaz o que ficou pendente | Confiar só na mensagem |
| Todo consumidor de fila tolera mensagem repetida: muda o estado com atualização condicional (só se ainda estiver no estado esperado) | O Artemis pode entregar a mesma mensagem mais de uma vez | Supor entrega única |
| Sessão com token aleatório guardado no banco (só o hash) | Desativar uma pessoa corta o acesso na hora | JWT, que vale até vencer |
| Cada clínica recebe o Pix na própria conta do Mercado Pago | A plataforma não guarda dinheiro de terceiros nem faz repasse | Conta única com repasse |
| API `/v1/payments` do Mercado Pago, atrás da interface `PagamentoGateway` | É a que tem documentação clara para cobrar em nome de outra conta. O Mercado Pago já a chama de "legacy", por isso fica isolada | API `/v1/orders`: não encontramos confirmação de que atende esse caso |
| MongoDB em replica set de um nó, também no desenvolvimento | Transações exigem replica set | Instância simples |

## Definição de pronto

- Critérios de aceite atendidos, cada um com teste automatizado.
- `./mvnw verify` passa, incluindo os testes das demandas anteriores.
- Rotas novas aparecem em `/v3/api-docs`, que é o contrato usado pelo projeto das telas.
- Nenhuma senha, token, código de acesso, CPF, telefone ou e-mail em log. Única exceção: o envio simulado da demanda 04, que só existe em desenvolvimento.
- Testes não chamam Mercado Pago nem WhatsApp de verdade: usam um servidor HTTP falso.

## Antes de colocar no ar

- **Mercado Pago**: criar a aplicação, cadastrar o endereço de retorno e o de notificações, ligar PKCE e fazer um Pix real de valor baixo com uma clínica piloto, incluindo a devolução. Confirmar nesse teste se devolver exige saldo na conta da clínica.
- **WhatsApp**: conta comercial e número na API oficial da Meta, com dois modelos aprovados: código de acesso (categoria autenticação) e lembrete (categoria utilidade). As mensagens entregues são cobradas.
- **Jurídico**: revisar a perda do sinal, o direito de arrependimento em compra online e os textos de privacidade (LGPD).
- **Operação**: `SPRING_PROFILES_ACTIVE=prod` como variável real do processo, não como linha do `.env`, onde pode não ativar o perfil e deixar códigos reais irem para o log; confira no log de subida. Também `API_URL_PUBLICA` com o endereço HTTPS da API, disco do banco cifrado e acesso restrito a ele, hospedagem com HTTPS, cópia de segurança do MongoDB, guarda das chaves e acompanhamento das filas de erro. A definição de hospedagem não faz parte deste refinamento.

## Premissas

Decididas por nós porque o usuário deixou o restante livre. Se alguma estiver errada, mude antes da demanda indicada.

- Um e-mail de equipe pertence a uma só clínica (01).
- Médico não entra no sistema; quem opera é o gestor e a recepção (02).
- O paciente tem um cadastro único, usado em todas as clínicas (04).
- O sinal faz parte do preço da consulta, não é valor extra (02, 12).
- Quem marca com menos de 24h de antecedência e cancela perde o sinal (05, 09).
- Se a clínica cancela, o sinal é sempre devolvido (09).
- O faturamento é uma estimativa: ninguém registra no sistema o que foi pago no balcão (12).
- O sistema não guarda motivo da consulta nem dado clínico.
- O CPF fica legível no banco, protegido pelo acesso restrito e pelo disco cifrado; a API só o mostra mascarado (04).
- Cadastros, consultas e pagamentos ficam guardados sem prazo; registros de mensagens, 90 dias; endereços IP, 1 hora. Confirme na revisão jurídica (04).
- Desativar um médico não cancela as consultas já marcadas (02).
- Ninguém é avisado por mensagem quando a clínica precisa reconectar o Mercado Pago ou uma devolução falha: o gestor e o paciente veem isso nas telas (06, 07, 09).
- As demandas 01 e 07 estão no limite do tamanho. Se não couberem em uma sessão, corte a 01 depois da atividade 7 (base e login; depois, clínicas e convites) e a 07 depois da atividade 4 (pagar e confirmar; depois, expirar, devolver e conferir). A 07 só pode ir ao ar completa.

## Fora do escopo

Telas, cartão, comissão da plataforma, resposta do paciente pelo WhatsApp, remarcação (o paciente cancela e marca de novo), convênio, prontuário e consulta marcada pela recepção em nome do paciente.

## Mais adiante

- Remarcar sem perder o sinal.
- Recepção marca consulta por telefone.
- Confirmar ou cancelar respondendo ao lembrete.
- Pagamento com cartão.
- Médico com acesso à própria agenda.
