# Desenho do teste vocacional (decisões e diagnóstico)

O teste é uma história curta jogada no celular. Cada decisão é uma situação concreta, sem resposta certa. O que a pessoa escolhe vira evidência para o diagnóstico. A meta é durar uns 6 minutos, com 9 decisões, e terminar com cursos da Anchieta explicados pelas próprias escolhas.

## Fundamento

- **Interesses (RIASEC, de John Holland):** é o modelo mais usado em orientação vocacional e é a base do O*NET e do Self-Directed Search. São seis tipos: Realista (mão na massa, máquinas, construção), Investigativo (entender, analisar, pesquisar), Artístico (criar, expressar, comunicar), Social (cuidar, ensinar, ouvir), Empreendedor (liderar, convencer, negociar) e Convencional (organizar, planejar, registrar). Cada curso tem um código de 2 ou 3 letras (por exemplo, Enfermagem é SIR e Engenharia de Software é IRC).
- **Áreas:** o RIASEC diz o jeito de trabalhar. A área diz com o quê: saúde, tecnologia, engenharias e construção, negócios, direito, comunicação e design, educação, humanas.
- **Escolha forçada em situação:** em cada decisão, as opções medem tipos diferentes e são igualmente atraentes, para que nenhuma pareça a "certa". Ao longo do teste, cada tipo aparece um número parecido de vezes.
- **O teste não reprova nem rotula:** o resultado mostra afinidades e caminhos para explorar, com o porquê. A linguagem é a do roteiro: sem gênero para quem joga, frases curtas e faladas.

## Fio da história

O prédio abandonado é um antigo campus. O guia deixou a porta aberta porque precisa de ajuda: a **Dona Cida**, vizinha do prédio, mora sozinha e já caiu em casa. A ideia é criar um **botão para pedir ajuda**. Cada sala do prédio é uma etapa do projeto. A cada decisão, a sala **acende** (versão reativada da arte) e um andar do prédio se ilumina no mapa. No fim, o prédio está aceso e o guia apresenta o perfil.

## Estrutura de cada decisão

1. **Mapa (só na entrada e no fim):** depois da oficina, o mapa do prédio em corte aparece enquanto o guia apresenta a Dona Cida. A câmera mergulha na primeira sala. No fim, o mapa volta com todas as salas acesas.
2. **Passagem entre salas:** a câmera avança e um batente escuro atravessa a tela. O quadro troca por trás dele (referência: `docs/pesquisa/referencias-inkstudiofilms.md`). Um mini-mapa no canto mostra as salas já acesas.
3. **Sala abandonada:** o guia apresenta a situação, com voz e balão de HQ.
4. **Escolha:** os 3 objetos da sala ficam tocáveis, e as mesmas opções aparecem como fotos reais embaixo. Tocar no objeto ou na foto escolhe.
5. **Reação:** a sala acende (arte reativada, com clarão e som de interruptor), a câmera vai até o objeto escolhido e o guia comenta em uma frase, sem elogiar uma opção mais que outra.

Tempo médio por decisão: 30 a 40 segundos. A jornada inteira, da abertura ao resultado, leva de 5 a 6 minutos.

## As decisões

Os pesos entre parênteses ficam em `src/jogo/teste/decisoes.ts` (tipos RIASEC e áreas).

| # | Sala | Situação | Opções |
|---|---|---|---|
| 1 | Oficina (pronta) | Por onde você começaria o botão? | Montar e testar (R, I · tecnologia, engenharias) · Ouvir quem vai usar (S · saúde, humanas) |
| 2 | Laboratório | O protótipo disparou sozinho de madrugada. O que você faz primeiro? | Abrir e medir o circuito até achar a causa (I, R) · Juntar os registros e fazer um gráfico dos disparos (C, I) · Ligar para a Dona Cida e entender aquela noite (S) |
| 3 | Ateliê | O botão vai ficar no pescoço da Dona Cida. Como ele precisa ser? | Bonito, para ela querer usar (A) · Resistente a queda e água (R) · Fácil de apertar mesmo com a mão trêmula (S, I · saúde) |
| 4 | Auditório | Para chegar a mais casas, o projeto precisa de dinheiro. Qual é seu papel? | Apresentar para os comerciantes e fechar parcerias (E) · Calcular o custo e montar o orçamento (C) · Contar a história da Dona Cida num vídeo (A, E · comunicação) |
| 5 | Biblioteca | Um vizinho pergunta: e se o botão gravar áudio sem a pessoa saber? | Estudar o que a lei diz sobre dados e privacidade (I, E · direito) · Fazer um post explicando o que o botão grava e o que não grava (A, S · comunicação) · Mudar o sistema para só gravar com permissão (R, I · tecnologia) |
| 6 | Enfermaria | O botão tocou. A Dona Cida caiu, está consciente. O que você faz? | Ver se ela se machucou e cuidar até a ajuda chegar (S, R · saúde) · Ligar para o SAMU e passar as informações certinhas (C · saúde) · Descobrir por que ela caiu: tapete, luz, remédio (I · saúde) |
| 7 | Terraço | Para o bairro todo, o sinal precisa chegar longe. Você… | Planeja onde instalar as antenas no mapa do bairro (R, I · engenharias) · Programa o aplicativo que recebe os chamados (I, C · tecnologia) · Organiza a escala de voluntários (E, C · negócios) |
| 8 | Sala de aula | O bairro precisa aprender a usar o botão. Como? | Dar a aula você, com paciência e exemplos (S · educação) · Criar um manual ilustrado (A, C · comunicação) · Treinar os agentes de saúde para ensinarem (E, S · saúde, negócios) |
| 9 | Terraço à noite | Daqui a uns anos, onde você se vê numa terça-feira? (escolha até 2) | Nove fotos de ambientes reais em grade 3×3: laboratório, clínica ou hospital, empresa, estúdio criativo, sala de aula, obra ou indústria, escritório de advocacia, projeto social e time de tecnologia |

