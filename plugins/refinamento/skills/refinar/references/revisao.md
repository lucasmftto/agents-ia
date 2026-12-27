# Revisão antes de entregar

Quem escreveu lê o que quis dizer, não o que está escrito. Por isso, peça a revisão a um subagente que não participou, se houver essa ferramenta. Passe só o caminho da pasta e deste arquivo, sem explicar o que foi decidido: o que ele não entender, quem implementa também não entenderá. Peça que não altere nada e devolva cada lacuna com arquivo, trecho, o que ficaria para adivinhar e a correção sugerida. Sem subagente, faça você mesmo, relendo os arquivos do disco.

Leia todas as demandas por inteiro. As lacunas mais caras ficam entre uma e outra e não aparecem lendo cada uma sozinha.

## 1. Entre demandas

Monte uma tabela, só para a revisão, com tudo que passa de uma demanda para outra: estados, campos, rotas, filas, configurações, códigos de erro.

| Item | Quem cria | Quem usa | Quem usa depende de quem cria? |
|---|---|---|---|

- **Usado sem depender**: a demanda usa ou testa algo que só outra cria, e não depende dela, nem indiretamente. Acrescente a dependência ou diga o que fazer se a outra ainda não existir.
- **Usado e nunca criado**, ou criado e nunca usado.
- **Nome ou formato diferente** para a mesma coisa.
- **Configuração**: toda variável ou chave usada tem uma demanda que a cria, diz como é carregada e o que acontece se faltar.
- **Publicação**: se uma demanda põe o sistema no ar, as seguintes dizem como chegam lá?
- **Começo de uso**: se o sistema substitui algo (caderno, planilha, sistema antigo), o que acontece com o que está em andamento lá no dia da troca?
- **Comportamento alterado**: uma demanda muda algo que outra entregou. Os testes da anterior continuam valendo? Diga quais mudam.

## 2. Em cada demanda

Percorra cada critério e pergunte "com o que está escrito, eu sei fazer isto?".

- **Evento que vem de fora** (aviso, mensagem, arquivo, retorno de login): como se descobre a quem pertence, com que credencial se responde, e o que acontece se chegar repetido, fora de ordem ou antes de o registro existir?
- **Falha**: o que acontece depois da última tentativa? Quem fica sabendo? O que o usuário vê? E se o processo cair entre um passo e o seguinte? Separe "fora do ar" de "respondeu que não": tentar de novo resolve o primeiro, quase nunca o segundo.
- **Acesso perdido**: a autorização de um serviço externo foi revogada ou venceu com trabalho em aberto. O que acontece com esse trabalho, principalmente se houver dinheiro?
- **Ao mesmo tempo**: duas pessoas ou duas cópias da aplicação fazendo a mesma ação. O que garante um resultado só? Vale também para limites ("no máximo 2"): contar antes de gravar não basta.
- **Números**: refaça a conta de cada exemplo. Taxa, média e porcentagem não se somam: diga como o total é calculado. Confira arredondamento e divisão por zero.
- **Limites**: o valor exato do limite está de um lado definido? Datas têm fuso?
- **Resolvido por fora**: alguém corrige no painel do serviço ou à mão. O sistema percebe, ou mostra o estado errado para sempre?
- **Regra absoluta** ("sempre", "nunca", "todos"): procure a exceção nas próprias demandas.

## 3. Dados pessoais e segredos

Para cada dado pessoal ou segredo (documento, telefone, saúde, senha, token), confira se está escrito: como fica guardado, quem pode ver, se aparece em log e por quanto tempo fica. Proteção no banco e prazo de guarda são decisão do usuário: pergunte, ou registre como premissa e cite na entrega.

## 4. Tamanho

Desconfie de G com mais de 8 atividades, principalmente a primeira demanda de um projeto, que costuma somar estrutura, login e a primeira função. Se houver um ponto no meio em que algo já pode ser conferido, divida ali. Se a divisão já foi aprovada, proponha a mudança em vez de fazê-la calado.

## Triagem

Separe cada lacuna em um destes grupos. Sem isso, a revisão vira uma lista de detalhes e o documento incha.

- **Corrigir**: sem isso, duas pessoas fariam coisas diferentes que importam, ou há risco de perder dinheiro, dados ou acesso.
- **Usuário decide**: há mais de uma resposta razoável e o efeito é do negócio. Pergunte, ou registre como premissa.
- **Livre**: texto de mensagem, aparência, ordem sem importância. Uma linha dizendo que a escolha é de quem implementa resolve todas.

## Depois

Corrija e rode o validador. Se a correção criou critério, mudou contrato ou mexeu em algo que outra demanda usa, revise de novo só as demandas afetadas: correção também abre lacuna. Uma segunda passada basta: corrija o que ela achar e siga, sem buscar uma lista vazia. Na entrega, cite só o que o usuário precisa decidir.
