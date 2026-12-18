# Interesses na travessia de Altitude

As oito cenas convidam a escolher uma atividade. O resultado recupera as palavras que a pessoa marcou e sugere cursos para explorar. A leitura vale para esta partida. Não mede aptidão, não prevê sucesso e não tem validação psicométrica.

## De onde vieram as seis categorias

O [manual do O*NET Interest Profiler, organizado por Rounds, Hoff e Lewis em 2021](https://www.onetcenter.org/reports/IP_Manual.html) identifica o modelo de Holland como base das seis escalas. O [O*NET OnLine descreve as atividades de cada categoria](https://www.onetonline.org/find/descriptor/browse/1.B.1/). Usamos essas descrições para classificar as atividades originais da travessia.

| Código de trabalho | Interesse | Exemplo na pista |
| --- | --- | --- |
| R · Realista | Trabalho prático | Montar as lanternas |
| I · Investigativo | Investigação | Estudar os reflexos |
| A · Artístico | Criação artística | Fotografar o céu |
| S · Social | Apoio e ensino | Orientar iniciantes |
| E · Empreendedor | Liderança e negociação | Negociar parcerias |
| C · Convencional | Organização | Montar a programação |

O [estudo original do Mini-IP](https://www.onetcenter.org/reports/Mini-IP.html) descreve o desenvolvimento de uma versão móvel com 30 itens. Aqui a pessoa escolhe uma de três atividades por cena, com enunciados, fotos e contagem próprios. As evidências daquele estudo não se transferem ao jogo.

## Do salto ao pódio

O [roteiro da Rota Radical, seção 05](../../docs/pesquisa/rota-radical.md) propôs os trios na ordem RAS, ISC, ACE, EIR, SRC, CEI, IAR e SEA. Preservamos a primeira cena e adaptamos as outras à vila, à gruta e ao porto. Cada letra aparece duas vezes em cada metade e ocupa cada posição uma ou duas vezes. Cada par de letras se encontra uma ou duas vezes. As 24 alternativas usam 24 fotos diferentes do [acervo local](../../public/jogo/escolhas/).

A festa liga as três pistas. A rádio anuncia o evento, a gruta recebe visitantes e a trilha de gelo leva ao cais. Na rádio, quem prefere organizar pode montar a programação. No cais, pode planejar os gastos sem precisar se imaginar fazendo contas. Na chegada, acolher visitantes e mobilizar a equipe distinguem apoio e liderança. Conservamos as três atividades do observatório, que oferecem papéis concretos em um mesmo acontecimento.

Cada resposta de índice 0, 1 ou 2 soma uma ocorrência à categoria correspondente. As seis categorias têm quatro oportunidades cada. Um zero só indica que outras atividades foram escolhidas naqueles trios. Não identifica rejeição. A função recebe apenas as respostas e não consulta coroas, quedas, velocidade ou assistência. Uma sequência incompleta ou inválida não gera sugestões.

Todos os interesses com a contagem máxima recebem o mesmo destaque. A tela avisa também quando uma escolha separa o primeiro dos seguintes. É possível abrir os demais grupos para rever as oito escolhas. Nenhuma área de graduação é inferida a partir do cenário.

## Aprofundamento opcional

`aprofundar(respostas, extras)` compara hipóteses em até quatro situações novas com Lia. A pessoa pode encerrar quando quiser. A função recomenda o convite se há empate ou vantagem de uma escolha. Nos demais casos a exploração continua disponível. A adaptação usa apenas as oito decisões, para que uma resposta complementar não aumente a exposição de uma hipótese já escolhida.

Em empate, entram todos os primeiros colocados. Com um único destaque, entram também todos os segundos colocados. Se o segundo lugar tem apenas uma escolha, reabrimos as seis possibilidades. Isso inclui, em 114 percursos, uma atividade de um grupo sem marcação anterior. É uma oportunidade de exploração, sem atribuir à pessoa um interesse que ela ainda não demonstrou.

| Hipóteses comparadas | Perguntas | Atividades por pergunta | Aparições de cada hipótese | Percursos iniciais |
| --- | ---: | ---: | ---: | ---: |
| 2 | 2 | 2 | 2 | 3.303 |
| 3 | 3 | 3 | 3 | 2.772 |
| 4 | 4 | 3 | 3 | 180 |
| 6 | 4 | 3 | 2 | 306 |

Cada hipótese muda de posição a cada aparição. Com seis hipóteses, comparamos 12 dos 15 pares possíveis, sem repetir pares. Nos blocos menores todos os pares se encontram. A igualdade de exposição vale para blocos completos. A ordem das perguntas, a interrupção antecipada e a atratividade das tarefas ainda podem influenciar escolhas.

Passe `[]` no início e acrescente o índice de cada opção escolhida, começando em zero. `proxima` contém a pergunta e as opções disponíveis, ou `null` no fim. `evidencias` reproduz as atividades escolhidas em ordem. Índices inexistentes, listas inválidas e respostas após o fim invalidam o conjunto e a função retorna `null`. Para recuperar uma sessão, preserve a ordem das opções e a versão do roteiro.

As evidências complementares servem para conversar sobre atividades concretas. Por exemplo, a pessoa pode preferir instalar luzes na pista à noite e depois inventar estampas para pranchas. As duas preferências coexistem. As respostas extras não alteram os pontos, os empates nem os cursos da leitura inicial.

## Como os exemplos de curso são escolhidos

O [catálogo local](../../src/jogo/teste/cursos.gerados.json) contém 82 cursos do [levantamento do UniAnchieta](../../docs/pesquisa/catalogo-anchieta.md). Os códigos são associações editoriais do [gerador do projeto](../../scripts/gerar-cursos.mjs). A escolha de ambientes profissionais é separada. Ela pode abrir outros caminhos de exploração sem modificar o perfil das oito cenas.

1. Cada destaque recebe exemplos cujo código começa pela letra correspondente. Um destaque recebe três exemplos. Dois recebem dois cada. Três ou quatro recebem um cada.
2. Para escolher exemplos dentro do grupo, a segunda letra do curso contribui com o dobro de sua contagem e a terceira com sua contagem simples. Esses pesos são uma hipótese editorial. A lista limita a dois os cursos com a mesma área e o mesmo código.
3. Com o mesmo apoio das letras secundárias, mostramos um exemplo de cada código antes de repetir. Priorizamos os códigos com mais cursos disputando espaço e, persistindo o empate, usamos a ordem alfabética dos códigos.
4. Cursos do mesmo código são equivalentes para o perfil. Até dois cursos, vale a ordem fixa de identificador. Para grupos maiores, dividimos a lista por identificador em faixas de largura `ceil(tamanho / 3)`. Começamos na primeira, segunda ou terceira faixa conforme o destaque teve duas, três ou quatro escolhas. Se a largura supera um, ajustamos o início pela contagem da terceira letra menos um, respeitando os extremos da lista. Percorremos o restante da lista e, se necessário, os anteriores em ordem inversa. É uma regra de distribuição dos exemplos. Mudar uma contagem alheia ao código não muda seu representante, embora possa trazer outros códigos para a lista.
5. Na exploração por área, mostramos todas as ofertas da área, ordenadas pela soma simples das escolhas associadas às três letras e depois pelo nome do curso. Os links aceitam apenas páginas HTTPS de graduação em `anchieta.br`, sem parâmetros. A oferta deve ser conferida na página oficial.

Por exemplo, Jogos Digitais tem código AIR. Se criação artística aparece em destaque, investigar o chiado da rádio e montar os refletores do show dão apoio adicional à combinação de criação, investigação e trabalho prático. Arquitetura e Urbanismo compartilha esse código. A ordem de exibição não indica maior aptidão para um deles.

## Conferência e sensibilidade

Em `prototipos/neve`, execute `node --test interesses.test.mjs`. A enumeração de 6.561 sequências produz 804 distribuições de contagens. Há 3.546 sequências com um destaque, 1.269 com dois, 1.566 com três e 180 com quatro. Os testes percorrem também os 127.422 caminhos completos de aprofundamento e cada etapa parcial.

| Situação nas oito decisões | Caminhos | Proporção |
| --- | ---: | ---: |
| Empate na liderança | 3.015 | 46,0% |
| Vantagem de uma escolha | 2.904 | 44,3% |
| Vantagem de duas ou mais | 642 | 9,8% |

Em 5.919 caminhos (90,2%) o aprofundamento é recomendado. Mudando cada resposta para cada uma das duas alternativas, obtemos 104.976 trocas dirigidas. O conjunto de destaques muda em 68.508 (65,3%), incluindo entradas ou saídas de empates. A contagem original preserva essa sensibilidade. Uma escolha isolada pode alterar bastante a leitura.

Nas 36.468 trocas em que os destaques permaneceram iguais, comparamos conjuntos de cursos, ignorando a ordem. A referência anterior usava a rotação pelas seis contagens em base cinco.

| Resultado da troca | Rotação anterior | Seleção atual |
| --- | ---: | ---: |
| Mesmos cursos | 4.450 (12,2%) | 6.736 (18,5%) |
| Nenhum curso em comum | 5.894 (16,2%) | 2.798 (7,7%) |

Os 82 cursos aparecem entre os exemplos iniciais, com frequências de 13 a 839 caminhos por curso. A cobertura é completa e desigual. A lista continua sensível a alterações nos interesses secundários. Os números atribuem peso igual a cada combinação e não estimam a frequência entre estudantes.

Em uma rodada com estudantes, vale comparar escolhas com e sem fotos, alternar a ordem dos cartões e perguntar que atividade cada imagem sugere. Conferir especialmente se os retratos, a familiaridade com aparelhos ou o apelo visual da festa influenciam a escolha. A distribuição equilibrada dos trios não elimina esses efeitos. As associações com cursos precisam de revisão por orientação profissional.
