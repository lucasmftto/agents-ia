---
id: "12"
titulo: Gestor vê faltas e faturamento por período e médico
tipo: funcionalidade
status: pronta
tamanho: M
depende_de: ["09", "10"]
---

# 12 - Gestor vê faltas e faturamento por período e médico

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

O gestor quer saber se as faltas diminuíram e quanto a clínica faturou, no total e por médico.

## Critérios de aceite

- **CA1** - O resumo fecha com o exemplo
  - Dado um médico com preço `30000` e sinal `5000`, e no período 3 consultas `COMPARECEU`, 1 `FALTOU`, 1 cancelada sem devolução e 1 cancelada com devolução, então:

| Campo | Valor | Conta |
|---|---|---|
| `realizadas` | 3 | |
| `faltas` | 1 | |
| `canceladasSemDevolucao` | 1 | |
| `canceladasComDevolucao` | 1 | |
| `taxaFaltas` | 25.0 | 1 de 4 (realizadas + faltas) |
| `sinaisRecebidosCentavos` | 30000 | 6 x 5000 |
| `sinaisDevolvidosCentavos` | 5000 | 1 x 5000 |
| `sinaisRetidosCentavos` | 10000 | falta + cancelada sem devolução |
| `faturamentoCentavos` | 100000 | 3 x 30000 + 10000 |

- **CA2** - Consulta esquecida aparece
  - Dada consulta `CONFIRMADA` cujo horário já terminou, então entra em `semMarcacao`, com o sinal em `sinaisRecebidosCentavos`, e fica fora do faturamento e da taxa
- **CA3** - O que não aconteceu não conta
  - `EXPIRADA`, `AGUARDANDO_PAGAMENTO`, cancelada sem nunca ter sido paga e `CONFIRMADA` que ainda não terminou ficam fora de todos os números
- **CA4** - O período usa a data da consulta, no fuso da clínica
  - Dada consulta às `23:30` de `2027-03-31`, então entra em março, mesmo paga em fevereiro
  - 366 dias são aceitos; 367, ou `ate` antes de `de`, respondem 400
- **CA5** - Total e por médico
  - Dados dois médicos, então a soma das linhas é igual ao total em todos os campos, menos `taxaFaltas`, que no total é recalculada com a soma de faltas e realizadas; por exemplo, 1 falta em 4 e 0 em 4 dão `12.5`
  - Médico desativado com consultas no período aparece; com `medicoId`, vem só ele; médico de outra clínica responde 404
- **CA6** - Período vazio
  - Dado período sem consultas, então todos os números são 0, inclusive `taxaFaltas`, e `porMedico` vem vazio
- **CA7** - Só o gestor da própria clínica vê
  - `RECEPCAO` e `PACIENTE`: 403. Os números de uma clínica nunca incluem os de outra

## Orientação técnica

- **Onde mexer**: pacote novo `relatorio`, só de leitura sobre `consultas`.
- **Seguir o padrão de**: período no fuso da clínica, da agenda (08).
- **Contrato**: `GET /api/clinica/relatorios/resumo?de=&ate=&medicoId=`. Resposta 200 `{de, ate, total: {...}, porMedico: [{medico: {id, nome}, ...}]}`, com os campos do CA1 e `semMarcacao` nos dois níveis.
- **Decisões**:
  - Somar com agregação no MongoDB, usando o índice `clinicaId` + `inicio` da 08. Não guardar totais: com o volume do piloto, calcular na hora é suficiente e nunca fica desatualizado.
  - Usar o preço e o sinal copiados na consulta, não os atuais do médico.
  - "Paga" significa ter `confirmadaEm`, gravado pela 07.
  - Devolvido e retido seguem `sinalDevolvido`, a decisão do cancelamento, mesmo que a devolução ainda esteja em andamento ou tenha falhado. Falhas aparecem na lista da 09.
  - `taxaFaltas` em porcentagem, com uma casa decimal, meio para cima (6,25 vira `6.3`). Sem realizadas nem faltas, é `0.0`.

## Atividades

- [ ] 1. Criar a agregação em `relatorio`, com teste do exemplo completo (CA1, CA2, CA3)
- [ ] 2. Criar a rota com período, fuso e filtro por médico, com teste (CA4, CA5, CA6)
- [ ] 3. Testar papéis e duas clínicas (CA7)

## Verificação

```bash
./mvnw verify
```

Todos os testes passam, e o exemplo do CA1 dá exatamente os valores da tabela.

## Premissas

- O faturamento supõe que quem compareceu pagou o preço inteiro. Desconto, convênio e tarifa do Mercado Pago não são considerados; as telas devem chamá-lo de "estimado".

## Fora do escopo

Exportar planilha, gráficos, comparação entre períodos e relatório da plataforma inteira para o administrador.
