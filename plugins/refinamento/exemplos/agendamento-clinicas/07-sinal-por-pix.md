---
id: "07"
titulo: Paciente paga o sinal por Pix e a consulta é confirmada
tipo: funcionalidade
status: pronta
tamanho: G
depende_de: ["05", "06"]
---

# 07 - Paciente paga o sinal por Pix e a consulta é confirmada

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

O sinal é o que faz o paciente levar o horário a sério. A confirmação precisa ser automática, e ninguém pode pagar e ficar sem a consulta e sem o dinheiro.

## Critérios de aceite

- **CA1** - O paciente recebe o Pix da reserva
  - Dada a reserva com sinal `5000`, quando pede o Pix, então recebe 201 com o código copia e cola e o QR code de R$ 50,00, emitido na conta da clínica
  - Dado que pede de novo, então recebe 200 com o mesmo Pix; nenhuma segunda cobrança é criada
- **CA2** - Pagar confirma a consulta
  - Dada a reserva no prazo, quando o Mercado Pago avisa o pagamento, então a consulta passa a `CONFIRMADA`, com `confirmadaEm` gravado, e deixa de expirar
  - Dado o mesmo aviso 3 vezes, então o resultado é o mesmo de um aviso só
- **CA3** - O aviso é verificado
  - Dado aviso com assinatura inválida ou ausente, então recebe 401 e nada muda
  - Dado aviso assinado que diz "aprovado", mas a consulta ao Mercado Pago responde pendente, então a consulta não é confirmada
- **CA4** - Quem não paga em 15 minutos perde a reserva e o Pix é cancelado
  - Dada a reserva vencida e não paga, então ela fica `EXPIRADA`, o horário é liberado e a cobrança é cancelada no Mercado Pago
- **CA5** - Pagamento fora do prazo é devolvido
  - Dada a consulta `EXPIRADA`, quando chega um pagamento aprovado, então o valor inteiro é devolvido e a consulta continua `EXPIRADA`, mesmo que o horário ainda esteja livre
  - Dado o mesmo aviso repetido, então só uma devolução acontece
  - O paciente vê a devolução na própria consulta, em `devolucao`, inclusive quando ela falhou
- **CA6** - Aviso perdido não deixa o paciente sem consulta
  - Dado um pagamento feito no prazo cujo aviso nunca chegou, então a conferência periódica descobre e confirma antes de a reserva expirar
- **CA7** - Mercado Pago fora do ar
  - Ao pedir o Pix: 503 `PAGAMENTO_INDISPONIVEL`; a reserva continua e o paciente pode tentar de novo. Vale também se o Mercado Pago responder, mas recusar criar a cobrança (400, 403 ou 429): o pagamento continua `PENDENTE`, sem `mpPagamentoId`, e gera log de erro sem dados pessoais
  - Ao expirar: o horário é liberado mesmo assim, e o cancelamento da cobrança é tentado de novo
  - Ao devolver: nova tentativa a cada hora, até 24 tentativas; depois a devolução fica `DEVOLUCAO_FALHOU` e gera log de erro. Devolução recusada, por exemplo por falta de saldo, segue a mesma regra
- **CA8** - Sem conta conectada não há cobrança nem devolução perdida
  - Dada a clínica `NAO_CONECTADA` ou `RECONECTAR`, quando o paciente tenta reservar, então recebe 409 `CLINICA_SEM_PAGAMENTO`
  - Dada reserva feita antes de a clínica passar a `RECONECTAR`, quando pede o Pix, então recebe o mesmo 409
  - Dado Pix em aberto ou devolução pendente nessa clínica, então o trabalho espera, sem gastar tentativas, e é retomado quando ela reconectar; a reserva expira normalmente e, se o Pix foi pago, vale o CA5
- **CA9** - Só se paga o que se deve
  - Dada consulta de outro paciente, então recebe 404; dada consulta que não está `AGUARDANDO_PAGAMENTO`, ou cujo prazo de 15 minutos já passou, 409 `PAGAMENTO_NAO_PERMITIDO`
  - Dada cobrança já criada que o Mercado Pago recusou ou cancelou, então pedir de novo também dá 409; a reserva expira e o paciente reserva outra vez

## Orientação técnica

- **Onde mexer**: pacote `pagamento` (criado na 06) e pacote `consulta` (05), na reserva e na expiração.
- **Seguir o padrão de**: `PagamentoGateway` e servidor HTTP falso da 06; expiração por fila e varredura da 05.
- **Contrato**:
  - `POST /api/pacientes/consultas/{id}/pix`: `{qrCode, qrCodeBase64, ticketUrl, valorCentavos, expiraEm}`. `expiraEm` é o fim da reserva, não o vencimento no Mercado Pago.
  - `POST /api/webhooks/mercadopago`: pública, protegida pela assinatura. As telas consultam `GET /api/pacientes/consultas/{id}` para saber se confirmou.
