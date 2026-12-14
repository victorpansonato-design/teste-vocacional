# Turbo e salto com a Lia aprovada

[Partida guiada](partida.mp4) · [Antes](../aprovada/partida.mp4) · [Quatro coroas](390-carga.png) · [Ativação](390-turbo.png) · [Decisão](390-pergunta.png)

A gravação no Chrome em 390 × 844 usa o servidor de desenvolvimento. O roteiro lê a posição da prancha e a linha de coroas para enviar movimentos de ponteiro. A partida chegou a 30/30, com seis ativações. O vídeo dura 26,53 s incluindo a escolha e a chegada. Ajuste de 480 ms no áudio da gravação, conferido pelas notas das coletas e pelo placar. O jogo não usa esse atraso.

As capturas em 320 × 568 usam movimento reduzido. Em 390 × 844 há expansão do campo de visão na aceleração. O indicador troca de azul para dourado e mostra o tempo restante em cinco segmentos. A pergunta preserva o rosto e a prancha da arte aprovada. As mudanças de desenho entre poses continuam visíveis. O resultado automatizado demonstra que a rota pode ser completada e não mede a dificuldade para uma pessoa em um telefone real.

## Reproduzir a partir de prototipos/neve

Com os servidores em 5191 e 5180, execute os comandos abaixo. Para gravar o HTML exportado sem assistência, omita `--guiada`. O deslocamento de áudio depende da sessão.

```sh
npm test
node qa-v2/turbo.mjs previa-local
node qa-v2/fluxo.mjs previa-local/entrada
node qa-v2/gravar-com-som.mjs previa-local 0 --guiada
```
