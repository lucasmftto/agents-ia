# agents-ia

Plugins e instruções que uso para desenvolver com agentes de IA.

| Pasta | O que tem | Para qual ferramenta |
|---|---|---|
| [plugins/refinamento](plugins/refinamento/README.md) | Skill que transforma uma ideia ou um bug em demandas prontas para implementar | Claude Code |
| [copilot](copilot/) | Instruções de Java, Spring e MongoDB | GitHub Copilot |

## Instalar os plugins no Claude Code

```bash
claude plugin marketplace add lucasmftto/agents-ia
```

```bash
claude plugin install refinamento@agents-ia
```

Abra uma sessão nova e use `/refinamento:refinar <ideia ou bug>`, ou peça em texto normal: "refina essa ideia".

## Usar as instruções no Copilot

Copie para o projeto onde vai usar:

- `copilot/copilot-instructions.md` para `.github/copilot-instructions.md`
- os arquivos `*.instructions.md` para `.github/instructions/`

## Adicionar outro plugin

1. Crie `plugins/<nome>/.claude-plugin/plugin.json` e as skills em `plugins/<nome>/skills/<skill>/SKILL.md`.
2. Acrescente o plugin em `.claude-plugin/marketplace.json`, com `"source": "./plugins/<nome>"`.
3. Confira com `claude plugin validate . --strict`.

Ao mudar um plugin, aumente o `version` do `plugin.json` dele. Sem isso, quem já instalou não recebe a atualização.
