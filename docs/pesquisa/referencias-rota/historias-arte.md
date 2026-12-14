# Arte das histórias em quadrinhos

A [folha de contato](historias/contato.png) mostra o retrato e os quatro quadros de cada uma das seis histórias. Os [mestres PNG](historias/) conservam o tamanho original do ImageGen. Os WebPs do jogo estão em `public/jogo/historias/<id>/`, todos exportados na qualidade 82.

| Arte | Dimensões | Quantidade | Maior arquivo |
| --- | --- | ---: | ---: |
| Retratos | 768 × 768 | 6 | 28,7 KB |
| Quadros | 1024 × 1280 | 24 | 138,3 KB |

## Consistência visual

Usei o ImageGen com os mestres de Caio, Lia e Victor como referência direta de proporção, volume e acabamento fosco. Usei a [primeira geração](selecao/primeira-geracao/01-escolha-aberta.png) para conferir luz, expressão e nitidez dos olhos e a [composição aprovada](selecao/aprovada/01-escolha-aberta.png) para conferir a leitura dos rostos no enquadramento. Cada quadro recebeu o retrato do próprio protagonista como referência direta. Comparei olhos, cabelo, silhueta e roupa lado a lado. Na inauguração do Leonardo, usei também o primeiro quadro para recuperar o rosto da mãe e os elementos da lanchonete.

Troquei figurantes que lembravam os avatares de referência nos quadros de Bianca e Cristiano. Retirei o avental da apresentação do Leonardo e reabri o enquadramento do júri simulado para mostrar Júlia de pé. O envelhecimento do último quadro ficou discreto, sobretudo em Leonardo e Carol, e se percebe mais pela postura e pelo contexto profissional.

## Orientação dos prompts

Retrato quadrado de busto com fundo quente fora de foco. Quadro vertical 4:5 com o protagonista em destaque, expressão visível e ação legível no celular. Acabamento 3D estilizado com volumes definidos, olhos nítidos, roupa fosca com peso e luz difusa. Usar ambientes brasileiros cotidianos, faculdade genérica e superfícies sem texto, números, logotipos ou letreiros. No último quadro, amadurecer discretamente a feição e manter a identidade.

| Personagem | Traços de continuidade | Sequência pedida ao ImageGen |
| --- | --- | --- |
| Luan | Twists curtos, olhos castanhos amendoados, expressão calma | Mede a pressão da avó → entra na faculdade → confere prontuário e monitor → coordena a equipe na unidade de saúde |
| Bianca | Cabelo preto curto com franja, camiseta roxa ampla | Edita uma fase de madrugada → abre o notebook com adesivos na faculdade → comemora o lançamento com a turma → orienta a equipe do próprio estúdio |
| Carol | Cabelo castanho ondulado preso, sardas, camiseta terracota | Desenha uma planta na cozinha → chega à faculdade com tubo de projetos → observa o ensaio de compressão → acompanha um canteiro de casas populares |
| Leonardo | Cabelo castanho claro, olhos cor de mel, avental azul na lanchonete | Anota vendas → estuda uma planilha → apresenta o plano de negócios → inaugura a nova unidade com a mãe |
| Júlia | Puff alto, argolas douradas, roupa bordô | Observa o vizinho com papéis → lê o código na biblioteca → fala de pé no júri simulado → orienta uma família no balcão |
| Cristiano | Cabelo preto liso, boné laranja sem marca, camiseta carvão | Edita um vídeo no celular → chega à faculdade com a câmera → monta a campanha da ONG → apresenta uma ideia na própria agência |

## Verificação

O Vite serviu os 30 arquivos com o tipo `image/webp` e as dimensões esperadas. Após o ajuste de integração do carrossel e do leitor, abri as seis capas no resultado a 390 × 844 no Orca e percorri os quatro quadros de cada uma. Conferi o carregamento das imagens, as legendas, o retorno ao quadro anterior e o fechamento do leitor.


Nomes trocados a pedido do dono (11/12/2026): Marcos → Luan (Enfermagem), Gabriel → Leonardo (Administração), Thiago → Cristiano (Publicidade), Júlia → Bianca (Jogos Digitais), Camila → Carol (Engenharia Civil), Larissa → Júlia (Direito). As pastas seguem os nomes novos.
