---
id: "06"
titulo: Clínica conecta a conta do Mercado Pago
tipo: funcionalidade
status: pronta
tamanho: M
depende_de: ["01"]
---

# 06 - Clínica conecta a conta do Mercado Pago

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

O sinal deve cair direto na conta da clínica. Para isso, o gestor autoriza a plataforma no site do Mercado Pago, e o sistema guarda essa autorização com segurança.

## Critérios de aceite

- **CA1** - O gestor inicia a conexão
  - Dado o gestor logado, quando pede para conectar, então recebe o endereço de autorização do Mercado Pago, com `state` único válido por 10 minutos
  - Dada a recepcionista, então recebe 403
- **CA2** - A volta do Mercado Pago conclui a conexão
  - Dado `code` e `state` válidos, quando o navegador volta, então a clínica fica `CONECTADA` e o navegador é enviado para `FRONT_URL/clinica/pagamentos?conexao=ok`
- **CA3** - Volta inválida não conecta nada
  - Dado `state` desconhecido, vencido ou já usado, autorização negada ou erro do Mercado Pago, então vai para `?conexao=erro` e a situação anterior da clínica não muda
- **CA4** - A autorização fica protegida
  - Dada uma clínica conectada, quando se lê o documento no banco, então os tokens estão cifrados; nenhuma resposta da API nem log os mostra
- **CA5** - A autorização é renovada sozinha
  - Dado um token que vence em 30 dias ou menos, quando a rotina diária roda, então ele é renovado e o novo token de renovação é guardado; com 31 dias, nada acontece
  - Dado o Mercado Pago fora do ar, então a situação continua `CONECTADA` e a rotina tenta no dia seguinte
  - Dada autorização revogada, então a situação passa a `RECONECTAR`
  - Dadas duas cópias da rotina ao mesmo tempo, então só uma renova
- **CA6** - Reconectar mantém a mesma conta
  - Dada a clínica ligada à conta `111`, quando volta com a conta `222`, então vai para `?conexao=conta-diferente` e a conta `111` permanece
  - Dada a conta `111` já ligada a outra clínica, então vai para `?conexao=conta-em-uso` e nada muda
- **CA7** - Cada gestor vê só a própria situação
  - Dadas a Clínica Sol conectada e a Lua não, então o gestor da Lua vê `NAO_CONECTADA`

## Orientação técnica

- **Onde mexer**: pacote novo `pagamento`.
- **Contrato**:

| Rota | Quem | Sucesso |
|---|---|---|
| `POST /api/clinica/mercadopago/conectar` | `GESTOR` | 200 `{urlAutorizacao}` |
| `GET /api/clinica/mercadopago` | `GESTOR` | 200 `{situacao, contaId, expiraEm}` |
| `GET /api/mercadopago/retorno?code=&state=` | pública | 302 para as telas |

- `situacao`: `NAO_CONECTADA`, `CONECTADA` ou `RECONECTAR`.
- **Mercado Pago** ([documentação](https://www.mercadopago.com.br/developers/pt/docs/checkout-api-payments/additional-content/security/oauth/creation.md)):
  - Autorização em `https://auth.mercadopago.com/authorization`, com `client_id`, `response_type=code`, `platform_id=mp`, `state`, `redirect_uri` e PKCE (S256).
  - Troca e renovação em `POST https://api.mercadopago.com/oauth/token`. O `code` vale 10 minutos e o token, 180 dias.
  - `redirect_uri` precisa ser idêntico ao cadastrado. Por isso é fixo, e a clínica é encontrada pelo `state`.
- **Configuração**: `MP_CLIENT_ID`, `MP_CLIENT_SECRET`, `MP_REDIRECT_URI`, `MP_API_URL`, `MP_AUTH_URL`, `FRONT_URL` e `CHAVE_CRIPTOGRAFIA` (32 bytes em base64). `MP_API_URL` e `MP_AUTH_URL` têm o endereço oficial como padrão; as outras são obrigatórias. Inclua no `README.md` do projeto o comando para gerar a chave.
- **Coleção** `contasMercadoPago`: `clinicaId` único, `contaId` único, `situacao`, tokens cifrados, `expiraEm` e `renovandoDesde`. O `state` é guardado à parte com `clinicaId`, o verificador do PKCE e o vencimento, e é consumido uma vez só, de forma atômica.
- **Decisões**:
  - Tokens cifrados com AES-GCM e chave fora do banco: quem obtiver uma cópia do banco não consegue movimentar a conta das clínicas.
  - Guardar sempre o token de renovação mais novo. A documentação se contradiz sobre poder reutilizar o antigo; assim funciona nos dois casos.
  - Antes de renovar, reservar a vez gravando `renovandoDesde` com atualização condicional; a reserva vale 1 minuto. O resultado, sucesso ou recusa, só é gravado se `renovandoDesde` ainda for o da própria reserva, e reconectar limpa esse campo. Assim, uma renovação antiga nunca substitui tokens novos nem derruba uma reconexão.
  - Trocar de conta não é permitido, porque a devolução de um Pix precisa da conta que o recebeu.
  - Chamadas HTTP com `RestClient`, tempo limite de 10 segundos, na implementação de `PagamentoGateway`. O restante do sistema não conhece o formato do Mercado Pago.

## Atividades

- [ ] 1. Criar a cifragem dos tokens em `pagamento`, com teste, inclusive de chave ausente ou de tamanho errado impedindo a subida (CA4)
- [ ] 2. Criar o início da conexão com `state` e PKCE, com teste (CA1)
- [ ] 3. Criar a interface `PagamentoGateway` e a troca do `code` por tokens, com teste contra servidor HTTP falso (CA2, CA3)
- [ ] 4. Criar a rota de retorno com os quatro resultados, com teste (CA2, CA3, CA6)
- [ ] 5. Criar a rotina diária de renovação, com teste usando o `Clock` ajustável de duas execuções simultâneas e de reconexão durante a renovação (CA5)
- [ ] 6. Criar a consulta da situação, com teste de duas clínicas (CA7)

## Verificação

```bash
./mvnw verify
```

Todos os testes passam sem acessar a internet. A conexão com uma conta real fica em "Antes de colocar no ar", no README.

## Premissas

- `FRONT_URL/clinica/pagamentos` é uma sugestão de endereço; combine com quem faz as telas.
- Cada conta do Mercado Pago atende uma só clínica, porque não sabemos se autorizar a segunda derruba a primeira.
- O nome do parâmetro do método PKCE aparece de duas formas na documentação. Use `code_challenge_method`, o nome padrão do OAuth, e confirme no primeiro teste real.

## Fora do escopo

Desconectar, trocar de conta e cobrar comissão da plataforma.
