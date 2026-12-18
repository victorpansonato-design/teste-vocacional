# Altitude · Rota Radical

[Treino e decisões no celular](qa-v2/treino-mobile/README.md) · [Partida anterior com som](qa-v2/altitude-wrapped/descida.mp4) · [Decisões, retrospectiva e conferência](qa-v2/altitude-wrapped/README.md) · [Base vocacional e limites](base-vocacional.md)

Abra [Altitude.html](Altitude.html) para jogar sem servidor, conta ou conexão. No teste vocacional, entre em **Rota Radical → Descer com a Lia**. Quem tem uma HQ em andamento pode escolher **Jogar Altitude sem perder a HQ**. A prévia local do aplicativo também aceita `?rota&altitude`.

Lia leva a luz da vila até o porto para a festa do cometa. São três pistas de 676 m, com 40 coroas em cada, e oito decisões sem prazo. Só as atividades escolhidas contam para os interesses. Este é um [resultado exploratório](base-vocacional.md), sem validação psicométrica.

## Como jogar

- Segure uma seta na tela ou use ← e → ou A e D. Soltar traz a prancha ao centro. Com dois dedos, vale a última seta pressionada. Lia começa em movimento. Siga a seta amarela ou toque em **Pular treino**. As dicas acompanham as curvas e terminam sozinhas.
- Cinco coroas seguidas ativam o turbo na neve. Desviar dos obstáculos conserva o ritmo. Cruze as faixas de setas para ganhar impulso. Nas rampas a Lia salta sozinha. Depois de confirmar a escolha, toque em **Manobra** ou use Espaço quando o marcador estiver no amarelo. O pouso considera o momento e a estabilidade. Perder a janela não impede a chegada.
- Em cada pergunta, selecione uma atividade pela foto ou pelas teclas 1, 2 e 3. Pode mudar de ideia antes de confirmar. Há texto ampliado sem fotos e leitura em voz alta nos navegadores compatíveis.
- Use P ou Esc para pausar. Em **Modos de jogo**, o casual tem treino, o desafio aumenta a velocidade e mostra as metas, e a assistida faz as curvas por você. **Só escolhas** segue sem a pista, inclusive em aparelhos sem WebGL 2. É possível migrar para a leitura durante a descida preservando as decisões.
- Após cada confirmação e passagem de portal, a descida fica salva neste navegador, quando disponível. Ao voltar, continue do último ponto ou recomece. A leitura guarda as respostas em andamento separadamente.

## Chegada

O pódio abre a retrospectiva. Você pode escolher até dois ambientes, aprofundar suas escolhas ou seguir direto. Na versão integrada, a carteirinha do teste libera a leitura e os cursos, inclusive ao rever pelo histórico. O jogo salva a chegada antes dessa etapa. No arquivo offline, **Meu resultado** reabre a última viagem. Sem acesso ao armazenamento, veja o resultado antes de sair.

Use **Avançar**, **Voltar**, as laterais do cartão ou as setas do teclado. Segure para pausar. Na quinta tela, escolha o traje da Lia. Na última, baixe ou compartilhe o cartão se quiser. **Explorar cursos** abre as evidências, projetos e exemplos por interesse. No pódio, **Pista livre** repete uma descida com as decisões anteriores. **Refazer teste** inicia outra viagem.

Em **Minha coleção 3D**, arraste para girar o parceiro, a prancha ou o acessório. A galeria também aceita as setas. **Apagar histórico** dentro da coleção limpa as conquistas esportivas. Os resultados vocacionais usam um histórico separado.

## Arte e referências

Para comparar, [a opção clássica](Altitude.html?classica) usa Chama solar, Aurora rosa e Pulso polar. O modelo 3D experimental de corpo inteiro continua restrito ao [estúdio](Altitude.html?atelier). Para mudar a personagem da pista, compare as capturas de [descida](qa-v2/aprovada/inicio.png) e [salto](qa-v2/aprovada/pergunta.png) com a nova proposta e obtenha aprovação visual antes de substituir as artes.

A pintura do vale é uma textura projetada sobre uma malha com profundidade variável. As cristas, os bosques e o fundo do vale ganham distâncias próprias. A pista, os chalés, as cercas e as gôndolas têm posições em 3D. Os pinheiros e as camadas do arco são recortes. A versão de estudo anterior em Lia.html permanece isolada e não representa a atleta atual.

[Treino e medições da versão anterior](qa-v2/treino/README.md) · [Conjuntos e galeria 3D](qa-v2/conjuntos/README.md) · [Artes e prompts dos conjuntos](arte/conjuntos.md) · [Partida com turbo](qa-v2/turbo/partida.mp4) · [Partida anterior com a Lia aprovada](qa-v2/aprovada/partida.mp4) · [Histórico do estudo 3D, escolha de jogo e tutorial](qa-v2/pista3d/README.md) · [Decisão com fotos, pausa e partida com som](qa-v2/decisao/README.md) · [Capturas anteriores](previa) · [Artes e prompts](arte-mobile.md) · [Broches e estudos anteriores](arte-lia.md)

## Desenvolvimento

Use Node 24 e execute `npm ci` na raiz e depois nesta pasta. O guia do treino usa CSS e compartilha as cores da orbe do aplicativo. O comando `npm run dev` abre o servidor local na porta 5191. Execute `node empacotar.mjs` após alterar os PNGs para atualizar os WebP. O comando `npm test` simula o controle e verifica as poses, a câmera e as oito decisões. Use `npm run build` nesta pasta para verificar os tipos e gerar dist/index.html e Altitude.html. A aplicação principal usa esse HTML sob demanda. Depois de atualizá-lo, rode `npm run build` na raiz para empacotar a nova versão.

- `retomada.ts` valida e reconstrói cada trecho. `modos.ts` trata a assistência e a leitura. `festa-pista.ts` projeta as escolhas na neve.
- `chegada.ts` coordena salvamento e liberação. `wrapped.tsx`, `cartao.ts`, `perfil.ts` e `resultado.ts` apresentam a retrospectiva e a exploração.
- `direcao.ts` combina botões e teclado. `portais.ts` desenha os arcos e a passagem sobre o cenário. A pista seguinte é preparada em lotes durante a descida.
- `treino.ts` reconhece os gestos e aumenta a velocidade conforme a distância percorrida. `colecao.ts` guarda apenas o maior placar e a maior série de cada conjunto.
- `run.ts` simula a descida e as escolhas em passos de 1/120 s.
- `enquadramento.ts` define os ângulos, a pose e a altura da atleta na tela.
- `piloto.ts` anima a Lia na pista com as ilustrações `partida`, `voo`, `troca` e `retorno`. As variantes usam `circuito`, `atelie`, órbita, prisma e cosmos. A exportação verifica as folhas no HTML.
- `transicao.ts` e `reliquias.ts` animam a troca e os parceiros. `pecas.ts` e `vitrine.ts` montam os modelos de inspeção no mesmo renderizador da pista.
- `studio.ts`, `lia.ts`, `trancas.ts`, `rosto.ts` e `arsenal.ts` são o estudo 3D separado.
- `world.ts`, `ambiente.ts`, `serra.ts`, `coroas.ts` e `paint.ts` desenham a câmera, o relevo, as partículas e os objetos.
- `game.ts`, `guia.ts`, `hud.ts`, `style.css`, `magia.ts` e `sound.ts` controlam interação, interface, transformação e áudio.

[Direção visual](../../docs/pesquisa/direcao-arte-rota.md) · [Pesquisa e escopo](../../docs/pesquisa/rota-radical.md)
