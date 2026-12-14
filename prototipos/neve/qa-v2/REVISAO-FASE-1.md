# Altitude V2 · revisão de 14/12/2026

**Preservar a fase 1 como base jogável. Aprovação visual pendente.** A leitura do arco e da curva melhorou. A quebra mais visível acontece justamente na recompensa da descida. Lia troca de equipamento antes de o jogador responder e volta a ficar de costas em um quadro. Há também duas coroas que nenhum dos percursos medidos conseguiu coletar.

[Abrir comparação com referências](comparar.html) · [Jogar offline](../Altitude.html) · [Partida nova](rodada3/descida.mp4) · [Controle recebido](depois/descida.mp4) · [Antes da fase 1](antes/descida.mp4) · [Protótipo antigo](../../../LIA_SNOWBOARD_CODEX_PACK/diagnostico/gameplay_original.mp4)

## O que a partida mostra

Os tempos e quadros abaixo pertencem à gravação nova, contando do zero. A velocidade mudou entre versões. Os PNGs com o mesmo nome registram momentos aproximados. Em particular, rampa e salto foram capturados meio segundo mais cedo na V2.

| Momento | Leitura e decisão |
| --- | --- |
| [Saída](rodada3/inicio.png) e [curva](rodada3/curva.png) | Lia ocupa cerca de um terço do quadro na saída e um quinto em cruzeiro. Conservar essa abertura gradual. O [alvo vertical](../../../LIA_SNOWBOARD_CODEX_PACK/referencias/01_direcao_de_arte/gameplay_vertical_alvo.png) mostra o destino e as linhas possíveis mais cedo. Na V2 as cercas, árvores repetidas e a rocha branca à direita ainda comprimem a vista. |
| 6 s · [antes](antes/gelo.png) e [agora](rodada3/gelo.png) | A copa que tapava a saída saiu do caminho. O trecho azul se distingue da neve e o caminho das coroas está livre. A neve em metros e as sombras dão relevo, mas as faixas no gelo e o recorte do arco continuam gráficos demais em vista oblíqua. |
| 13,10–14,80 s · Q392–393, 404–405, 432–433 e 443–444 | A compressão muda de escala de uma vez. Na saída, botas amarelas ficam creme, a coroa surge na mochila e a prancha vira diagonal. O braço chega à borda em saltos de pose. A física atravessa a rampa de maneira contínua. A imagem da atleta não acompanha essa continuidade. |
| 16,50–18,47 s · [pergunta](rodada3/pergunta.png), [broche](rodada3/escolha.png) e [troca](rodada3/troca.png) | O sorriso e as tranças funcionam melhor que no protótipo antigo. A prancha domina o primeiro plano. A espera repete a pose, sem atuação de olhos ou mãos. A estrela central cruza o nome Aurora rosa em Q540. Em Q554 o clarão encobre uma mudança instantânea do braço. Separar gesto, material e comunicação do prêmio. |
| 19,93–21,87 s · Q597–598, 640–641, 644 e 655–656 | Passagem frontal para costas sem perfil. A prancha assume a pose transversal pouco antes do contato. O comando e o aviso retornam em Q644. A recuperação termina com a prancha apontada para baixo em um único quadro. Rever em câmera lenta nas três roupas. |
| [Vila](rodada3/vila.png) e [chegada](rodada3/fim.png) | Sumiu a faixa magenta sólida do vídeo antigo. Aos 24,2 s a constelação clareia a área atrás do placar e compete com a vila. O texto segue legível. Ancorar a consequência na arquitetura e reduzir a luz perto da câmera. A vontade de repetir ainda precisa ser observada com jogadores. |

## Antes de investir na animação

