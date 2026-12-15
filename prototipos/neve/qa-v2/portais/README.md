# Altitude · Passagens em movimento

[Partida com som](descida.mp4) · [Medição em tempo real](auto.json) · [Travessia anterior](../travessia/README.md)

A Lia mantém a roupa e o parceiro ao cruzar os portais. O placar, a sequência e o turbo continuam entre as pistas. Os recordes de cada conjunto contam somente as coroas e séries do trecho correspondente. A transição é automática. A escolha de cada atividade continua sem prazo e independente da pontuação.

| Trecho | Pista | Decisões | Passagem |
| --- | --- | --- | --- |
| Vila das Luzes | [Bosque](pista-1.png) | [Festa](pergunta-1.png) · [Rádio](pergunta-2.png) | [Portal de gelo](portal-2.png) |
| Gruta de Cristal | [Cristais](pista-2.png) | [Visitas](pergunta-3.png) · [Show](pergunta-4.png) · [Trilha](pergunta-5.png) | [Portal das estrelas](portal-3.png) |
| Porto das Estrelas | [Porto](pista-3.png) | [Festa ao ar livre](pergunta-6.png) · [Cometa](pergunta-7.png) · [Encerramento](pergunta-8.png) | [Pódio](fim.png) · [Perfil](perfil.png) |

## Verificação

- O percurso passou de 1.362 m a 2.028 m, com 18 desafios e 120 coroas. Na simulação com dois botões, a velocidade média longitudinal na neve em uma pista passou de 23,5 para cerca de 34,3 m/s. A viagem completa durou cerca de 61 s com escolha imediata. Uma sequência perfeita é possível a 30, 60 e 120 Hz. Os testes usam entradas calculadas, sem medir a habilidade de jogadores.
- O vídeo do HTML exportado tem 2.785 quadros a 30 FPS, áudio estéreo e 92,83 s. Usa toques em um padrão fixo, sem treino, com 2,5 s por decisão e registro do resultado. A partida gravada obteve 44 coroas. O vídeo usa relógio controlado e não mede o desempenho.
- Em uma segunda execução isolada, o Chrome com tela de 390 × 844 e toque emulados no Windows registrou 69,97 FPS, p95 de 13,7 ms. A maior duração de quadro na janela de cinco amostras de cada lado da passagem foi de 26,9 ms e 39,8 ms. Na primeira execução, com build concorrente, o Porto teve um pico de 133,5 ms. Falta repetir em celulares físicos.
- As fotos ficaram cerca de 59% maiores em área em 390 × 844 e 69% em 320 × 568. A versão vertical é prioritária. Em paisagem baixa, as fotos encolhem para manter as legendas e a confirmação.
- O teste integrado percorreu a escolha de jogo e personagem, o treino, as oito decisões, pausa e retomada com seleção, perfil, área de Saúde, coleção e retorno ao menu. Conferiu o SHA-256 do HTML servido com o exportado.

## Reprodução

Na pasta do protótipo, com Chrome e FFmpeg disponíveis, rode `npm test`, `npm run build`, `node capturar.mjs portais video auto 390x844 0` e depois `node capturar.mjs portais medir auto 390x844 0`. Para conferir o aplicativo, faça o build da raiz e rode `npm run preview -- --host 127.0.0.1 --port 4175`. Em outro terminal, na pasta do protótipo, use `node conferir-mobile.mjs`. As capturas do fluxo integrado ficam em `.cache/mobile-*.png`.
