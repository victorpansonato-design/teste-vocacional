# Figurinos do resultado da Rota

São 24 figurinos de corpo inteiro, oito para cada personagem. A [folha de conferência](outfits-conferencia.png) mostra os WebPs exportados sobre papel, com os três personagens nas linhas e a ordem do catálogo nas colunas.

## Conferência visual

- Comparei os rostos ampliados com os mestres de corpo inteiro e as vistas de estúdio. Usei os [retratos da primeira geração](../selecao/primeira-geracao/01-escolha-aberta.png) para conferir feições, luz e acabamento e os [quadros da seleção aprovada](../selecao/aprovada/02-lia-selecionada.png) para conferir a continuidade visual.
- Em cada figura, conferi testa, olhos, nariz, boca, contorno do queixo, tom de pele e posição da cabeça. Caio manteve os cachos, a armação retangular e os fones azuis nas orelhas. Lia manteve as tranças com detalhes dourados, as argolas e a pinta da bochecha. Victor manteve o cabelo preto penteado de lado e os fones azuis no pescoço. Caio e Victor aparecem com a cabeça ereta e a boca fechada.
- Inspecionei os 24 pares de braços e as mãos visíveis em recortes ampliados. Conferi a ligação de ombro, manga, pulso e mão, a pega dos objetos, a anatomia visível e os contornos completos do queixo e dos pés. Não encontrei membros duplicados nem queixos cortados.
- Conferi as bordas decodificadas dos WebPs sobre papel e azul-marinho, com atenção aos espaços entre cachos, tranças, braços e tronco. Não encontrei halo verde visível.
- Refiz **Lia em Saúde**. A primeira versão acrescentou fones azuis ao pescoço. Na segunda geração, explicitei argolas e tranças como acessórios da personagem e o estetoscópio como único objeto no pescoço.

## Arquivos e medidas

Os mestres têm 1024 × 1536 px e fundo chroma uniforme. O enquadramento usa escala proporcional, com o centro do cabelo alinhado horizontalmente. Nos WebPs, o alfa a partir de 96/255 começa em y = 71–72 e termina em y = 1150–1151, com origem no topo. A silhueta ocupa de 40,0% a 55,8% da largura conforme o figurino e a posição dos objetos. Mantive a proporção do corpo e a altura comum da coleção ao ajustar a escala.

Os 24 WebPs têm canal alfa, tela de 800 × 1200 px e qualidade de cor 82. Os tamanhos variam de 47,7 a 71,1 kB e somam 1,36 MB.

Mestres PNG de [Caio](caio/outfits/), [Lia](lia/outfits/) e [Victor](victor/outfits/).

| Área | Caio | Lia | Victor |
| --- | ---: | ---: | ---: |
| Saúde | [58,8 kB](../../../../public/jogo/outfits/caio/saude.webp) | [57,6 kB](../../../../public/jogo/outfits/lia/saude.webp) | [55,4 kB](../../../../public/jogo/outfits/victor/saude.webp) |
| Tecnologia | [55,2 kB](../../../../public/jogo/outfits/caio/tecnologia.webp) | [55,7 kB](../../../../public/jogo/outfits/lia/tecnologia.webp) | [52,6 kB](../../../../public/jogo/outfits/victor/tecnologia.webp) |
| Engenharias | [65,0 kB](../../../../public/jogo/outfits/caio/engenharias.webp) | [71,1 kB](../../../../public/jogo/outfits/lia/engenharias.webp) | [69,1 kB](../../../../public/jogo/outfits/victor/engenharias.webp) |
| Negócios | [50,7 kB](../../../../public/jogo/outfits/caio/negocios.webp) | [51,3 kB](../../../../public/jogo/outfits/lia/negocios.webp) | [50,4 kB](../../../../public/jogo/outfits/victor/negocios.webp) |
| Direito | [48,3 kB](../../../../public/jogo/outfits/caio/direito.webp) | [55,3 kB](../../../../public/jogo/outfits/lia/direito.webp) | [47,7 kB](../../../../public/jogo/outfits/victor/direito.webp) |
| Comunicação | [57,9 kB](../../../../public/jogo/outfits/caio/comunicacao.webp) | [59,1 kB](../../../../public/jogo/outfits/lia/comunicacao.webp) | [59,2 kB](../../../../public/jogo/outfits/victor/comunicacao.webp) |
| Educação | [58,9 kB](../../../../public/jogo/outfits/caio/educacao.webp) | [60,2 kB](../../../../public/jogo/outfits/lia/educacao.webp) | [57,9 kB](../../../../public/jogo/outfits/victor/educacao.webp) |
| Humanas | [55,5 kB](../../../../public/jogo/outfits/caio/humanas.webp) | [59,4 kB](../../../../public/jogo/outfits/lia/humanas.webp) | [51,4 kB](../../../../public/jogo/outfits/victor/humanas.webp) |

