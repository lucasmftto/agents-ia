---
id: "01"
titulo: Emprestar, devolver e ver com quem está
tipo: projeto
status: pronta
tamanho: M
depende_de: []
---

# 01 - Emprestar, devolver e ver com quem está

> Para quem implementa: leia antes o `README.md` desta pasta. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

O porteiro precisa saber com quem está cada ferramenta sem decifrar o caderno. Esta demanda cria o projeto e o caminho completo mais simples: registrar a saída, ver o que está fora e registrar a volta. Roda só localmente; o controle de acesso vem na 02 e a publicação, na 06.

## Critérios de aceite

- **CA1** - Registrar um empréstimo
  - Dado "Furadeira 1" disponível, quando registro apartamento 101, morador "Ana Souza" e telefone vazio, então volto para `/` e vejo "Furadeira 1", "101", "Ana Souza" e a data de hoje
- **CA2** - Dados obrigatórios
  - Dado o formulário sem morador (vazio ou só espaços), quando envio, então recebo 400, a mensagem "Informe o nome do morador", os outros campos preenchidos, e nada é gravado
  - Dado morador com 81 caracteres, telefone com 21, ou ferramenta ou apartamento que não existe ou está inativo, quando envio, então recebo 400 e nada é gravado
- **CA3** - Uma ferramenta só pode estar com uma pessoa
  - Dado "Furadeira 1" emprestada ao 101, quando abro o formulário, então ela não aparece e "Furadeira 2" aparece
  - Dado dois formulários abertos com "Furadeira 1", quando ambos são enviados, então o primeiro é gravado e o segundo recebe 409 com "Furadeira 1 já está emprestada", os outros campos preenchidos e a ferramenta por escolher
- **CA4** - Devolver
  - Dado "Furadeira 1" emprestada, quando toco em "Devolver" e confirmo, então ela sai da lista e volta a aparecer no formulário
  - Dado um empréstimo já devolvido, quando a devolução é enviada de novo, então recebo 303 para `/` e a data original de devolução não muda
  - Dado um empréstimo que não existe, quando envio a devolução, então recebo 404
- **CA5** - Lista clara
  - Dado empréstimos feitos em 10/03 e 12/03, quando abro `/`, então o de 10/03 aparece primeiro
  - Dado nenhum empréstimo aberto, quando abro `/`, então vejo "Nenhuma ferramenta emprestada"
- **CA6** - Carregar as listas iniciais
  - Dado `dados/ferramentas.csv` com 3 nomes, quando rodo `npm run importar` duas vezes, então o banco tem 3 ferramentas, sem repetição
  - Dado o nome "Chave d'água", quando importo, então ele é gravado igual; dado "PÁ" quando já existe "pá", então é ignorado
  - Dado `npm run importar -- apartamentos`, então só os apartamentos são carregados
  - Dado um nome com mais de 60 caracteres, então o comando termina com erro, diz a linha e nada é gravado

## Orientação técnica

- **Onde mexer** (tudo novo; a pasta do projeto está vazia):
  - `package.json`, `tsconfig.json`, `wrangler.jsonc`, `vitest.config.ts`, `.gitignore`
  - `migrations/0001_inicial.sql`
  - `src/index.tsx` (exporta o Worker), `src/app.tsx` (`criarApp({ agora })` e rotas), `src/emprestimos.ts` (acesso ao banco), `src/datas.ts`, `src/nomes.ts`, `src/telas/`
  - `scripts/banco.mjs` (chama o `wrangler` e escapa valores), `scripts/importar.mjs`, `dados/ferramentas.csv`, `dados/apartamentos.csv`
  - `test/`
- **Banco**:
  - `ferramentas`: `id`, `nome`, `nome_chave` (único), `ativa` (padrão 1)
  - `apartamentos`: `id`, `nome`, `nome_chave` (único)
  - `emprestimos`: `id`, `ferramenta_id`, `apartamento_id`, `morador`, `telefone` (opcional), `emprestado_em`, `devolvido_em` (nulo enquanto estiver fora)
  - Índice único em `emprestimos(ferramenta_id)` só onde `devolvido_em IS NULL`
