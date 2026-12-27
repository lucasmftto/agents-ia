---
id: "04"
titulo: Paciente entra com código recebido no WhatsApp
tipo: funcionalidade
status: pronta
tamanho: M
depende_de: ["01"]
---

# 04 - Paciente entra com código recebido no WhatsApp

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

O paciente precisa se identificar para marcar, sem criar mais uma senha. Esta demanda também cria o envio de mensagens pelo Artemis, que o lembrete (11) reaproveita.

## Critérios de aceite

- **CA1** - O paciente pede um código
  - Dado `+5511987654321`, quando pede o código, então recebe 202 e um código de 6 dígitos, válido por 10 minutos, é enviado
  - A resposta é a mesma para telefone já cadastrado e novo
  - Dado `11987654321` ou `+55119`, então recebe 400
- **CA2** - Pedidos em excesso são barrados, porque cada mensagem custa dinheiro
  - Dado um pedido há 59 segundos, quando o mesmo telefone pede outro, então recebe 429; aos 60 segundos é aceito
  - Dados 5 pedidos do mesmo telefone na última hora, então o sexto recebe 429
  - Dados 20 pedidos do mesmo endereço IP na última hora, então o seguinte recebe 429
  - Dados 5 pedidos ao mesmo tempo do mesmo telefone, então só um código é enviado
- **CA3** - O código certo dá acesso
  - Dado o código correto, quando entra, então recebe 200 com token de 30 dias; no primeiro acesso o cadastro é criado e `cadastroCompleto` vem `false`
- **CA4** - Código errado, vencido ou usado não entra
  - Em todos os casos: 401 `CODIGO_INVALIDO`
  - Dados 5 erros para o mesmo código, quando envia o correto, então recebe 401; é preciso pedir outro
  - Dado um código novo, então o anterior deixa de valer
  - Dados 20 palpites errados ao mesmo tempo, então no máximo 5 são comparados; dado o código certo enviado duas vezes ao mesmo tempo, só um entra
- **CA5** - O paciente completa o cadastro
  - Dados nome, e-mail e CPF válidos, quando salva, então `cadastroCompleto` passa a `true`
  - Dado CPF com dígito verificador errado ou `111.111.111-11`, então recebe 400
  - O CPF é aceito com ou sem pontuação e devolvido mascarado: `***.456.789-**`
  - Dado cadastro que já tem CPF, quando salva sem enviar `cpf`, então o CPF atual é mantido; sem CPF salvo, ele é obrigatório
- **CA6** - Falha no envio não trava nem se perde em silêncio
  - Dado o WhatsApp respondendo erro 500 ou fora do ar, quando pede o código, então ainda recebe 202, e a aplicação tenta 3 vezes: na hora, 1 minuto depois e 5 minutos depois da segunda
  - Dadas 3 falhas, então a mensagem vai para a fila de erro e o registro fica `FALHOU`
  - Dada a mesma mensagem entregue duas vezes pela fila, então só um envio acontece, mesmo com duas cópias da aplicação lendo ao mesmo tempo
  - Dado o Artemis fora do ar, quando pede o código, então recebe 503 `ENVIO_INDISPONIVEL` e o pedido não conta nos limites
- **CA7** - Paciente e equipe não se misturam
  - Dado o token de paciente em `/api/clinica`, então recebe 403; o de equipe em `/api/pacientes/eu` também

## Orientação técnica

- **Onde mexer**: pacotes novos `paciente` e `mensagem`; pacote `acesso` para a sessão de paciente.
- **Seguir o padrão de**: sessão e limite de tentativas do login da equipe, criados na 01.
- **Contrato**:

| Rota | Entrada | Sucesso |
|---|---|---|
| `POST /api/pacientes/codigo` (pública) | `{telefone}` | 202 |
| `POST /api/pacientes/entrar` (pública) | `{telefone, codigo}` | 200 `{token, expiraEm, cadastroCompleto}` |
| `POST /api/pacientes/sair` | - | 204 |
| `GET /api/pacientes/eu` | - | 200 `{id, telefone, nome, email, cpf, cadastroCompleto}` |
| `PUT /api/pacientes/eu` | `{nome, email, cpf}` | 200, igual ao anterior |

