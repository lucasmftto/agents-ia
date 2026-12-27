# Empréstimo de ferramentas do condomínio

## Problema

O condomínio tem cerca de 40 ferramentas e 60 apartamentos, e controla os empréstimos num caderno. Ninguém sabe ao certo com quem está cada ferramenta, e quem pega demora a devolver ou não devolve. Ferramentas somem.

## Objetivo

O porteiro e o zelador registram saídas e voltas num site, pelo celular ou pelo PC da portaria. A qualquer momento a tela inicial responde: o que está fora, com qual apartamento, desde quando e o que está atrasado. Com as demandas 01, 02, 03 e 06 prontas, o caderno pode ser aposentado.

## Demandas

| Ordem | Demanda | Entrega | Tamanho | Depende de |
|---|---|---|---|---|
| 01 | [Emprestar, devolver e ver com quem está](01-emprestar-e-devolver.md) | Registro de saída e volta e lista do que está fora, em ambiente local | M | - |
| 02 | [Acesso protegido](02-acesso-protegido.md) | Entrada por código e registro de quem fez cada operação | M | 01 |
| 03 | [Prazo e atrasados](03-prazo-e-atrasados.md) | Prazo de 3 dias ajustável, atrasados no topo e aviso ao emprestar | P | 02 |
| 04 | [Cadastro de ferramentas](04-cadastro-de-ferramentas.md) | Incluir, renomear e desativar ferramentas pela tela | P | 02 |
| 05 | [Histórico](05-historico.md) | Quem já pegou cada ferramenta e o que cada apartamento já pegou | P | 02 |
| 06 | [Site no ar](06-site-no-ar.md) | Site publicado, com as listas e os acessos reais | P | 02, 03 |

As demandas 03, 04 e 05 dependem da 02 porque suas telas e seus testes já nascem com a entrada por código. A 06 depende de uma pessoa e não trava a 04 nem a 05, que podem vir antes ou depois dela.

## Como implementar

1. Leia este arquivo e depois só a demanda da vez.
2. Pegue a primeira com `status: pronta` cujas dependências estejam `concluida`. O status fica no topo de cada demanda, não nesta tabela.
3. Uma demanda por sessão. Siga as atividades, marque as concluídas e rode a verificação antes de mudar o status.
4. Se a implementação mudar uma decisão, atualize este arquivo e as demandas afetadas.
5. Textos de mensagens e aparência que não estiverem escritos ficam a critério de quem implementa.

## Contexto comum

- **Tecnologia**: TypeScript; Cloudflare Workers; banco Cloudflare D1 (SQLite); Hono, com páginas HTML geradas no servidor (`hono/jsx`) e formulários comuns; testes com Vitest e `@cloudflare/vitest-plugin`. Node 22.19 ou mais novo.
- **Comandos** (criados na demanda 01):
  - `npm run dev`: aplica as migrações no banco local e abre o site com `wrangler dev`
  - `npm test`: todos os testes, uma vez
  - `npm run typecheck`: `tsc --noEmit`
  - `npm run importar`: carrega as duas listas de `dados/` no banco local. Aceita o nome de uma lista e `--remote`, para o banco publicado: `npm run importar -- apartamentos --remote`
  - `npm run publicar` (criado na 06): testes, migrações no banco publicado e publicação, nessa ordem; para no primeiro erro
