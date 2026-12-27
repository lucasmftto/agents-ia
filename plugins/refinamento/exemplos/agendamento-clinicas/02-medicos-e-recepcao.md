---
id: "02"
titulo: Gestor cadastra médicos e recepcionistas
tipo: funcionalidade
status: pronta
tamanho: M
depende_de: ["01"]
---

# 02 - Gestor cadastra médicos e recepcionistas

> Para quem implementa: leia antes o `README.md` desta pasta; as convenções, os papéis e as decisões comuns estão lá. Comece só se as demandas em `depende_de` estiverem `concluida`. Mude `status` para `em-andamento`, marque cada atividade ao terminar e mude para `concluida` quando a verificação passar. Atividade com `[usuário]` depende de uma pessoa: peça e espere. Se algo aqui contradizer o código, pare e avise em vez de adivinhar.

## Motivo

O gestor precisa registrar os médicos, com o valor do sinal de cada um, e dar acesso à recepção sem depender do dono da plataforma.

## Critérios de aceite

- **CA1** - O gestor cadastra um médico
  - Dado o gestor logado, quando envia nome, CRM `SP-123456`, consulta de 30 minutos, sinal `5000` e preço `30000`, então recebe 201 e o médico aparece na lista como ativo
- **CA2** - Valores fora do limite são recusados com 400
  - Duração: de 10 a 240 minutos, em múltiplos de 5. `10` e `240` são aceitos; `5`, `32` e `245` não
  - Sinal: no mínimo `100` (R$ 1,00). `99` não é aceito
  - Preço: igual ou maior que o sinal. Sinal `5000` com preço `5000` é aceito; com preço `4999`, não
- **CA3** - CRM não se repete na mesma clínica
  - Dado `SP-123456` na Clínica Sol, quando cadastra de novo nela, então recebe 409 `CRM_EM_USO`; na Clínica Lua é aceito
- **CA4** - O gestor edita e desativa médico
  - Dado um médico, quando altera o sinal para `8000` ou envia `ativo: false`, então a consulta seguinte mostra o novo valor
- **CA5** - O gestor dá acesso à recepcionista
  - Dado o gestor, quando cadastra `bia@sol.com`, então recebe 201 com convite; Bia define a senha e entra com papel `RECEPCAO`
  - Dado um e-mail já usado por qualquer pessoa da equipe, em qualquer clínica, então recebe 409 `EMAIL_EM_USO`
- **CA6** - Desativar a recepcionista corta o acesso na hora
  - Dada Bia logada, quando o gestor a desativa, então o token dela passa a receber 401 e um novo login também
  - Dada Bia desativada, então o convite pendente dela deixa de valer e gerar outro responde 409 `RECEPCIONISTA_INATIVA`; reativada, ela entra com a mesma senha
- **CA7** - Papéis e clínicas separados
  - Dada a recepcionista, quando lista médicos, então recebe 200; quando cadastra ou edita, 403
  - Dado o gestor da Clínica Lua, quando busca ou edita médico ou recepcionista da Clínica Sol, então recebe 404

## Orientação técnica

- **Onde mexer**: pacote novo `medico`; pacote `acesso` (criado na 01) para recepcionistas.
- **Seguir o padrão de**: cadastro de clínica, convite e testes com duas clínicas, criados na 01.
- **Contrato**:

| Rota | Papéis | Entrada | Sucesso |
|---|---|---|---|
| `POST /api/clinica/medicos` | `GESTOR` | `{nome, crm, especialidade, duracaoMinutos, sinalCentavos, precoConsultaCentavos}` | 201 médico |
| `GET /api/clinica/medicos` | `GESTOR`, `RECEPCAO` | - | 200 lista, com ativos e inativos |
| `GET /api/clinica/medicos/{id}` | `GESTOR`, `RECEPCAO` | - | 200 médico |
| `PUT /api/clinica/medicos/{id}` | `GESTOR` | os mesmos campos e `ativo` | 200 médico |
| `POST /api/clinica/recepcionistas` | `GESTOR` | `{nome, email}` | 201 `{id, convite: {token, expiraEm}}` |
| `GET /api/clinica/recepcionistas` | `GESTOR` | - | 200 `[{id, nome, email, ativo}]` |
| `PUT /api/clinica/recepcionistas/{id}/ativo` | `GESTOR` | `{ativo}` | 200 |
| `POST /api/clinica/recepcionistas/{id}/convite` | `GESTOR` | - | 201 `{token, expiraEm}` |

- Médico na resposta: os campos de entrada mais `id` e `ativo`.
- **Decisões**:
  - Duração em múltiplos de 5, porque a demanda 05 divide a agenda em blocos de 5 minutos para impedir reservas sobrepostas.
  - Médico não é apagado, só desativado, porque consultas e relatórios continuam apontando para ele.
  - Desativar médico não cancela consulta marcada: ela segue na agenda e recebe lembrete. Para cancelar, a clínica usa a 09.
  - `ativo` nasce `true` e não depende de o convite ter sido aceito.

## Atividades

- [ ] 1. Criar médico em `medico`, com índice único `clinicaId` + `crm`, cadastro e validação, com teste dos limites (CA1, CA2, CA3)
- [ ] 2. Criar listagem, busca, edição e desativação de médico, com teste (CA4)
- [ ] 3. Criar cadastro, listagem e novo convite de recepcionista em `acesso`, reaproveitando o convite da 01, com teste (CA5)
- [ ] 4. Criar a desativação, que também apaga as sessões e o convite pendente da pessoa, com teste (CA6)
- [ ] 5. Testar papéis e duas clínicas em todas as rotas novas (CA7)

## Verificação

```bash
./mvnw verify
```

Todos os testes passam, incluindo os da demanda 01.

## Fora do escopo

Login de médico, foto, mais de um tipo de consulta por médico e mais de um gestor por clínica.
