# Altitude · Rota Radical

Abra **Altitude.html** em um navegador com WebGL 2. O arquivo contém o jogo, as ilustrações aprovadas da Lia, as fontes, a arte e o áudio sintetizado. Não precisa de servidor, conta ou conexão de rede. Também é possível entrar pelo quadro **Rota Radical** do teste. A coleção salva neste navegador os conjuntos conquistados e os recordes por conjunto, sem identificação pessoal. Os três parceiros aparecem conforme a escolha nos saltos. Use **Minha coleção 3D → Apagar histórico** para limpar esses dados. Se o navegador bloquear o armazenamento, as conquistas duram apenas enquanto o jogo estiver aberto.

- Segure a seta esquerda ou direita e solte para voltar ao centro. Com dois dedos, vale a última seta pressionada. No teclado, use as setas ou A e D.
- A faixa ao lado do retrato indica o avanço da descida. Não há comandos de manobra ou impulso nesta versão.
- A rampa principal é automática. Você pode soltar o controle e esperar pela pergunta. Toque na foto de uma atividade. Você pode trocar a seleção antes de confirmar, sem limite de tempo.
- Use P ou Esc para pausar. Ao final, “Jogar de novo” começa do zero.
- São três pistas de 676 m com 40 coroas em cada uma. O placar mostra o total da viagem, até 120. Ao atravessar os portais, a Lia conserva o equipamento, a velocidade, a sequência e o turbo. A cada cinco coletas seguidas, o turbo acelera a prancha em até 12% por 1,4 segundo na neve. A barra dourada mostra o tempo restante. O salto e a pausa conservam o impulso. Perder uma coroa reinicia a contagem para o próximo turbo.

A [travessia com portais](qa-v2/portais/README.md) tem oito decisões sem tempo limite. No pódio, **Ver meus interesses** recupera as atividades escolhidas e mostra sugestões de cursos. A exploração opcional por área não altera o perfil. Só as escolhas entram no [resultado exploratório](base-vocacional.md). O jogo não tem validação psicométrica.

## Versão vertical

Na capa, **Ver a pista** mostra a câmera inicial. **Jogar** começa a descida. Na versão integrada, a pista abre após a escolha da Lia. A orbe pede para segurar a seta direita, soltar e virar à esquerda depois da quinta coroa. A pista desacelera até esperar pelo gesto certo, sem prazo. Use **Pausa → Sair do treino** para seguir sem dicas e **Pausa → Refazer treino** para recomeçar com a orbe. Repetir uma descida completa começa sem o treino. O botão **Jogos** na pausa ou no fim retorna à seleção. Há um único layout vertical que ocupa o celular, com largura máxima de 9/16 da altura. Em telas largas o jogo fica centralizado.

A partida mantém a Lia ilustrada aprovada na descida e na manobra. Depois da confirmação, a roupa e a prancha mudam e surge um parceiro 3D. A roupa passa de uma pista à próxima. As escolhas em solo dão novas cores ao rastro. Na chegada, toque em **Minha coleção 3D** e arraste para girar o parceiro, a prancha ou o acessório. A galeria também funciona pelas setas. Escolha **Resultado** ou pressione Esc para voltar.

Para comparar, [a opção clássica](Altitude.html?classica) usa Chama solar, Aurora rosa e Pulso polar. O modelo 3D experimental de corpo inteiro continua restrito ao [estúdio](Altitude.html?atelier). Para mudar a personagem da pista, compare as capturas de [descida](qa-v2/aprovada/inicio.png) e [salto](qa-v2/aprovada/pergunta.png) com a nova proposta e obtenha aprovação visual antes de substituir as artes.

A pintura do vale é uma textura projetada sobre uma malha com profundidade variável. As cristas, os bosques e o fundo do vale ganham distâncias próprias. A pista, os chalés, as cercas e as gôndolas têm posições em 3D. Os pinheiros e as camadas do arco são recortes. A versão de estudo anterior em Lia.html permanece isolada e não representa a atleta atual.

[Treino, coleção e medições atuais](qa-v2/treino/README.md) · [Conjuntos e galeria 3D](qa-v2/conjuntos/README.md) · [Artes e prompts dos conjuntos](arte/conjuntos.md) · [Partida com turbo](qa-v2/turbo/partida.mp4) · [Partida anterior com a Lia aprovada](qa-v2/aprovada/partida.mp4) · [Histórico do estudo 3D, escolha de jogo e tutorial](qa-v2/pista3d/README.md) · [Decisão com fotos, pausa e partida com som](qa-v2/decisao/README.md) · [Capturas anteriores](previa) · [Artes e prompts](arte-mobile.md) · [Broches e estudos anteriores](arte-lia.md)

## Desenvolvimento

Use Node 24 e execute `npm ci` na raiz e depois nesta pasta. O tutorial importa a orbe React do aplicativo. O comando `npm run dev` abre o servidor local na porta 5191. Execute `node empacotar.mjs` após alterar os PNGs para atualizar os WebP. O comando `npm test` simula o controle e verifica as poses, a câmera e as oito decisões. Use `npm run build` nesta pasta para verificar os tipos e gerar dist/index.html e Altitude.html. A aplicação principal usa esse HTML sob demanda. Depois de atualizá-lo, rode `npm run build` na raiz para empacotar a nova versão.

- `direcao.ts` combina botões e teclado. `portais.ts` desenha os arcos e a passagem sobre o cenário. A pista seguinte é preparada em lotes durante a descida.
- `treino.ts` reconhece gestos em tempo real enquanto o relógio da descida desacelera. `colecao.ts` guarda apenas o maior placar e a maior série de cada conjunto.
- `run.ts` simula a descida e as escolhas em passos de 1/120 s.
- `enquadramento.ts` define os ângulos, a pose e a altura da atleta na tela.
- `piloto.ts` anima a Lia na pista com as ilustrações `partida`, `voo`, `troca` e `retorno`. As variantes usam `circuito`, `atelie`, órbita, prisma e cosmos. A exportação verifica as folhas no HTML.
- `transicao.ts` e `reliquias.ts` animam a troca e os parceiros. `pecas.ts` e `vitrine.ts` montam os modelos de inspeção no mesmo renderizador da pista.
- `studio.ts`, `lia.ts`, `trancas.ts`, `rosto.ts` e `arsenal.ts` são o estudo 3D separado.
- `world.ts`, `ambiente.ts`, `serra.ts`, `coroas.ts` e `paint.ts` desenham a câmera, o relevo, as partículas e os objetos.
- `game.ts`, `guia.ts`, `hud.ts`, `style.css`, `magia.ts` e `sound.ts` controlam interação, interface, transformação e áudio.

[Direção visual](../../docs/pesquisa/direcao-arte-rota.md) · [Pesquisa e escopo](../../docs/pesquisa/rota-radical.md)