- **Coleção** `pagamentos`, com `consultaId` único: `clinicaId`, `mpPagamentoId`, `valorCentavos`, `qrCode`, `qrCodeBase64`, `ticketUrl`, `estado`, `aprovadoEm`, `devolvidoEm`, `motivoDevolucao`, `mpDevolucaoId`, `tentativasDevolucao`, `numeroChaveDevolucao` e `proximaTentativaEm`. `mpPagamentoId` tem índice único parcial, só quando preenchido.
  - `estado`: `PENDENTE`, `APROVADO`, `CANCELADO`, `DEVOLUCAO_PENDENTE`, `DEVOLVIDO`, `DEVOLUCAO_FALHOU`.
  - `motivoDevolucao`: `PAGO_FORA_DO_PRAZO` agora; a 09 acrescenta outros.
- **Campo novo** em `consultas`: `confirmadaEm`, usado pelas demandas 11 e 12.
- **Campo novo** na resposta de consulta do paciente (05): `devolucao`, nulo ou `{estado, valorCentavos, devolvidoEm}`.
- **Configuração**, obrigatória: `MP_WEBHOOK_SECRET` e `API_URL_PUBLICA`. A `notification_url` é `API_URL_PUBLICA` seguida de `/api/webhooks/mercadopago`.
- **Filas**: `pagamentos.notificados` e `pagamentos.devolver`, só com ids.
- **Mercado Pago**, sempre com o token da clínica:

| Ação | Chamada |
|---|---|
| Criar | `POST /v1/payments`, com `payment_method_id: "pix"`, `transaction_amount`, `date_of_expiration`, `external_reference` (id da consulta), `notification_url` e `payer` (e-mail, nome e CPF) |
| Consultar | `GET /v1/payments/{id}` |
| Procurar | `GET /v1/payments/search?external_reference=` |
| Cancelar | `PUT /v1/payments/{id}` com `{"status": "cancelled"}`; vale para pendentes |
| Devolver | `POST /v1/payments/{id}/refunds` sem `amount`, que devolve tudo |
| Consultar devolução | `GET /v1/payments/{id}/refunds/{mpDevolucaoId}` |

| Estado no Mercado Pago | O que fazer |
|---|---|
| `approved` | Só se o nosso estado for `PENDENTE` ou `CANCELADO`: `APROVADO` e confirmar ou, se a consulta não aguarda mais pagamento, devolver. Nos outros estados é aviso repetido: nada |
| `pending`, `in_process` | Nada; continua `PENDENTE` |
| `rejected`, `cancelled` | De `PENDENTE` para `CANCELADO`; a reserva expira sozinha |
| `refunded` | De `DEVOLUCAO_PENDENTE` ou `DEVOLUCAO_FALHOU` para `DEVOLVIDO`, com `devolvidoEm`; vale também quando a clínica devolve pelo painel depois da falha. Nos outros estados, só aviso no log |
| Outros | Não mudar nada e registrar aviso no log |

