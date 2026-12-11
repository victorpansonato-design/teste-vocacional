# Arte da fatia vertical do laboratório

[Ver a folha de contato](fatia-laboratorio-contato.png). O PNG reúne os mestres, as exportações decodificadas e as referências usadas para conferir o enquadramento. Os recortes com transparência aparecem sobre fundo de cor sólida na folha.

## Arquivos

| Ativo | Mestre PNG | WebP para o jogo |
| --- | --- | --- |
| Dona Cida · corpo inteiro | [corpo-inteiro.png](personagens/dona-cida/corpo-inteiro.png) | [corpo.webp](../../../public/jogo/personagens/dona-cida/corpo.webp) |
| Dona Cida · neutra | [retrato-neutra.png](personagens/dona-cida/retrato-neutra.png) | [retrato-neutra.webp](../../../public/jogo/personagens/dona-cida/retrato-neutra.webp) |
| Dona Cida · preocupada | [retrato-preocupada.png](personagens/dona-cida/retrato-preocupada.png) | [retrato-preocupada.webp](../../../public/jogo/personagens/dona-cida/retrato-preocupada.webp) |
| Dona Cida · aliviada | [retrato-aliviada.png](personagens/dona-cida/retrato-aliviada.png) | [retrato-aliviada.webp](../../../public/jogo/personagens/dona-cida/retrato-aliviada.webp) |
| Dona Cida · sem graça | [retrato-sem-graca.png](personagens/dona-cida/retrato-sem-graca.png) | [retrato-sem-graca.webp](../../../public/jogo/personagens/dona-cida/retrato-sem-graca.webp) |
| Pista · multímetro | [pista-multimetro.png](predio/salas/laboratorio/pistas/pista-multimetro.png) | [laboratorio-pista-multimetro.webp](../../../public/jogo/abertura/salas/laboratorio-pista-multimetro.webp) |
| Pista · registros | [pista-registros.png](predio/salas/laboratorio/pistas/pista-registros.png) | [laboratorio-pista-registros.webp](../../../public/jogo/abertura/salas/laboratorio-pista-registros.webp) |
| Pista · telefone | [pista-telefone.png](predio/salas/laboratorio/pistas/pista-telefone.png) | [laboratorio-pista-telefone.webp](../../../public/jogo/abertura/salas/laboratorio-pista-telefone.webp) |
| Inventário · multímetro | [multimetro.png](itens/multimetro.png) | [multimetro.webp](../../../public/jogo/itens/multimetro.webp) |
| Inventário · fita de registros | [fita-registros.png](itens/fita-registros.png) | [fita-registros.webp](../../../public/jogo/itens/fita-registros.webp) |
| Inventário · telefone | [telefone.png](itens/telefone.png) | [telefone.webp](../../../public/jogo/itens/telefone.webp) |
| Caio | [Frente](personagens/caio/corpo-inteiro.png) · [Costas](personagens/caio/modelo/costas.png) | [Frente](../../../public/jogo/personagens/caio/frente.webp) · [Costas](../../../public/jogo/personagens/caio/costas.webp) |
| Lia | [Frente](personagens/lia/corpo-inteiro.png) · [Costas](personagens/lia/modelo/costas.png) | [Frente](../../../public/jogo/personagens/lia/frente.webp) · [Costas](../../../public/jogo/personagens/lia/costas.webp) |
| Victor | [Frente](personagens/victor/corpo-inteiro.png) · [Costas](personagens/victor/modelo/costas.png) | [Frente](../../../public/jogo/personagens/victor/frente.webp) · [Costas](../../../public/jogo/personagens/victor/costas.webp) |

## Conferência

