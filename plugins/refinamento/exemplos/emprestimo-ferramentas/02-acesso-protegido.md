---
id: "02"
titulo: Acesso protegido
tipo: funcionalidade
status: pronta
tamanho: M
depende_de: ["01"]
---

# 02 - Acesso protegido

> Para quem implementa: leia antes o `README.md` desta pasta. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

Porteiros e zelador precisam usar o sistema no celular e no PC da portaria. O site guarda nome e telefone de moradores, então só pode ir para a internet (demanda 06) com controle de acesso. O PC é usado por vários porteiros, em turnos, e o registro precisa mostrar quem fez cada operação.

## Critérios de aceite

- **CA1** - Nada é visível sem entrar
  - Dado que não entrei, quando abro `/` ou `/emprestimos/novo`, então vou para `/entrar`
  - Dado que não entrei, quando envio `POST /emprestimos`, então vou para `/entrar` e nada é gravado
- **CA2** - Entrar com código
  - Dado o código `K7QM2-XR9TD` do João, quando digito `k7qm2xr9td`, então entro e vejo "Registrando como João" em todas as telas
  - Dado um código errado, quando envio, então recebo 401 com "Código inválido"
- **CA3** - Limite de tentativas
  - Dado 10 códigos errados do mesmo IP em 15 minutos, quando envio o 11º, mesmo correto, então recebo 429 com "Muitas tentativas. Tente de novo em até 15 minutos"
  - Dado o bloqueio, quando o mais antigo dos 10 erros completa 15 minutos, então posso tentar de novo; envios recusados com 429 não contam como erro
  - Dado 9 erros, quando entro com o código certo, então os 9 continuam contando
  - Dado 20 códigos errados enviados ao mesmo tempo, então no máximo 10 são conferidos
- **CA4** - Trocar de pessoa no PC
  - Dado que João está no PC, quando Maria toca em "Trocar de pessoa" e digita o código dela, então a tela mostra "Registrando como Maria" e a sessão do João naquele PC deixa de valer
- **CA5** - Saber quem registrou
  - Dado que João emprestou "Escada" e Maria recebeu a devolução, quando consulto o empréstimo no banco, então ele guarda João na saída e Maria na volta; se João enviar a mesma devolução de novo, continua Maria
  - Dado "Escada" emprestada por João, quando abro `/`, então o item mostra "por João"
  - Dado um empréstimo anterior a esta demanda, quando abro `/`, então ele aparece sem o "por" e sem erro
- **CA6** - Criar e cancelar acesso
  - Dado o comando `npm run responsavel -- criar "João"`, quando rodo, então o código aparece uma única vez no terminal e o banco guarda só o hash
  - Dado João com sessão aberta, quando rodo `npm run responsavel -- cancelar "João"`, então a próxima página que ele abrir leva para `/entrar` e o código não entra mais
  - Dado João ativo, quando rodo `criar "joão"`, então o comando termina com erro, sem mudar o código dele
  - Dado João cancelado, quando rodo `criar "João"`, então ele volta com um código novo
  - Dado um nome que não existe ou já cancelado, quando rodo `cancelar`, então o comando termina com erro
- **CA7** - Formulário de outro site é recusado
  - Dado que entrei, quando outro site envia `POST /emprestimos` pelo meu navegador, então recebo 403 e nada é gravado

## Orientação técnica

- **Onde mexer**: `src/app.tsx` e `src/emprestimos.ts` (criados na 01); novos `src/acesso.ts`, `src/codigo.ts`, `src/telas/entrar.tsx`, `scripts/responsavel.mjs` e uma migração
- **Seguir o padrão de**: `scripts/importar.mjs` e `scripts/banco.mjs`, inclusive a opção `--remote`, e os testes de rota da 01
- **Banco**:
  - `responsaveis`: `id`, `nome`, `nome_chave` (único), `codigo_hash` (único), `ativo`
  - `sessoes`: `token_hash`, `responsavel_id`, `expira_em`
  - `tentativas_entrada`: `ip`, `em`
  - `emprestimos`: novas colunas `emprestado_por` e `devolvido_por`, que aceitam nulo
