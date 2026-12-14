# Altitude V2 · decisão, ritmo e controle

Versão jogável em `d2f603a`, com a mudança de movimento em `e177a38`. A versão anterior está em `a775c92`. [Jogar offline](../../Altitude.html) · [Partida com áudio](partida.mp4) · [Gravação anterior](../rodada3/descida.mp4)

| Momento | Antes | Agora |
| --- | --- | --- |
| Linha de coroas | [Descida](../rodada3/inicio.png) | [Descida](inicio.png) · [Limite esquerdo](esquerda.png) · [Limite direito](direita.png) |
| Entrada no salto | [Rampa](../rodada3/rampa.png) | [Rampa](rampa.png) · [Salto](salto.png) |
| Festa das Luzes | [Orbes](../rodada3/escolha.png) | [Fotos](pergunta.png) · [Seleção](escolha.png) · [Pausa](pausa.png) |
| Transformação | [Aurora](../rodada3/troca.png) | [Solar](solar/troca.png) · [Aurora](troca.png) · [Polar](polar/troca.png) |
| Retorno à pista | [Pouso](../rodada3/pouso.png) | [Solar](solar/pouso.png) · [Aurora](pouso.png) · [Polar](polar/pouso.png) |

## Observações

- O prompt 09 do pack já pedia moedas com relevo, giro, coleta e áudio. A coroa agora gira em 3D. Uma sequência de cinco coletas dispara uma variação musical e visual. A assistência na rampa e na chegada permite acompanhar a linha inteira. O teste de trajetória alcança 30/30.
- Na partida gravada em tempo real no Chrome, com gestos automatizados, foram coletadas 18/30 coroas. O vídeo inclui apenas o som do jogo. Para esta sessão, a faixa foi atrasada 410 ms após comparar os sons com o contador. As capturas estáticas usam outra trajetória e outro relógio.
- A decisão usa três fotos da HQ para representar eletrônica, desenho e ensino. São imagens de atividades relacionadas. A primeira mostra um circuito e a segunda mostra desenho em mesa digitalizadora. A pergunta, as respostas e os efeitos de cada escolha foram preservados. [Créditos](../../../../public/jogo/escolhas/creditos.json)
- A Lia mantém a pose de base durante a curva. A pressão, a inclinação e o balanço das tranças variam com o movimento. O joystick chega aos dois limites sem troca de desenho. Ainda há cortes entre poses aéreas e no pouso, com diferenças de prancha e equipamento. Falta a personagem 3D articulada.
- A descida leva cerca de 24 a 26 s fora da pergunta. A passagem da borda até a pergunta leva cerca de 1,2 s. A espera continua livre. Confirmada a escolha, o contato com a neve ocorre em cerca de 2,4 s.
- O Chrome no PC simulou telas de 320 × 720, 390 × 844 e 432 × 768 nas três escolhas. O intervalo entre quadros no percentil 95 foi de 13,7 ms em [automático](auto.json) e 13,5 ms em [leve](leve.json), com GPU Intel no PC. Restam testes em aparelhos físicos, avaliação do som nos alto-falantes de celular e teste de diversão com jogadores.

## Repetição

Na pasta `prototipos/neve`, com Node 24, Chrome e FFmpeg disponíveis, use uma pasta nova para preservar estas evidências.

```sh
npm test
npm run build
node capturar.mjs previa-local quadros auto 390x844 1
node capturar.mjs previa-local/solar toque leve 320x720 0
node capturar.mjs previa-local/polar toque auto 432x768 2
node capturar.mjs previa-local medir auto
node capturar.mjs previa-local medir leve
node qa-v2/gravar-com-som.mjs previa-local
```

A gravação aceita um atraso opcional do áudio em milissegundos depois do nome da pasta. Meça o desvio de cada sessão antes de aplicar uma correção. Para verificar o áudio, os dois limites do joystick, a pausa, a espera de 120 s simulados, a troca de opção, a confirmação dupla e o reinício, execute `npm run dev` e, em outro terminal, `node qa-v2/verificar-interacao.mjs previa-local`.
