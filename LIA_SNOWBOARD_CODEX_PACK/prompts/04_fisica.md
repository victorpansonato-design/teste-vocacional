# 04 — Física arcade do snowboard

## Referências para abrir antes de implementar
- [02_lia/03_poses_de_acao.png](../referencias/02_lia/03_poses_de_acao.png)
- [05_recortes_por_area/04_vfx_e_animacoes.png](../referencias/05_recortes_por_area/04_vfx_e_animacoes.png)
- [05_recortes_por_area/05_pista_e_props.png](../referencias/05_recortes_por_area/05_pista_e_props.png)

## Prompt para o Codex

Reconstrua/refine física arcade responsiva. Evite simplesmente avançar pelo eixo do mapa e alterar posição lateral. Implemente aceleração influenciada por inclinação, inércia longitudinal/lateral, atrito por superfície, limite de velocidade, carving ligado à inclinação da prancha, derrapagem controlada, transferência de peso, alinhamento com normal do terreno, amortecimento visual, trajetória de salto, compressão antes de decolar, absorção de impacto no pouso e recuperação de colisões. Use timestep físico estável independente de FPS e interpolação quando necessário. A prancha, corpo, rastro e partículas devem responder ao mesmo estado físico.

Não busque simulação rígida: sensação de peso e controle são prioritárias. Crie parâmetros configuráveis e testes de aceleração, curvas, frenagem, rampa, aterrissagem e colisão. Verifique 30 e 60 FPS e diferentes taxas quando possível; meça deslocamento e trajetória sob a mesma entrada. Integre com a máquina de estados da escolha sem perder progressão.

## Critério de aceite

Carving, salto e pouso coerentes, entrada responsiva, resultados comparáveis entre taxas de quadros.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.
