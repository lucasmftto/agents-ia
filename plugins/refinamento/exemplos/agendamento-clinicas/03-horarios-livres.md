---
id: "03"
titulo: Clínica define a grade e o público vê horários livres
tipo: funcionalidade
status: pronta
tamanho: M
depende_de: ["02"]
---

# 03 - Clínica define a grade e o público vê horários livres

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

O paciente só consegue marcar se souber quando o médico atende. A clínica define os dias e horários e bloqueia férias ou compromissos.

## Critérios de aceite

- **CA1** - A clínica define a grade semanal
  - Dado um médico, quando a equipe salva segunda das `08:00` às `12:00` e das `14:00` às `18:00`, então a grade anterior é substituída por essa
  - Faixas do mesmo dia que se sobrepõem, fim antes do início ou horário que não é múltiplo de 5 minutos: 400. Faixas que se encostam (`08:00-12:00` e `12:00-14:00`) são aceitas
  - O fim vai no máximo até `23:55`: nenhuma faixa atravessa a meia-noite
- **CA2** - Os horários saem da grade e da duração
  - Dado consulta de 30 minutos e segunda das `08:00` às `09:45`, quando consulta o dia `2027-03-01` (segunda), então recebe `08:00`, `08:30` e `09:00`; `09:30` não aparece, porque terminaria às 10:00
  - Dada a terça sem faixa, então a lista do dia vem vazia
- **CA3** - Bloqueio tira horários
  - Dado o bloqueio de `08:30` a `09:00` em `2027-03-01`, então restam `08:00` e `09:00`
  - Dado um bloqueio com fim igual ou anterior ao início, então recebe 400
  - Dado um bloqueio removido, então o horário volta
- **CA4** - Só aparecem horários que dá para marcar
  - Dado agora `07:30`, então `08:00` não aparece e `08:30` aparece (antecedência mínima de 1 hora, inclusive)
  - Aparecem horários até o fim do 60º dia a partir de hoje, no fuso da clínica; do 61º em diante, não
  - Período maior que 31 dias ou `ate` antes de `de`: 400
- **CA5** - A consulta pública não exige login nem expõe dados internos
  - Dado `clinica-sol`, quando alguém lista os médicos, então vê só os ativos, sem CRM nem motivo de bloqueio
  - Dado slug inexistente, médico inativo ou médico de outra clínica, então recebe 404
- **CA6** - Uma clínica não mexe na grade da outra
  - Dada a equipe da Clínica Lua, quando altera grade ou bloqueio de médico da Clínica Sol, então recebe 404

## Orientação técnica

- **Onde mexer**: pacote novo `agenda`.
- **Seguir o padrão de**: rotas de médico, criadas na 02.
- **Contrato**:

| Rota | Entrada | Sucesso |
|---|---|---|
| `PUT /api/clinica/medicos/{id}/grade` | `{faixas: [{diaSemana: "SEGUNDA", inicio: "08:00", fim: "12:00"}]}` | 200 grade |
| `GET /api/clinica/medicos/{id}/grade` | - | 200 grade (vazia se nunca definida) |
| `POST /api/clinica/medicos/{id}/bloqueios` | `{inicio: "2027-03-01T08:30", fim: "2027-03-01T09:00", motivo}` | 201 com `id` |
| `GET /api/clinica/medicos/{id}/bloqueios` | - | 200, só os que ainda não terminaram |
| `DELETE /api/clinica/medicos/{id}/bloqueios/{bloqueioId}` | - | 204 |
| `GET /api/publico/clinicas/{slug}/medicos` | - | 200 `[{id, nome, especialidade, duracaoMinutos, sinalCentavos, precoConsultaCentavos}]` |
| `GET /api/publico/clinicas/{slug}/medicos/{id}/horarios?de=2027-03-01&ate=2027-03-07` | - | 200 `[{inicio, fim}]` em ordem |

- Dias: `SEGUNDA` a `DOMINGO`. Rotas `/api/clinica/**` desta demanda aceitam `GESTOR` e `RECEPCAO`. `motivo` é opcional.
- **Decisões**:
  - Os horários são calculados na consulta, não gravados. Mudar a grade vale na hora e não há o que sincronizar.
  - Cada faixa é calculada sozinha: faixas que se encostam não se juntam, e uma consulta não passa de uma para a outra.
  - O cálculo fica em uma classe sem banco nem Spring (`CalculadoraDeHorarios`), que recebe grade, bloqueios, duração e agora. A demanda 05 acrescenta os horários ocupados e reutiliza o cálculo para validar a reserva.
  - Mudar grade ou criar bloqueio não cancela consulta já marcada; isso é decisão da clínica, pela demanda 09.

## Atividades

- [ ] 1. Criar `CalculadoraDeHorarios` em `agenda`, com testes de unidade dos exemplos (CA2, CA3, CA4)
- [ ] 2. Criar as rotas de grade com validação das faixas, com teste (CA1, CA6)
- [ ] 3. Criar as rotas de bloqueio, com teste (CA3, CA6)
- [ ] 4. Criar as rotas públicas de médicos e horários, com teste (CA2, CA4, CA5)

## Verificação

```bash
./mvnw verify
```

Todos os testes passam, incluindo os exemplos com data `2027-03-01`.

## Premissas

- Antecedência mínima de 1 hora e máxima de 60 dias valem para todas as clínicas, em `application.yml`.

## Fora do escopo

Feriados automáticos (a clínica cria um bloqueio) e grade diferente por semana.