- **Fila** `mensagens.whatsapp`: JSON `{id, tipo, telefone, parametros}`. `tipo` é `CODIGO_ACESSO` agora e `LEMBRETE` na 11. Depois das tentativas, vai para a fila de erro do Artemis.
- **Coleção** `mensagens`: `{id, tipo, estado, enviandoDesde, criadaEm}`, com `id` único, apagada após 90 dias por índice TTL. Estados: `PENDENTE`, `ENVIANDO`, `ENVIADA` e `FALHOU`.
  - O consumidor cria o registro se não existir e só envia se conseguir mudá-lo para `ENVIANDO` com atualização condicional, a partir de `PENDENTE` ou de um `ENVIANDO` parado há 30 segundos ou mais (a aplicação caiu no meio).
  - Se outra cópia estiver enviando, a entrega é recusada e volta na próxima tentativa. `ENVIADA` e `FALHOU` são descartadas. Erro no envio volta para `PENDENTE`; na terceira vez, `FALHOU`.
- **Envio**: interface `EnviadorWhatsapp`, escolhida por `whatsapp.modo` (`WHATSAPP_MODO`, obrigatória e sem valor padrão), com tempo limite de 10 segundos:
  - `log` (valor do `.env.example`): escreve a mensagem no log, com o código.
  - `cloud-api`: `POST` para a API oficial da Meta, com `WHATSAPP_API_URL`, `WHATSAPP_TOKEN`, `WHATSAPP_NUMERO_ID`, `WHATSAPP_API_VERSAO` e `WHATSAPP_MODELO_CODIGO`, obrigatórias só neste modo. O modelo de código tem botão de copiar. Confira o corpo do envio na [documentação da Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/authentication-templates/authentication-templates.md); a página que lemos descreve a criação do modelo, não o envio.
- **Decisões**:
  - Todo limite é reservado com atualização atômica condicional antes da ação: a tentativa é contada (`tentativas < 5`) antes de comparar o código, e o pedido, antes de enviar. Contar e depois gravar deixaria passar centenas de palpites paralelos. O código também é consumido de forma atômica, e `telefone` tem índice único em `pacientes`.
  - A aplicação não sobe com `whatsapp.modo=log` no perfil `prod`, para nunca registrar códigos reais em log.
  - O código é guardado só como hash. Na fila ele precisa ir aberto, então a mensagem expira em 10 minutos e é descartada: configure o Artemis para não guardar vencidas em outra fila.
  - O CPF é pedido porque a documentação do Pix do Mercado Pago solicita o documento do pagador. Nome e e-mail também vão na cobrança.
  - O código não é reenviado pela varredura do README: se a mensagem se perder, o paciente pede outro.

## Atividades

- [ ] 1. Criar em `mensagem` a fila, o consumidor com 3 tentativas, a fila de erro e o registro que evita repetição, com teste no Artemis (CA6)
- [ ] 2. Criar `EnviadorWhatsapp` nos modos `log` e `cloud-api`, com teste contra servidor HTTP falso e teste da trava do perfil `prod` (CA1, CA6)
- [ ] 3. Criar em `paciente` o pedido de código e seus limites, com teste usando o `Clock` ajustável (CA1, CA2)
- [ ] 4. Criar a entrada, o cadastro no primeiro acesso e a sessão de 30 dias, com teste (CA3, CA4)
- [ ] 5. Criar consulta e edição do cadastro, com validação e máscara do CPF, com teste (CA5)
- [ ] 6. Testar a separação entre paciente e equipe (CA7)

## Verificação

```bash
./mvnw verify
```

Os testes passam. Com a API no ar em modo `log`, pedir um código por `curl` mostra os 6 dígitos no log, e com eles é possível entrar.

## Premissas

- O código chega pelo WhatsApp, o mesmo canal do lembrete, e não por SMS. Quem não usa WhatsApp não consegue marcar online.
- O limite por IP usa o endereço da conexão. Atrás de um proxy, será preciso configurar o cabeçalho do endereço original ao publicar.
- O mesmo CPF pode aparecer em dois telefones: quem muda de número cria outro cadastro.
- O CPF fica legível no banco, e os prazos de guarda são os do `README.md`. Se quiser o CPF cifrado, decida antes desta demanda.

## Fora do escopo

Troca de telefone, exclusão da conta pelo próprio paciente e cadastro de dependentes.