- **Contrato**:
  - `GET /`: lista do que está fora, com botão "Devolver" em cada item e botão "Emprestar"
  - `GET /emprestimos/novo`: formulário só com ferramentas ativas e disponíveis
  - `POST /emprestimos`: `ferramenta_id`, `apartamento_id`, `morador` (1 a 80 caracteres), `telefone` (opcional, até 20). Responde 303, 400 ou 409
  - `POST /emprestimos/:id/devolucao`: 303 ou 404
  - CSV: UTF-8, cabeçalho `nome`, um nome por linha, até 60 caracteres. Marca de início do Excel (BOM) e linhas vazias são ignoradas; nome entre aspas é aceito
- **Decisões**:
  - O índice único parcial garante o CA3, porque consultar antes de gravar falha com dois envios ao mesmo tempo. Trate a violação como 409.
  - Grave o empréstimo com `INSERT ... SELECT ... WHERE ativa = 1`: conferir antes e gravar depois deixaria emprestar uma ferramenta desativada no intervalo. Nenhuma linha gravada significa 400.
  - A devolução é um único `UPDATE ... WHERE id = ? AND devolvido_em IS NULL`, para a segunda não mudar nada da primeira.
  - Os scripts importam `src/nomes.ts` direto, para site e script calcularem a mesma `nome_chave`. O Node 22.19 executa TypeScript simples sem compilar.
  - A importação ignora nomes que já existem e não apaga nada, para poder ser repetida com segurança.
  - "Devolver" pede confirmação no navegador, porque um toque errado no celular apagaria a informação de quem está com a ferramenta.
- **Referências**: [Vitest na Cloudflare](https://developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/) e [ajuda para testes com D1](https://developers.cloudflare.com/workers/testing/vitest-integration/test-apis/). Use `@cloudflare/vitest-plugin`; exemplos com `@cloudflare/vitest-pool-workers` e `SELF` são da versão anterior.

## Atividades

- [ ] 1. Criar o projeto com os comandos do `README.md` do refinamento e um teste que abre `/` e recebe 200 (CA5)
- [ ] 2. Criar `migrations/0001_inicial.sql` e a preparação dos testes, que aplica as migrações e deixa o banco limpo em cada teste (CA1, CA3)
- [ ] 3. Criar `src/nomes.ts`, com teste de acento e espaços; `scripts/banco.mjs`, `scripts/importar.mjs` e os CSV de exemplo, com "Furadeira 1", "Furadeira 2", "Escada" e os apartamentos 101 a 104; conferir os casos do CA6 pelos comandos (CA6)
- [ ] 4. Criar `src/datas.ts` com a exibição em `America/Sao_Paulo`, com teste de `2026-03-11T01:30:00Z` exibido como 10/03/2026 (CA1)
- [ ] 5. Criar formulário e gravação do empréstimo, com testes de sucesso, de cada erro de validação e de dois envios da mesma ferramenta (CA1, CA2, CA3)
- [ ] 6. Criar a lista inicial, com testes de ordem e de lista vazia (CA5)
- [ ] 7. Criar a devolução, com testes de sucesso, repetição e inexistente (CA4)
- [ ] 8. Escrever o `README.md` da raiz do projeto: como instalar, rodar, testar e importar as listas (CA6)

## Verificação

```bash
npm install
npm test
npm run typecheck
npm run dev
```

Pare o `npm run dev`, rode `npm run importar` duas vezes e confira que há 3 ferramentas:

```bash
npx wrangler d1 execute emprestimos --local --command "SELECT COUNT(*) AS total FROM ferramentas"
```

Com `npm run dev` de novo, empreste "Furadeira 1" ao 101, veja o item na lista, devolva e veja a lista vazia. Repita com a janela em 360 px.

## Premissas

- O banco se chama `emprestimos` em `wrangler.jsonc`.
- Corrigir um empréstimo errado é devolver e registrar de novo. Não há edição.

## Fora do escopo

- Login (02), prazo (03), telas de cadastro (04), histórico (05) e publicação (06). Os empréstimos devolvidos já ficam no banco para a 05.