## Prompts do ImageGen integrado

Cada geração recebeu cinco imagens diretas do personagem. O limite de cinco anexos comportou o mestre de corpo inteiro, a vista frontal, a vista de expressão e dois quadros aprovados da abertura, o close e a chegada.

- **Caio** · [Corpo inteiro](caio/corpo-inteiro.png), [frente](caio/modelo/frente.png), [expressão](caio/modelo/expressao.png), [close](../abertura/quadros/caio/00-close.png), [chegada](../abertura/quadros/caio/01-chegada.png).
- **Lia** · [Corpo inteiro](lia/corpo-inteiro.png), [frente](lia/modelo/frente.png), [expressão](lia/modelo/expressao.png), [close](../abertura/quadros/00-lia-close.png), [chegada](../abertura/quadros/abandonado/01-chegada.png).
- **Victor** · [Corpo inteiro](victor/corpo-inteiro.png), [frente](victor/modelo/frente.png), [expressão](victor/modelo/expressao.png), [close](../abertura/quadros/victor/00-close.png), [chegada](../abertura/quadros/victor/01-chegada.png).

O prompt-base pediu uma troca de roupa no mesmo modelo de personagem, preservando a geometria do rosto, a pele, as proporções, a silhueta do cabelo e os acessórios. Especificou renderização 3D estilizada de HQ, materiais foscos, luz difusa quente, corpo inteiro em leve três quartos, cabeça ereta, olhar para a câmera, boca fechada e dois pés inteiros no quadro. Pediu fundo verde liso, sem linha de chão, sombra projetada, texto ou logotipos. A cada geração foi acrescentado o figurino indicado abaixo.

- **Saúde** · White knee-length doctor coat with matte folds, over cobalt-blue V-neck scrub top and cobalt scrub trousers, a real streamlined stethoscope draped on the neck, plain clip-on ID with blank graphics, clean paper-white closed shoes. Both hands down, comfortably relaxed or one thumb at coat pocket, anatomically clear.
- **Tecnologia** · Navy zip-up hoodie or tech-team jacket with restrained cobalt seams, paper-white tee, straight navy trousers, sneaker, slim closed metallic navy laptop held under one arm with credible visible one-hand grip, small blank tech-team ID clipped to jacket.
- **Engenharias** · Realistic mustard high-visibility safety vest with silver reflective bands over navy work shirt, dark straight work pants, dark work boots. Carry one white hard hat by its brim at thigh height in one hand and one cobalt-blue rolled technical drawing in the other. Keep the objects apart, with both arms anatomically attached.
- **Negócios** · Well-cut navy blazer over a clean paper-white crew-neck T-shirt, straight navy trousers and clean paper-white footwear, with a slim dark tablet or leather journal grasped against one hip, the other hand relaxed.
- **Direito** · Dark navy tailored suit and dress trousers, light shirt, polished dark loafers, simple narrow navy tie for Caio or Victor, light blouse without tie for Lia. Carry a slim brown leather folio or unlettered code book in one hand at thigh height.
- **Comunicação** · Creative oversized cobalt and mustard color-block jacket with naturally weighted layers over an off-white tee, navy relaxed trousers and subtle sneakers. One realistic black mirrorless photography camera slung in front from one thin strap, one hand naturally rests on the camera, other relaxed. No added pins or markings.
- **Educação** · Casual clean matte cardigan in paper or warm mustard over a muted navy top, comfortable tailored casual indigo trousers. Carry a tidy stack of two or three classroom books with a visible pen/marker and a simple unbranded pale canvas tote on the other side, positioned so the two arms and hands are naturally readable.
- **Humanas** · Earth-tone knit or warm brown matte overshirt layered over a paper-white top, dark relaxed tailored trousers, and casual dark footwear. Hold an unlettered small notebook with a visible pen in one hand and a muted clothbound book in the other.
