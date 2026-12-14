# Retomada do teste vocacional · Altitude V2

## Prompt para o próximo chat

Continue o projeto de Victor em português brasileiro. Leia este documento inteiro, AGENTS.md e os arquivos indicados abaixo. Primeiro restaure e valide a versão recebida. Veja a partida real e as referências lado a lado. Faça uma crítica curta com evidências. A fase 1 foi implementada, ainda sem aprovação visual final. Se eu pedir para avançar, ataque primeiro a Lia na fase 2, em um trecho jogável curto. Mostre capturas reais e gravação, identifique diferenças e preserve o que funciona. Não amplie o mapa nem altere o teste vocacional. Trabalhe incrementalmente e valide o fluxo integrado.

## Como restaurar em uma pasta nova

Se recebeu Altitude.bundle e este guia, abra o terminal na pasta dos dois arquivos. Com Git e Node 24 instalados, execute uma linha por vez. Se o repositório já estiver restaurado, comece em git status dentro da raiz.

~~~sh
git clone -b main Altitude.bundle teste-vocacional
cd teste-vocacional
git status
git log -2 --oneline
npm ci
npm test
cd prototipos/neve
npm ci
npm test
npm run build
npm run dev
~~~

Abra http://127.0.0.1:5191 em modo celular. Para jogar sem instalar nada, abra prototipos/neve/Altitude.html em Chrome com WebGL2. O bundle é um arquivo de transporte. O origin do clone aponta para esse arquivo local. Não tente publicar nele. Não havia Git nem histórico remoto na pasta de origem. O primeiro commit 2c803f0 é a fotografia completa recebida e desenvolvida até a fase 1. O segundo adiciona este guia. Guarde o bundle original. Não publique assets ou dados externamente sem autorização.

A aplicação principal é separada. Veja README.md da raiz, src/App.tsx, src/jogo e os módulos de progresso. O servidor principal usa npm run dev na raiz e a prévia da Rota fica em http://localhost:5180/?rota. Dependências, dist, caches, fontes de terceiros em refs, segredos e outros itens ignorados pelo Git não são transferidos. A prévia da neve funciona sem credenciais. Serviços de voz da aplicação principal precisam de configuração local própria. Não copie chaves para o frontend.

## Ordem de leitura e revisão obrigatória

1. AGENTS.md e docs/pesquisa/direcao-arte-rota.md antes de gerar ou editar imagens. Abra os mestres ali indicados e compare rosto e composição. Leia docs/pesquisa/rota-radical.md. Acione Claude Code do projeto via Orca e divida os arquivos antes de editar. Na última tentativa, Claude ficou em leitura e a sessão OAuth estava expirada. A revisão dele não aconteceu. Verifique a sessão do novo PC.
2. LIA_SNOWBOARD_CODEX_PACK/COMECE_AQUI.md, README.md, prompts/00_diretor_geral.md, documentacao/01 a 06, skills/lia-snowboard/SKILL.md. Consulte os prompts da fase e os critérios de aceite. O plano pede aprovação da fatia jogável antes de expansão.
3. Abra referencias/01_direcao_de_arte/lia_referencia_aprovada.webp, gameplay_e_personagem_aprovados.webp e gameplay_vertical_alvo.png dentro do pack. Confira as quatro folhas em 02_lia, variações em 03_gameplay_variacoes, pranchas 04 e recortes 05. Cabelo rosa nas variações orienta a composição, não a identidade.
4. Assista ao diagnóstico antigo do pack e aos dois vídeos de controle em prototipos/neve/qa-v2/antes/descida.mp4 e depois/descida.mp4. O primeiro vídeo do pack é uma versão anterior, com o boneco rejeitado. Leia qa-v2/AUDITORIA.md, README.md local, arte-mobile.md e arte-lia.md. Compare os PNGs homônimos em antes e depois. As pastas camera, neve e teste são iterações intermediárias. Não edite a cópia de controle.

## O que Victor quer

Um teste acolhedor, fácil até para quem não joga. Preservar a história da Dona Cida. No futuro, entre nome completo e personagens vão dois cartões, esportes acima e história abaixo, reaproveitando elenco. Ainda não integrar. Skate e surfe vêm depois. Agora é só Lia, uma montanha, curva, rampa, escolha, transformação e pouso. Prévia vertical de cerca de 30 s fora a espera, com foco nos primeiros 20 s. Depois do pouso dá vontade de jogar outra vez?

