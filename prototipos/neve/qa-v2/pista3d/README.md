# Altitude V2 · Lia em 3D

[Partida gravada com som](partida.mp4) · [Versão anterior](../decisao/partida.mp4) · [Estúdio de poses](../../Altitude.html?atelier) · [Referência de proporções](../../../../LIA_SNOWBOARD_CODEX_PACK/referencias/02_lia/02_turnaround_e_proporcoes.png)

## Direção de produção e critérios usados

- **Entrada**. Reaproveitar o papel, a moldura, o foco, o som e a confirmação do elenco da HQ em dois quadros diagonais de mesmo peso. A neve mostra apenas Lia, a atleta implementada. A HQ mantém o elenco e a retomada. O menu usa os mestres existentes do vale, da Lia, da fachada e da pose de voo em composição CSS. Não foi necessário gerar novos rostos.
- **Primeira descida**. Manter o guia escolhido e ensinar com um controle que reage ao dedo, cinco coroas e uma prévia das fotos. A pessoa pode pular ou rever a explicação. O treino é visual e não pede microfone. A prancha só começa a se mover ao sair do treino.
- **Movimento**. Aumentar cerca de 8% a velocidade média no chão e encurtar a inversão de direção, mantendo a primeira curva assistida. A borda, a velocidade lateral e a posição evoluem em passos de 1/120 s. No joystick o curso do dedo cabe no círculo. No restante da tela a origem é o ponto inicial do arrasto.
- **Personagem**. Usar uma única hierarquia tridimensional da largada à chegada. Fixar as botas à prancha, flexionar joelhos e tronco, conter as tranças atrás do rosto e atualizar os acessórios nos mesmos pontos de articulação em todas as vistas. Avaliar a silhueta no ar, a leitura da mão e a continuidade do pouso. O modelo deriva do estudo Three.js do projeto com geometria articulada, rosto texturizado e deformação de pálpebras.
- **Transformação**. Preservar a pergunta e suas fotos. Mostrar os itens só depois da confirmação. Diferenciar também na vista traseira durante a descida. Coroas e velocidade ficam fora do resultado vocacional.

## Evidências

| Trecho | Capturas |
|---|---|
| Escolha do jogo | [Dois quadros](../qa-entrada/jogos.png) · [Rota Radical](../qa-entrada/radical.png) · [O Prédio](../qa-entrada/predio.png) · [Elenco da neve](../qa-entrada/elenco.png) |
| Tutorial e saída | [Orbe e direção](../qa-entrada/direcao.png) · [Coroas](../qa-entrada/coroas.png) · [Decisão](../qa-entrada/escolher.png) · [Pausa](../qa-entrada/pausa.png) · [Volta à HQ](../qa-entrada/hq.png) |
| Direção | [Esquerda](esquerda.png) · [Direita](direita.png) · [Rastro](curva.png) · [Rampa](rampa.png) |
| Salto | [Manobra](manobra.png) · [Pergunta](pergunta.png) · [Seleção](escolha.png) · [Pouso](pouso.png) |
| Montar as lanternas | [Circuito solar](solar/troca.png) · [Fones de pulso e asas de energia](atelier/solar.png) |
| Desenhar as projeções | [Ateliê da aurora](troca.png) · [Boina e pincéis de luz](atelier/aurora.png) |
| Ensinar a turma | [Mestra das estrelas](polar/troca.png) · [Capelo e livro orbital](atelier/polar.png) |
| Construção 3D | [Lateral](atelier/perfil.png) · [Oposto](atelier/lado.png) · [Apoio](atelier/curva.png) · [Pouso](atelier/pouso.png) |
| Ambiente | [Manhã](luz/manha.png) · [Tarde](luz/tarde.png) · [Crepúsculo](luz/crepusculo.png) · [Vila](luz/vila.png) |
| Chegada | [Marco](portal.png) · [Quiosques](lojas.png) · [Torre](torre.png) · [Resultado](fim.png) |

