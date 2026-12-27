---
id: "11"
titulo: Paciente recebe lembrete no WhatsApp 48h antes
tipo: funcionalidade
status: pronta
tamanho: M
depende_de: ["04", "07"]
---

# 11 - Paciente recebe lembrete no WhatsApp 48h antes

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

O lembrete reduz faltas por esquecimento. Com 48h de antecedência, o paciente ainda pode cancelar e receber o sinal de volta, e a clínica consegue preencher o horário.

## Critérios de aceite

- **CA1** - O lembrete sai 48h antes
  - Dada consulta `CONFIRMADA` em `2027-03-03 08:00`, então às `07:59` de `2027-03-01` nada é enviado, e às `08:00` o envio começa em até 5 minutos
- **CA2** - A mensagem diz o necessário
  - Contém nome do paciente, clínica, médico, data e hora no fuso da clínica e até quando pode cancelar com devolução (`02/03 às 08:00`)
- **CA3** - Quem marcou em cima da hora não recebe
  - Dada consulta confirmada 47h antes do início, então nenhum lembrete é enviado; confirmada com 48h ou mais, é enviado
- **CA4** - Um lembrete por consulta
  - Dada a rotina rodando várias vezes, a aplicação reiniciada ou duas cópias dela no ar, então o paciente recebe um só
- **CA5** - Consulta cancelada não é lembrada
  - Dada consulta cancelada depois de o lembrete entrar na fila e antes do envio, então ele não é enviado
- **CA6** - Atraso não gera lembrete inútil
  - Dado o sistema parado das 48h às 30h antes, então envia ao voltar; se voltar faltando 24h ou menos, não envia, mesmo que o lembrete já estivesse na fila

## Orientação técnica

- **Onde mexer**: pacotes `mensagem` (criado na 04) e `consulta`.
- **Seguir o padrão de**: `CODIGO_ACESSO`, criado na 04: mesma fila, mesmas tentativas, mesma fila de erro.
- **Contrato**: tipo `LEMBRETE` na fila `mensagens.whatsapp`, com id `lembrete-` seguido do id da consulta. Os parâmetros do modelo seguem a ordem do CA2. O nome do modelo vem de `WHATSAPP_MODELO_LEMBRETE`, obrigatória só no modo `cloud-api`. O texto é livre até a aprovação do modelo na Meta; o sugerido fica no `README.md` do projeto.
- **Campo novo** em `consultas`: `lembreteNaFilaEm`. O momento da confirmação já está em `confirmadaEm`, gravado pela 07.
- **Decisões**:
  - Uma rotina a cada 5 minutos busca as consultas na janela, em vez de mensagem agendada com semanas de antecedência: cancelar não exige achar e apagar mensagem no Artemis.
  - Publicar primeiro e gravar `lembreteNaFilaEm` depois. Se a aplicação cair no meio, a mensagem se repete, e o id fixo impede o segundo envio. Na ordem inversa, o lembrete se perderia.
  - Logo antes de enviar, o consumidor confere se a consulta continua `CONFIRMADA` e se faltam mais de 24h. Se não, descarta.
  - O estado `CANCELADA` nasce na 09, da qual esta demanda não depende. Se ainda não existir, declare-o aqui e teste o CA5 com documento gravado direto no banco.

## Atividades

- [ ] 1. Criar a rotina que busca e publica os lembretes, com teste dos limites de 48h e 24h (CA1, CA3, CA6)
- [ ] 2. Acrescentar `LEMBRETE` ao consumidor e aos dois modos do `EnviadorWhatsapp`, com teste do conteúdo e do descarte (CA2, CA5, CA6)
- [ ] 3. Testar repetição: duas rotinas ao mesmo tempo e queda entre publicar e gravar (CA4)

## Verificação

```bash
./mvnw verify
```

Todos os testes passam. Em modo `log`, o lembrete aparece no log da aplicação.

## Premissas

- Se as 3 tentativas de envio falharem, o lembrete fica `FALHOU` e não é reenviado, como as outras mensagens da 04. A consulta continua valendo.
- Se a aplicação cair no instante entre a Meta aceitar a mensagem e o registro ser gravado, um lembrete pode se repetir. Aceitamos esse caso raro.

## Fora do escopo

Resposta do paciente, segundo lembrete e escolha do prazo por clínica.
