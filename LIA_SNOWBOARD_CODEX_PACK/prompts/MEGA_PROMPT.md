# Mega prompt — leitura consolidada

Use este arquivo para leitura conjunta; para implementação, siga os prompts numerados e suas referências.

# 00 — Diretor técnico e artístico

## Referências para abrir antes de implementar
- [01_direcao_de_arte/](../referencias/01_direcao_de_arte/)
- [04_pranchas_completas/](../referencias/04_pranchas_completas/)
- [../diagnostico/gameplay_original.mp4](../diagnostico/gameplay_original.mp4)

## Prompt para o Codex

Assuma a direção técnica e artística de um estúdio mobile, coordenando game design, environment art, modelagem, rigging, física, animação, materiais, VFX, cinematografia, UI/UX, áudio e otimização. Analise integralmente o repositório, o vídeo e as imagens. Identifique a stack e os sistemas que funcionam; audite renderização, assets, câmera, controles, terreno, física, estado de escolhas e resultados. Não faça alterações superficiais de cores, bloom ou partículas para mascarar problemas estruturais.

Defina uma direção artística de snowboard downhill em terceira pessoa, vertical 9:16, cartoon 3D premium, cel shading, identidade esportiva jovem e contornos brancos seletivos. Preserve perguntas, respostas, resultados, personagens e lógica funcional. Documente arquitetura, causas confirmadas, padrões reutilizáveis, plano incremental e dependências. Adote a skill incluída como regra de trabalho. Preserve versões funcionais, faça commits pequenos e compare screenshots/gravações reais antes e depois. Nunca use uma imagem estática para simular cenário ou personagem 3D. Se faltarem ferramentas, modelos ou código, indique o bloqueio. Comece por uma vertical slice, não pelo mapa inteiro.

## Critério de aceite

Inventário da stack, baseline, prioridades, plano e testes; nenhuma alteração vocacional não autorizada.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.


---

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


---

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


---

# 03 — Neve, materiais e texturas

## Referências para abrir antes de implementar
- [05_recortes_por_area/02_terreno_e_materiais.png](../referencias/05_recortes_por_area/02_terreno_e_materiais.png)
- [04_pranchas_completas/04_materiais_e_pista.png](../referencias/04_pranchas_completas/04_materiais_e_pista.png)

## Prompt para o Codex

Assuma technical art de shaders estilizados. Audite UVs, escala e repetição das texturas atuais. Crie materiais de neve compactada, neve fofa, neve acumulada, gelo, rocha coberta de neve e rastros. Combine branco/creme com azul/lavanda, microdetalhes sutis, volume, sombras suaves, brilho localizado, irregularidades naturais e transições entre a pista e suas laterais. Use coordenadas de mundo, normal maps, vertex colors, blend e/ou procedimentos adequados à stack. Evite aparência plástica, superfície chapada, ruído excessivo e textura esticada longitudinalmente. Diferencie visualmente as superfícies sem comprometer a legibilidade da rota. Crie níveis de qualidade e verifique custo de GPU. Os recortes fornecidos são referências, não texturas prontas; produza ou obtenha texturas reais licenciadas quando necessárias.

## Critério de aceite

Sem estiramento visível, materiais distinguíveis, iluminação consistente e avaliação de custo.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.


---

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


---

# 05 — Lia, modelo 3D, rig e animação

## Referências para abrir antes de implementar
- [01_direcao_de_arte/lia_referencia_aprovada.webp](../referencias/01_direcao_de_arte/lia_referencia_aprovada.webp)
- [02_lia/](../referencias/02_lia/)
- [06_referencias_secundarias/a_pose_anterior.png](../referencias/06_referencias_secundarias/a_pose_anterior.png)

## Prompt para o Codex

Use exclusivamente a identidade aprovada da Lia como fonte de verdade: traços do rosto, sorriso, olhos, sobrancelhas, pinta, tranças castanhas com anéis dourados, argolas, óculos laranja/roxo, roupa amarelo/creme/roxo, mochila e prancha. Audite malha, materiais, proporções, silhueta, rig e deformações; reconstrua apenas o necessário. Use pipeline de modelagem 3D apropriado com retopologia, materiais e rig quando necessário; se não puder gerar um modelo adequado, registre dependência de ferramenta/asset e não finja fidelidade.

Crie animações reais com transições entre descida neutra, alta velocidade, curva esquerda/direita, frenagem, preparação, decolagem, manobra aérea, aterrissagem, recuperação, comemoração, escolha e transformação. Adicione animação secundária de tranças, roupas e acessórios respondendo a velocidade, aceleração e gravidade; evite atravessamentos. Use IK ou equivalente para manter os pés ligados à prancha. Cel shading com volume e contorno branco seletivo, não sticker plano. Nos closes, priorize fidelidade facial e expressão; na descida, silhueta e pose. Use o mesmo modelo no gameplay e na cinemática.

