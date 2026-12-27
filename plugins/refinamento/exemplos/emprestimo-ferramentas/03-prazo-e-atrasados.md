---
id: "03"
titulo: Prazo e atrasados
tipo: funcionalidade
status: pronta
tamanho: P
depende_de: ["01"]
---

# 03 - Prazo e atrasados

> Para quem implementa: confira se as demandas em `depende_de` estão `concluida`. Leia antes o `README.md` desta pasta (tecnologia, convenções e decisões). Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

Muita gente pega e não devolve, e ninguém cobra porque o atraso não aparece. O responsável precisa ver os atrasados logo ao abrir o sistema e lembrar o morador quando ele volta para pegar outra ferramenta.

## Critérios de aceite

- **CA1** - Prazo padrão de 3 dias, ajustável
  - Dado o formulário aberto, quando não mexo no prazo, então ele vale 3, e um empréstimo de 10/03 mostra "Devolver até 13/03/2026"
  - Dado prazo 7, quando registro em 10/03, então mostra "Devolver até 17/03/2026"
  - Dado prazo 0, 31, 2,5 ou vazio, quando envio, então recebo 400 com "O prazo deve ser de 1 a 30 dias" e nada é gravado
- **CA2** - Limite do atraso, no horário de Brasília
  - Dado vencimento em 13/03, quando são 23:59 de 13/03, então não está atrasado
  - Dado vencimento em 13/03, quando são 00:00 de 14/03, então mostra "Atrasado há 1 dia"; em 15/03, "Atrasado há 2 dias"
- **CA3** - Atrasados no topo
  - Dado um atrasado e dois em dia, quando abro `/`, então vejo "1 atrasada" no topo, o atrasado primeiro, com texto além da cor, e os demais por data de vencimento
  - Dado telefone informado, quando vejo o item, então posso tocar no número para ligar
- **CA4** - Avisar sem impedir
  - Dado o 101 com "Escada" atrasada há 2 dias, quando registro "Furadeira 1" para o 101, então nada é gravado ainda e vejo "O apartamento 101 está com atraso: Escada, há 2 dias", com "Emprestar mesmo assim" e "Cancelar"
  - Dado esse aviso, quando toco em "Emprestar mesmo assim", então o empréstimo é gravado com os dados já digitados
  - Dado o 101 com empréstimo em dia, quando registro outro, então não há aviso
- **CA5** - Empréstimos que já existiam
  - Dado um empréstimo de 10/03 sem prazo, quando a migração roda, então ele vence em 13/03

## Orientação técnica

- **Onde mexer**: formulário, lista e gravação criados na 01 (`src/app.tsx`, `src/emprestimos.ts`, `src/datas.ts`, `src/telas/`) e uma migração nova
- **Seguir o padrão de**: validação e testes de `POST /emprestimos` da 01
- **Contrato**:
  - Coluna `emprestimos.vence_em`, texto `AAAA-MM-DD`, no calendário de São Paulo
  - `POST /emprestimos` recebe também `prazo_dias` (inteiro de 1 a 30) e `confirmar_atraso` (`1` para prosseguir). O aviso responde 200, com os dados em campos ocultos
- **Decisões**:
  - Guarde a data de vencimento, e não o prazo, porque ela é o que se compara e se ordena.
  - Atraso é calculado na consulta, comparando com a data de hoje em São Paulo. Uma marca gravada precisaria de tarefa agendada.
  - O aviso é decidido no servidor, porque só o banco sabe do atraso no momento do envio.
  - As regras de validação e de ferramenta já emprestada valem também no segundo envio.

## Atividades

- [ ] 1. Criar a migração de `vence_em` e preencher os empréstimos existentes com a data local de saída (UTC-3) mais 3 dias, com teste (CA5)
- [ ] 2. Criar em `src/datas.ts` o cálculo de vencimento e de dias de atraso, com testes dos horários do CA2 e de virada de mês (CA1, CA2)
- [ ] 3. Incluir `prazo_dias` no formulário e na gravação, com testes de 1, 30 e dos valores inválidos (CA1)
- [ ] 4. Mostrar vencimento, atraso, contagem e telefone na lista, na nova ordem, com testes; ajustar o teste de ordem da 01 (CA2, CA3)
- [ ] 5. Criar o aviso de atraso e a confirmação, com testes dos três casos (CA4)

## Verificação

```bash
npm test
npm run typecheck
npm run dev
```

Empreste "Escada" ao 101. Com o site parado, force o atraso, ligue de novo e veja o item no topo; depois empreste outra ferramenta ao 101 e veja o aviso:

```bash
npx wrangler d1 execute emprestimos --local --command "UPDATE emprestimos SET vence_em = '2020-01-01' WHERE devolvido_em IS NULL"
```

## Premissas

- Máximo de 30 dias por empréstimo.
- O aviso é por apartamento, mesmo que o morador seja outro.

## Fora do escopo

- Prorrogar empréstimo em andamento, avisar o morador automaticamente e bloquear quem atrasa.
