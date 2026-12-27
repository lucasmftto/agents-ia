---
id: "09"
titulo: Consulta é cancelada com devolução conforme a regra das 24h
tipo: funcionalidade
status: pronta
tamanho: M
depende_de: ["07"]
---

# 09 - Consulta é cancelada com devolução conforme a regra das 24h

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

Quem avisa com antecedência recebe o sinal de volta e libera o horário para outra pessoa. Quem avisa em cima da hora perde o sinal.

## Critérios de aceite

- **CA1** - Paciente cancela com 24h ou mais
  - Dada consulta `CONFIRMADA` em `2027-03-02 08:00`, quando cancela em `2027-03-01 08:00:00`, então fica `CANCELADA`, o sinal inteiro é devolvido e o horário volta a aparecer
- **CA2** - Paciente cancela com menos de 24h
  - Dada a mesma consulta, quando cancela em `2027-03-01 08:00:01`, então fica `CANCELADA`, o horário é liberado e o sinal não é devolvido
- **CA3** - A clínica cancela e o sinal sempre volta
  - Dada consulta `CONFIRMADA` que começa em 1 hora, quando a equipe cancela, então o sinal inteiro é devolvido
- **CA4** - Desistir antes de pagar
  - Dada consulta `AGUARDANDO_PAGAMENTO`, quando o paciente ou a clínica cancela, então fica `CANCELADA`, o horário é liberado e a cobrança é cancelada
  - Dado que o Pix acaba pago mesmo assim, então o valor é devolvido
- **CA5** - Só se cancela o que ainda pode ser cancelado
  - Consulta `EXPIRADA`, `CANCELADA`, `COMPARECEU` ou `FALTOU`: 409 `CANCELAMENTO_NAO_PERMITIDO`
  - Paciente, a partir do horário de início: 409 `CANCELAMENTO_NAO_PERMITIDO`; a clínica ainda pode, por exemplo se o médico faltou
- **CA6** - Dois cancelamentos ao mesmo tempo geram no máximo uma devolução
  - Dados paciente e clínica cancelando juntos, então um recebe 200 e o outro 409, e vale a regra de quem recebeu 200
- **CA7** - A clínica acompanha as devoluções
  - Dada uma devolução que falhou, quando o gestor lista `situacao=DEVOLUCAO_FALHOU`, então vê paciente, valor e motivo
- **CA8** - Cada um cancela só o que é seu
  - Consulta de outro paciente ou de outra clínica: 404

## Orientação técnica

- **Onde mexer**: pacotes `consulta` e `pagamento`.
- **Seguir o padrão de**: devolução por fila e cancelamento de cobrança, criados na 07; não crie outro caminho.
- **Contrato**:

| Rota | Quem | Sucesso |
|---|---|---|
| `POST /api/pacientes/consultas/{id}/cancelar` | `PACIENTE` | 200 `{estado, sinalSeraDevolvido}` |
| `POST /api/clinica/consultas/{id}/cancelar` | `GESTOR`, `RECEPCAO` | 200, igual |
| `GET /api/clinica/devolucoes?situacao=` | `GESTOR` | 200 `[{consultaId, paciente: {nome, telefone}, valorCentavos, estado, motivoDevolucao, devolvidoEm}]` |

- `situacao` aceita `DEVOLUCAO_PENDENTE`, `DEVOLVIDO` ou `DEVOLUCAO_FALHOU`; sem ela, vêm as três.
- **Campos novos** em `consultas`: `canceladaEm`, `canceladaPor` (`PACIENTE` ou `CLINICA`) e `sinalDevolvido`, que é a decisão tomada no cancelamento e será usada pela 12. Em consulta nunca paga, é `false`.
- **`motivoDevolucao`** novos: `CANCELADA_PELO_PACIENTE`, `CANCELADA_PELA_CLINICA` e `PAGO_APOS_CANCELAMENTO`.
- **Decisões**:
  - O cancelamento responde sem esperar o Mercado Pago; a devolução segue pela fila.
  - Consulta e pagamento mudam na mesma transação, para nunca haver consulta cancelada com devolução esquecida.
  - A regra das 24h fica em um só lugar, também usado pelo `devolucaoPossivel` da 05.
  - Os estados `COMPARECEU` e `FALTOU` só são marcados a partir da 10. Se ela ainda não foi feita, declare os dois estados aqui e teste a recusa do CA5 com documento gravado direto no banco.

## Atividades

- [ ] 1. Criar a regra de devolução em `consulta`, com testes de unidade nos limites, e usá-la no `devolucaoPossivel` (CA1, CA2, CA3)
- [ ] 2. Criar o cancelamento pelo paciente, com transação e devolução, com teste (CA1, CA2, CA5, CA8)
- [ ] 3. Criar o cancelamento pela clínica, com teste (CA3, CA5, CA8)
- [ ] 4. Tratar a consulta ainda não paga e o Pix pago depois do cancelamento, com teste (CA4)
- [ ] 5. Testar cancelamentos simultâneos (CA6)
- [ ] 6. Criar a lista de devoluções, com teste de duas clínicas (CA7, CA8)

## Verificação

```bash
./mvnw verify
```

Todos os testes passam, com os limites de 24h exatas e 1 segundo a menos.

## Premissas

- Depois de `DEVOLUCAO_FALHOU`, a clínica resolve direto com o paciente ou no painel do Mercado Pago. O sistema não tenta de novo; o paciente vê a falha no campo `devolucao` da consulta (07). Se a clínica devolver pelo painel, o aviso do Mercado Pago muda o estado para `DEVOLVIDO`; acerto feito por fora não aparece.

## Fora do escopo

Remarcação, devolução parcial e aviso de cancelamento pelo WhatsApp: quando a clínica cancela, ela mesma avisa o paciente.
