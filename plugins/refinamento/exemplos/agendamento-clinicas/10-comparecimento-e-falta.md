---
id: "10"
titulo: Recepção marca comparecimento ou falta
tipo: funcionalidade
status: pronta
tamanho: P
depende_de: ["07", "08"]
---

# 10 - Recepção marca comparecimento ou falta

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

Falta é quando o paciente não aparece, e só a recepção sabe disso. A marcação alimenta o relatório da demanda 12.

## Critérios de aceite

- **CA1** - A recepção marca o resultado
  - Dada consulta `CONFIRMADA` das `08:00`, quando às `08:00` marca `compareceu: true`, então fica `COMPARECEU`; com `false`, `FALTOU`
- **CA2** - Não se marca antes da hora
  - Dada a mesma consulta, quando marca às `07:59`, então recebe 409 `PRESENCA_NAO_PERMITIDA`
- **CA3** - Dá para corrigir um engano
  - Dada consulta `FALTOU`, quando marca `compareceu: true` até 7 dias depois do início, então passa a `COMPARECEU`; depois disso, 409 `PRESENCA_NAO_PERMITIDA`
  - Vale também de `COMPARECEU` para `FALTOU`. Repetir o mesmo valor no prazo responde 200; depois dele, 409
  - A primeira marcação não tem prazo
- **CA4** - Só consulta paga recebe marcação
  - `AGUARDANDO_PAGAMENTO`, `EXPIRADA` ou `CANCELADA`: 409 `PRESENCA_NAO_PERMITIDA`
- **CA5** - Falta não devolve o sinal
  - Dada consulta `FALTOU`, então o pagamento continua `APROVADO`
- **CA6** - Só a equipe da própria clínica marca
  - Consulta de outra clínica: 404. Paciente: 403

## Orientação técnica

- **Onde mexer**: pacote `consulta`.
- **Contrato**: `PUT /api/clinica/consultas/{id}/presenca`, para `GESTOR` e `RECEPCAO`, com `{compareceu}`. Resposta 200 `{consultaId, estado}`.
- **Campos novos** em `consultas`: `presencaMarcadaPor` e `presencaMarcadaEm`, da última marcação.
- **Decisão**: consulta sem marcação continua `CONFIRMADA`. Marcar falta sozinho puniria o paciente por esquecimento da recepção; a 12 mostra quantas ficaram sem marcação.
- **Ordem com a 09**: esta demanda não depende dela. Se o estado `CANCELADA` ainda não existir, declare-o aqui e teste a recusa do CA4 com documento gravado direto no banco.

## Atividades

- [ ] 1. Criar a rota de presença em `consulta`, com atualização condicional ao estado, com teste de horários e estados (CA1, CA2, CA3, CA4)
- [ ] 2. Testar que a falta não mexe no pagamento e que papéis e clínicas são respeitados (CA5, CA6)

## Verificação

```bash
./mvnw verify
```

Todos os testes passam.

## Fora do escopo

Bloquear paciente que falta muito e registrar o horário de chegada.