As capturas da Solar e da Polar registram os testes por toque anteriores ao ajuste final de luz. As capturas da câmera em tempo simulado avançam por intervalos e podem mostrar outra pontuação ou partículas em outra posição. O vídeo é a referência para ritmo e efeitos. Foi gravado no Chrome em tempo real, com gestos automatizados e áudio do próprio jogo, 390 × 844, 30 quadros/s, 28,23 s, 12 de 30 coroas. A faixa foi alinhada em 1.180 ms nesta sessão após comparar as notas com o contador. Essa correção é exclusiva da gravação.

## Revisão contra o pack

| Prompts | Resultado e limites |
|---|---|
| 00–04 | A pista usa a base da fase 1. Os testes cobrem tangência da rampa, trajetória entre 30 e 144 Hz, continuidade do giro e alcance de 30/30. O ganho de velocidade é relativo à versão `00161c8`. |
| 05–06 | O modelo substitui as trocas de desenhos. A orientação da prancha, o balanço do corpo, a largura do sulco e a emissão de neve respondem à direção e ao contato. O rosto tem um sorriso predominantemente fixo. Ainda há diferenças na roupa, no cabelo, nas mãos e no acabamento em relação à arte aprovada. O contorno branco do estúdio é mais forte do que o da partida. |
| 07–09 | A luz afeta os materiais, a serra, a neblina e a neve. O jogo passa da manhã à vila iluminada. A vila ganhou torre, quiosques e marco reativo. A camada de pinheiros e o arco ainda usam recortes. Falta uma revisão de repetição e de contato da biblioteca ambiental inteira. |
| 10–11 | A decisão congela a trajetória e aceita trocar de foto até confirmar. O marco dá retorno sonoro e pode vibrar brevemente quando há suporte. Testados silêncio, pausa, reinício, espera de 120 s simulados, toque sustentado na rampa e confirmação duplicada. A orbe tem instruções escritas. |
| 12 | A medição inclui uma descida completa com escolha no meio. Dispositivo móvel físico, aquecimento prolongado, vibração, qualidade dos alto-falantes e diversão com participantes ainda precisam de validação. A modalidade continua sendo uma experiência curta de uma escolha. Não produz diagnóstico nem salva respostas no histórico da HQ. |

## Desempenho da versão final

Chrome 159, Windows, Intel Graphics via ANGLE D3D11, emulação de 390 × 844. Sessões separadas de aproximadamente 23,4 s, sem captura de vídeo simultânea. O primeiro segundo fica fora do cálculo do intervalo de quadros. O tempo de GPU usa consultas de temporização WebGL nas amostras disponíveis.

| Modo | Resolução interna | FPS médios | P95 de quadro | P99 de quadro | Mediana GPU |
|---|---|---:|---:|---:|---:|
| [Auto](auto.json) | 643 × 1392 | 65,26 | 26,7 ms | 40,2 ms | 6,19 ms |
| [Auto, repetição](repeticao/auto.json) | 643 × 1392 | 65,46 | 26,7 ms | 40,1 ms | 5,49 ms |
| [Leve](leve.json) | 487 × 1055 | 73,94 | 13,8 ms | 14,2 ms | 4,42 ms |

O automático supera 60 fps na média, com quadros que excedem 16,7 ms nas duas execuções. O leve foi mais uniforme. O HTML passou de 6,62 para 4,26 MB ao empacotar a textura facial em WebP. A próxima análise de desempenho deve isolar o custo na aproximação da vila, com muitas janelas, luzes e partículas. Faltam medidas de memória e temperatura em dispositivos reais.

## Reprodução

Com as dependências da raiz e do protótipo instaladas, Chrome e FFmpeg, use uma pasta nova. Os três últimos comandos de inspeção interativa usam os servidores locais. O fluxo da aplicação também aceita a variável de ambiente `ROTA` com o endereço do build servido.

```sh
npm test
npm run build
node capturar.mjs previa-local quadros auto 390x844 1
node capturar.mjs previa-local/solar toque leve 320x720 0
node capturar.mjs previa-local/polar toque auto 432x768 2
node capturar.mjs previa-local medir auto
node capturar.mjs previa-local medir leve
node qa-v2/gravar-com-som.mjs previa-local
node qa-v2/atelier.mjs previa-local
node qa-v2/verificar-interacao.mjs previa-local
node qa-v2/luz.mjs previa-local
node qa-v2/fluxo.mjs previa-local/entrada
```