## Critério de aceite

Turnaround comparado à arte aprovada, poses e transições verificadas, pés e prancha alinhados, cabelo coerente.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.


---

# 06 — VFX, partículas e rastros da neve

## Referências para abrir antes de implementar
- [05_recortes_por_area/04_vfx_e_animacoes.png](../referencias/05_recortes_por_area/04_vfx_e_animacoes.png)
- [02_lia/03_poses_de_acao.png](../referencias/02_lia/03_poses_de_acao.png)

## Prompt para o Codex

Crie VFX acionados por estados físicos: spray leve na descida, lateral no carving, burst na frenagem, compressão/dispersão no pouso, partículas de gelo, trilhas da prancha, dissipação gradual, variação por superfície e velocidade, aceleração estilizada e neve ambiente sutil. Emita junto ao contato prancha/solo, com direção e intensidade coerentes; não emita spray de contato no ar. Faça rastros seguirem a trajetória real, inclusive curvas. Substitua a faixa rosa sólida do protótipo por um efeito temporário de neve, detalhes luminosos e partículas temáticas da skin. Evite estrelas permanentes, excesso de transparências, bloom e perda de visibilidade. Utilize pooling, limites e presets de qualidade, verificando performance. Crie cena de debug para comparar os estados físicos e efeitos.

## Critério de aceite

Spray reage a movimento, não há rastro sólido artificial, efeitos não obscurecem pista nem HUD.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.


---

# 07 — Iluminação, céu, fundo e atmosfera

## Referências para abrir antes de implementar
- [01_direcao_de_arte/gameplay_e_personagem_aprovados.webp](../referencias/01_direcao_de_arte/gameplay_e_personagem_aprovados.webp)
- [03_gameplay_variacoes/fim_de_tarde.png](../referencias/03_gameplay_variacoes/fim_de_tarde.png)
- [04_pranchas_completas/07_biomas_e_interface.png](../referencias/04_pranchas_completas/07_biomas_e_interface.png)

## Prompt para o Codex

Reconstrua a luz cinematográfica cartoon 3D: sol direcional, luz ambiente, sombras coerentes, contato, luz quente na neve, sombras azul-lavanda, fog atmosférico por distância, separação de planos, céu com nuvens estilizadas em camadas, janelas acolhedoras e color grading consistente. Montanhas distantes com menor contraste/saturação para profundidade. A Lia deve receber luz conforme posição e orientação, pertencendo ao cenário. Use bloom moderado em elementos relevantes. Crie presets reutilizáveis manhã, fim de tarde, crepúsculo e vila iluminada. Evite aparência lavada, sombras pretas, brilho plástico, saturação uniforme e fundo estático que simula geometria próxima. Equilibre sombra e resolução para mobile.

## Critério de aceite

Luz integra todos os elementos, profundidade visível, presets testados no mesmo trecho.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.


---

# 08 — Casas, cercas, vegetação e teleféricos

## Referências para abrir antes de implementar
- [05_recortes_por_area/03_vila_alpina.png](../referencias/05_recortes_por_area/03_vila_alpina.png)
- [05_recortes_por_area/02_terreno_e_materiais.png](../referencias/05_recortes_por_area/02_terreno_e_materiais.png)
- [04_pranchas_completas/06_biblia_visual.png](../referencias/04_pranchas_completas/06_biblia_visual.png)

## Prompt para o Codex

Construa biblioteca modular de chalés, hotel/lodge, torre, lojas, quiosques, pontes, postes, cercas, bandeiras, placas, teleféricos/torres, pinheiros, rochas, arbustos, acúmulos e cristais. Casas com telhados volumétricos, neve, madeira, janelas e detalhes arquitetônicos coerentes. Cercas acompanham curvas e inclinação com variação de módulos e acúmulo. Vegetação em grupos naturais, diferentes formas e escalas, sem repetição perceptível. Posicione objetos com contato real no terreno e sem bloquear a rota. Crie movimento sutil de teleféricos, bandeiras e iluminação da vila. Use instancing, LOD e culling conforme stack. Componha pontos de interesse e silhuetas antes de preencher detalhes. O mundo deve parecer habitável, não uma coleção de primitivas aleatórias.

## Critério de aceite

Biblioteca modular, composição com variedade e escala coerente, assets sem flutuação ou interseções indevidas.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.


---

