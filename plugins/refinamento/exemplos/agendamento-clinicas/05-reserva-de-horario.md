---
id: "05"
titulo: Paciente reserva um horário por 15 minutos
tipo: funcionalidade
status: pronta
tamanho: M
depende_de: ["03", "04"]
---

# 05 - Paciente reserva um horário por 15 minutos

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

Entre escolher o horário e pagar, ninguém mais pode ficar com ele. Mas quem desiste não pode segurar a agenda da clínica. O pagamento chega na demanda 07; até lá, toda reserva expira.

## Critérios de aceite

- **CA1** - O paciente reserva um horário livre
  - Dado `08:00` livre e cadastro completo, quando reserva, então recebe 201 com estado `AGUARDANDO_PAGAMENTO` e `reservaExpiraEm` 15 minutos à frente
  - O horário some da consulta pública
- **CA2** - Dois pacientes nunca ficam com o mesmo horário
  - Dados 20 pedidos ao mesmo tempo, de pacientes diferentes, para o mesmo horário, então um recebe 201 e 19 recebem 409 `HORARIO_INDISPONIVEL`
  - Dada uma reserva das `08:00` às `08:30`, e a grade alterada depois para começar às `08:15`, então `08:15` não é oferecido nem aceito
- **CA3** - Só se reserva o que a agenda oferece
  - Dado um horário fora da grade, bloqueado, a menos de 1 hora ou depois do 60º dia (mesma regra da 03), então recebe 409 `HORARIO_INDISPONIVEL`
  - Dado médico inexistente ou inativo, então recebe 404
- **CA4** - Sem pagamento, o horário é liberado
  - Dada uma reserva às `10:00:00`, então às `10:14:59` ela ainda vale e às `10:15:00` pode expirar; em até 1 minuto fica `EXPIRADA` e o horário volta a aparecer
  - Dado o Artemis fora do ar no momento da reserva, então ela é criada e expira do mesmo jeito
- **CA5** - Limites do paciente
  - Dado cadastro incompleto, então recebe 422 `CADASTRO_INCOMPLETO`
  - Dadas 2 reservas aguardando pagamento, quando tenta a terceira, então recebe 409 `LIMITE_DE_RESERVAS`
  - Dados 3 pedidos ao mesmo tempo do mesmo paciente, para horários diferentes, então 2 recebem 201 e 1 recebe 409
- **CA6** - O valor combinado não muda
  - Dada a reserva com sinal `5000`, quando o gestor muda o sinal do médico para `8000`, então a consulta continua com `5000`
- **CA7** - O paciente sabe antes quando não terá devolução
  - Dada consulta que começa em 23h59, então a resposta traz `devolucaoPossivel: false`; em 24h ou mais, `true`. É calculado a cada leitura e é sempre `false` em consulta que não está `AGUARDANDO_PAGAMENTO` nem `CONFIRMADA`
- **CA8** - Cada paciente vê só as próprias consultas
  - Dada a consulta de outro paciente, quando busca pelo id, então recebe 404

## Orientação técnica

- **Onde mexer**: pacote novo `consulta`; pacote `agenda` (criado na 03) para descontar os ocupados.
- **Seguir o padrão de**: fila e consumidor do pacote `mensagem`, criados na 04.
- **Contrato**:

| Rota | Entrada | Sucesso |
|---|---|---|
| `POST /api/pacientes/consultas` | `{medicoId, inicio}` | 201 consulta |
| `GET /api/pacientes/consultas` | - | 200 lista, mais recentes primeiro |
| `GET /api/pacientes/consultas/{id}` | - | 200 consulta |

- **Consulta** na resposta: `{id, clinica: {nome, slug}, medico: {id, nome}, inicio, fim, estado, sinalCentavos, precoConsultaCentavos, reservaExpiraEm, devolucaoPossivel}`.
- **No banco**, coleção `consultas`: `clinicaId`, `medicoId`, `pacienteId`, `inicio`, `fim`, `estado`, `sinalCentavos`, `precoConsultaCentavos`, `reservaExpiraEm`, `criadaEm`, `ocupaHorario` e `blocos` (instantes de 5 em 5 minutos: das 08:00 às 08:30 são 6 blocos).
- **Decisões**:
  - Quem impede a duplicidade é o banco: índice único em `medicoId` + `blocos`, parcial para `ocupaHorario: true`. Verificar antes de gravar não basta com pedidos simultâneos, e um índice só pelo início não pega sobreposição depois de mudança na grade. A documentação do MongoDB descreve esse comportamento para listas, mas não o executamos no refinamento; o teste do CA2 é a prova.
  - O limite de 2 é garantido na transação da reserva: primeiro ela incrementa um contador `versaoReservas` no documento do paciente, depois conta as pendentes e grava. Pedidos simultâneos entram em conflito nesse documento, e a transação que perde é repetida.
  - Ao expirar, `ocupaHorario` passa a `false` na mesma atualização que muda o estado.
  - A expiração usa mensagem agendada no Artemis, fila `consultas.expirar`, para o horário do vencimento. Uma varredura a cada 30 segundos cobre as mensagens perdidas.
  - Sinal e preço são copiados do médico para a consulta.

## Atividades

- [ ] 1. Criar a consulta em `consulta`, com os índices e a reserva, que valida pela `CalculadoraDeHorarios`, com teste (CA1, CA3, CA6)
- [ ] 2. Testar 20 reservas simultâneas e a sobreposição depois de mudar a grade (CA2)
- [ ] 3. Descontar os horários ocupados na consulta pública de `agenda`, com teste (CA1, CA2)
- [ ] 4. Criar a expiração por mensagem agendada e por varredura, com teste das duas, inclusive com o Artemis parado (CA4)
- [ ] 5. Aplicar cadastro completo, limite de 2 reservas e `devolucaoPossivel`, com teste, inclusive de 3 pedidos simultâneos (CA5, CA7)
- [ ] 6. Criar listagem e busca das consultas do paciente, com teste (CA8)

## Verificação

```bash
./mvnw verify
```

Os testes passam. Rode o teste de concorrência algumas vezes: o resultado precisa ser sempre um 201 e 19 vezes 409.

## Premissas

- O limite de 2 reservas pendentes foi escolhido por nós, para uma pessoa não travar a agenda. Ele soma todas as clínicas.

## Fora do escopo

Pagamento (07), cancelamento (09) e lista de espera.
