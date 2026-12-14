# Altitude V2 · Treino na pista

[Partida com som](partida.mp4) · [Versão anterior](../conjuntos/partida.mp4) · [Jogo offline](../../Altitude.html)

## O que conferir

A partida começa na neve. A orbe acompanha a pessoa dentro da pista. As dicas leem a direção do controle em tempo real. Um relógio separado reduz o avanço da simulação até parar, mantendo a leitura do toque, teclado, pausa e áudio. No primeiro comando a descida para antes da primeira coroa. A inversão vem depois da quinta, pois a sexta fica à esquerda. Acelerar de novo exige o gesto ou uma saída explícita pela pausa. O treino também aceita um arrasto curto e decidido. Sair da tela, perder a captura de toque e pausar não contam como soltar.

| Ação | 390 × 844 | 320 × 568 com movimento reduzido |
| --- | --- | --- |
| Arrastar à direita | [Largada](390-direita.png) | [Largada](320-direita.png) |
| Soltar | [Controle](390-soltar.png) | [Controle](320-soltar.png) |
| Seguir coroas | [Objetivo](390-coroas.png) | [Objetivo](320-coroas.png) |
| Virar à esquerda | [Curva](390-esquerda.png) | [Curva](320-esquerda.png) |
| Retomar | [Retorno](390-boa.png) | [Retorno](320-boa.png) |
| Interromper | [Pausa](390-pausa.png) | [Pausa](320-pausa.png) |

A primeira captura mostrou a orbe ampliada sobre o texto. Um quadro inicial pesado podia dar um intervalo negativo à animação. O intervalo agora é limitado, e o teste verifica a distância entre orbe e título. A orbe é a mesma da HQ. O guia azul aparece no arquivo avulso e a paleta do guia escolhido acompanha a experiência integrada.

## Arte e continuidade

Compare [a pose aprovada](../aprovada/pergunta.png) com [a pergunta atual](circuito-pergunta.png). As folhas aprovadas continuam na exportação. A inclinação do corpo acompanha o movimento do controle e a flexão é contínua na saída da rampa. A subida da câmera foi distribuída por mais quadros. Ainda há cortes entre desenhos no salto, na virada de frente para costas e na aterrissagem. O modelo 3D de corpo inteiro permanece experimental em `?atelier`.

A decisão mantém as fotos e a confirmação sem prazo. Compare [Circuito solar](circuito-troca.png), [Ateliê neon](atelie-troca.png) e [Órbita do saber](orbita-troca.png). A [coleção](colecao.png) mantém os melhores resultados por conjunto neste navegador. [Dicas](dica.png) mostram como conseguir itens bloqueados. [Apagar histórico](apagar.png) exige confirmação e mantém o conjunto da rodada até uma nova partida. Em [paisagem](paisagem.png) o quadro continua vertical.

## Verificação reproduzível

Com Node 24, Chrome, FFmpeg e os dois servidores do projeto, execute em `prototipos/neve`. Use um diretório temporário para manter as evidências históricas.

```sh
npm test
npm run build
node qa-v2/treino.mjs previa-local
node qa-v2/treino.mjs previa-local --offline
node qa-v2/fluxo.mjs previa-local 390x844
node qa-v2/verificar-interacao.mjs previa-local
node qa-v2/conjuntos.mjs previa-local --pecas
node qa-v2/colecao.mjs previa-local
node qa-v2/colecao.mjs previa-local --offline
node qa-v2/gravar-com-som.mjs previa-local 0 --guiada --treino --vitrine
node capturar.mjs previa-local medir auto 390x844 0
node capturar.mjs previa-local medir leve 320x568 2
```

A gravação em tempo real no Chrome com ponteiro automatizado obteve 30/30. A captura de 40,23 s inclui a decisão, o pouso e as peças. A faixa gravada recebeu 310 ms de atraso para alinhar o sinal de soltar e a primeira coroa ao vídeo. Esse ajuste é da gravação e depende de cada sessão. O teste de física também conseguiu 30/30 com esperas simuladas de dois minutos a 30, 60 e 120 Hz.

O HTML final ocupa 7.442.039 bytes e carrega 17 WebP únicos. A compilação do aplicativo usa a mesma página conferida por SHA-256. Os ensaios abaixo são da descida livre após sair do treino, sem gravação da tela, em Chrome 159 no Windows, GPU Intel Graphics D3D11. Cada um representa uma execução. O intervalo de quadro inclui a espera pela decisão e exclui o primeiro segundo. Falta testar calor, memória, resposta ao polegar e fluidez sustentada em celulares físicos.

| Modo | Tela emulada | FPS médio | p95 | p99 | Mediana da GPU |
| --- | --- | ---: | ---: | ---: | ---: |
| [Automático](auto.json) | 390 × 844 | 72,35 | 13,7 ms | 26,7 ms | 5,55 ms |
| [Leve](leve.json) | 320 × 568 | 72,80 | 13,6 ms | 14,5 ms | 4,24 ms |

## Referências de implementação

A [diretriz Xbox 109](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/109) orientou a prática em contexto e a repetição. O tratamento de interrupções segue a [documentação de pointercancel](https://developer.mozilla.org/en-US/docs/Web/API/Element/pointercancel_event). A coleção usa [abas acessíveis](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) e [armazenamento local](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage). A pesquisa da [skill de testes web da Anthropic](https://github.com/anthropics/skills/blob/main/skills/webapp-testing/SKILL.md) reforçou o uso de capturas e erros do navegador. A automação aproveita o Playwright já instalado no projeto.
