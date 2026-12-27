# Refinar um bug

Um bug por demanda. Se o relato mistura problemas de causas diferentes, separe.

## Investigar

1. **Reúna os fatos**: passos, resultado obtido, resultado esperado, ambiente e versão, frequência, desde quando. Procure no relato, nos logs e no código; pergunte só o que faltar.
2. **Confirme que é bug.** Procure teste, documentação ou histórico que mostre o comportamento como intencional. Se for, diga ao usuário: talvez seja uma mudança de regra.
3. **Reproduza** com o que já existe, com um comando avulso que importe o código do projeto (`node -e`, `jshell`, `python -c`) ou com um arquivo temporário fora dele. Anote o comando e a saída.
4. **Siga até a causa**: do sintoma até a linha que o origina. Pergunte por que o valor chegou errado ali, não só onde estourou.
5. **Meça o alcance**: quem mais chama esse código, se o mesmo erro se repete em outro lugar, se há dados já gravados errados.

## Registrar

Diga o que você sabe e como sabe:

- **Causa confirmada**: você reproduziu e o código explica o resultado.
- **Causa provável**: o código sugere, mas não foi reproduzido. A primeira atividade passa a ser reproduzir.
- **Causa desconhecida**: liste as hipóteses em ordem de chance e como testar cada uma. A demanda é de investigação.

Afirmar uma causa incerta como certa é o pior resultado: quem implementa corrige o lugar errado com confiança.

## Na demanda

Use `tipo: bug` e inclua a seção "Bug" do modelo. Além disso:

- Um critério de aceite é o próprio caso relatado, funcionando, com os valores do relato.
- Outro garante que o comportamento vizinho correto continua igual.
- A primeira atividade é um teste que falha pelo motivo do bug. A correção vem depois.
- Dados já gravados errados ou clientes a ressarcir são decisão do usuário: pergunte. Sem resposta, registre em "Fora do escopo" e cite na entrega.
- Apontar a expressão errada e o que ela deveria ser não é entregar código pronto: em bug pequeno, é a causa.
- Critério de comportamento vizinho que já tem teste é atendido pela atividade que roda todos os testes.
- Erro repetido em outro lugar pela mesma causa entra na mesma demanda. Melhorias que você notou no caminho vão em "Fora do escopo".

A prioridade vai em "Alcance" e depende do impacto (quantos são afetados, perda de dados ou dinheiro, segurança) e de haver contorno. Escreva o contorno, se existir.
