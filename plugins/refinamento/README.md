# refinamento

Skill para o Claude Code que transforma uma ideia, uma funcionalidade ou um bug em demandas prontas para outro agente implementar.

Ela lê o projeto, faz as perguntas que mudam o resultado, divide o trabalho em entregas e grava arquivos `.md` com critérios de aceite e lista de atividades. Antes de entregar, pede a um subagente que não participou da escrita uma revisão em busca de lacunas entre as demandas. Não altera o código.

## Instalar

```bash
claude plugin marketplace add lucasmftto/agents-ia
```

```bash
claude plugin install refinamento@agents-ia
```

Para atualizar:

```bash
claude plugin marketplace update agents-ia
```

```bash
claude plugin update refinamento@agents-ia
```

Reinicie a sessão depois. Uma versão nova só chega quando o campo `version` de `.claude-plugin/plugin.json` muda.

## Usar

```
/refinamento:refinar quero um sistema para controlar empréstimo de ferramentas do condomínio
/refinamento:refinar pedido de R$ 500,00 exatos não recebe o desconto
```

Também funciona pedindo em texto normal: "refina essa ideia", "quebra isso em demandas".

## O que ela gera

```
refinamento/<nome-curto>/
├── README.md         # problema, objetivo, ordem, decisões (com duas ou mais demandas)
├── 01-<entrega>.md   # critérios de aceite, orientação técnica, atividades, verificação
└── 02-<entrega>.md
```

Um bug simples gera um arquivo só. Se o projeto tiver a pasta `openspec/`, ou se você pedir, cada demanda vira uma mudança do [OpenSpec](https://github.com/Fission-AI/OpenSpec), para implementar com `/opsx:apply`.

Para implementar, abra uma sessão nova:

```
Implemente a demanda refinamento/<nome-curto>/01-<entrega>.md
```

O andamento fica no próprio arquivo: `pronta`, `bloqueada`, `em-andamento` ou `concluida`.

Veja exemplos em [exemplos/](exemplos/):

- [Bug](exemplos/desconto-500-exatos/01-desconto-em-pedido-de-500-exatos.md)
- [Funcionalidade simples](exemplos/listar-pedidos-cliente/01-listar-pedidos-do-cliente.md)
- [Projeto novo](exemplos/emprestimo-ferramentas/README.md)
- [Projeto novo complexo](exemplos/agendamento-clinicas/README.md)

Os dois projetos foram gerados por uma versão anterior e corrigidos depois com a revisão cruzada.

## Requisitos

- Claude Code.
- Node.js, para conferir os arquivos gerados. Sem ele, a conferência é manual.
- OpenSpec, só se você for usar esse formato.

## Em que se baseia

- [Guia do Scrum](https://scrumguides.org/scrum-guide.html): refinamento contínuo, itens pequenos o bastante para concluir, definição de pronto.
- [Guia de divisão de histórias da Humanizing Work](https://www.humanizingwork.com/the-humanizing-work-guide-to-splitting-user-stories/) e [SPIDR](https://www.mountaingoatsoftware.com/blog/five-simple-but-powerful-ways-to-split-user-stories): como cortar em entregas.
- [Example Mapping](https://cucumber.io/blog/bdd/example-mapping-introduction/): regras, exemplos e dúvidas.
- Guias de bugs da [Mozilla](https://bugzilla.mozilla.org/page.cgi?id=bug-writing.html) e do [Ruby](https://docs.ruby-lang.org/en/3.2/bug_triaging_rdoc.html): reproduzir, separar fato de suposição, um bug por relato.

O Guia do Scrum não define "Definition of Ready" nem critérios de aceite. São práticas de mercado que a skill acrescenta.

## Desenvolver

Rode dentro desta pasta:

```bash
node --test tests/validar.test.mjs
```

```bash
claude plugin validate . --strict
```

Os cenários de avaliação ficam em `evals/`.
