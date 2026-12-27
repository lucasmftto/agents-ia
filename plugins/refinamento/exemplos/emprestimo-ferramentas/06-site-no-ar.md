---
id: "06"
titulo: Site no ar
tipo: funcionalidade
status: pronta
tamanho: P
depende_de: ["02", "03"]
---

# 06 - Site no ar

> Para quem implementa: leia antes o `README.md` desta pasta. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

O sistema só substitui o caderno quando o porteiro consegue usá-lo no celular e no PC da portaria. Esta demanda também deixa um comando único para as próximas mudanças chegarem ao site.

## Critérios de aceite

- **CA1** - Funciona pela internet
  - Dado o endereço publicado, quando abro pelo celular, então entro, empresto e devolvo por HTTPS
- **CA2** - Nada é visível sem entrar
  - Dada uma janela anônima, quando abro `/` no endereço publicado, então vou para `/entrar`
- **CA3** - Dados reais
  - Dadas as listas do condomínio, quando abro o formulário publicado, então vejo as ferramentas e os apartamentos reais, sem os de exemplo
- **CA4** - O que já estava fora entra no sistema
  - Dada uma ferramenta ainda aberta no caderno, quando o condomínio começa a usar o site, então ela aparece na tela inicial com o apartamento certo, e não como disponível
- **CA5** - Publicar de novo com um comando
  - Dado um teste que falha, quando rodo `npm run publicar`, então nada muda no banco nem no site
  - Dado tudo certo, quando rodo, então as migrações pendentes são aplicadas no banco publicado e depois o site é atualizado

## Orientação técnica

- **Onde mexer**: `package.json`, `wrangler.jsonc`, `dados/` e o `README.md` da raiz
- **Contrato**: `npm run publicar` roda, parando no primeiro erro, `npm test`, `npm run typecheck`, `wrangler d1 migrations apply emprestimos --remote` e `wrangler deploy`
- **Decisões**:
  - Migração antes do site, porque o código novo precisa das colunas novas.
  - Se a publicação falhar depois da migração, o site antigo continua funcionando, pela regra de migrações do `README.md`. Corrija e rode de novo.
  - O usuário cria os acessos no terminal dele, para os códigos não ficarem registrados na conversa com o agente.

## Atividades

- [ ] 1. Criar `npm run publicar` e conferir, com um teste quebrado de propósito e depois desfeito, que ele para antes de mexer no banco (CA5)
- [ ] 2. [usuário] Criar a conta na Cloudflare, rodar `npx wrangler login` e pôr as listas reais em `dados/ferramentas.csv` e `dados/apartamentos.csv`, no lugar das de exemplo (CA1, CA3)
- [ ] 3. Rodar `npx wrangler d1 create emprestimos`, pôr o `database_id` em `wrangler.jsonc`, rodar `npm run publicar` e depois `npm run importar -- --remote` (CA1, CA2, CA3, CA5)
- [ ] 4. [usuário] Rodar no próprio terminal `npm run responsavel -- criar "Nome" --remote` para cada porteiro e para o zelador, e entregar cada código à pessoa (CA1)
- [ ] 5. [usuário] Registrar pelo site cada empréstimo ainda aberto no caderno e guardar o caderno até essas ferramentas voltarem (CA4)
- [ ] 6. Documentar no `README.md` da raiz como publicar, criar e cancelar acesso no site publicado e restaurar o banco com `npx wrangler d1 time-travel restore emprestimos --timestamp=...`, avisando que restaurar desfaz tudo o que foi registrado depois (CA5)

## Verificação

```bash
npm run publicar
```

No endereço mostrado, abra uma janela anônima e veja que `/` leva para `/entrar`. Peça ao usuário para entrar pelo celular, emprestar uma ferramenta e devolvê-la.

## Premissas

- Empréstimos vindos do caderno ficam com a data do registro, e o prazo recomeça: um atraso antigo aparece como em dia. A data original fica só no caderno. Se ela precisar aparecer no site, decida antes da 01, porque muda o formulário.
- O endereço gratuito `workers.dev` serve; não há domínio próprio.
- O plano gratuito permite restaurar o banco até 7 dias atrás. Não há outra cópia de segurança.

## Fora do escopo

- Publicação automática a cada mudança, domínio próprio e ambiente de homologação.
