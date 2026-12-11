# Abertura da HQ com Lia

A cena começa no quadro selecionado da Lia e termina quando Nina apresenta a primeira escolha. O prédio é ficcional e a oficina fica logo depois do patamar.

## Roteiro implementado (src/jogo/abertura)

Prévia direta: `http://localhost:5180/?rota&hq`. O fluxo completo começa em **Começar o jogo**, com a transição pixelada.

| # | Plano | O que acontece | Som |
|---|---|---|---|
| 1 | Close da Lia | Sai do preto e a câmera se aproxima devagar. O personagem sussurra: “Esse lugar tá fechado há anos… Então por que a porta tá aberta?” As piscadas são animadas em código. | Ambiente externo e drone grave |
| 2 | Chegada | A câmera parte do rosto da Lia no quadro aberto e recua até mostrar o prédio inteiro. | Rajada de vento |
| 3 | Porta | Toque em **Entrar**. A câmera vai até a porta e entra no close do puxador. | Whoosh |
| 4 | Puxador | Toque em **Abrir**. A porta range, a câmera acompanha a abertura e atravessa a fresta até a escada. | Rangido com eco e ambiente interno |
| 5 | Escada | “Tem luz lá em cima.” Toque em **Subir**. A câmera sobe até a porta da oficina e passa por ela. | Passos com eco de escadaria |
| 6 | Oficina | A câmera observa a sala. “Alguém passou por aqui… e faz pouco tempo.” | Zumbido elétrico |
| 7 | Inserto | Close do protótipo, que liga com um LED verde. | Clique e bip |
| 8 | Guia | O orbe do guia escolhido aparece: “Fui eu que deixei a porta aberta. Pode chegar.” Depois, o desafio. | Impacto grave e brilho |
| 9 | Escolha | Duas fotos reais em quadros de HQ. A pessoa também pode tocar nas próprias bancadas. | Acorde |
| 10 | Reação | A câmera vai até a bancada escolhida e o inserto correspondente. O guia reage. Depois aparece **Continua…**. | |