- **Contrato**:
  - `GET /entrar`; `POST /entrar` com o campo `codigo`: 303 para `/`, 401 ou 429. Se já havia sessão naquele navegador, ela é apagada
  - `POST /sair`: encerra a sessão e responde 303 para `/entrar`. É a ação de "Trocar de pessoa"
  - Cookie `sessao`: `HttpOnly`, `SameSite=Lax`, `Secure` quando o endereço for HTTPS, validade de 30 dias contados da entrada, sem renovar
- **Decisões**:
  - O código tem 10 caracteres aleatórios (gerador criptográfico), de um alfabeto de 32 símbolos sem os parecidos (I, L, O, U). O hash é sempre do código em maiúsculas, sem hífen nem espaços; script e site usam a mesma função de `src/codigo.ts`, senão nenhum código entraria. É curto o bastante para digitar a cada turno e inviável de adivinhar com o limite de tentativas.
  - Guarde só o SHA-256 do código e do token de sessão (32 bytes aleatórios). Hash lento de senha não cabe nos 10 ms de CPU do plano gratuito e não é necessário para valor aleatório.
  - A sessão só vale se a pessoa estiver ativa, conferido na mesma consulta. Sessões vencidas são apagadas a cada entrada.
  - O limite é reservado antes de conferir o código: uma única instrução grava a tentativa só se houver menos de 10 do mesmo IP nos últimos 15 minutos. Se o código estiver certo, essa tentativa é apagada. Contar antes e gravar depois deixaria passar envios simultâneos.
  - Sem o cabeçalho `CF-Connecting-IP`, como no ambiente local, use um valor fixo.
  - A verificação de sessão vale para todas as rotas, exceto `/entrar`, para uma rota nova já nascer protegida.
  - POST de outra origem é recusado com o middleware `csrf` do Hono.
  - Código perdido: cancelar e criar de novo com o mesmo nome, que reativa a pessoa com outro código e preserva os registros antigos.

## Atividades

- [ ] 1. Criar a migração com as tabelas e colunas acima (CA2, CA5)
- [ ] 2. Criar `scripts/responsavel.mjs` com `criar` e `cancelar`, em banco local e com `--remote`; o cancelamento apaga as sessões da pessoa (CA6)
- [ ] 3. Criar entrada, sessão e bloqueio das rotas em `src/acesso.ts`, com testes de código certo, errado, cancelado e sessão vencida (CA1, CA2, CA6)
- [ ] 4. Limitar tentativas por IP, com teste da 10ª, da 11ª, de depois de 15 minutos e de envios simultâneos; apagar registros vencidos a cada tentativa (CA3)
- [ ] 5. Mostrar "Registrando como" e "Trocar de pessoa" no topo das telas, com teste de que a sessão anterior não vale mais (CA4)
- [ ] 6. Gravar e exibir quem registrou, com teste de empréstimo sem essa informação e de devolução repetida (CA5)
- [ ] 7. Ligar o `csrf` e criar o ajudante de teste que entra e envia `Origin`; passar os testes da 01 a usá-lo e testar origem estranha (CA1, CA7)
- [ ] 8. Documentar no `README.md` da raiz como criar e cancelar acesso (CA6)

## Verificação

```bash
npm test
npm run typecheck
npm run dev
```

O `npm run dev` aplica as migrações. Pare-o, rode `npm run responsavel -- criar "Teste"` e ligue de novo. Entre com o código mostrado, empreste e veja "por Teste". Rode `npm run responsavel -- cancelar "Teste"` e confirme que a próxima página leva para `/entrar`.

## Premissas

- Cada porteiro digita o próprio código ao assumir o turno. Se isso atrapalhar a rotina, a alternativa é um código por aparelho, perdendo quem fez o registro.
- Os aparelhos no mesmo Wi-Fi costumam ter o mesmo IP: 10 erros seguidos bloqueiam novas entradas da portaria inteira por até 15 minutos. Quem já entrou continua usando.

## Fora do escopo

- Tela para gerenciar responsáveis (são poucas pessoas; o comando basta), permissões diferentes por cargo, recuperação por e-mail.
- Publicação: demanda 06.
