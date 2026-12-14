# Interesses na travessia de Altitude

As oito cenas convidam a escolher uma atividade. O resultado recupera as palavras que a pessoa marcou e sugere cursos para explorar. A leitura vale para esta partida. Não mede aptidão, não prevê sucesso e não tem validação psicométrica.

## De onde vieram as seis categorias

O [manual do O*NET Interest Profiler, organizado por Rounds, Hoff e Lewis em 2021](https://www.onetcenter.org/reports/IP_Manual.html) identifica o modelo de Holland como base das seis escalas. O [O*NET OnLine descreve as atividades de cada categoria](https://www.onetonline.org/find/descriptor/browse/1.B.1/). Usamos essas descrições para classificar as atividades originais da travessia.

| Código de trabalho | Interesse | Exemplo na pista |
| --- | --- | --- |
| R · Realista | Trabalho prático | Montar as lanternas |
| I · Investigativo | Investigação | Estudar os cristais |
| A · Artístico | Criação artística | Fotografar o céu |
| S · Social | Apoio e ensino | Guiar iniciantes |
| E · Empreendedor | Liderança e negociação | Negociar apoio |
| C · Convencional | Organização | Agendar visitas |

O [estudo original do Mini-IP](https://www.onetcenter.org/reports/Mini-IP.html) descreve o desenvolvimento de uma versão móvel com 30 itens. Aqui a pessoa escolhe uma de três atividades por cena, com enunciados, fotos e contagem próprios. As evidências daquele estudo não se transferem ao jogo.

## Do salto ao pódio

O [roteiro da Rota Radical, seção 05](../../docs/pesquisa/rota-radical.md) propôs os trios na ordem RAS, ISC, ACE, EIR, SRC, CEI, IAR e SEA. Preservamos a primeira cena e adaptamos as outras à vila, à gruta e ao porto. Cada letra aparece duas vezes em cada metade e ocupa cada posição uma ou duas vezes. Cada par de letras se encontra uma ou duas vezes. As 24 alternativas usam 24 fotos diferentes do [acervo local](../../public/jogo/escolhas/).

Cada resposta de índice 0, 1 ou 2 soma uma ocorrência à categoria correspondente. As seis categorias têm quatro oportunidades cada. Um zero só indica que outras atividades foram escolhidas naqueles trios. Não identifica rejeição. A função recebe apenas as respostas e não consulta coroas, quedas, velocidade ou assistência. Uma sequência incompleta ou inválida não gera sugestões.

Todos os interesses com a contagem máxima recebem o mesmo destaque. A tela avisa também quando uma escolha separa o primeiro dos seguintes. É possível abrir os demais grupos para rever as oito escolhas. Nenhuma área de graduação é inferida a partir do cenário.

## Como os exemplos de curso são escolhidos

O [catálogo local](../../src/jogo/teste/cursos.gerados.json) contém 82 cursos do [levantamento do UniAnchieta](../../docs/pesquisa/catalogo-anchieta.md). Os códigos são associações editoriais do [gerador do projeto](../../scripts/gerar-cursos.mjs). O [desenho da HQ](../../docs/pesquisa/desenho-teste.md) inclui uma pergunta sobre ambientes profissionais que não existe nesta travessia. Por isso, esta versão usa só os interesses e mantém os resultados dos modos separados.

1. Cada destaque recebe exemplos cujo código começa pela letra correspondente. Um destaque recebe três exemplos. Dois recebem dois cada. Três ou quatro recebem um cada.
2. Para escolher exemplos dentro do grupo, a segunda letra do curso contribui com o dobro de sua contagem e a terceira com sua contagem simples. Esses pesos são uma hipótese editorial. A lista limita a dois os cursos com a mesma área e o mesmo código.
3. Em igualdade de soma, a ordem inicial do catálogo gira conforme as seis contagens codificadas em base cinco. A parte fracionária do produto dessa chave pelo inverso da razão áurea define o ponto de partida. Assim o primeiro curso cadastrado não ganha sempre e contagens iguais produzem exemplos iguais. Não há desempate entre interesses.
4. Os cartões mostram o primeiro tópico de estudo quando disponível. Os links aceitam apenas páginas HTTPS de graduação em `anchieta.br`, sem parâmetros. A consulta externa é opcional. A oferta deve ser conferida na página oficial.

## Conferência

Em `prototipos/neve`, execute `node --test interesses.test.mjs`. A enumeração de 6.561 sequências produz 804 distribuições de contagens. Há 3.546 sequências com um destaque, 1.269 com dois, 1.566 com três e 180 com quatro. Todos os 82 cursos aparecem em pelo menos um caminho. O mais exibido aparece em 756 caminhos. Esses números descrevem combinações possíveis, sem estimar o comportamento dos estudantes.

Em uma rodada com estudantes, vale comparar escolhas com e sem fotos, alternar a ordem dos cartões e perguntar que atividade cada imagem sugere. Conferir especialmente se os retratos, a familiaridade com aparelhos ou o apelo visual da festa influenciam a escolha. A distribuição equilibrada dos trios não elimina esses efeitos. As associações com cursos precisam de revisão por orientação profissional.
