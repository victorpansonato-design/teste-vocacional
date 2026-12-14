# 01 — Câmera e perspectiva

## Referências para abrir antes de implementar
- [01_direcao_de_arte/gameplay_vertical_alvo.png](../referencias/01_direcao_de_arte/gameplay_vertical_alvo.png)
- [03_gameplay_variacoes/](../referencias/03_gameplay_variacoes/)
- [05_recortes_por_area/01_gameplay.png](../referencias/05_recortes_por_area/01_gameplay.png)

## Prompt para o Codex

Reconstrua a câmera em terceira pessoa, elevada e mais afastada. A Lia ocupa aproximadamente 18–24% da altura da tela durante a descida regular como ponto de partida para testes. Mostre a pista à frente e o relevo, com follow suavizado, amortecimento, antecipação de curvas, FOV adaptável à velocidade, inclinação cinematográfica discreta nas curvas fortes e aproximação em momentos especiais. Distancie suavemente durante acelerações e preserve continuidade entre gameplay, salto, escolha e retorno. Acompanhe a trajetória real da personagem e a orientação do terreno, sem balanço excessivo, clipping ou mudanças abruptas.

Crie painel de debug ou configuração equivalente para distância, altura, FOV, amortecimento, antecipação e efeitos. Compare configurações em gravações reais, com as mesmas condições de percurso. Não aplique zoom artificial para mascarar a física.

## Critério de aceite

Pista e prancha visíveis, câmera estável e comparativos de ao menos duas configurações.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.
