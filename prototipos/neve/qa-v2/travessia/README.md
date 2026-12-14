# Altitude · Travessia

[Partida com áudio](descida.mp4) · [Medição independente](auto.json) · [Critérios de interesses](../../base-vocacional.md) · [Versão anterior](../treino/README.md)

| Trecho | Na pista | Decisões |
| --- | --- | --- |
| Vila das Luzes | [Bosque](pista-1.png) | [Festa](pergunta-1.png) · [Rádio](pergunta-2.png) |
| [Gruta de Cristal](mapa-2.png) | [Cristais](pista-2.png) | [Visitas](pergunta-3.png) · [Show](pergunta-4.png) · [Trilha](pergunta-5.png) |
| [Porto das Estrelas](mapa-3.png) | [Arcos](pista-3.png) | [Festa ao ar livre](pergunta-6.png) · [Cometa](pergunta-7.png) · [Encerramento](pergunta-8.png) |

[Pausa](pausa.png) · [Pódio](fim.png) · [Interesses e cursos](perfil.png)

Na pasta do protótipo, rode `node capturar.mjs travessia video` e depois `node capturar.mjs travessia medir`. A gravação do HTML exportado usa relógio controlado e entradas simuladas, com 2.892 quadros a 30 FPS e som estéreo. São 96,4 segundos com respostas rápidas, sem contar a seleção e a prática inicial. A duração depende do tempo de leitura. A medição em tempo real no Chrome para Windows com Intel Graphics deu média de 74,41 FPS e p95 de 13,5 ms por quadro. O navegador emulou toque e tela de 390 × 844. Testes em Android e iPhone físicos continuam pendentes.

O controle, as fotos e a rampa automática permanecem reconhecíveis nas três pistas. Mudam as curvas, a trajetória das coroas, os desafios, o cenário, a luz, a trilha, os rastros e os conjuntos. No primeiro vídeo o sulco colorido cobria parte da neve e o spray ficava parado no pódio. A gravação publicada já mostra o rastro mais estreito e a limpeza dos efeitos na chegada. A galeria 3D continua dedicada às três famílias de equipamentos. As novas roupas da gruta e do porto são variações da Lia ilustrada na pista.

## Direção para reproduzir as artes

O mapa da transição usa a [arte da travessia](../../texturas/travessia.webp). A pista jogável usa geometria própria.

- **Mapa** — Diorama alpino horizontal em três quartos. Uma única descida em S passa pela vila de chalés ao sol, cruza um arco colossal de cristal ciano e termina em um observatório dourado sob a aurora. Manter as silhuetas legíveis em miniatura, sem letras nem personagens.
- **[Prisma](../../arte/prisma.png)** — Usar Circuito Solar como mestre de pose. Manter rosto, tranças, argolas e botas presas à prancha. Fones ciano, mochila de cristal facetado e jaqueta turquesa curta com detalhes dourados.
- **[Cosmos](../../arte/cosmos.png)** — Usar Órbita como mestre de pose. Óculos de piloto na testa, capa violeta, broche de lua e mochila de estrela. Preservar coroa e rastro de estrela cadente na prancha.

As folhas transparentes em grade 2 × 2 usam frente, costas no salto e descida no registro inferior esquerdo. A quarta pose permanece reservada. Os tons mudam por material durante o jogo.