- **Decisões**:
  - O vencimento do Pix é sempre `reservaExpiraEm` mais 31 minutos, porque o [Mercado Pago exige no mínimo 30](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-payments/integration-configuration/integrate-pix.md). Quem aplica os 15 minutos é o sistema, cancelando a cobrança. A devolução cobre quem pagar no intervalo. Como o valor é fixo por reserva, repetir a chamada envia o mesmo corpo com a mesma chave.
  - `X-Idempotency-Key` fixo por pagamento: repetir a chamada não duplica a cobrança. Na devolução, a chave é o id do pagamento mais um número: sem resposta ou com erro 5xx, repita com a mesma chave; depois de uma recusa definitiva, consulte o pagamento e, se ainda não estiver `refunded`, limpe `mpDevolucaoId` e use o número seguinte, porque a chave antiga pode devolver a mesma recusa.
  - Gravar o pagamento `PENDENTE` antes de chamar o Mercado Pago, e o `mpPagamentoId` depois. Se a aplicação cair no meio, repetir a chamada com a mesma chave recupera a cobrança.
  - Pagamento sem `mpPagamentoId` há mais de 1 minuto, com a consulta já fora de `AGUARDANDO_PAGAMENTO`: não crie a cobrança. Procure por `external_reference`; se achar, grave o id e siga a tabela, cancelando se estiver pendente; se não, marque `CANCELADO`.
  - Se o cancelamento for recusado, consulte de novo: o Pix pode ter acabado de ser pago, e então vale o CA5.
  - Resposta 401 do Mercado Pago: renove o token uma vez, pelo caminho da 06, e repita. Aqui o limite de 30 dias da rotina não se aplica. Se a renovação for recusada, a clínica passa a `RECONECTAR`; se o Mercado Pago estiver fora do ar, vale o CA7. Se outra cópia já estiver renovando, releia o token: se mudou, repita a chamada; se não, trate como fora do ar, nunca como `RECONECTAR`.
  - Consulta e pagamento mudam na mesma transação, para um não contradizer o outro.
  - O aviso só diz "algo mudou": responde 200 logo depois de pôr na fila (o limite deles é 22 segundos), ou 500 se a fila estiver fora do ar, para eles reenviarem, e o consumidor consulta o estado real.
  - O aviso traz o id do pagamento, não a clínica: ache o documento em `pagamentos` por `mpPagamentoId` e use o token da `clinicaId` dele. Se ainda não existir, porque o aviso chegou antes de o id ser gravado, ignore; a conferência a cada minuto resolve.
  - Antes de expirar, consultar o pagamento uma última vez; se estiver aprovado, confirmar.
  - Confirmar e expirar usam atualização condicional a partir de `AGUARDANDO_PAGAMENTO`. Se os dois acontecem juntos, um vence; se a expiração vencer, vale o CA5.
  - Pagamento recebido depois não reativa a consulta, para a regra ser uma só.
  - Devolução respondida como `in_process` continua `DEVOLUCAO_PENDENTE`: a conferência consulta o resultado a cada hora, sem gastar tentativa, e só pede outra se ela terminar recusada. A conferência roda a cada minuto, mas só pega devoluções com `proximaTentativaEm` vencida.
- **Assinatura**: cabeçalho `x-signature` (`ts` e `v1`), HMAC SHA-256 com `MP_WEBHOOK_SECRET`, sobre `id:DATA_ID;request-id:X_REQUEST_ID;ts:TS;`. O `data.id` vem da URL. Compare em tempo constante.

## Atividades

- [ ] 1. Acrescentar as chamadas da tabela ao `PagamentoGateway`, com renovação no 401, com teste contra servidor HTTP falso (CA1, CA7, CA8)
- [ ] 2. Criar a coleção `pagamentos` e a rota do Pix, com teste de repetição, de permissão e de Pix recusado (CA1, CA7, CA8, CA9)
- [ ] 3. Criar a rota de avisos com verificação da assinatura e envio à fila, com teste (CA3)
- [ ] 4. Criar o consumidor que consulta o pagamento e confirma a consulta, com teste de aviso repetido (CA2, CA3)
- [ ] 5. Mudar a expiração da 05 para consultar, expirar e cancelar a cobrança, com teste, inclusive com o Mercado Pago fora do ar (CA4, CA7)
- [ ] 6. Criar a devolução por fila, com novas tentativas, recusa, falha final, devolução feita no painel e o campo `devolucao` na consulta, com teste (CA5, CA7)
- [ ] 7. Criar a conferência a cada minuto de pagamentos `PENDENTE`, cancelamentos não concluídos e devoluções pendentes, com teste de aviso perdido, de queda antes de gravar o id e de clínica que reconecta (CA5, CA6, CA7, CA8)
- [ ] 8. Exigir clínica `CONECTADA` na reserva e ajustar a preparação dos testes da 05 e da 08 que criam reservas, que passam a precisar dela (CA8)
- [ ] 9. Testar pagamento e expiração simultâneos: a consulta termina `CONFIRMADA`, ou `EXPIRADA` com devolução, nunca outra combinação (CA2, CA5)

## Verificação

```bash
./mvnw verify
```

Todos os testes passam sem acessar a internet. O Pix real fica em "Antes de colocar no ar", no README.

## Premissas

- O formato exato do texto assinado não aparece nas páginas que lemos; veio de busca. Confirme com o validador do SDK oficial ou com um aviso real. Há relato, não oficial, de que o `data.id` precisa estar em minúsculas.
- O prazo máximo para devolver não está nas páginas que lemos. Com agenda de até 60 dias, deve bastar.
- O valor recebido pela clínica pode ser menor que o sinal, por causa da tarifa do Mercado Pago. O sistema trabalha com o valor pago pelo paciente.
- Os horários de clínica sem conta conectada continuam na consulta pública; só a reserva é recusada.
- As chamadas de procurar pagamento e consultar devolução não foram conferidas na documentação; confirme antes de usar.

## Fora do escopo

Cartão, comissão, comprovante próprio e aviso de confirmação pelo WhatsApp.
