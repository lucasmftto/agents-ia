---
id: "04"
titulo: Cadastro de ferramentas
tipo: funcionalidade
status: pronta
tamanho: P
depende_de: ["02"]
---

# 04 - Cadastro de ferramentas

> Para quem implementa: leia antes o `README.md` desta pasta. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

O condomínio compra, perde e aposenta ferramentas. O responsável precisa manter a lista sem depender de quem programa e sem perder os registros antigos.

## Critérios de aceite

- **CA1** - Ver todas
  - Dado "Escada" emprestada, "Furadeira 1" disponível e "Serra" desativada, quando abro `/ferramentas`, então vejo as três em ordem alfabética, com "Emprestada", "Disponível" e "Desativada"
- **CA2** - Incluir
  - Dado que não existe "Furadeira 3", quando incluo, então ela aparece na lista e no formulário de empréstimo
  - Dado nome vazio ou com mais de 60 caracteres, quando envio, então recebo 400 e nada é gravado
- **CA3** - Nome único
  - Dado "Furadeira 1", ativa ou desativada, quando incluo ou renomeio outra para " furadeira 1 ", então recebo 409 com "Já existe uma ferramenta com esse nome"
  - Dado "Pá", quando incluo "PÁ", então recebo o mesmo 409; quando mudo a própria "Pá" para "PÁ", então é aceito
- **CA4** - Renomear
  - Dado "Escada" emprestada ao 101, quando renomeio para "Escada 5 m", então a tela inicial mostra "Escada 5 m" com o 101
- **CA5** - Desativar e reativar
  - Dado "Serra" disponível, quando desativo, então ela some do formulário de empréstimo e continua em `/ferramentas`; quando reativo, volta ao formulário
  - Dado "Escada" emprestada, quando tento desativar, então recebo 409 com "Registre a devolução antes de desativar"
  - Dado "Serra" já desativada, quando desativo de novo, então recebo 303 e nada muda; o mesmo vale para reativar
  - Dado "Serra" desativada depois que o formulário foi aberto, quando envio o empréstimo dela, então recebo 400 e nada é gravado

## Orientação técnica

- **Onde mexer**: `src/app.tsx`, `src/telas/` e `src/emprestimos.ts` (criados na 01); novos `src/ferramentas.ts` e a tela de ferramentas. A coluna `ferramentas.ativa` já existe
- **Seguir o padrão de**: formulário, validação e testes de empréstimo da 01
- **Contrato**:
  - `GET /ferramentas`: lista e formulário de inclusão, com link a partir da tela inicial. Cada ferramenta tem o campo de renomear na própria linha, e o erro aparece ali
  - `POST /ferramentas` e `POST /ferramentas/:id`: campo `nome`; 303, 400, 404 ou 409
  - `POST /ferramentas/:id/desativar` e `POST /ferramentas/:id/reativar`: 303, 404 ou 409
- **Decisões**:
  - Não existe excluir, porque apagaria a referência dos empréstimos antigos.
  - A desativação confere o empréstimo aberto na própria instrução de `UPDATE`, para não falhar se um empréstimo entrar ao mesmo tempo.

## Atividades

- [ ] 1. Criar a lista com situação e o link na tela inicial, com teste (CA1)
- [ ] 2. Criar a inclusão, com testes de sucesso, tamanho e nome repetido (CA2, CA3)
- [ ] 3. Criar a renomeação, com testes de nome repetido e de ferramenta emprestada; explicar no `README.md` da raiz que, a partir daqui, só a lista de apartamentos é importada (CA3, CA4)
- [ ] 4. Criar desativar e reativar, com testes dos casos do CA5; testar também que a gravação do empréstimo, feita na 01, recusa ferramenta inativa (CA5)

## Verificação

```bash
npm test
npm run typecheck
npm run dev
```

Inclua "Furadeira 3", empreste, tente desativar e veja a recusa; devolva, desative e confirme que ela sumiu do formulário de empréstimo.

## Premissas

- Porteiro e zelador podem cadastrar.
- Depois desta demanda, a lista de ferramentas é mantida pela tela. Importar de novo o CSV de ferramentas recriaria com o nome antigo uma ferramenta renomeada; por isso, use só `npm run importar -- apartamentos`.

## Fora do escopo

- Foto, categoria, valor, etiqueta impressa e tela de apartamentos (a lista muda raramente; inclua o nome em `dados/apartamentos.csv` e use `npm run importar -- apartamentos`, com `--remote` para o site publicado).
