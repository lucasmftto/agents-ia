---
name: refinar
description: Refina uma ideia de projeto, funcionalidade, melhoria ou bug antes do código - investiga, faz perguntas, divide em demandas com critérios de aceite e lista de atividades, e grava arquivos .md (ou mudanças OpenSpec) que outro agente lê e implementa. Use sempre que o usuário quiser refinar, detalhar, planejar, especificar ou quebrar trabalho em demandas, tarefas, histórias ou backlog; quando trouxer uma ideia ainda vaga ("quero criar um app de...", "pensei em um sistema que..."); ou quando quiser analisar e documentar um bug para corrigir depois. Não use quando ele pedir para implementar ou corrigir agora, nem para revisar código pronto.
argument-hint: "[ideia, funcionalidade ou bug]"
allowed-tools: Read Glob Grep Bash(node "${CLAUDE_SKILL_DIR}/scripts/validar.mjs" *) Bash(openspec new change *) Bash(openspec instructions *) Bash(openspec validate *) Bash(openspec list *) Bash(openspec --version)
---

# Refinar

Pedido: $ARGUMENTS

Transforme o pedido em demandas que outro agente consiga implementar **sem ter visto esta conversa**. Esse agente só terá os arquivos e o código: tudo que foi decidido aqui e não foi escrito se perde, e o que ficou ambíguo ele vai adivinhar.

O resultado é só documentação. Não altere código do projeto, mesmo que a correção pareça óbvia: o usuário quer revisar o refinamento antes. Para reproduzir um bug ou conferir uma decisão técnica, rode o que já existe ou experimente em uma pasta temporária fora do projeto.

## 1. Entender o terreno

Leia antes de perguntar; pergunta que o código responde gasta a paciência do usuário.

- Instruções do projeto (`CLAUDE.md`, `AGENTS.md`, `README`), manifesto de dependências, estrutura de pastas.
- O código que o pedido toca: onde a mudança entra, que padrão os vizinhos seguem, que testes existem e com que comando rodam.
- Se a aplicação sobe e os testes rodam hoje. Se não rodam, ou se você não conseguiu verificar, isso entra no refinamento: quem implementa vai tropeçar nisso primeiro.
- `refinamento/` e `openspec/`, se existirem, para não repetir nem contradizer trabalho anterior.

Pasta vazia é projeto novo: siga para as perguntas.

Depois escolha o porte:

| Porte | Sinal | Caminho |
|---|---|---|
| **Pequeno** | Bug, ajuste ou melhoria que cabe em uma demanda | Poucas perguntas ou nenhuma, um arquivo |
| **Grande** | Projeto novo ou funcionalidade com várias entregas | Perguntas, divisão aprovada pelo usuário, pasta com índice |

Para bug, leia [references/bug.md](references/bug.md) agora e, com uma demanda só, pule a seção 3.

## 2. Perguntar

Pergunte o que muda **o que será construído ou como será dividido**. O resto, decida e registre como premissa.

- Use a ferramenta de perguntas (`AskUserQuestion`) quando existir: até 4 por rodada, opções concretas, a recomendada primeiro.
- Comece pelo que elimina mais trabalho: problema e usuário, menor versão útil, fora do escopo. Depois regras e casos de erro. Tecnologia só quando o projeto ainda não a define.
- Para cada regra importante, peça ou proponha um exemplo com valores reais. "Desconto para pedidos grandes" parece claro até perguntar se R$ 500,00 exatos entram.
- Pare quando as respostas deixarem de mudar as demandas. Em geral, uma rodada para porte pequeno e duas ou três para grande.

**Quando o pedido supõe algo que não existe** (fala em "admin", mas não há login; o cliente "acompanha", mas não há tela), pergunte se entra agora. Sem resposta, deixe fora, registre como premissa com o risco concreto e coloque no topo da entrega, dizendo se sem isso o problema continua sem solução. O que foi pedido com todas as letras, como "mandar um e-mail", entra, mesmo que a base ainda não exista. Se depende de algo que ele excluiu ("aprova pelo link", mas "só a API"), entregue a parte possível e diga no topo da entrega o que falta.

Exceção: se o pedido expõe à internet dados pessoais, dinheiro ou ações da equipe, a proteção mínima entra, mesmo sem ter sido pedida. Escolha a mais simples que resolva e registre como premissa.

**Tecnologia sem preferência do usuário**: proponha uma, com motivo e custo. Confira versões, limites e preços na documentação atual; o que você lembra pode ter mudado.

Em projeto novo ou regra de negócio confusa, consulte [references/perguntas.md](references/perguntas.md).

**Sem poder perguntar** (execução automática, ou o usuário pediu para seguir), não pare: adote a opção mais simples e reversível e registre como premissa. Se errar a premissa jogaria fora a demanda inteira, marque a demanda como `bloqueada` e escreva a pergunta nela.

## 3. Dividir em demandas

Cada demanda entrega algo que se pode ver funcionando, atravessando as camadas necessárias. "Criar as tabelas", "criar a API" e "criar as telas" são camadas: nenhuma funciona sozinha e os erros de integração só aparecem no fim. Prefira "cliente se cadastra com e-mail e senha" e depois "cliente recupera a senha".