Aceleração e salto automáticos, arrastar ou joystick, sem botões à direita para manobra ou impulso. Sem game over. Festa das Luzes espera indefinidamente uma confirmação. Montar as lanternas dá Chama solar, desenhar as projeções dá Aurora rosa e ensinar a turma dá Pulso polar. Coroas só medem a partida. Não há diagnóstico ou persistência no protótipo. Não inventar perguntas nem pesos vocacionais.

## Estado exato do código em prototipos/neve

- Vite, TS, Three.js e WebGL2. game.ts liga o relógio, controles, pausa e interface. run.ts controla pista e física em passos de 1/120 s, velocidade por inclinação, atrito, bordas assistidas e salto balístico guiado. A distância é física no chão e o tempo é dirigido na manobra. A pergunta congela o avanço. O HUD e o áudio estão em hud.ts, style.css, magia.ts e sound.ts.
- Fase 1, prompts 01 a 04. enquadramento.ts contém Follow e cameraRig, antecipação, amortecimento, campo de visão e poses. world.ts reúne câmera, cenário, rampa, coroas, partículas e rastro. neve.ts gera malha e material em metros, sombras de pinheiros e gelo. Use ?neve=leve para reduzir custo. serra.ts projeta a pintura do vale em profundidades diferentes. A pista é volumétrica, mas o horizonte ainda depende da pintura. Pinheiros e arco ainda têm recortes. Há rochas facetadas e a vila é menos rica que na referência.
- A Lia atual em piloto.ts é provisória, 2,5D em malha rasa articulada com poses ilustradas. Não é o modelo 3D final. Há cortes no voo, diferenças entre jaqueta e botas no chão e no ar e limitações de contato e rotação livre. Não voltar ao modelo antigo lia.ts ou Lia.html. Os PNGs estão em arte e as texturas em texturas. node empacotar.mjs regenera os WebP das folhas. Rever os recortes de piloto.ts se alterar o atlas.
- Fase 2, prompts 05 e 06. Priorizar um único modelo 3D original e animável em gameplay e close. Comparar rosto, pinta, sorriso, tranças castanhas com anéis dourados, argolas, lentes laranja/roxo, jaqueta amarelo/creme, calça roxa, mochila, botas e prancha com coroa. Validar primeiro silhueta traseira em curva, pés presos à prancha e close em três quartos. Resolver continuidade, vento, compressão, absorção do impacto, spray e três skins. Preservar uma versão jogável de retorno. Não esconder limitações com imagens estáticas. Ferramentas gratuitas permitidas quando úteis.
- Fases seguintes, ambiente e iluminação 07–09, escolha e HUD/áudio 10–11, desempenho e aceite 12. Não aprovar por build. A meta é o visual das referências em jogo.

## Evidências e reprodução

Antes da migração passaram 344 testes da raiz, seis da neve e o build da neve. Testes de trajetória em 30, 60, 90, 120 e 144 Hz incluem entradas idênticas, pontuação, espera, bordas e pouso. Chrome no PC com Intel UHD emulou 390×844 e toque em 320×720 e 432×768, incluindo pausa, três respostas e reinício. Em 12,5 s por modo, sem gravação, o p95 dos intervalos de quadro foi 14,2 ms antes, 14 ms depois e 7,1 ms no leve. GPU mediana de 6,52 / 5,86 / 3,66 ms respectivamente. Confira auto.json e leve.json. Isso não prova desempenho em celular físico. Faltam aparelhos reais, escuta do áudio e aprovação do Victor.

Para gravar novamente use Chrome instalado e FFmpeg indicado na variável FFMPEG ou Python com imageio_ffmpeg. capturar.mjs usa Playwright Core. Crie pastas de saída novas com os comandos abaixo dentro de prototipos/neve após o build. Os MP4 são capturas sequenciais da página inteira a 30 fps com relógio controlado, sem áudio. Medir usa relógio real separado.

~~~sh
node capturar.mjs rodada3 video
node capturar.mjs rodada3 medir
node capturar.mjs rodada3 medir leve
node capturar.mjs toqueSolar toque leve 320x720 0
node capturar.mjs toquePolar toque auto 432x768 2
~~~

Revise sobretudo a entrada do arco, mudanças de direção, enquadramento da prancha na decolagem, rosto, orbe, troca e contato no pouso. Entregue ao Victor links diretos para o jogo, vídeo e diferenças observadas. Faça commits pequenos e preserve o histórico.
