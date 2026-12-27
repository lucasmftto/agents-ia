---
id: "02"
titulo: Acesso protegido e no ar
tipo: funcionalidade
status: pronta
tamanho: M
depende_de: ["01"]
---

# 02 - Acesso protegido e no ar

> Para quem implementa: confira se as demandas em `depende_de` estão `concluida`. Leia antes o `README.md` desta pasta (tecnologia, convenções e decisões). Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

Porteiros e zelador precisam usar o sistema no celular e no PC da portaria. O site guarda nome e telefone de moradores, então só pode ir para a internet com controle de acesso. O PC é usado por vários porteiros, em turnos, e o registro precisa mostrar quem fez cada operação.

## Critérios de aceite

- **CA1** - Nada é visível sem entrar
  - Dado que não entrei, quando abro `/` ou `/emprestimos/novo`, então vou para `/entrar`
  - Dado que não entrei, quando envio `POST /emprestimos`, então vou para `/entrar` e nada é gravado
- **CA2** - Entrar com código
  - Dado o código `K7QM2-XR9TD` do João, quando digito `k7qm2xr9td`, então entro e vejo "Registrando como João" em todas as telas
  - Dado um código errado, quando envio, então recebo 401 com "Código inválido"
- **CA3** - Limite de tentativas
  - Dado 10 códigos errados do mesmo IP em 15 minutos, quando envio o 11º, mesmo correto, então recebo 429 com "Muitas tentativas. Tente de novo em 15 minutos"
- **CA4** - Trocar de pessoa no PC
  - Dado que João está no PC, quando Maria toca em "Trocar de pessoa" e digita o código dela, então a tela mostra "Registrando como Maria" e a sessão do João naquele PC deixa de valer
- **CA5** - Saber quem registrou
  - Dado que João emprestou "Escada" e Maria recebeu a devolução, quando consulto o empréstimo no banco, então ele guarda João na saída e Maria na volta
  - Dado "Escada" emprestada por João, quando abro `/`, então o item mostra "por João"
  - Dado um empréstimo anterior a esta demanda, quando abro `/`, então ele aparece sem o "por" e sem erro
- **CA6** - Criar e cancelar acesso
  - Dado o comando `npm run responsavel -- criar "João"`, quando rodo, então o código aparece uma única vez no terminal e o banco guarda só o hash
  - Dado João com sessão aberta, quando rodo `npm run responsavel -- cancelar "João"`, então a próxima página que ele abrir leva para `/entrar` e o código não entra mais
- **CA7** - No ar
  - Dado o endereço publicado, quando abro pelo celular, então entro, empresto e devolvo por HTTPS

## Orientação técnica

- **Onde mexer**: `src/app.tsx` e `src/emprestimos.ts` (criados na 01); novos `src/acesso.ts`, `src/telas/entrar.tsx`, `scripts/responsavel.mjs` e uma migração
- **Seguir o padrão de**: `scripts/importar.mjs`, inclusive a opção `--remote`, e os testes de rota da 01
- **Banco**:
  - `responsaveis`: `id`, `nome` (único, sem diferenciar maiúsculas), `codigo_hash` (único), `ativo`
  - `sessoes`: `token_hash`, `responsavel_id`, `expira_em`
  - `tentativas_entrada`: `ip`, `em`
  - `emprestimos`: novas colunas `emprestado_por` e `devolvido_por`, que aceitam nulo
- **Contrato**:
  - `GET /entrar`; `POST /entrar` com o campo `codigo`: 303, 401 ou 429
  - `POST /sair`: encerra a sessão e responde 303 para `/entrar`. É a ação de "Trocar de pessoa"
  - Cookie `sessao`: `HttpOnly`, `SameSite=Lax`, `Secure` quando o endereço for HTTPS, validade de 30 dias
- **Decisões**:
  - O código tem 10 caracteres aleatórios (gerador criptográfico), de um alfabeto de 32 símbolos sem os parecidos (I, L, O, U). Maiúsculas, hífen e espaços são ignorados na entrada. É curto o bastante para digitar a cada turno e inviável de adivinhar com o limite de tentativas.
  - Guarde só o SHA-256 do código e do token de sessão (32 bytes aleatórios). Hash lento de senha não cabe nos 10 ms de CPU do plano gratuito e não é necessário para valor aleatório.
  - A verificação de sessão vale para todas as rotas, exceto `/entrar`, para uma rota nova já nascer protegida.
  - POST de outra origem é recusado com o middleware `csrf` do Hono.
  - Código perdido: cancelar e criar de novo com o mesmo nome, que reativa a pessoa com outro código e preserva os registros antigos.

## Atividades

- [ ] 1. Criar a migração com as tabelas e colunas acima (CA2, CA5)
- [ ] 2. Criar `scripts/responsavel.mjs` com `criar` e `cancelar`, em banco local e com `--remote`; o cancelamento apaga as sessões da pessoa (CA6)
- [ ] 3. Criar entrada, sessão e bloqueio das rotas em `src/acesso.ts`, com testes de código certo, errado, cancelado e sessão vencida (CA1, CA2, CA6)
- [ ] 4. Limitar tentativas por IP (`CF-Connecting-IP`), com teste da 10ª, da 11ª e de depois de 15 minutos; apagar registros vencidos a cada tentativa (CA3)
- [ ] 5. Mostrar "Registrando como" e "Trocar de pessoa" no topo das telas, com teste de que a sessão anterior não vale mais (CA4)
- [ ] 6. Gravar e exibir quem registrou, com teste de empréstimo sem essa informação; adaptar os testes da 01 para entrar antes (CA5)
- [ ] 7. **Precisa do usuário**: criar a conta na Cloudflare, rodar `npx wrangler login` e fornecer as listas reais de ferramentas e apartamentos em `dados/` (CA7)
- [ ] 8. Publicar: `npx wrangler d1 create emprestimos`, colocar o `database_id` em `wrangler.jsonc`, aplicar as migrações e importar as listas com `--remote`, criar os acessos e rodar `npx wrangler deploy` (CA7)
- [ ] 9. Documentar no `README.md` da raiz como publicar, criar e cancelar acesso e restaurar o banco com `wrangler d1 time-travel restore` (CA6, CA7)

## Verificação

```bash
npm test
npm run typecheck
npm run dev
```

O `npm run dev` aplica as migrações. Pare-o, rode `npm run responsavel -- criar "Teste"` e ligue de novo. Entre com o código mostrado, empreste e veja "por Teste". No endereço publicado, abra uma janela anônima e confirme que `/` leva para `/entrar`; depois repita pelo celular o caminho entrar, emprestar e devolver.

## Premissas

- Cada porteiro digita o próprio código ao assumir o turno. Se isso atrapalhar a rotina, a alternativa é um código por aparelho, perdendo quem fez o registro.
- O endereço gratuito `workers.dev` serve; não há domínio próprio.

## Fora do escopo

- Tela para gerenciar responsáveis (são poucas pessoas; o comando basta), permissões diferentes por cargo, recuperação por e-mail.
- Se a atividade 7 não puder ser feita na sessão, conclua as outras, deixe 7 e 8 em aberto, mantenha `em-andamento` e avise o usuário.
