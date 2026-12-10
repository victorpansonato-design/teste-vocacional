# Arte das salas · lote B

As decisões 5 a 8 têm dois quadros em PNG de 1024 × 1536 px e quatro pontos por sala em `objetos.json`. Os pontos são centros medidos no quadro final, com frações normalizadas a partir do canto superior esquerdo. Cada sala tem uma folha de contato com a abandonada à esquerda e a acesa à direita.

As oito imagens foram feitas no ImageGen integrado, uma geração e uma edição de iluminação por sala. As três referências diretas em todas as chamadas foram o [hall abandonado](../../abertura/predio/hall-abandonado.png), a [oficina abandonada](../../abertura/predio/oficina-abandonada.png) e o [quadro da oficina com o sapinho](../../abertura/quadros/abandonado/04-oficina.png). Cada edição recebeu como primeira imagem a versão abandonada da própria sala. O batente azul, as janelas aramadas, o corredor livre e a luz lateral dão continuidade à composição dos [quadros da abertura](../../abertura/README.md). O acabamento mantém o relevo fosco do concreto, com ferrugem nas ferragens e musgo nos percursos de infiltração. O [guia da INK Studio](../../../referencias-inkstudiofilms.md) orientou a luz de trabalho da biblioteca, o foco sobre a maca e a abertura do terraço para a paisagem.

## Quadros e pontos de toque

- **Biblioteca.** À esquerda, livros de direito abertos e empilhados sob um abajur (`d5-lei`). Ao centro, o cartaz com o botão, o microfone e o símbolo de silêncio (`d5-post`). À direita, o CRT com código e um cadeado desenhado no post-it (`d5-permissao`). O sapinho está na prateleira inferior à esquerda. Na acesa, os dois plafons, o abajur e o CRT ganham luz. [Abandonada](biblioteca/abandonada.png) · [Acesa](biblioteca/acesa.png) · [Coordenadas](biblioteca/objetos.json) · [Folha de contato](contato/biblioteca.png)
- **Enfermaria.** À esquerda, kit de primeiros socorros aberto sobre a maca, à frente do biombo (`d6-cuidar`). Ao centro, telefone de parede abaixo de “192 SAMU” e bloco em uma prateleira (`d6-samu`). À direita, armário aberto com caixas, lupa e um tapete enrolado no piso (`d6-causa`). O sapinho está sob a maca, perto da soleira. Na acesa, a luminária clínica e a do teto acendem, e o telefone ganha um ponto vermelho. [Abandonada](enfermaria/abandonada.png) · [Acesa](enfermaria/acesa.png) · [Coordenadas](enfermaria/objetos.json) · [Folha de contato](contato/enfermaria.png)
- **Terraço.** À esquerda, prancheta com a malha de ruas junto à antena e à caixa-d’água (`d7-antenas`). Ao centro, notebook e telefone apoiados na caixa de madeira (`d7-app`). À direita, tabela de voluntários marcada com cores e símbolos (`d7-voluntarios`). O sapinho fica junto à jardineira, perto da entrada. Na acesa, as luzes da soleira e da tabela se somam à iluminação das telas. Jundiaí e a Serra do Japi aparecem como paisagem estilizada. [Abandonada](terraco/abandonada.png) · [Acesa](terraco/acesa.png) · [Coordenadas](terraco/objetos.json) · [Folha de contato](contato/terraco.png)
- **Sala de aula.** À esquerda, quadro-negro com o botão em giz e mesa do professor com um exemplar físico (`d8-aula`). Ao centro, folhas com o manual ilustrado, cartolinas e lápis sobre a mesa, com os mesmos passos ampliados em um painel (`d8-manual`). À direita, quatro cadeiras em roda, duas com colete e crachá (`d8-agentes`). O sapinho fica junto ao pé da mesa do professor. Na acesa, o plafon e a luminária do professor reforçam a leitura do giz e da mesa. [Abandonada](sala-de-aula/abandonada.png) · [Acesa](sala-de-aula/acesa.png) · [Coordenadas](sala-de-aula/objetos.json) · [Folha de contato](contato/sala-de-aula.png)

## Conferência visual e alinhamento

Revisei as imagens no tamanho nativo e comparei a silhueta das três estações de cada sala em prévias de 360 px de largura. As escolhas ficam em zonas distintas, com percurso livre no plano mais próximo. O sapinho aparece com o mesmo desenho de capelo, borla e olhos da oficina, com pequenas variações de renderização. As quatro salas ficaram sem grafite e sem pessoas. As lombadas “Constituição” e “Código Civil” e o cartaz “192 SAMU” estão legíveis em tamanho nativo. Os pictogramas do cartaz, da tabela e do manual carregam a leitura na prévia de celular. A lupa e as folhas do manual são os detalhes menores nessa escala. O reconhecimento em dois segundos foi estimado por inspeção visual, sem teste com jogadores.