- **Convenções**:
  - Telas e mensagens em português, feitas primeiro para celular (360 px de largura, sem rolagem lateral).
  - Datas e horas gravadas em UTC, ISO 8601. Cálculo e exibição de dias em `America/Sao_Paulo`, no formato `dd/mm/aaaa`.
  - O relógio é recebido pela aplicação (`criarApp({ agora })`), para os testes escolherem a data. Não chame `new Date()` nas rotas.
  - POST que dá certo responde 303. Erro de validação responde 400 com o formulário preenchido e a mensagem ao lado do campo. Conflito responde 409 com o mesmo formulário e a mensagem.
  - Textos recebidos perdem os espaços das pontas e os repetidos no meio antes de validar.
  - Nomes de ferramenta, apartamento e responsável são comparados pela coluna `nome_chave`, calculada por `src/nomes.ts`: maiúsculas não contam, acentos contam ("PÁ" e "pá" são o mesmo nome; "pa" é outro). O `NOCASE` do SQLite não serve, porque ignora letras acentuadas. Listas por nome são ordenadas no código, com `Intl.Collator("pt-BR", { numeric: true })`.
  - No site, SQL sempre com parâmetros (`prepare().bind()`). Os scripts usam `wrangler d1 execute`, que não aceita parâmetros: ali, todo valor passa pela função de `scripts/banco.mjs` que dobra as aspas simples. Texto na tela sempre pelo JSX, que escapa HTML.
  - Migrações em `migrations/`, com o próximo número livre. Nunca altere uma migração já aplicada. Como o banco muda antes do site, a migração não pode quebrar a versão que está no ar.
- **Dados pessoais e segredos**: nome e telefone de moradores aparecem só para quem entrou no sistema. Nome, telefone, código, token e IP nunca vão para log nem para o endereço da página. Código e token ficam guardados só como hash.

## Decisões

| Decisão | Motivo | Alternativa descartada |
|---|---|---|
| Só porteiro e zelador usam o sistema | É como o caderno funciona, e evita cadastrar 60 apartamentos | Morador pede ou registra pelo celular |
| Cada peça é uma ferramenta com nome próprio ("Furadeira 1", "Furadeira 2") | Permite saber qual das duas furadeiras iguais sumiu | Um item com quantidade |
| Apartamento é escolhido de uma lista | Texto livre criaria "101", "apto 101" e "101A", e o aviso de atraso por apartamento falharia | Campo de texto |
| Atraso avisa, mas não impede novo empréstimo | Pedido do usuário | Bloquear o apartamento |
| Cloudflare Workers e D1 no plano gratuito | O usuário quer gastar quase nada. Limites consultados em 27/12/2026: 100 mil acessos e 100 mil linhas gravadas por dia, 5 GB, e volta do banco a qualquer minuto dos últimos 7 dias | Servidor próprio, com custo mensal e manutenção |
| Páginas geradas no servidor, sem framework de tela | São poucas telas de formulário; menos código e funciona em celular simples | Aplicação React com API separada |
| Entrada por código gerado, sem senha escolhida | Não há senha fraca nem recuperação por e-mail. Código aleatório dispensa hash lento, que estouraria os 10 ms de CPU do plano gratuito | E-mail e senha |

## Definição de pronto

- Critérios de aceite atendidos, cada um com teste automatizado ou verificação descrita.
- `npm test` e `npm run typecheck` passam, incluindo os testes das demandas anteriores.
- Telas novas conferidas em 360 px de largura e no computador.
- Se a demanda 06 já estiver `concluida`, a mudança foi para o ar com `npm run publicar`, com o ok do usuário, e foi conferida no endereço publicado.

## Premissas

- **Lista de apartamentos e ferramentas**: o usuário ainda vai fornecer as listas reais. Até lá, o desenvolvimento usa exemplos. Elas são necessárias para publicar (demanda 06).
- **Dados do morador**: só apartamento, nome e telefone opcional. Se for preciso documento, mudam o formulário da 01 e o cuidado com dados pessoais.
- **Guarda dos dados**: nome e telefone ficam sem prazo para apagar e legíveis no banco, protegidos pelo acesso à conta da Cloudflare. Prazo ou cifra é decisão do condomínio; se houver, decida antes da 06.
- **Porteiro e zelador têm as mesmas permissões.** Se só o zelador puder cadastrar ferramentas, muda a 04.
- **Dias corridos** no prazo, contando fim de semana e feriado.

## Fora do escopo

- Multa ou cobrança, reserva antecipada, aviso por WhatsApp, aplicativo de loja e acesso dos moradores.

## Mais adiante

- Registrar o estado da ferramenta na saída e na volta, com foto.
- Prorrogar o prazo de um empréstimo em andamento.
