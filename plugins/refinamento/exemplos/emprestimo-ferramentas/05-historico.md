---
id: "05"
titulo: Histórico de empréstimos
tipo: funcionalidade
status: pronta
tamanho: P
depende_de: ["01"]
---

# 05 - Histórico de empréstimos

> Para quem implementa: confira se as demandas em `depende_de` estão `concluida`. Leia antes o `README.md` desta pasta (tecnologia, convenções e decisões). Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

Quando uma ferramenta aparece quebrada ou some depois da devolução, o responsável precisa saber quem esteve com ela. Também ajuda ver o que um apartamento costuma pegar.

## Critérios de aceite

- **CA1** - Por ferramenta
  - Dado "Escada" emprestada ao 101 (10/03 a 12/03) e ao 102 (desde 15/03), quando escolho "Escada", então vejo primeiro o 102, com "Ainda não devolvida", e depois o 101, com as duas datas; cada linha tem o nome do morador
- **CA2** - Por apartamento
  - Dado que o 101 já pegou "Escada" e "Furadeira 1", quando escolho 101, então vejo só esses dois empréstimos, do mais recente ao mais antigo
- **CA3** - Combinar
  - Dado ferramenta "Escada" e apartamento 101 escolhidos, quando filtro, então vejo só os empréstimos da "Escada" ao 101
- **CA4** - Ferramenta desativada continua no histórico
  - Dado "Serra" com `ativa = 0` e um empréstimo antigo, quando abro o filtro, então posso escolher "Serra" e ver o empréstimo
- **CA5** - Limites
  - Dado nenhum resultado, então vejo "Nenhum empréstimo encontrado"
  - Dado 120 empréstimos, quando abro sem filtro, então vejo os 100 mais recentes e "Mostrando os 100 mais recentes"
  - Dado um filtro com valor que não existe ou não é número, então vejo "Nenhum empréstimo encontrado", sem erro 500

## Orientação técnica

- **Onde mexer**: `src/app.tsx`, `src/emprestimos.ts` e `src/telas/` (criados na 01), com uma tela nova de histórico
- **Seguir o padrão de**: a lista da tela inicial e os testes dela
- **Contrato**: `GET /historico?ferramenta=ID&apartamento=ID`, os dois opcionais, com link a partir da tela inicial. Os filtros são dois campos de escolha num formulário GET
- **Decisões**:
  - Uma tela com dois filtros, em vez de uma por ferramenta e outra por apartamento, porque a consulta e a lista são as mesmas.
  - O endereço leva só números internos, nunca nome ou telefone de morador.
- Se a demanda 02 já estiver `concluida`, mostre também quem registrou a saída e a volta (`emprestado_por`, `devolvido_por`), quando houver.

## Atividades

- [ ] 1. Criar a consulta com filtros opcionais e limite de 100, com testes dos filtros, da ordem e do limite (CA1, CA2, CA3, CA5)
- [ ] 2. Criar a tela, os filtros e o link na tela inicial, com testes de ferramenta desativada, lista vazia e filtro inválido (CA1, CA4, CA5)

## Verificação

```bash
npm test
npm run typecheck
npm run dev
```

Empreste e devolva "Escada" ao 101, empreste ao 102, abra o histórico pela tela inicial e confira a ordem e os filtros.

## Premissas

- Os registros ficam guardados sem prazo para apagar. Se o condomínio definir um prazo para dados de moradores, será uma nova demanda.

## Fora do escopo

- Exportar para planilha, gráficos, paginação e edição de registros antigos.