# 09 — Moedas, rampas, checkpoints e objetos interativos

## Referências para abrir antes de implementar
- [05_recortes_por_area/05_pista_e_props.png](../referencias/05_recortes_por_area/05_pista_e_props.png)
- [04_pranchas_completas/02_modulos_e_cinematica.png](../referencias/04_pranchas_completas/02_modulos_e_cinematica.png)

## Prompt para o Codex

Unifique assets interativos. Moedas 3D com espessura, bordas chanfradas, coroa em relevo, rotação suave e brilho dourado controlado. Coleta com animação curta, partículas discretas, áudio e atualização de HUD sem duplicidade. Posicione em trajetórias que incentivam curvas, leitura da pista e preparação para desafios. Rampas com curvatura e estrutura física convincente, setas integradas, materiais e colisão compatíveis. Checkpoints são marcos importantes, não decoração repetitiva. Crie módulos de obstáculos, rampas, sinalização e boosts quando existentes/aprovados. Garanta identificação imediata sem competir com paisagem. Teste coleta em altas velocidades e transições de fase.

## Critério de aceite

Geometria e colisões equivalentes, coleta única, rampas e checkpoints testados, legibilidade sem excesso de brilho.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.


---

# 10 — Escolhas vocacionais, bullet time e transformação

## Referências para abrir antes de implementar
- [05_recortes_por_area/06_cinematica_e_escolhas.png](../referencias/05_recortes_por_area/06_cinematica_e_escolhas.png)
- [02_lia/04_rosto_expressoes_e_equipamentos.png](../referencias/02_lia/04_rosto_expressoes_e_equipamentos.png)
- [03_gameplay_variacoes/salto_cinematico.png](../referencias/03_gameplay_variacoes/salto_cinematico.png)

## Prompt para o Codex

Transforme as perguntas em uma experiência cinematográfica, não um formulário sobreposto. Preserve a pergunta Festa das Luzes, suas alternativas e todas as demais regras existentes. Máquina de estados: gameplay → aproximação da rampa → salto → bullet time → câmera orbital → pergunta → seleção → confirmação → transformação → retorno da câmera → aterrissagem → gameplay. A Lia decola e realiza manobra estilosa; mundo desacelera fortemente enquanto a câmera orbita, aproxima e revela o rosto. UI permanece responsiva em tempo real e a física do salto não avança indevidamente enquanto o usuário decide. Mantenha controle sobre pausa, interrupção e retomada.

As três orbes possuem profundidade, identidade e feedback equivalente. Não induza resposta por cor, recompensa ou posição privilegiada. Após confirmação única, destaque orbe, transforme roupa/acessórios/prancha com energia controlada, mostre a nova skin, retome câmera e trajetória e aterrisse. Use o mesmo modelo 3D, nunca imagem estática. Resultado vocacional independente de habilidade, moedas ou desempenho. Teste confirmação rápida/repetida, demora na escolha, pausa, retomada, troca de skin e continuidade do salto.

## Critério de aceite

Perguntas e scoring preservados, escolha sem viés visual, estados sem duplicação ou perda de progresso, cinemática contínua.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.


---

# 11 — HUD, áudio e feedback sensorial

## Referências para abrir antes de implementar
- [01_direcao_de_arte/gameplay_vertical_alvo.png](../referencias/01_direcao_de_arte/gameplay_vertical_alvo.png)
- [04_pranchas_completas/07_biomas_e_interface.png](../referencias/04_pranchas_completas/07_biomas_e_interface.png)
- [../diagnostico/contato_video.jpg](../diagnostico/contato_video.jpg)

## Prompt para o Codex

Refine interface e áudio mantendo identidade gráfica e controles funcionais do protótipo. Retrato Lia, energia, contador de coroas, som e pausa devem ficar legíveis. Respeite safe areas, proporções de tela, touch e ausência de sobreposição com personagem/perguntas. Não introduza trick/boost se não fizerem parte da mecânica aprovada. Áudio em camadas: prancha, vento proporcional à velocidade, carving, frenagem, decolagem, pouso, moedas, checkpoints, transição slow motion, orbes, transformação e conclusão. Transições graduais, volume equilibrado, opção de silenciar e feedback háptico discreto se suportado. Respeite preferências, política de autoplay quando aplicável e evite poluição visual/sonora. Valide touch real quando disponível, teclado se já suportado, pausa e retomada.

## Critério de aceite

HUD responsivo, controles legíveis e funcionais, áudio vinculado aos estados, preferência de silêncio respeitada.

Ao concluir, informe arquivos alterados, testes, evidências antes/depois, limitações e próximos passos. Não declare validação que não executou.


---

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
