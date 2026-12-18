# Altitude · Treino e decisões no celular

17 de dezembro de 2026 · [Largada](largada.png) · [Antes da escolha](pergunta.png) · [Com a opção marcada](selecionada.png) · [Tela pequena](compacta.png)

A primeira curva começa em movimento. A velocidade da simulação parte de 48% e cresce até 100% aos 123 metros. As dicas acompanham o percurso até os 108 metros ou até a curva à esquerda. Quem deixa uma dica passar continua sem receber um acerto fictício. É possível pular o treino na própria pista ou repeti-lo pela pausa. O guia usa CSS para evitar outro contexto WebGL.

As três fotos aparecem logo abaixo da pergunta. Só a selecionada recebe o contorno amarelo. Mudar de opção mantém posição e tamanho. O foco do teclado sublinha a legenda. A confirmação permanece embaixo e as oito decisões continuam sem prazo.

Com o Vite da neve em 5191, execute `node conferir-hud.mjs` na pasta da neve. O roteiro verifica as oito decisões em 320 × 568, 360 × 640, 375 × 667, 390 × 844, 430 × 932 e 740 × 360. Verifica também a troca de seleção, a largada sem gestos e a disponibilidade da versão em texto. As capturas são de navegador com toque emulado.
