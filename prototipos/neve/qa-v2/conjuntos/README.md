# Festa das Luzes · Equipamento da Lia

[Partida com som e galeria](partida.mp4) · [Antes da mudança](../turbo/partida.mp4) · [Artes e prompts](../../arte/conjuntos.md) · [Medição](auto.json)

| Escolha original | Conjunto | Parceiro | Prancha | Acessório |
|---|---|---|---|---|
| Montar as lanternas | [Circuito solar](circuito-troca.png) | [Bit](circuito-parceiro.png) | [Circuitos](circuito-prancha.png) | [Headset](circuito-item.png) |
| Desenhar as projeções | [Ateliê neon](atelie-troca.png) | [Pingo](atelie-parceiro.png) | [Pinceladas](atelie-prancha.png) | [Boina](atelie-item.png) |
| Ensinar a turma | [Órbita do saber](orbita-troca.png) | [Atlas](orbita-parceiro.png) | [Estrelas](orbita-prancha.png) | [Capelo](orbita-item.png) |

## Comparação visual

A [manobra antes da decisão](circuito-pergunta.png) usa a mesma arte da [versão aprovada](../aprovada/pergunta.png). Só depois da confirmação a [foto sobe](circuito-foto.png) e uma [fita luminosa](circuito-fita.png) passa ao redor da personagem. O corte entre poses ainda existe. O headset e as duas mochilas de artista e professora são mais fáceis de distinguir no salto do que durante as curvas. Compare [tecnologia](circuito-pista.png), [arte](atelie-pista.png) e [educação](orbita-pista.png). A captura de educação usa 320 × 568 e movimento reduzido, sem o efeito de luz. As outras duas usam 390 × 844.

A Lia na pista usa ilustrações articuladas com relevo. O corpo não é um modelo 3D completo. As nove peças da galeria são malhas Three.js, com giro por toque ou teclado. Os três parceiros também aparecem na pista. Os acessórios e pranchas da personagem na pista estão desenhados nas poses. A galeria só mostra a escolha da partida atual e não salva um histórico.

## Verificação

O vídeo registra uma partida assistida por movimentos de ponteiro no Chrome. A coleta chegou a 30/30. O áudio do arquivo foi alinhado em 453 ms pelas notas de coleta e o placar. O som do jogo segue o relógio do navegador.

O HTML passou de 6,44 MB para 8,83 MB. O teste do arquivo exportado no computador com GPU Intel registrou média de 67,49 FPS, p95 de 26,6 ms e p99 de 39,9 ms. A tela foi emulada em 390 × 844. Ainda falta medir em aparelho físico.

Execute a partir de `prototipos/neve` com os servidores da raiz e da pista ativos. Use uma pasta nova para preservar as capturas.

```sh
npm test
npm run build
node qa-v2/conjuntos.mjs previa-local --pecas
node qa-v2/verificar-interacao.mjs previa-local
node qa-v2/fluxo.mjs previa-local/entrada
node qa-v2/gravar-com-som.mjs previa-local 0 --guiada --vitrine
node capturar.mjs previa-local medir auto 390x844 1
```
