# 12 — Performance mobile e auditoria final

## Referências para abrir antes de implementar
- [01_direcao_de_arte/](../referencias/01_direcao_de_arte/)
- [04_pranchas_completas/](../referencias/04_pranchas_completas/)
- [../diagnostico/gameplay_original.mp4](../diagnostico/gameplay_original.mp4)

## Prompt para o Codex

Audite CPU, GPU, renderização, memória, carregamento, geometria, texturas, materiais, sombras, partículas e alocações. Use instancing, object pooling, LOD, frustum culling, descarregamento de segmentos, compressão de texturas, materiais reutilizados, limites de partículas, resolução adaptativa e presets quando compatíveis. Objetivo 60 FPS sustentáveis em dispositivos capazes e 30 FPS estáveis no modo reduzido; não declare atingido sem medir. Registre hardware, resolução, duração e método do teste, FPS/frame time e gargalos reais. Teste proporções, touch, interrupções, pausa, retomada, regressões, pontuação vocacional e fluxo completo.

Capture screenshots e gravação sem cortes de descida, curvas, rampas, coleta, pergunta, transformação, pouso e resultado. Compare com a arte aprovada. Liste o que foi implementado, medido, limitações, assets pendentes e ajustes futuros. Não expanda mapas antes da aprovação da vertical slice. Se não houver dispositivo real, declare que o resultado é apenas em ambiente de desenvolvimento.

## Critério de aceite

Relatório com evidências, métricas medidas ou explicitamente não medidas, regressões e gravação completa quando viável.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.