O alinhamento foi conferido em PIL/NumPy. Sobrepus a magnitude dos gradientes de luminância das duas imagens e comparei posições inteiras de −4 a +4 px nos dois eixos. A tabela indica a correlação dos vetores de gradiente no quadro e nas quatro regiões de interesse. Em todas as regiões, o melhor encaixe ocorreu com deslocamento de **0 px horizontal e 0 px vertical**. As diferenças locais de borda aparecem principalmente dentro das fontes de luz e das telas, em reflexos no piso e em granulação fina. A inspeção preservou os contornos e posições dos móveis, objetos, vãos e sapinhos. Na enfermaria, a edição tornou visível um ponto vermelho no telefone. No terraço, o gráfico do notebook ganhou contraste e pequenos detalhes de tela.

| Sala | Quadro | Esquerda | Centro | Direita | Sapinho |
| --- | ---: | ---: | ---: | ---: | ---: |
| Biblioteca | 0,7527 | 0,8149 | 0,9070 | 0,8639 | 0,7955 |
| Enfermaria | 0,7450 | 0,8662 | 0,8175 | 0,8776 | 0,8789 |
| Terraço | 0,7396 | 0,8712 | 0,7463 | 0,8463 | 0,8255 |
| Sala de aula | 0,7635 | 0,8014 | 0,8456 | 0,8982 | 0,8484 |

## Prompts usados

Cada chamada de geração combina o trecho comum de abandono com o trecho da sua sala. Cada chamada de edição combina o trecho comum de iluminação com o trecho de reativação da mesma sala.

### Geração · trecho comum

```text
Use case: illustration-story. Create one portrait 1024×1536 environment plate for Rota, an interactive illustrated story. The three attached images are direct visual references of the SAME long-abandoned Brazilian campus: 1 stair hall for chipped blue painted finish and concrete, 2 workshop for precise 3D stylized matte physical materials, late afternoon palette and daylight, 3 in-story workshop for its same tiny olive-green ceramic frog figurine, bulging amber eyes, cream belly, black mortarboard with ocher trim and tassel. Place that exact little figurine subtly and wholly visible at the specified location. Render the new room in the same detailed cinematic physically plausible 3D style. No avatar, people, hands, UI, borders, labels floating on top, or graffiti. Static first-person eye-height at threshold, straight verticals, moderate-wide natural perspective, free path on the floor through the middle and exactly three distinct choice stations separated left/center/right, prominent enough to read at 360 px wide and lit by gentle warm lateral daylight through cracked wired windows. The lower-quarter frame is largely traversable floor, three choice objects sit within separate horizontal zones in the middle of the frame. Match the beige concrete with chipped dark blue dado, localized rust at ironwork, flaking plaster in plates, moss concentrated along water runoff, scattered dry leaves. Worn but purposeful. Install visible old practical lighting fixtures, presently off. No invented readable copy or branding.
```

### Edição · trecho comum

```text
Use case: lighting-weather. Make a registered photograph-style relight edit of image 1 only, ending with exactly 1024×1536 pixels and absolutely identical camera rays, crop, perspective, position, silhouettes, screen borders, every chair, desk, fixture, object, figurine and word. Images 2, 3 and 4 are building-world references for material, palette, finish and the frog, not edit targets. Treat image 1 like a single locked film shot before and after switching on existing practical lights. Preserve its actual pixels and structure everywhere practicable, including leaf positions, cracks, tiles, chips, lens, sunbeams, window divisions and existing stains. The same side sunlight, sky exposure and shadows are still there. Change only emitted practical light, its localized soft shallow amber falloff on close surfaces, a little less airborne dust and brightness of existing screen content. No new pixels suggesting different furniture, fixtures, camera, doorway or typography; no new objects, no repairs, no new characters, no relayout, no global orange wash. This is a subtle power-on state, made to dissolve over the original without a jump.
```

### Biblioteca

**Abandonada**

```text
Abandoned library, matte medium-brown wooden bookcases a little skewed deep into the background, fallen books kept to edges of an open central aisle, tall blue metal wired-glass windows and warm side beams with subtle suspended dust, a little cool window fill. Left foreground x~22%: a reading desk with two substantial open legal books and a stack of law books, only text on two covers or spines exactly “Constituição” and “Código Civil”, and an old green brass reading lamp switched off. Center midground x~49%: an independent cork display with one colorful, clearly visible explanation poster, pictograms of the little yellow emergency button with red cap, microphone and mute icon, diagrams only without type. Right foreground x~79%: clearly readable shape of an older 4:3 beige CRT computer and keyboard, very faint green monochrome code-like lines legible as code on the dark CRT and a single yellow sticky note with a big hand-drawn padlock. Tuck the small frog on the lowest left bookshelf shelf just above the floor, out of the stations. Keep the lamp, poster and CRT separate, equal visual weight. A ceiling fixture also visible off.
```

