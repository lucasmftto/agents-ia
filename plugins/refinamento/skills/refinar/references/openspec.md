# Gravar no formato OpenSpec

Neste formato, não use `assets/demanda.md` nem o `validar.mjs`.

Cada demanda vira uma mudança em `openspec/changes/<nome>/`. A lista de atividades é o `tasks.md`. O comando `/opsx:apply` lê e marca esse arquivo, mas só existe se o projeto foi iniciado com ele; veja se há `.claude/commands/opsx/`.

## Antes

- Confirme com `openspec --version`. Se o comando faltar, avise o usuário e use o Markdown simples, ou grave os mesmos arquivos à mão se ele preferir.
- Se o projeto não tem `openspec/`, não rode `openspec init` sem autorização: ele também cria arquivos na configuração da ferramenta de IA.
- Leia `openspec/config.yaml`, `openspec/specs/` e `openspec list` para usar as capacidades que já existem.

## Para cada demanda, na ordem

1. `openspec new change <nome>`, com nome curto em minúsculas e hífens, sem número: `cadastro-cliente`.
2. Para cada artefato (`proposal`, `specs`, `design`, `tasks`), rode `openspec instructions <artefato> --change <nome>` e siga o formato que ele devolver. O comando reflete a versão instalada e as regras do projeto, então vale mais que este arquivo.
3. `openspec validate <nome> --strict`, e corrija.

O que vai em cada um:

| Da demanda | Arquivo |
|---|---|
| Motivo e escopo | `proposal.md` |
| Premissas e fora do escopo | `proposal.md`, como `###` dentro de "What Changes" |
| Tamanho e dependências | `proposal.md`, em "Impact" |
| Critérios de aceite | `specs/<capacidade>/spec.md` |
| Decisões, contratos, causa do bug, arquivos-modelo | `design.md` (dispensável se não houver decisão) |
| Atividades e comando de verificação | `tasks.md` |

## Cuidados

- Escreva o texto no idioma do usuário, mas mantenha em inglês o que a ferramenta lê: títulos como `## ADDED Requirements`, `### Requirement:`, `#### Scenario:` e as palavras `SHALL`, `WHEN`, `THEN`. Exemplo: "O sistema SHALL recusar e-mail repetido."
- **Dependência entre mudanças não é verificada.** O `validate` olha uma por vez, e o problema só aparece no `archive`. Se a demanda 2 altera um requisito que a 1 cria, use `MODIFIED` com o texto completo e escreva em "Impact" que a 1 precisa ser arquivada antes. Se ela só acrescenta, use `ADDED` com outro nome de requisito. Para conferir, copie `openspec/` para uma pasta temporária e rode `openspec archive <nome> -y` nas cópias, na ordem.
- Bug que faz o sistema descumprir uma especificação existente não muda requisito: acrescente um cenário com `MODIFIED`, copiando o requisito inteiro. Sem especificação existente, descreva o comportamento correto com `ADDED`.
- Se nada observável muda (refatoração, ferramenta), use `skip_specs: true` no `.openspec.yaml` da mudança em vez de inventar requisito.
- As instruções do OpenSpec mandam perguntar em vez de supor. Quando não houver a quem perguntar, vale a regra da skill: premissa registrada, ou bloqueio.
- Pergunta que bloqueia: escreva no topo do `proposal.md`, em `## Bloqueio`, e avise na entrega.

## Índice

Com duas ou mais demandas, crie também `refinamento/<nome-curto>/README.md` a partir de [../assets/indice.md](../assets/indice.md), citando cada mudança pelo nome, sem link, porque `archive` move a pasta. O OpenSpec não guarda a visão do conjunto nem a ordem. Na seção "Como implementar", troque as instruções por: implementar cada mudança seguindo o `tasks.md` dela (ou `/opsx:apply <nome>`, se existir), na ordem da tabela, e arquivar cada mudança antes de começar a que depende dela. O andamento aparece em `openspec list`; não há campo de status.

Premissa que vale para todas as mudanças fica no índice, e cada `proposal.md` cita o caminho dele: quem abrir só a mudança precisa chegar lá.