- **Câmera:** cada quadro é a arte original, inteira. Só a câmera enquadra, aproxima e funde (`camera.ts`), e os pontos de toque ficam presos à arte.
- **Personagens:** a mesma cena serve para Lia, Caio e Victor. Os quadros de cada um ficam em `quadros/abandonado` (Lia) e `quadros/<nome>`, e os insertos são comuns. `scripts/preparar-arte-abertura.py` só inclui um personagem quando todos os quadros dele existem. Prévia: `?rota&hq=caio`.
- **Piscada:** os recortes dos olhos do close vêm de `olhos-meio.png` e `olhos-fechados.png` com `regioes.json`. A animação da boca foi testada e retirada.
- **Vozes:** Lia usa Warm Brazilian Sophie, Caio usa Lucas - Bright & Energetic e Victor usa Rafael. As três são públicas da HeyGen e estão em `scripts/vozes.json`. O guia usa Nina ou Theo, conforme a escolha da pessoa. A Dona Cida usa Lourdes - Warm & Kind. As falas são geradas por `scripts/gerar-audios-jogo.mjs`.
- **Sons:** são gravações da BigSoundBank (CC0), listadas em `public/jogo/som/creditos.json`. A trilha de suspense é sintetizada.
- **Fotos das escolhas:** vêm da Pexels (licença Pexels), [6754837](https://www.pexels.com/photo/a-person-holding-a-soldering-gun-6754837/) e [6712712](https://www.pexels.com/photo/woman-taking-notes-during-interview-6712712/).

## Revisão da abertura

Ao tocar em **Começar o jogo**, a Lia aparece em [close](quadros/00-lia-close.png) e olha por cima do ombro. “Esse lugar tá fechado há anos. Então por que a porta tá aberta?” O plano abre para revelar a [fachada](predio/fachada-abandonada.png). O jogador toca em **Entrar** e a câmera avança pela porta. A porta e o corrimão servem de referência entre exterior, [escada](predio/hall-abandonado.png) e [oficina](predio/oficina-abandonada.png). Se o zoom em camadas ficar artificial ao cruzar a porta, usar um clipe curto que ligue os dois enquadramentos.

Na primeira decisão, testar fotos reais de ações que o aluno reconhece em segundos. Para **Montar e testar**, [mãos trabalhando num circuito](https://www.pexels.com/photo/a-person-holding-a-soldering-gun-6754837/). Para **Ouvir quem vai usar**, [uma entrevista com anotações](https://www.pexels.com/photo/woman-taking-notes-during-interview-6712712/). São candidatas em alta resolução da Pexels. No celular, servir recortes comprimidos no tamanho do cartão. Nina e a pergunta continuam sobre a oficina ilustrada.

Para a fala fixa da Lia, gravar a frase primeiro e animar a boca com a voz numa linha do tempo. Exportar o close com áudio em um clipe curto, acionado pelo toque inicial, com legenda.

### Briefs da revisão

Prévia feita no ImageGen integrado. Os quadros antigos abaixo documentam a geografia e os enquadramentos anteriores ao desgaste.

- **Close.** Usar o mestre de expressão da Lia, o retrato original, o enquadramento selecionado aprovado, a fachada revisada e o close de *The Streets* aos 3 s. Preservar o rosto, as tranças e os acessórios. Deixar os lábios visíveis, a porta azul desfocada à esquerda e espaço para a legenda.
- **Fachada.** Manter o enquadramento, a porta azul, a cobertura e o horizonte da imagem-mestre. Adicionar vidros quebrados, infiltração sob as janelas, tinta em placas, rachaduras no reboco e vegetação nas fissuras do piso. Luz natural de fim de tarde sobre concreto fosco.
- **Hall e oficina.** Manter portas, patamar, corrimão, janelas e bancadas nos mesmos pontos. Marcar o caminho da água com reboco exposto, ferrugem, degraus lascados e musgo localizado. Usar os PNGs atuais dos grafites e manter o cacho de giz e o sapo de capelo.

## Ordem dos quadros

| Quadro | O que acontece |
|---|---|
| [Seleção aprovada](../selecao/aprovada/02-lia-selecionada.png) | Ao tocar em **Começar o jogo**, o quadro da Lia ocupa a tela. A porta azul liga o retrato ao próximo plano. |
| [1. Chegada](quadros/01-chegada.png) | O plano abre para mostrar a Lia de corpo inteiro e a entrada. Ela olha para a porta entreaberta. |
| [2. Puxador](quadros/02-puxador.png) | Ao tocar na porta, o close mostra a mão da Lia no puxador de latão. A luz e a escada aparecem na fresta. |
| [3. Escada](quadros/03-escada.png) | Lia sobe. A porta da oficina está à direita no patamar, com o protótipo amarelo aparecendo ao fundo. |
| [4. Primeira decisão](quadros/04-primeira-decisao.png) | Lia para entre as bancadas. Nina aparece em uma camada sobre a imagem. |
| [Prévia da primeira decisão](04-primeira-decisao-previa.png) | Estudo da tela com Nina, balão e duas opções visuais. Usa a mesma cena do quadro 4. |

**Nina** — “A ideia é criar um botão pra pedir ajuda. Por onde você começaria?”

- [Montar e testar](detalhes/prototipo.png) — experimentar o botão, a caixa e o circuito.
- [Ouvir quem vai usar](detalhes/escuta.png) — conhecer a rotina das pessoas e entender onde o botão faria diferença.

## Imagens de referência

- **Lia.** [Corpo inteiro em três quartos](../personagens/lia/corpo-inteiro.png), [frente](../personagens/lia/modelo/frente.png), [perfil](../personagens/lia/modelo/perfil-direito.png), [costas](../personagens/lia/modelo/costas.png) e [expressão](../personagens/lia/modelo/expressao.png). Use o mestre em três quartos e o ângulo correspondente para cada novo quadro.
- **Prédio.** [Fachada](predio/fachada-base.png), [hall](predio/hall-base.png), [oficina pela entrada](predio/oficina-base.png) e [oficina no ângulo inverso](predio/oficina-reverso.png). Mantenha a porta dupla da fachada, o corrimão azul e a porta simples da oficina no patamar. De frente para as bancadas, o protótipo fica à esquerda e a escuta à direita. Olhando de volta para o hall, a descida começa depois do patamar.
- **Grafites.** [SOBE](grafites/wildstyle/sobe.png) aparece na escada e [UniAnchieta](grafites/wildstyle/unianchieta.png) fica entre as bancadas. Os PNGs transparentes da revisão usam só as letras.
- **Easter eggs.** Um cacho de giz perto do corrimão faz referência à Festa da Uva. O sapinho com capelo fica sob a bancada do protótipo. São detalhes opcionais da cena. [Histórico da Festa da Uva](https://festadauva.jundiai.sp.gov.br/historico-da-festa-da-uva/)

## Briefs de geração

As imagens foram feitas no gerador integrado com os mestres do projeto anexados. A seleção aprovada definiu o cenário inicial e os retratos originais definiram o rosto, a roupa e a luz da Lia.

- **Lia.** Estúdio neutro, roupa e acessórios idênticos ao mestre, luz difusa e poses legíveis de frente, perfil e costas. O close fixa a pinta, as tranças e as argolas. [The Streets · referência de personagens](https://www.instagram.com/ink.industries_/reel/De8nXHuvZnL/)
- **Prédio e quadros.** Concreto seco com faixa azul, luz de fim de tarde e sinais leves de tempo. A câmera parte do retrato e abre para o espaço. No puxador, corta para a mão e volta a abrir dentro do hall. [Referência do corte para o cenário](https://www.instagram.com/ink.industries_/reel/DXjY5TeD9-s/) · [Crystal Hunter · referência de detalhe](https://www.instagram.com/ink.industries_/reel/DZ9yT7SPpMa/)
- **Oficina.** Duas bancadas voltadas para o mesmo desafio. Num lado ficam caixa amarela, botão vermelho, fios e multímetro. No outro ficam caderno, gravador, desenhos de mãos e duas cadeiras. Os closes preservam os objetos de cada bancada.
- **Interface.** A prévia usa o papel branco quente e os contornos azuis da seleção. Nina, o texto e as escolhas podem entrar como camadas independentes sobre o quadro 4.