- A primeira demanda é o caminho mais simples de ponta a ponta. Em projeto novo, inclui o mínimo de estrutura para rodar e testar; se também precisar de login e cadastros, avalie separá-los.
- Uma demanda deve caber em uma sessão de trabalho de um agente: **P** até 2h, **M** 2 a 4h, **G** 4 a 8h de trabalho humano equivalente. Acima de G, divida. Mais de 8 atividades costuma ser sinal disso.
- "Alguém" inclui o administrador, a operação ou outro sistema, não só o cliente final. Se uma parte pode ser usada ou verificada sozinha por um deles, ela é uma demanda: cadastrar o cupom é uma, usar o cupom no pedido é outra. Entregas menores são mais fáceis de revisar e de refazer.
- Junte só o que não dá para verificar separado. Uma tabela sem nada que a use não é demanda.
- Dependência só quando uma realmente precisa do resultado da outra.
- Investigação vira demanda própria só quando a dúvida é técnica e impede dividir o resto. Os critérios dela são as perguntas a responder.

Se a divisão não estiver evidente, consulte [references/divisao.md](references/divisao.md).

**No porte grande, mostre a divisão antes de escrever os arquivos**: título, entrega em uma frase, tamanho e dependências de cada demanda, mais o que ficou de fora. Ajustar uma lista é barato; reescrever oito arquivos, não. Sem poder perguntar, siga adiante. Se algo mudar depois da aprovação, diga na entrega.

Em produto com muita incerteza, detalhe só as primeiras demandas e liste o restante em "Mais adiante" no índice. Detalhar o que o aprendizado das primeiras vai mudar é desperdício.

## 4. Escrever

Escreva no idioma do usuário. Com duas ou mais demandas, leia antes [references/revisao.md](references/revisao.md): é mais barato evitar as lacunas do que achá-las depois. Escolha o formato:

- **OpenSpec**, se o projeto já tem a pasta `openspec/` ou o usuário pediu: siga [references/openspec.md](references/openspec.md).
- **Markdown simples**, nos demais casos:

```
refinamento/<nome-curto>/
├── README.md          # índice; só com duas ou mais demandas
├── 01-<entrega>.md    # uma demanda por arquivo
└── 02-<entrega>.md
```

Modelos do Markdown simples: [assets/demanda.md](assets/demanda.md) e [assets/indice.md](assets/indice.md). Seções marcadas como opcionais saem inteiras quando não têm conteúdo.

O que faz uma demanda funcionar nas mãos de outro agente:

- **Critérios de aceite observáveis, com valores.** "Valida o e-mail" não se testa. "Com `ana@`, responde 400 e não grava nada" se testa. Cubra o caminho feliz e os erros que importam.
- **Atividades com lugar e resultado.** Diga o arquivo ou componente, o que muda e qual critério atende: `- [ ] Rejeitar e-mail repetido em ClienteService, com teste (CA2)`. O teste faz parte da atividade.
- **Atividades humanas marcadas.** O que só uma pessoa pode fazer (criar conta, fornecer senha ou dados) começa com `[usuário]`, para o agente saber que deve pedir e esperar. Use só quando a demanda não puder terminar sem isso. O que só faz falta para publicar vai em "Antes de colocar no ar", no índice ou na própria demanda.
- **Ponteiros reais.** Cite caminhos que você abriu e o arquivo que serve de modelo. Para o que ainda não existe, diga que é novo ou em qual demanda será criado.
- **O que fica livre, dito como livre.** Textos de mensagem, ordem de lista e aparência que não foram definidos: escreva que a escolha é de quem implementa. Assim ele sabe que não é esquecimento.
- **Decisão com motivo.** Sem o motivo, o próximo agente a desfaz ao encontrar a primeira dificuldade.
- **O quê, não o código pronto.** Contratos (rota, campos, status, formato de mensagem) sim; corpo de método não.
- **Comando de verificação** que você rodou, ou que a própria demanda cria. Se existe mas não rodou aqui, diga isso e por quê.
- **Cada coisa em um lugar.** Decisão ou premissa que vale para várias demandas fica no índice; a que vale para uma, nela.

Separe fato de suposição: o que você não verificou vai em "Premissas", nunca como afirmação.

## 5. Conferir

No formato Markdown, rode e corrija o que aparecer:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/validar.mjs" refinamento/<nome-curto>
```

Sem Node, confira à mão: todo critério citado em alguma atividade, dependências existentes e sem ciclo, nenhum texto de modelo esquecido.

O script só vê a forma. Releia cada demanda como se fosse quem vai implementar, sem esta conversa: onde você teria que adivinhar? Resolva, pergunte ou registre como premissa. Confira também a ordem dos comandos de verificação.

Com duas ou mais demandas, em qualquer formato, faça a revisão de [references/revisao.md](references/revisao.md) antes de entregar. É ali que aparecem os erros que o validador não vê: uma demanda que usa o que só outra cria, falha sem destino, conta que não fecha, dado pessoal sem proteção definida. Vale também para uma demanda só que receba eventos de fora, trate dinheiro ou dados pessoais.

## 6. Entregar

Responda curto: onde estão os arquivos, as demandas em ordem com o tamanho, as premissas que o usuário precisa confirmar e o que está bloqueado. Termine com a frase para começar em uma sessão nova, por exemplo: `Implemente a demanda refinamento/<nome-curto>/01-<entrega>.md` ou, em OpenSpec, `Implemente a mudança openspec/changes/<nome>, seguindo o tasks.md`. Não comece a implementar.