1. **Ajustar a linha de coroas e o retorno da direção.** Em [run.ts](../run.ts), a assistência reduz o comando desde 187 m, zera entre 217 e 282 m e afrouxa até 297 m. Volta a aumentar na chegada. O joystick continua visível em parte dessa janela. As coroas 17 (288 m) e 30 (440,1 m) ficam deslocadas para a direita. Em [55 trajetórias por frequência](alcance.mjs), a menor diferença lateral foi 3,109 m e 2,412 m respectivamente, contra um raio de 1,34 m. A perseguição chegou a 28/30 em 30, 60 e 120 Hz. Isso demonstra a falha nos casos medidos, sem provar um limite matemático. Primeiro testar trazer essas duas coroas para a linha assistida e sinalizar quando o comando perde força. Exigir uma linha reproduzível de 30/30 e chegada segura sem tocar. Preservar a independência da pergunta.
2. **Fixar um teste de pose e contato.** O roteiro padrão arrasta 6,8% da largura contra uma escala de 15,5%, cerca de 44% de comando em 390 px. No batente, a [direita](rodada3/limites/432-direita.png) abaixa o corpo e a [esquerda](rodada3/limites/432-esquerda.png) o levanta. [enquadramento.ts](../enquadramento.ts) alterna desenhos por tempo e limiar, e após a troca usa o módulo da inclinação para ambos os lados. Comparar apoio esquerdo, neutro e direito com as mesmas entradas antes de mexer na câmera. Medir a posição das duas fixações, a borda ativa, a normal e a sombra em cada quadro.
3. **Separar resolução de qualidade artística.** O relógio de captura a 30 Hz aciona a redução de resolução de [world.ts](../world.ts). Repeti a partida sem direção na mesma janela. O canvas passou de 643 × 1392 para 585 × 1266 e, aos 3 s, 390 × 844. A 60 Hz ficou em 643 × 1392. Comparar [30 Hz](rodada3/espera-30.png) e [60 Hz](rodada3/espera-60.png) aos 16,5 s. Para aprovar o rosto, registrar o buffer e comparar também a 60 Hz. Usar a filmagem atual para continuidade.

## Primeira prova da fase 2, quando autorizada

[Conceito aprovado](../../../LIA_SNOWBOARD_CODEX_PACK/referencias/01_direcao_de_arte/lia_referencia_aprovada.webp) · [Proporções](../../../LIA_SNOWBOARD_CODEX_PACK/referencias/02_lia/02_turnaround_e_proporcoes.png) · [Ação](../../../LIA_SNOWBOARD_CODEX_PACK/referencias/02_lia/03_poses_de_acao.png) · [Expressões](../../../LIA_SNOWBOARD_CODEX_PACK/referencias/02_lia/04_rosto_expressoes_e_equipamentos.png) · [Mestres da Rota](../../../docs/pesquisa/direcao-arte-rota.md)

A dependência principal é um modelo editável com esqueleto, deformação facial e prancha separada. Não há GLB, glTF, FBX ou .blend versionado. Blender não apareceu no PATH deste PC. [piloto.ts](../piloto.ts) carrega sete folhas em uma malha rasa com quatro ossos, material sem iluminação, teste de profundidade desligado e orientação copiada da câmera. Esse método preserva o desenho em poucos ângulos e impede uma órbita convincente. Manter essa versão como retorno. Não retomar o boneco antigo.

- **Primeiro trecho de 8 a 12 s.** Um único modelo na luz da pista, visto de costas nos dois apoios, de perfil e em três quartos. Usar a primeira geração da Rota para expressão e acabamento, a seleção aprovada para composição e a ficha final para roupa. Conferir sorriso, olhos, pinta, argolas, tranças castanhas com anéis, lentes laranja e roxas, jaqueta amarela e creme com centro roxo, calça cargo roxa, mochila com coroa, botas claras e prancha roxa e amarela. Comparar em tamanho de jogo e ampliado.
- **Depois, um salto.** Prancha e fixações guiam os pés por cinemática inversa. Quadril, joelhos e ombros transferem peso, mãos chegam ao ponto de pega, tranças atrasam e recuperam sem atravessar o corpo. Continuar até absorver o impacto e devolver a direção. Inspecionar os quadros adjacentes sem clarão. Acionar spray e rastro pela borda em contato e conservar a supressão no ar. Fazer a sombra do corpo coincidir com a de contato.
- **Só então as três roupas.** Variar os materiais e acessórios sobre o mesmo esqueleto e animação. Repetir curva, salto, espera, troca, pouso e reinício nas duas telas. Validar equivalência de leitura das três respostas. Manter em separado as etapas posteriores de volume da vila, arco e árvores, luz, coroa em relevo, interface e áudio. Nenhuma expansão até aprovação do trecho jogável.