Contando o tipo principal como 1 e o secundário como 0,5, as decisões 1 a 8 oferecem R 5, I 6,5, A 4, S 6, E 4 e C 4,5. O perfil é normalizado pelo máximo possível de cada tipo, então ter mais oportunidades não favorece um tipo.

## Diagnóstico

1. **Perfil:** soma os pesos das escolhas e divide pelo máximo possível de cada tipo, o que corrige o fato de alguns tipos aparecerem mais. Resultado: seis números de 0 a 1 e as áreas preferidas.
2. **Cursos:** os 82 cursos do catálogo oficial (`docs/pesquisa/catalogo-anchieta.json`, conferido em 10/12/2026) recebem uma área e um código RIASEC com base nas ocupações equivalentes do O*NET (`scripts/gerar-cursos.mjs`). A afinidade combina a semelhança entre o perfil e o código do curso (cosseno, peso 0,6) com a preferência de área (peso 0,4, vinda das decisões e principalmente da 9).
3. **Explicação:** para cada curso sugerido, o resultado cita as 2 escolhas que mais contaram ("No laboratório, você quis medir o circuito até achar a causa") e 2 coisas que se aprende no curso, tiradas da página oficial.
4. **Diversidade e cobertura:** entram no máximo 2 cursos com o mesmo código e a mesma área. As duas áreas preferidas sempre aparecem. Assim, quem escolheu lei e empresa vê Direito ao lado dos cursos de gestão.
5. **Honestidade:** se o perfil sair equilibrado, o resultado diz isso e mostra áreas amplas antes dos cursos. Nunca há menos de 3 sugestões nem mais de 5. Todo curso traz o link oficial.
6. **Testes:** perfis sintéticos ("só mão na massa", "só cuidado", aleatório) precisam cair nos cursos esperados. Um fuzz de escolhas aleatórias garante que todo curso do catálogo é alcançável e que nenhum aparece em mais de 40% dos resultados.

## Arte

- Uma imagem por sala na versão abandonada e outra na versão reativada, com exatamente a mesma composição (a reativada é uma edição da abandonada). A arte fica em `docs/pesquisa/referencias-rota/predio/`. O sapinho de capelo aparece escondido em todas as salas, e as coordenadas estão em `objetos.json`.
- Os três objetos de cada sala ficam em zonas separadas (esquerda, centro, direita) para virar pontos de toque.
- Corte do prédio (mapa) com as salas legíveis.
- Fotos reais das opções em licença livre, com créditos.
- Regras de arte: `docs/pesquisa/direcao-arte-rota.md` e as referências de `docs/pesquisa/referencias-inkstudiofilms.md`.

## O fim: Wrapped, roupa e cursos

Depois do prédio aceso, o resultado chega em duas camadas (código em `src/jogo/final/`).

1. **Wrapped** (cartões verticais, como stories; referência: Spotify Wrapped 2025, feito em Rive). Toque à direita avança, à esquerda volta, segurar pausa. Seis cartões: o prédio aceso (números da jornada), as três escolhas que mais falaram do perfil, o jeito de resolver (tipo RIASEC + as seis barras), o top 3 de cursos revelado do 3º ao 1º, o personagem **vestido para a área** do curso que mais combinou (com troca entre as áreas das sugestões) e o cartão dos Stories.
2. **Tela de cursos**: capa na cor da área com o personagem vestido; cursos com selo ("Mais combina", "Combina muito", "Combina bem"), o porquê tirado das escolhas, o que se aprende (recolhido) e o link oficial; os seis jeitos explicados; outros cursos das áreas preferidas.

**Roupas**: 24 recortes (3 personagens × 8 áreas) em `public/jogo/outfits/<personagem>/<area>.webp`, mestres e relatório em `docs/pesquisa/referencias-rota/personagens/`.

**Compartilhar nos Stories**: o Spotify usa o "Sharing to Stories" da Meta, que só existe em app nativo (imagem no pasteboard/intent + App ID do Facebook + `instagram-stories://share`). Na web, geramos a mesma arte em PNG 1080 × 1920 (canvas) e usamos a Web Share API com arquivo (`navigator.share({ files })`): no celular abre a folha do sistema, onde o Instagram oferece Story. Sem suporte, a imagem é baixada. O cartão é gerado antes do toque porque o iOS só abre o compartilhamento dentro do gesto.

Prévia sem jogar: `?rota&final=<lia|caio|victor>&perfil=<saude|laboratorio|tecnologia|engenharias|comunicacao|negocios|direito|educacao>`.
