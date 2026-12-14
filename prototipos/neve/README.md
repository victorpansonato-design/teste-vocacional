# Altitude · Rota Radical

Abra **Altitude.html** em um navegador com WebGL 2. O arquivo contém o jogo, as poses da Lia, as fontes, a arte e o áudio sintetizado. Não precisa de servidor, conta ou conexão de rede. A prévia funciona separada da aplicação principal. Não coleta informações nem grava respostas no histórico.

- Para dirigir, arraste para os lados, use o joystick ou as setas. A e D também funcionam.
- A faixa ao lado do retrato indica o avanço da descida. Não há comandos de manobra ou impulso nesta versão.
- A rampa principal é automática. Você pode soltar o controle e esperar pela pergunta. Escolha uma orbe e confirme.
- Use P ou Esc para pausar. Ao final, “Descer de novo” começa do zero.
- A descida dura cerca de 30 segundos, fora a espera no salto.

Esta é uma prova com a Lia e uma decisão ilustrativa. Falta avaliar acabamento da personagem, fluidez e ergonomia em celulares reais. Não há diagnóstico vocacional nesta etapa.

## Versão vertical

Na capa, **Ver a pista** mostra a câmera inicial. **Jogar** inicia a descida. Há um único layout vertical que ocupa o celular, com largura máxima de 9/16 da altura. Em telas largas o jogo fica centralizado.

A personagem jogável é 2,5D. A malha em relevo usa poses ilustradas com pesos para movimento do tronco, do braço e das tranças. A direção, a rampa, a decisão e o contato com a pista determinam os quadros. Existem cortes entre os ângulos desenhados. A pose frontal durante a pergunta e a comemoração são distintas. A câmera tem posições planejadas e não permite dar uma volta livre em torno da personagem.

A pintura do vale é uma textura projetada sobre uma malha com profundidade variável. As cristas, os bosques e o fundo do vale ganham distâncias próprias. A pista, os chalés, as cercas e as gôndolas têm posições em 3D. Os pinheiros e as camadas do arco são recortes. A versão de estudo anterior em Lia.html permanece isolada e não representa a atleta atual.

[Capturas](previa) · [Artes e prompts](arte-mobile.md) · [Broches e estudos anteriores](arte-lia.md)

## Desenvolvimento

Use Node 24 e execute `npm ci` nesta pasta. O comando `npm run dev` abre o servidor local na porta 5191. Execute `node empacotar.mjs` após alterar os PNGs para atualizar os WebP. Ajuste os limites em piloto.ts se a disposição dos desenhos mudar. O comando `npm test` simula o controle e verifica a sequência de poses nas três escolhas. Use `npm run build` para verificar os tipos e gerar dist/index.html e Altitude.html.

- `run.ts` simula a descida e as escolhas em passos de 1/120 s.
- `enquadramento.ts` define os ângulos, a pose e a altura da atleta na tela.
- `piloto.ts` carrega as poses e anima a malha da personagem.
- `world.ts`, `serra.ts` e `paint.ts` desenham a câmera, o relevo, as partículas e os objetos.
- `game.ts`, `hud.ts`, `style.css`, `magia.ts` e `sound.ts` controlam interação, interface, transformação e áudio.

[Direção visual](../../docs/pesquisa/direcao-arte-rota.md) · [Pesquisa e escopo](../../docs/pesquisa/rota-radical.md)