## O que foi validado

- Base GitHub `fd0076b`, mesma árvore do bundle `5e9879e`. SHA-256, `git bundle verify` e `git fsck --full --no-dangling` passaram. Dependências instaladas com Node 24.15.0 e npm 12.2.0 via `npm ci` nos dois projetos. Builds passaram e o HTML exportado ficou igual no Git. Aplicação React/Vite com 344 testes e neve Three.js 0.186.1/WebGL2 com 6 testes, incluindo trajetória a 30–144 Hz. Lint inicial com 11 avisos de código sem uso, inclusive nas cópias de controle.
- Chrome 159 no Windows, Intel Graphics 0x7D45. Captura de 991 quadros a 30 fps, 390 × 844, sem áudio. Emulação de toque em 320 × 720 e 432 × 768. Pausa, retomada, [Chama solar](toqueSolarPC/fim.png), [Aurora rosa](rodada3/fim.png), [Pulso polar](toquePolarPC/fim.png) e reinício com zero. Seis partidas extras com os dois batentes e inversões rápidas, três roupas por tela. [Capturas de contato e curva](rodada3/limites/), índices 0 solar, 1 rosa e 2 polar.
- Partida no servidor local em tempo real. Dedo mantido até a pergunta e solto sobre a interface, confirmação permaneceu desativada. Pausa por teclado e retomada por toque. Após 120 s reais, posição, pontuação e escolha permaneceram iguais em 260 m. Troca da primeira para a terceira resposta e dois cliques programáticos em Confirmar produziram apenas Pulso polar. Chegada e reinício sem erro de página. A prévia da Rota abriu com Nina sem carregar a neve. Cadastro, voz remota, escuta do áudio, celular físico e avaliação com pessoas continuam fora desta validação.
- A revisão independente do Claude Code via Orca orientou a conferência dos cortes, limites de direção, assistência e brilho. Codex verificou os casos e registrou as evidências. Jogo, HQ da Dona Cida, diagnóstico, progresso e controles anteriores permanecem intactos.

### Cadência em tempo real

Duas execuções de 12,5 s por modo, sem gravação, descartando o primeiro segundo dos intervalos. O teste cobre a aproximação à rampa. A variação entre rodadas impede atribuir o custo ao modo ou extrapolar para telefone.

| Execução | Quadros/s | p95 do intervalo | Mediana da GPU |
| --- | ---: | ---: | ---: |
| [Auto 1](rodada3/auto.json) | 54,95 | 40,1 ms | 5,68 ms |
| [Auto 2](rodada3/repeticao/auto.json) | 74,37 | 13,7 ms | 4,39 ms |
| [Leve 1](rodada3/leve.json) | 71,67 | 13,6 ms | 4,03 ms |
| [Leve 2](rodada3/repeticao/leve.json) | 68,80 | 26,5 ms | 6,20 ms |

Para repetir em PowerShell em `prototipos/neve`, use nomes de saída inéditos. O script existente sobrescreve pastas de mesmo nome.

~~~powershell
$env:FFMPEG = (Get-Command ffmpeg).Source
node capturar.mjs novaRodada video
node capturar.mjs novaRodada medir
node capturar.mjs novaRodada medir leve
node capturar.mjs novoSolar toque leve 320x720 0
node capturar.mjs novoPolar toque auto 432x768 2
node qa-v2/alcance.mjs
~~~
