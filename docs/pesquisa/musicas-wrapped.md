# Músicas do Wrapped

O Wrapped usa três faixas instrumentais de HoliznaCC0. A seleção começa com um groove de disco a 99 BPM, avança para a batida de sintetizadores a 120 BPM e mantém esse pulso com um arranjo mais brilhante nos cartões finais.

## Faixas escolhidas

### Cartões 1–2 · Dancing

A batida de 99 BPM, o baixo de disco e o timbre mais macio deixam espaço para o prédio aceso e as escolhas marcantes. O trecho entra com o groove e ganha movimento com as camadas superiores. [Página da faixa e licença CC0 1.0](https://freemusicarchive.org/music/holiznacc0/only-in-the-milky-way-part-2/dancing/).

### Cartões 3–4 · Retro Synths

O bumbo regular de 120 BPM e a linha de baixo mais presente dão peso à revelação e ao ranking. O trecho começa com bateria e sintetizadores já estabelecidos. [Página da faixa e licença CC0 1.0](https://freemusicarchive.org/music/holiznacc0/power-pop/retro-synths/).

### Cartões 5–6 · Happy Dance

A melodia de sintetizador mais clara e a percussão mais brilhante dão à caracterização e ao compartilhamento um fechamento festivo. O andamento se mantém em 120 BPM na passagem da revelação ao final. [Página da faixa e licença CC0 1.0](https://freemusicarchive.org/music/holiznacc0/power-pop/happy-dance-2/).

## Candidatas avaliadas

A licença CC0 1.0 Universal foi conferida na página de cada faixa. Os valores de BPM foram estimados pela periodicidade dos ataques rítmicos e pela repetição dos compassos nos arquivos originais.

| Faixa | BPM | Avaliação | Licença na fonte |
| --- | ---: | --- | --- |
| Dancing | 99 | Escolhida para os cartões 1–2. | [CC0 1.0](https://freemusicarchive.org/music/holiznacc0/only-in-the-milky-way-part-2/dancing/) |
| Retro Synths | 120 | Escolhida para os cartões 3–4. | [CC0 1.0](https://freemusicarchive.org/music/holiznacc0/power-pop/retro-synths/) |
| Happy Dance | 120 | Escolhida para os cartões 5–6. | [CC0 1.0](https://freemusicarchive.org/music/holiznacc0/power-pop/happy-dance-2/) |
| Funky Pop | 121 | Groove de synth-funk com baixo sincopado. A abertura pedia um pulso mais espaçado. | [CC0 1.0](https://freemusicarchive.org/music/holiznacc0/power-pop/funky-pop/) |
| 50 Over The Speed Limit | 140 | A subdivisão rápida e o salto de intensidade na entrada da percussão puxam para ação. | [CC0 1.0](https://freemusicarchive.org/music/holiznacc0/power-pop/50-over-the-speed-limit/) |
| Day Dreams | 130 | A introdução é mais atmosférica e a faixa tem elementos de chip music. | [CC0 1.0](https://freemusicarchive.org/music/holiznacc0/power-pop/day-dreams/) |
| Love Love Love | 115 | O trecho cheio tem subgrave e bateria de destaque. A abertura pedia uma batida mais leve e o fechamento pedia uma melodia mais brilhante. | [CC0 1.0](https://freemusicarchive.org/music/holiznacc0/power-pop/love-love-love/) |
| Back In The 80s | 120 | O baixo e a bateria sustentam a revelação. O trecho escolhido de “Retro Synths” compartilha notas de baixo com a abertura e se aproxima da textura eletrônica do final. | [CC0 1.0](https://freemusicarchive.org/music/holiznacc0/power-pop/back-in-the-80s/) |

## Montagem e verificação

| Arquivo | Trecho do original | Crossfade | Duração decodificada | LUFS integrados | Pico verdadeiro | Tamanho |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `wrapped-abertura.mp3` | 29,061–67,849 s | 1,818 s | 38,788 s | -16,0 | -2,0 dBTP | 621.548 bytes |
| `wrapped-revelacao.mp3` | 71,970–103,970 s | 1,500 s | 32,000 s | -16,0 | -3,8 dBTP | 512.878 bytes |
| `wrapped-final.mp3` | 31,970–63,970 s | 1,500 s | 32,000 s | -16,0 | -3,8 dBTP | 512.878 bytes |

Cada trecho contém 16 compassos, com as duas bordas recuadas em 30 ms em relação ao início do compasso para preservar o ataque da batida. No FFmpeg, o crossfade de igual potência usa as curvas senoidais de entrada e saída para misturar os três últimos tempos com os três tempos do original que precedem o recorte. A compensação de ganho durante a sobreposição evita o aumento de volume quando os sinais são correlacionados.

Os arquivos receberam passa-altas em 30 Hz e foram codificados em MP3 estéreo de 44,1 kHz a 128 kbps. A inspeção da forma de onda e do espectrograma dos MP3s decodificados mostrou continuidade nas emendas. A diferença de nível entre os 200 ms antes e depois de cada emenda desviou no máximo 0,13 dB da mesma transição contínua no original. A escuta no fluxo do Wrapped fica para a validação integrada.

## Créditos

As três faixas foram dedicadas ao domínio público sob [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). A licença dispensa atribuição. O projeto registra os títulos, o autor e os links de origem em [creditos.json](../../public/jogo/som/creditos.json).
