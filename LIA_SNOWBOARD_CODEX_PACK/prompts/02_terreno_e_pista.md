# 02 — Terreno, pista e profundidade

## Referências para abrir antes de implementar
- [05_recortes_por_area/02_terreno_e_materiais.png](../referencias/05_recortes_por_area/02_terreno_e_materiais.png)
- [05_recortes_por_area/05_pista_e_props.png](../referencias/05_recortes_por_area/05_pista_e_props.png)
- [01_direcao_de_arte/gameplay_vertical_alvo.png](../referencias/01_direcao_de_arte/gameplay_vertical_alvo.png)

## Prompt para o Codex

Reconstrua a pista como ambiente 3D volumétrico e contínuo, não um corredor plano. Use trajetórias/segmentos ou solução compatível com a engine: declives variados, curvas abertas e fechadas, lombadas, banking, largura variável, rampas integradas ao relevo, acúmulo nas bordas, penhascos, vales, formações rochosas e caminhos alternativos quando compatíveis. Crie três camadas de profundidade com paralaxe coerente (primeiro plano, intermediário e montanhas distantes). Garanta continuidade geométrica, normais e colisões coerentes nas junções. Não permitir emendas perceptíveis, mudanças abruptas de altura ou objetos flutuantes. Crie módulos reutilizáveis para expandir depois. Priorize um trecho excelente e teste o percurso inteiro em velocidades diferentes.

## Critério de aceite

Trecho com curvas, relevo, rampa integrada, sem buracos ou junções perceptíveis; colisão corresponde à geometria.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.