- Comparei Dona Cida lado a lado com Caio, Lia e Victor. Usei os mestres de corpo inteiro como referência direta, os retratos da primeira geração para conferir a modelagem e a luz dos rostos e a seleção aprovada para conferir a leitura dentro dos quadros. [Primeira geração](selecao/primeira-geracao/01-escolha-aberta.png) · [Seleção aprovada](selecao/aprovada/02-lia-selecionada.png)
- Ampliei rostos, cabelos, braços, mãos e pés. Conferi queixos completos, as duas mãos do corpo inteiro e a mão apoiada no pingente em **sem graça**. Os quatro retratos preservam a escala, o cardigã, a estampa, a armação, o brinco e o colar. Nos jovens, conferi os fones de Caio, a mochila, as tranças e as argolas de Lia e os fones no pescoço de Victor.
- Comparei as pistas com as duas versões da sala. As pontas do multímetro tocam a placa e o visor aceso está em branco. A fita da impressora tem três picos. O fone está no gancho e a luz vermelha aparece acesa no quadro estático. A bancada ou o papel desfocado deixa espaço para legenda no terço inferior. [Laboratório aceso](predio/salas/laboratorio/acesa.png) · [Laboratório abandonado](predio/salas/laboratorio/abandonada.png)
- Recortei os mestres dos jovens por máscara de alfa e refinei o contorno sobre a imagem original. Removi o corrimão do Caio e recompus somente a faixa que encobria a beirada da manga e da mochila. As duas mãos mantêm a pose do mestre, uma na alça e outra no bolso. Restaurei pelo alfa as pontas da trança da Lia e as solas do Victor. Comparei os vãos e os contornos em azul-marinho e conferi a altura do topo e dos pés com os 24 figurinos existentes. [Conferência dos figurinos](personagens/outfits-relatorio.md)
- O mestre de corpo inteiro de Dona Cida tem 1024 × 1536 px e os novos mestres quadrados têm 1024 × 1024 px. Os corpos WebP usam tela de 800 × 1200 px com alfa. Os retratos têm 768 × 768 px com alfa, os itens têm 512 × 512 px com alfa e as pistas têm 1024 × 1024 px em qualidade 82.
- Os WebPs de Dona Cida pesam de 70,5 a 83,6 kB, as pistas de 95,4 a 131,7 kB, os itens de 29,4 a 41,8 kB e os recortes dos jovens de 46,3 a 58,7 kB. Os quatro retratos variam em até 1 px na posição medida do cabelo, e o topo e os pés dos recortes dos jovens ficam a até 1 px dos pontos de referência dos figurinos.

## Prompts e referências da geração

Usei o ImageGen integrado para os onze mestres novos e para reconstruir, em uma camada local, a parte do Caio encoberta pelo corrimão. O recorte e as exportações partiram dos mestres.

- **Dona Cida · corpo inteiro.** Mulher brasileira de 74 anos, pele morena quente, cabelo curto grisalho ondulado, óculos ovais finos, blusa de folhas discretas sob cardigã vermelho-terra e corrente fina com pingente redondo. Pose em leve três quartos de corpo inteiro, sorriso discreto, luz difusa quente, material fosco e verde-chroma. [Caio](personagens/caio/corpo-inteiro.png) · [Lia](personagens/lia/corpo-inteiro.png) · [Victor](personagens/victor/corpo-inteiro.png)
- **Dona Cida · retratos.** Busto em chroma com câmera fixa, mesmo modelo, roupa e acessórios. A expressão neutra tem sorriso fechado. As edições pediram sobrancelhas tensas e lábios entreabertos em **preocupada**, sorriso aberto em **aliviada** e sorriso contido, olhar lateral e mão tocando o pingente em **sem graça**. [Mestre de corpo inteiro](personagens/dona-cida/corpo-inteiro.png) · [Mestre neutro](personagens/dona-cida/retrato-neutra.png)
- **Pistas.** Reproduzir cada objeto do laboratório em close quadrado, com acabamento fosco, luz âmbar difusa e espaço para legenda. O multímetro fica ligado junto ao circuito da caixa aberta. O papel perfurado sai da impressora com três picos. O telefone bege mantém o fone no gancho e tem um ponto vermelho aceso no corpo. [Laboratório aceso](predio/salas/laboratorio/acesa.png)
- **Itens.** Isolar em três quartos o multímetro amarelo com cabos enrolados, o pedaço curvo de papel perfurado com três picos e o telefone bege com fone e fio espiral. Fundo verde-chroma uniforme e luz suave. [Laboratório abandonado](predio/salas/laboratorio/abandonada.png)
- **Recorte do Caio.** Trocar o cenário por chroma para recuperar apenas a beirada da manga e da mochila que ficava atrás do corrimão. Preservar a pegada na alça e a mão no bolso. Apliquei a recuperação em uma pequena região, mantendo os pixels do mestre no restante da figura. [Mestre de corpo inteiro](personagens/caio/corpo-inteiro.png)
