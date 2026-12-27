---
id: "08"
titulo: Clínica vê a agenda do dia e da semana
tipo: funcionalidade
status: pronta
tamanho: P
depende_de: ["05"]
---

# 08 - Clínica vê a agenda do dia e da semana

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

A recepção precisa saber quem vem, a que horas, com qual médico e se o sinal foi pago.

## Critérios de aceite

- **CA1** - A equipe vê as consultas do período
  - Dadas consultas às `09:00` e `08:00` de `2027-03-01`, quando consulta `de=2027-03-01&ate=2027-03-01`, então recebe as duas em ordem de horário, com médico, paciente, telefone e estado
  - Dada consulta às `23:30` de `2027-03-01` no fuso da clínica (já dia 2 em UTC), então ela aparece no dia 1
- **CA2** - Filtro por médico
  - Dado `medicoId`, então só vêm as consultas dele; médico de outra clínica responde 404
- **CA3** - Reserva que não vingou não polui a agenda
  - `EXPIRADA` nunca aparece; `CANCELADA` só com `incluirCanceladas=true`
- **CA4** - Período limitado
  - 31 dias são aceitos; 32, ou `ate` antes de `de`, respondem 400
- **CA5** - Só a equipe da própria clínica vê
  - Dadas consultas nas clínicas Sol e Lua, então cada equipe recebe só as suas; paciente recebe 403

## Orientação técnica

- **Onde mexer**: pacote `consulta` (criado na 05).
- **Contrato**: `GET /api/clinica/agenda?de=&ate=&medicoId=&incluirCanceladas=`, para `GESTOR` e `RECEPCAO`. Resposta 200: `[{consultaId, inicio, fim, estado, medico: {id, nome}, paciente: {nome, telefone}}]`.
- **Decisões**:
  - CPF e e-mail do paciente não aparecem: a recepção não precisa deles aqui.
  - Buscar nomes de médicos e pacientes em lote, não um por consulta.
  - Índice em `clinicaId` + `inicio`, também usado pela 12.
  - O estado `CANCELADA` só passa a existir na 09; o filtro já fica pronto, testado com documento gravado direto no banco.

## Atividades

- [ ] 1. Criar a rota da agenda em `consulta`, com índice, período no fuso da clínica e filtros, com teste (CA1, CA2, CA3, CA4)
- [ ] 2. Testar duas clínicas e os papéis (CA5)

## Verificação

```bash
./mvnw verify
```

Todos os testes passam, incluindo o da consulta às 23:30.

## Fora do escopo

Mostrar horários livres e bloqueios na mesma lista; as telas podem usar as rotas da 03.