**Acesa**

```text
Turn on the original two ceiling fixtures at their exact positions with soft warm tungsten output, and the original green shaded reading lamp lights the legal books beneath. Activate the original CRT with a slightly brighter phosphor green cast inside its existing glass, preserving its same code lines and external post-it. Keep the poster, old law book titles, frog and other everything fixed.
```

### Enfermaria

**Abandonada**

```text
Abandoned campus health station with pale mint square glazed tiles, stripe of faded blue paint, chipped pale enamel, light cotton privacy screen behind an old examination cot, cracked wired upper side windows, dusty late-afternoon sunlight. Left x~21%, a clearly recognizable white exam cot with a large open first-aid kit prominently on top, simple green cross and visible bandages, original switched-off metal exam light nearby. Center x~49%, a distinct ivory wall telephone with coil cord, a visibly larger aged poster directly above with the only exact text “192 SAMU” in bold dark letters, and a notepad on a small ledge underneath, at comfortable viewing height. All other poster surfaces blank. Right x~80%, an open waist-high metal medicine cupboard presenting unlabelled medicine boxes and a big magnifying glass resting prominently on the top shelf, distinguishable rolled-up household rug on the floor at the right wall. Place the frog discreetly just below the cot near the left wall, black graduation cap and eyes discernible. One old service light on ceiling switched off, late-afternoon warm glints from side window. Keep the central floor clear and visual weight even.
```

**Acesa**

```text
Turn on the original ceiling fixture and existing examination lamp with soft warm output over the cot and kit. Add a very faint existing red phone indicator if visible in original. Keep 192 SAMU, telephone, kit, magnifying glass, medicine, rug, frog and furniture unchanged.
```

### Terraço

**Abandonada**

```text
First-person from the shaded doorway onto the same old campus flat concrete roof terrace, same oxidized blue railing meeting concrete parapet with a flaking blue band. Subtle jamb framing at extreme left only. A weathered rooftop water tank sits behind the left station, landscape opens to a practical, modest São Paulo state urban skyline, orange roof tiles and low/mid-rise buildings of Jundiaí at the foot of the long green wooded Serra do Japi ridge. Golden late afternoon sun, warm but not fantasy orange. Dry leaves and scattered little plants in cracks near drainage and a planter outside the walking path. Left x~20%, a small realistic pole-mount directional antenna is separate from the skyline and a large angled clipboard on a short parapet-level stand below it shows a bold simple neighborhood street grid with no copy. Center x~51% middle distance, on a narrow weathered crate just past foreground path: large open notebook computer with a dark, very faint visible interface, phone propped alongside with one simple teal/red emergency app icon, both easy to see at mobile scale. Right x~81%, a sufficiently large old framed freestanding clipboard-size noticeboard on a low easel with one clearly table-shaped volunteer rota, bold rows and columns with colored marks, no letterlike scribbles. Three independent stations with gaps and walking space in central foreground. Include one small existing cage-covered outdoor wall lamp visibly off on the left jamb and one old shaded clamp lamp at the board, off. Frog discreetly nestled by the planter near lower left edge. No people or signage.
```

**Acesa**

```text
Turn on only existing outdoor task lights with warm tungsten glow and warm spill where adjacent. Raise the brightness of the original laptop and phone screens, showing exactly their existing icons and no new content, and a small indicator on the antenna only if it already exists. Preserve the exact sky, ridge silhouette, skyline, tank, plants, leaf positions, blue railing, clipboards, board and original frog; continue the same golden natural ambient exposure.
```

### Sala de aula

**Abandonada**

```text
Old classroom in that same campus, small weathered wooden school desks pushed to side edges, chipped plaster blue band and wired tall right windows with clean raking amber light. Left x~19%, large old dark green chalkboard with one highly legible white and ocher chalk drawing of the same squat yellow emergency button box with red round top button from reference 2, a few chalk arrows and no text; chalk and the teacher’s desk directly below. Center x~49% middle ground, separate unobstructed medium-sized craft desk beyond the open first few meters of aisle with strongly readable bright muted colored poster board, colored pencils, white illustrated manual sheets with three large step-by-step icons showing the device, press and telephone alert, no writing. Right x~80%, small circle of four vintage empty chairs, two deep teal and yellow-trimmed health worker vests with simple little white crosses and unlettered clip badges hanging visibly from chairbacks, no people. Frog mostly in shadow but visible beside the teacher desk leg near lower left corner. One existing old rectangular metal ceiling light and a teacher desk task lamp switched off. Keep floor path and furniture silhouettes easy to read.
```

**Acesa**

```text
Turn on the original ceiling fixture and any original teacher task lamp with soft warm light reaching the chalkboard, teacher desk and the craft table; add no new fixture or prop. Keep the existing exact three pictograms, pencils, sheets, yellow/teal vests and chair positions, frog and chalk drawing unchanged.
```
