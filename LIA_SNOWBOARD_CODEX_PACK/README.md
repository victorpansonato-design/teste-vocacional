# LIA / SNOWBOARD — pacote de reconstrução para Codex

Objetivo: transformar o protótipo vertical mobile de snowboard do teste vocacional em uma experiência cartoon 3D premium, preservando as regras vocacionais e a identidade aprovada da Lia.

## Como começar
1. Extraia esta pasta na raiz do repositório do jogo (ou em `docs/lia-snowboard/`). Não substitua arquivos do projeto por estes documentos.
2. Envie ao Codex o conteúdo de `COMECE_AQUI.md` ou peça que leia esse arquivo.
3. Faça a auditoria (`prompts/00_diretor_geral.md`) e siga `documentacao/02_plano_de_execucao.md`. Execute em fases, não em uma única implementação gigante.
4. Antes de cada fase, peça que leia o prompt correspondente e abra as imagens indicadas nele. Não use as imagens como plano de fundo da pista.
5. Aprove uma vertical slice de cerca de 20 segundos antes de expandir o mapa.

## Estrutura
- `prompts/`: 13 instruções de implementação, 00 a 12, com referências e critérios de aceite.
- `referencias/01_direcao_de_arte/`: fontes visuais prioritárias, incluindo as duas imagens aprovadas pelo usuário.
- `referencias/02_lia/`: concept, turnaround, poses e detalhes da versão final.
- `referencias/03_gameplay_variacoes/`: exemplos de regiões e câmera; algumas imagens têm cabelo rosa e NÃO substituem a identidade da Lia.
- `referencias/04_pranchas_completas/`: sete pranchas de referência produzidas anteriormente.
- `referencias/05_recortes_por_area/`: seis recortes das pranchas para uso por especialidade.
- `referencias/06_referencias_secundarias/`: alternativas antigas, úteis para pose e equipamentos; não são fonte de verdade para design.
- `diagnostico/`: vídeo original, folha de contato e frames extraídos do vídeo.
- `documentacao/`: diagnóstico, direção visual, plano, critérios, manifesto de assets e decisões.
- `skills/lia-snowboard/SKILL.md`: instruções reutilizáveis; adapte ao mecanismo de skills disponível no projeto, ou leia diretamente.

## Regra de precedência visual
As duas referências aprovadas (`lia_referencia_aprovada.webp` e `gameplay_e_personagem_aprovados.webp`) têm precedência. As fichas finais de Lia detalham essa identidade; screenshots de gameplay definem composição e escala; pranchas gerais dão ideias de construção. Em conflitos, priorize a Lia aprovada (cabelo castanho, roupa amarela/creme/roxo, óculos laranja/roxo, botas creme). Não misture versões automaticamente.

## Limites
Este pacote contém referências 2D e instruções, não modelos 3D, rig, animações, mapas, texturas seamless ou código do jogo. As imagens de jogos externos citados na conversa não foram baixadas; os conceitos próprios são a base. Não inclui skate/surf, pois a reconstrução atual é exclusiva do snowboard. O código-fonte não foi inspecionado; as decisões técnicas e metas são propostas a validar, não resultados medidos.
