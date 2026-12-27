# Perguntas de refinamento

Um cardápio, não um questionário. Escolha as que mudam o resultado deste pedido.

## Projeto novo

1. **Problema**: o que acontece hoje, com quem, e o que isso custa?
2. **Sinal de sucesso**: o que estará diferente quando funcionar?
3. **Menor versão útil**: se só uma coisa ficasse pronta, qual já ajudaria alguém?
4. **Fora do escopo**: o que parece fazer parte, mas não entra agora?
5. **Uso**: quem usa, quantas pessoas, em que aparelho, com que frequência?
6. **Dados**: o que precisa ser guardado? Há dados pessoais, pagamento ou exigência legal?
7. **Limites**: prazo, orçamento, tecnologia obrigatória, onde vai rodar?
8. **Integrações**: com que sistemas conversa? Existe acesso e documentação?

## Funcionalidade em sistema existente

- Quem pode usar e quem não pode?
- O que acontece com os dados e usuários que já existem?
- O que não pode mudar de comportamento?
- Precisa ser ligada aos poucos ou desfeita rapidamente?

## Regras: mapeamento por exemplos

Para cada história, separe:

- **Regras**: o que precisa ser verdade. Viram critérios de aceite.
- **Exemplos**: um caso concreto por regra, com valores. Viram testes.
- **Dúvidas**: o que ninguém aqui sabe responder.

Leia o resultado:

- Muitas regras: a demanda está grande, divida.
- Muitos exemplos para uma regra: ela esconde mais de uma regra.
- Muitas dúvidas: ainda não está pronta, pergunte ou bloqueie.

## Casos que costumam faltar

Escolha os que se aplicam: valor exatamente no limite; vazio, repetido ou muito grande; dois pedidos ao mesmo tempo; sistema externo fora do ar ou lento; mensagem recebida duas vezes; usuário sem permissão; operação interrompida no meio; fuso horário e arredondamento de dinheiro.

## Como perguntar

Ruim: "Quais são os requisitos de autenticação?"

Bom: "Quem acessa o painel? (a) Só a equipe interna, com o login da empresa - recomendado, porque evita guardar senhas; (b) Clientes também, com e-mail e senha."

A pergunta boa mostra a consequência de cada opção e pode ser respondida em segundos.
