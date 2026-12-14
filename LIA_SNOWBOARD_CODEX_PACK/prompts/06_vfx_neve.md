# 06 — VFX, partículas e rastros da neve

## Referências para abrir antes de implementar
- [05_recortes_por_area/04_vfx_e_animacoes.png](../referencias/05_recortes_por_area/04_vfx_e_animacoes.png)
- [02_lia/03_poses_de_acao.png](../referencias/02_lia/03_poses_de_acao.png)

## Prompt para o Codex

Crie VFX acionados por estados físicos: spray leve na descida, lateral no carving, burst na frenagem, compressão/dispersão no pouso, partículas de gelo, trilhas da prancha, dissipação gradual, variação por superfície e velocidade, aceleração estilizada e neve ambiente sutil. Emita junto ao contato prancha/solo, com direção e intensidade coerentes; não emita spray de contato no ar. Faça rastros seguirem a trajetória real, inclusive curvas. Substitua a faixa rosa sólida do protótipo por um efeito temporário de neve, detalhes luminosos e partículas temáticas da skin. Evite estrelas permanentes, excesso de transparências, bloom e perda de visibilidade. Utilize pooling, limites e presets de qualidade, verificando performance. Crie cena de debug para comparar os estados físicos e efeitos.

## Critério de aceite

Spray reage a movimento, não há rastro sólido artificial, efeitos não obscurecem pista nem HUD.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.
