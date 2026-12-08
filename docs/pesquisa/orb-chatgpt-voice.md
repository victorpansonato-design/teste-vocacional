# Orb de voz estilo ChatGPT: pesquisa e especificação

Projeto: Teste Vocacional UniAnchieta / Grupo Anchieta. Pesquisa feita em 08/12/2026.
Código de referência baixado em `refs/orb/` (ver `refs/orb/README.md`).

**Legenda de confiabilidade** (usada em todo o documento):
- **[F]** fato com fonte pública (OpenAI, imprensa, help center). Links na seção 9.
- **[C]** lido no código de recriações open-source (valores exatos do código).
- **[I]** inferência ou recomendação nossa. A OpenAI não publica os parâmetros de animação da orb; onde não há fonte,
  damos um valor recomendado e dizemos que é recomendação.

---

## 0. Resumo executivo

1. A "orb azul" é o rosto do modo de voz do ChatGPT desde 24/09/2024 [F]. Ela substituiu os "pontos pretos" da demo
   de maio/2024, que vieram do modo de voz de 2023 (círculo cinza/branco que virava "nuvem" ao pensar e "quatro
   ovaizinhos" ao falar) [F]. Em 25/11/2025 a voz passou a rodar dentro do chat, e a orb em tela cheia virou opção
   ("Separate mode") [F]. Em 08/07/2026 entrou o GPT-Live (full-duplex), que continua mostrando uma "orb flutuante
   responsiva" [F]. Advanced e Standard Voice saem do ar em 11/12/2026 [F].
2. Visualmente, a orb é uma **esfera chapada (sem 3D, sem glow) com "céu" azul saturado em cima e nuvens brancas
   embaixo**, e as nuvens fluem devagar por dentro. Cores medidas num frame de referência: topo `#2559DD`, centro
   `#316EE3`, laterais `#4C9FF7`, nuvem `#BDDEFB` → quase branco, fundo `#000000` [C].
3. Ela é feita com um **fragment shader de ruído** (fbm/value noise com *domain warp*) recortado em círculo, e o
   áudio entra como **uniforms**: escala da esfera, velocidade do fluxo e brilho [C][I]. Dá para reproduzir com
   WebGL puro num canvas do tamanho da orb, sem three.js, rodando a 60 fps em celular intermediário.
4. O jeito de falar do ChatGPT Voice: **turnos curtos (1–3 frases)**, uma pergunta por vez, *backchannel* ("mhm",
   "entendi") enquanto o usuário fala, espera em pausas de pensamento, para na hora quando é interrompido, varia as
   frases e confirma dados críticos repetindo devagar [F]. A seção 4.2 transforma isso em regras de escrita em
   PT-BR para o nosso guia.
5. **Recomendação:** escrever um shader próprio (inspirado no FluidOrb e no tema "cloud" do orb-ui) com rampa de
   cor da marca (`#23417F → #3A5FA8 → #8EA9D8 → #EEF2F8`) sobre fundo grafite `#0B0C0F`, sem bloom nem halo,
   dirigido por uma máquina de estados em React/motion e por um seguidor de envelope de áudio (ataque ~50 ms,
   release ~250 ms). Detalhes na seção 6.

---

## 1. Evolução do design (qual é o atual)

| Período | Visual | Comportamento | Fonte |
|---|---|---|---|
| Set/2023 (Voice beta, depois "Standard Voice") | **Círculo** no centro de uma tela preta/branca | Ocioso: **círculo cinza**. Ouvindo: o círculo **fica branco**. Processando: vira uma **"imagem em movimento parecida com nuvem branca"**. Falando: o círculo **"se quebra em quatro ovaizinhos"** que se transformam com a fala (são os "4 pontos" de que o cliente lembra). | [F] Interesting Engineering, 23/11/2023 |
| Mai/2024 (demo do GPT-4o) | **Grande ponto preto** ("buraco negro") em tela monocromática | Quando o ChatGPT fala, o ponto vira uma **forma de onda estilizada**; quando o usuário fala, é a área de prompt que vira onda. A imprensa chamou de "pontos pretos animados". | [F] TechCrunch 13/05/2024 e 24/09/2024 |
| 2024–2025 (Standard Voice continuou existindo) | Ponto preto/branco | Ponto que vira formas de onda ao falar (a Futurism ainda descreve assim em mar/2025). | [F] Futurism 11/03/2025 |
| **24/09/2024** (Advanced Voice Mode) | **Esfera azul animada** | "Representado por uma esfera azul animada, em vez dos pontos pretos animados da demo de maio." Tela separada, orb no centro, botões embaixo (mic/mudo e X; câmera e "..." chegaram em 12/12/2024 com vídeo e compartilhamento de tela). | [F] TechCrunch; release notes |
| 19/11/2024 | Mesma orb na web | Advanced Voice chega ao chatgpt.com. | [F] release notes |
| 07/06/2025 | Mesma orb | Voz com "entonação e cadência mais realistas", mais expressiva (empatia, sarcasmo). | [F] release notes |
| **25/11/2025** | Voz **dentro do chat**; a orb em tela cheia vira opção | A tela separada com o "círculo azul animado" deixa de ser padrão; quem prefere liga **Configurações → Modo de voz → Modo separado**. As respostas aparecem como texto em tempo real. | [F] TechCrunch, MacRumors |
| **08/07/2026** (GPT-Live) | "Orb flutuante responsiva" + texto no chat + cards visuais | Full-duplex: ouve e fala ao mesmo tempo, faz *backchannel*, espera pausas, aceita "fica quieto e me escuta". | [F] OpenAI, Engadget 09/08/2026 |
| 11/12/2026 | Fim do Advanced e do Standard | Fica só o Live. | [F] release notes 10/11/2026 |

**O que é "o atual" para o nosso projeto:** a orb **azul com nuvens** em tela preta, com barra inferior
(campo de texto "Pergunte qualquer coisa" com "+", botão redondo de microfone/mudo e botão branco redondo com X),
que é exatamente o que o cliente descreveu. Não achamos nenhuma fonte dizendo que o GPT-Live mudou o shader da orb.
Os pedidos de "personalizar a cor da orb" no fórum da OpenAI (jul–nov/2026) indicam que ela continua fixa e azul [F].

### 1.1 Cores da orb azul atual

Amostradas (média de 9×9 px) de um frame da orb na tela de escolha de voz (`refs/orb/chatgpt-voice-profiles-fluidorb-rn/reference-orb.png`) [C]:

| Região | Hex | Observação |
|---|---|---|
| Topo (10% do raio da borda) | `#2559DD` | "céu" mais profundo, azul-cobalto saturado |
| Meio-alto | `#265ADE` / `#2A62E0` | |
| Centro | `#316EE3` | |
| Laterais | `#4C9FF7` – `#54A7F6` | azul-céu claro (a borda é mais clara: efeito de "atmosfera") |
| Nuvem inferior | `#A1D2FB` – `#BDDEFB` | nuvem translúcida |
| Picos de nuvem | ~`#F2F7FF` (inferido) | quase branco, levemente quente nos picos mais claros [C: `warmPeak (1, .97, .92)` a 20%] |
| Fundo | `#000000` | preto puro no app (no nosso caso, grafite) |

Rampa equivalente usada pela recriação mais fiel [C]: azul profundo `rgb(0, 89, 230)` ≈ `#0059E6` → ciano-azul
`rgb(26, 166, 255)` ≈ `#1AA6FF` → quase branco `rgb(242, 247, 255)` ≈ `#F2F7FF`.
A família da orb do app Codex usa a mesma lógica com tons mais violeta: `#5C57F5`, `#91A3FF`, `#FFFCF7` [C].

**Forma:** disco perfeitamente circular com borda nítida e antisserrilhada (1–1,5 px), **sem sombra, sem halo, sem
bloom** [C][F, visual]. A "tridimensionalidade" vem só do gradiente (mais escuro em cima, nuvens embaixo) e de a
borda ser um pouco mais clara.

**Tamanho na tela (inferido):** na tela de vozes a orb ocupa ~47% da largura do aparelho. No modo separado ela é um
pouco maior. Recomendação [I]: `diâmetro = min(64vw, 300px)`, centro óptico a ~42–45% da altura (um pouco acima do
meio, para compensar a barra inferior).

---

## 2. Estados da orb e movimento

A OpenAI não publica esses números. A tabela junta: (a) o que dá para observar e o que a imprensa descreve [F];
(b) valores exatos de três recriações cujo código lemos [C]: `codex-voice-orb-study` (estudo da orb do app Codex
da OpenAI), `orb-ui` tema cloud e `voice-orb` by UV; (c) nossa recomendação final [I].

### 2.1 Variáveis que o shader expõe (modelo mental)

- `scale`: raio da esfera (1,0 = tamanho base). Só o disco muda de tamanho; a textura não "estica".
- `flowSpeed`: velocidade com que o relógio do ruído anda (nuvens derivando). **Truque importante [C]:** acumule o
  tempo (`flowTime += dt * flowSpeed`) em vez de multiplicar `t * speed`, senão a textura "pula" quando a
  velocidade muda.
- `agitation`: quanto o *domain warp* deforma as nuvens (mais áudio = nuvens mais revoltas).
- `brightness` / `saturation`: brilho das nuvens e quanto de cor sobra (mudo/erro dessaturam).
- `breath`: oscilação lenta de escala em repouso.
- Áudio: `inLevel` (microfone do usuário) e `outLevel` (TTS do guia), ambos 0–1 e já suavizados (seção 6.3).

### 2.2 Tabela de estados

| Estado | O que se vê no ChatGPT [F/observado] | Recriações [C] | **Recomendação para nós [I]** |
|---|---|---|---|
| **Conectando** (abriu a tela, sessão de áudio subindo) | A orb aparece no centro e se anima suavemente enquanto conecta. As release notes de 08/2026 citam melhorias no tempo de conexão. | Codex: raio entra de 0,82→1,0 com τ = 280 ms e a fase "starting" força o peso "thinking" ≥ 0,6. orb-ui: ponto a 6,3% → cresce 300 ms (easeOutCubic) até 1,178 → assenta em 1.350 ms, com spinner. UV: `connecting` vel. 2,2, escala 0,94, respiração `sin(2,4·t)` de ±1,2%. | **Entrada:** escala 0,86→1,0 e opacidade 0→1 em **500 ms**, `ease: [0.22, 1, 0.36, 1]`. **Enquanto conecta:** respiração 0,98↔1,02 com período de **1,6 s** (`easeInOut` senoidal), `flowSpeed` 1,6×, brilho −10%. Passou de 8 s: mensagem "Tá demorando um pouco… confere sua internet?" com opção de continuar por texto. |
| **Ocioso / pronto** (conectado, ninguém falando) | Nuvens derivando devagar e de forma contínua; a orb "respira" levemente. | Codex: respiração de 1% do raio, período ≈ 5,9 s; deriva de posição de ±0,28% (x) e ±0,35% (y). Fluid RN: flutua 10 px em 3 s e escala 1→1,05 em 4 s. UV: vel. 1, escala 0,96. | `scale` 1,0 ± **0,012**, período **5–6 s**; `flowSpeed` **1,0×** (≈ 0,04–0,06 unidades de UV/s, o bastante para se perceber o movimento sem procurar); deriva de posição de ±0,3% do diâmetro. Sem flutuação vertical grande (10 px é demais numa tela de conversa). |
| **Ouvindo** (vez do usuário, microfone aberto, silêncio) | A orb continua viva e calma, pronta. | Codex: peso "listen" = 1; o nível do microfone muda a cor (branco mais quente) e o *warp*, **não o raio**. | Igual ao ocioso, com `flowSpeed` 1,1× e brilho +3%: só o bastante para parecer atenta. |
| **Usuário falando** (microfone com voz) | A orb reage à voz do usuário. A imprensa só diz "responsiva" e "pulsa"; não há números públicos. | Codex: mic com subida τ = 120 ms e descida τ = 320 ms → agitação e cor, **raio fixo**. orb-ui: a orb **encolhe** até 0,796 com a voz (velocidade 0,72→1,50). UV: o líquido é "puxado para dentro" e a bola encolhe até −6%. | **"Absorver" a voz:** `scale = 1 − 0,035·inLevel` (contrai no máximo 3,5%), `flowSpeed = 1,1 + 0,9·inLevel`, `agitation += 0,5·inLevel`, nuvens +5% de brilho. Envelope com ataque **60 ms** e release **250 ms**. Assim falar e ouvir ficam com assinaturas opostas (encolhe vs. cresce), o que deixa claro de quem é a vez. |
| **Pensando** (esperando o LLM / ferramenta) | No Advanced quase não aparecia (fala direto). No Live, quando delega a outro modelo, ele "mantém a conversa" com frases curtas como "deixa eu procurar…" [F]. | Codex: raio fica em 0,94 do máximo (maior que o repouso de 0,88), sem respiração, peso listen 0,65. ElevenLabs: volumes vagando devagar (`0,38 + 0,07·sin(0,7t)`). LiveKit: vel. 30, brilho pulsando 0,5↔2,5 (forte demais para nós). | `scale` 0,975↔1,025 com período **1,3 s** (senoidal), `flowSpeed` **1,5×**, brilho −5%. Se passar de **1,5 s** sem áudio, o guia solta um preenchimento falado ("Hmm, deixa eu ver…"). Se passar de **6 s**, avisa com texto. |
| **Guia falando** (TTS tocando) | A orb **pulsa com a fala** (TechRadar: "a floating orb that pulsed as it talked") e as nuvens se agitam. | Codex: raio **+12%** com a energia de saída (subida τ = 90 ms, descida τ = 300 ms); a fala **adianta o relógio do ruído**. orb-ui: escala até **1,2145**, velocidade 1,65→3,20. UV: cresce até +5% e manda anéis para fora; pulso entra entre 450 e 1.100 ms. | `scale = 1 + 0,09·outLevel` (máximo +9%), `flowSpeed = 1,3 + 1,6·outLevel` (acumulado), `agitation += 0,6·outLevel`, nuvens +8% de brilho no pico. Envelope com ataque **40 ms** e release **220 ms** (sílaba bate na hora, cauda sai suave). Ao começar a falar, segure 150 ms antes de acelerar o fluxo para não dar tranco. |
| **Mudo** (usuário desligou o mic) | Botão do microfone muda de ícone e de estado. Não achamos o visual exato da orb mutada documentado. | Nenhuma recriação tem estado "mudo"; o "dormant" do UV dessatura e para. | Transição de **300 ms**: saturação −35%, brilho −20%, `flowSpeed` 0,4×, **ignora `inLevel`**. Continua reagindo ao `outLevel` se o guia falar. Legenda pequena abaixo da orb: "Microfone desligado". |
| **Interrompido** (usuário fala por cima do guia) | O Live ouve e fala ao mesmo tempo; dá para interromper com uma pergunta ou pedir para ir mais devagar [F]. | Codex: histerese de fala (entra em 0,08, sai em 0,04, atraso de saída 300 ms). | Cortar o áudio da TTS em **< 150 ms** e esvaziar o buffer. Forçar o release de `outLevel` para **120 ms** e passar para "usuário falando" em **200 ms**. Opcional: um "recuo" de escala de −2% em 120 ms. **Nada de flash, nada de cor de erro.** |
| **Encerrado** (X ou fim do fluxo) | Toque no X / "encerrar" volta para o chat [F]. | orb-ui: escala→0,92 + fade em 250 ms. Codex: fase "stopping" com peso listen 0,35. | Toca o som de desconexão e, ao mesmo tempo, escala 1→0,90 e opacidade 1→0 em **320 ms** (`ease: [0.4, 0, 1, 1]`). Só então troca de rota. Libera o microfone (`track.stop()`) **antes** da animação, para o indicador de mic do sistema apagar logo. |
| **Erro / offline** | (não documentado) | | Dessaturação total (cinza-azulado), fluxo parado, escala 0,96, texto + botão "Tentar de novo" / "Continuar por texto". |

### 2.3 Regras gerais de movimento [I, apoiado em C]

- **Toda mudança de estado é interpolação, nunca corte.** Use alvos por estado + suavização exponencial
  `v += (alvo − v) · (1 − e^(−dt/τ))`, com τ ≈ 250–300 ms para os parâmetros de estado. É o que fazem o Codex
  (τ = 280 ms), o orb-ui (250 ms) e o UV (taxa 4/s ≈ τ 250 ms).
- **Áudio controla poucas coisas e com pouca amplitude.** A escala nunca passa de ±10%. O que "vende" a reação é a
  agitação e a velocidade das nuvens.
- **Velocidade do fluxo sempre acumulada** (`flowTime += dt·speed`).
- **Fala tem prioridade sobre escuta:** se `outLevel > 0,05`, ignore o `inLevel` (eco residual). O microfone usa
  `echoCancellation: true`.
- **Nenhum glow:** sem `box-shadow` colorido, sem bloom, sem halo, sem anéis luminosos. Borda nítida.

---

## 3. Barra inferior e controles

### 3.1 O que o ChatGPT faz [F]
- **Mudo/desmudo:** "toque no controle do microfone para mutar ou desmutar".
- **Encerrar:** "toque no controle de saída para encerrar a conversa de voz" (o X).
- **Legendas:** no Advanced (iOS/Android) há o botão **"cc"**, que mostra legendas das respostas. No Live, as respostas
  aparecem como texto no chat enquanto são faladas.
- **Texto durante a voz:** "digite uma mensagem em vez de falar". O **"+"** anexa imagem. Ele responde por voz sem
  sair da conversa.
- **Câmera e "•••"** (compartilhar tela): só no Advanced; o Live não tem vídeo.
- **Segundo plano:** a conversa continua com outro app aberto ou a tela bloqueada (Live Activities / Dynamic Island
  desde 31/08/2026).
- **Interrupção:** no Advanced antigo era preciso tocar na tela ("Tap to interrupt"). No Live basta falar.
- **Sons e hápticos:** **não documentados** pela OpenAI. Não afirmamos nada sobre os sons exatos do app.

### 3.2 Layout recomendado (fiel ao print do cliente) [I]

```
┌──────────────────────────────────────────┐  fundo #0B0C0F (grafite quase preto)
│  (topo: título discreto / indicador)     │
│                                          │
│                ●  ORB  ●                 │  diâmetro min(64vw, 300px), centro a ~43% da altura
│                                          │
│        legenda da fala do guia (opcional)│  15–16px, #C9CED6, até 2 linhas, fade 150ms
│                                          │
│ ┌──────────────────────────┐ ┌──┐ ┌──┐   │  barra: padding 16px lateral, gap 8px
│ │ +  Pergunte qualquer coisa│ │🎙│ │✕ │   │  altura 52px; pill radius 9999px
│ └──────────────────────────┘ └──┘ └──┘   │
│   ⌂ início   …   (nav inferior pequena)  │  + env(safe-area-inset-bottom)
└──────────────────────────────────────────┘
```

| Elemento | Especificação [I] |
|---|---|
| Campo "Pergunte qualquer coisa" | Altura 52 px, `rounded-full`, fundo `#1A1C20`, borda 1 px `#2A2D33`, placeholder `#8B9099`, texto `#F2F4F7` 16 px (16 px evita zoom no iOS). "+" à esquerda (ícone 22 px, área de toque 44 px). Ao focar: o teclado sobe, a orb encolhe para ~60% e sobe (300 ms), o microfone **continua aberto** (como no ChatGPT) e o envio manda texto para a mesma sessão. No nosso fluxo, o "+" pode virar "digitar dado" em vez de anexo. |
| Botão microfone | Círculo de 52 px, fundo `#1A1C20`, ícone `#F2F4F7`. **Mutado:** fundo `#F2F4F7`, ícone "mic cortado" `#0B0C0F` (inversão sóbria em vez de vermelho, alinhada à paleta), `aria-pressed="true"`, `aria-label="Ativar microfone"`. Aplicar `track.enabled = false` (mantém a permissão e o desmudo é instantâneo). |
| Botão X | Círculo de 52 px, **fundo branco** `#FFFFFF`, ícone X `#0B0C0F` 20 px, `aria-label="Encerrar conversa"`. Toque único encerra; se faltarem dados obrigatórios, perguntar antes ("Quer mesmo sair? Seu progresso fica salvo"). |
| Legendas | Toggle "CC" opcional no topo à direita. **Recomendação: ligado por padrão**, porque boa parte do público vai usar o app em lugar público ou com o som baixo. Mostrar a frase atual do guia e esmaecer as anteriores. |
| Estado textual acessível | `<p aria-live="polite" class="sr-only">` anunciando só as transições: "Conectando", "Ouvindo", "Falando", "Microfone desligado". Nunca token a token. |
| Feedback ao tocar | `active:scale-[0.94]` em 120 ms; sem ripple colorido. |

### 3.3 Hápticos e sons [I]
- **Háptico na web:** `navigator.vibrate()` funciona no Android/Chrome e **não existe no iOS Safari**. Use pulsos de
  8–12 ms ao mutar/desmutar e ao encerrar, sempre como progressive enhancement.
- **Sons (recomendação, não é cópia do ChatGPT):**
  - Conectado: dois tons ascendentes suaves (ex.: senoides de 660 → 880 Hz, 2 × 90 ms, ataque 8 ms, decaimento
    exponencial de 200 ms, pico em −20 dBFS).
  - Encerrado: o inverso (880 → 587 Hz).
  - Mudo: um "tick" curto de 40 ms, ou nada.
  - Gerar com Web Audio (OscillatorNode + GainNode) ou AudioBuffer pré-carregado, tocado **depois de um gesto do
    usuário** (política de autoplay). Os chimes **não** passam pelo analisador da orb e saem por um GainNode separado.

---

## 4. Como o ChatGPT Voice se comunica

### 4.1 Comportamentos documentados [F]
- **Full-duplex:** ouve e fala ao mesmo tempo e decide "muitas vezes por segundo" se fala, continua ouvindo, pausa,
  interrompe ou chama uma ferramenta.
- **Pausas:** se você para para pensar, "ele agora espera em vez de pular e interromper". Os modelos antigos tratavam
  silêncio como fim de turno, o que causava interrupções fora de hora.
- **Backchannel:** "reconhece você com frases como 'mhm', 'yeah' e 'got it', para você saber que ele está acompanhando".
  Essas falas curtas não viram mensagem própria na transcrição.
- **Interrupção:** dá para interromper com uma pergunta ou pedir para ir mais devagar; se você pedir silêncio para
  ouvir, ele obedece.
- **Latência:** a meta é responsividade abaixo de 1 segundo. Quando delega a um modelo maior, "mantém a conversa
  andando" e usa "uma variedade maior de frases curtas para avisar que está pesquisando" (GPT-Live-1.1, 15/10/2026).
- **Estilo adaptável:** desde 07/08/2025 a voz ajusta comprimento, velocidade e tom ao que o usuário pede.
- **Guia oficial de prompt para voz (Realtime Prompting Guide):** tom "caloroso, conciso, confiante, nunca bajulador";
  **"2–3 frases por turno"**; regra de **variedade** ("não repita a mesma frase", porque o modelo tende a repetir
  "Got it"); **fixar o idioma**; com áudio pouco claro, **pedir para repetir** em vez de adivinhar; **ler números
  dígito a dígito** e confirmar ("Você disse 0-2-1-5…, certo?"); repetir de volta nomes e telefones e reconfirmar
  depois de correções; **preâmbulo curto antes de ferramentas** ("Tô verificando isso agora."); fluxo organizado em
  **estados com objetivo, frases de exemplo e critério de saída**; sem efeitos sonoros nem onomatopeias.

### 4.2 Tradução para o nosso guia (PT-BR, Gen Z, sem ser cringe)

**Princípios**
1. **O guia sempre conduz.** Todo turno do guia termina com **uma** pergunta clara ou com um próximo passo
   explícito. Nunca termina "no ar".
2. **Curto.** 1–2 frases por turno, de preferência ≤ 25 palavras. Uma pergunta por turno. Nada de listas faladas.
3. **Reação + pergunta.** Estrutura padrão: *reconhecimento curto (2–5 palavras)* + *próxima pergunta*.
   "Boa, Lari. E você tá em que ano da escola?"
4. **Variedade obrigatória.** Banco de reconhecimentos que gira e nunca repete o mesmo em turnos seguidos:
   "Fechou." / "Boa." / "Show." / "Entendi." / "Massa." / "Anotado." / "Saquei." / "Perfeito." Usar o nome da
   pessoa no máximo a cada 3–4 turnos.
5. **Português falado, não escrito:** "pra", "tá", "a gente", "né" (com moderação). Sem "Olá! Tudo bem com você?",
   sem "Excelente pergunta!", sem "Como uma IA…".
6. **Gen Z sem forçar:** nada de gíria datada ou de esforço ("mano", "tankar", "de boa na lagoa", "top demais",
   "arrasou!!"), nada de emoji falado, nada de exclamação em toda frase. O registro é de um veterano gente boa da
   faculdade: leve, direto, respeitoso.
7. **Ritmo:** frases curtas com ponto final (a TTS faz pausas melhores), números por extenso nas falas, um pouco
   mais lento ao confirmar dados.
8. **Transparência de dados (LGPD):** antes do telefone e do e-mail, dizer em uma frase para que servem.
   "Pra te mandar o resultado completo, qual seu WhatsApp?" Se a pessoa não quiser informar, aceitar e seguir.
   Para menores de idade, validar o fluxo de consentimento com o jurídico (LGPD, art. 14).
9. **Escuta:** enquanto o usuário fala, só *backchannel* curto ("aham", "uhum", "sei") e só em falas longas.
   Nunca completar a frase da pessoa.

**Abertura** (≤ 2 frases + primeira pergunta; o guia se apresenta, diz quanto tempo leva e já pergunta):
> "Oi! Eu sou a Ana, do Teste Vocacional da UniAnchieta. Em uns cinco minutinhos a gente descobre áreas que têm a
> ver com você. Pra começar: como você quer que eu te chame?"

Variações ficam num array e são sorteadas. Nunca abrir com "Olá, seja bem-vindo(a) ao…".

**Coleta de dados (ordem, frases de exemplo e confirmação)**

| Dado | Pergunta (exemplos, variar) | Confirmação | Observações |
|---|---|---|---|
| Nome | "Como você quer que eu te chame?" | Não soletrar de volta; só usar o nome no próximo turno. Se o nome for incomum, mostrar como chip na tela ("Lari ✓"). | Pedir o nome completo só no fim, junto do cadastro, e de preferência digitado. |
| Escolaridade | "Você tá em que ano da escola? Ou já terminou?" | "2º ano do ensino médio, beleza." | Aceitar "terceirão", "já me formei", "faço cursinho", "EJA" e mapear para enum. |
| Cidade | "E você mora em qual cidade?" | Se for ambígua: "Santo André, aqui em SP?" | Normalizar com lista IBGE e mostrar o chip. |
| Nascimento | "Qual sua data de nascimento?" | "Doze de março de 2008, certo?" (sempre com o ano completo) | Aceitar "12/03/08" e "doze do três". Checar idade plausível (13–70). |
| Telefone | "Pra te mandar o resultado, qual seu WhatsApp com DDD?" | DDD + blocos, dígito a dígito: "Onze… nove oito sete seis cinco… quatro três dois um. Tá certo?" | Entender "meia" = 6. **Mostrar o número formatado na tela** e oferecer "se preferir, digita aqui embaixo". |
| E-mail | "E qual e-mail você mais usa?" | Ler devagar: "lari ponto souza, arroba, gmail ponto com. Confere?" | Voz erra e-mail com frequência: **sugerir digitar** logo de cara ("pode falar ou digitar, como for mais fácil"). Validar o formato e corrigir domínios comuns (gmal → gmail). |

**Situações difíceis**
- **Áudio confuso ou ruído:** "Não peguei direito, pode repetir?" (variar: "Cortou aqui, fala de novo?").
  Nunca adivinhar dados.
- **Silêncio:** depois de ~7 s, um empurrão leve que reformula a pergunta ("Pode ser só a cidade mesmo."). Depois
  do segundo silêncio, oferecer o texto ("Se preferir, pode digitar aqui embaixo."). Não insistir uma terceira vez.
- **Fuga do assunto:** reconhecer em meia frase e voltar. "Haha, justo. Mas me conta: em que ano você tá?"
- **Pergunta sobre a faculdade:** resposta de até 2 frases e retomada do fluxo. Se não souber: "Isso eu não sei te
  dizer certinho, mas no fim te passo o contato de quem sabe."
- **Correção:** "Ah, foi mal. Então é 98765, né?" Reconfirmar só o trecho corrigido.
- **Interrupção:** parar na hora, não repetir a frase cortada, responder ao que a pessoa disse e só então retomar
  ("Pode falar." / "Fala aí.").
- **Espera (processamento > 1,5 s):** "Hmm, deixa eu ver…" ou "Peraí um segundo…" (variar; nunca mais de uma vez por espera).

**Encerramento da etapa de voz** (resumo + próximo passo + despedida curta, depois fechar sozinho):
> "Fechou, Lari, peguei tudo. Agora vêm umas perguntas rápidas sobre o que você curte. Bora?"

Ao final do teste: "Pronto! Teu resultado vai chegar no WhatsApp em instantes. Valeu demais pelo papo."

**Esqueleto de prompt** (estrutura do guia oficial da OpenAI): `# Papel e objetivo` / `# Personalidade e tom`
(caloroso, direto, nunca bajulador; 1–2 frases por turno; **SÓ português do Brasil**) / `# Variedade` /
`# Pronúncias` (UniAnchieta = "uni-an-ki-É-ta"; Jundiaí) / `# Regras` (números dígito a dígito, confirmar
telefone, e-mail e data, uma pergunta por turno, nunca inventar dados) / `# Fluxo` (estados 1_abertura,
2_nome, 3_escolaridade, 4_cidade, 5_nascimento, 6_telefone, 7_email, 8_transicao, cada um com objetivo,
frases de exemplo e "sai quando…") / `# Segurança` (temas sensíveis, menores).

**Parâmetros de turno (se usar a OpenAI Realtime API)** [F docs + I]: `turn_detection: { type: "semantic_vad",
eagerness: "low" }` na coleta de dados (dá tempo para lembrar o CEP ou o telefone), ou `server_vad` com
`silence_duration_ms` 700–900 (o exemplo da doc usa 500, que é agressivo para quem dita números) e
`prefix_padding_ms` 300. `interrupt_response: true`. No cliente, ao detectar a fala do usuário: parar o player e
fazer o *truncate* do item do assistente no ponto em que o áudio parou, para a transcrição bater com o que foi ouvido.

---

## 5. Receita técnica para a web

### 5.1 Renderização (escolha)

| Opção | Prós | Contras | Veredito |
|---|---|---|---|
| **WebGL1 puro (ou OGL) num canvas do tamanho da orb** | Zero ou poucos KB de JS, controle total, roda em tudo | Precisa escrever ~150 linhas de boilerplate (o orb-ui tem pronto, MIT) | **Recomendado** |
| three.js + @react-three/fiber | Ecossistema, já previsto no stack | Dezenas a centenas de KB gzip só para um quad; outro reconciliador React | Só se o app já usar R3F em outra parte |
| Canvas 2D / CSS (gradientes + blur) | Leve, fácil | Não fica "líquido"; filtros de blur grandes pesam no celular | **Fallback** (sem WebGL / reduced motion) |
| Vídeo/Lottie pré-renderizado | Barato | Não reage ao áudio de verdade | Não |

**Arquitetura sugerida (React + TS + motion)**
- `<VoiceOrb state={...} inLevelRef outLevelRef />`: o canvas fica dentro de um `motion.div` que cuida só da
  **entrada e saída** (opacidade e escala de montagem). Todo o resto (escala por áudio, respiração, fluxo) vai em
  **uniforms dentro de um único loop `requestAnimationFrame`**, lendo refs. **Nunca usar state do React por frame.**
- Estado da conversa em `useReducer` ou XState: `connecting | idle | listening | userSpeaking | thinking |
  assistantSpeaking | muted | ended | error`. A orb recebe só o estado e os níveis.
- Canvas quadrado do tamanho da orb (não a tela inteira): 300 px × DPR 2 = 600² = 360 mil pixels.

### 5.2 Shader (estrutura, escrita nossa a partir de técnicas padrão)

```glsl
precision highp float;
uniform vec2  uRes;      // px do canvas
uniform float uFlow;     // tempo acumulado (dt * flowSpeed)
uniform float uScale;    // 0.85..1.10
uniform float uAgit;     // 0..1 agitação
uniform float uBright;   // -0.2..+0.1
uniform float uSat;      // 0..1
uniform vec3  uC0, uC1, uC2, uC3;  // fundo-céu → nuvem
varying vec2 vUv;

float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; mat2 r=mat2(.8,.6,-.6,.8);
  for(int i=0;i<4;i++){ v+=a*vn(p); p=r*p*2.03+17.1; a*=.5; } return v; }

void main(){
  vec2 p = (vUv-.5)*2./uScale;                 // -1..1 dentro da bola
  float r = length(p);
  float aa = 1.5*2./(uRes.x*uScale);           // borda ~1.5px
  float mask = 1. - smoothstep(1.-aa, 1., r);
  if (mask <= 0.) discard;
  vec2 q = p / (1. + .35*sqrt(max(1.-r*r,0.)));  // leve "lente" de esfera
  float t = uFlow;
  vec2 w = vec2(fbm(q*.9+vec2(t*.30, t*.10)), fbm(q*.9+vec2(-t*.15,t*.25)+5.3)) - .5;
  vec2 wq = q + w*(.9 + .6*uAgit);
  float n = .55*fbm(wq*.6+vec2(t*.08,-t*.05)) + .45*fbm(wq*.45+vec2(-t*.10,t*.07)+11.4);
  n += (-p.y)*.18;                              // mais nuvem embaixo, mais céu em cima
  float v = smoothstep(.30,.80,n);
  vec3 c = mix(uC0, uC1, smoothstep(.0,.35,v));
  c = mix(c, uC2, smoothstep(.30,.65,v));
  c = mix(c, uC3, smoothstep(.60,.95,v));
  c += uBright;
  c = mix(vec3(dot(c,vec3(.299,.587,.114))), c, uSat);
  c += (h(gl_FragCoord.xy)-.5)/255.;            // dithering contra banding
  gl_FragColor = vec4(c*mask, mask);            // premultiplied alpha
}
```

Custo: 4 chamadas de fbm de 4 oitavas (16 avaliações de value noise) por pixel, confortável para 360 mil pixels
numa GPU Mali-G57/Adreno 610.
Para ficar mais perto do ChatGPT, acrescentar a camada esparsa e rápida de "fiapos" (fbm a 3× a velocidade, só os
picos `smoothstep(.65,.8)` × 0,12) como no FluidOrb. **Mantenha o `uFlow` pequeno:** envolva com `mod(flow, 1000.)`
e um *crossfade*, ou reinicie em sessões longas. Em GPUs `mediump`, tempos grandes viram serrilhado.

### 5.3 Paleta (marca, sóbria, sem neon) [I]

| Papel | Hex | Comentário |
|---|---|---|
| Fundo da tela | `#0B0C0F` | grafite quase preto (o ChatGPT usa `#000`). Alternativa: `#111317` |
| `uC0`: céu profundo (topo) | `#23417F` | azul da marca escurecido |
| `uC1`: céu | `#3A5FA8` | **azul da marca** |
| `uC2`: céu claro / borda | `#8EA9D8` | dessaturado, sem ciano |
| `uC3`: nuvem | `#EEF2F8` | branco frio (não `#FFF`) |
| Superfícies (pill, botões) | `#1A1C20`, borda `#2A2D33` | |
| Texto primário / secundário | `#F2F4F7` / `#8B9099` | |

A saturação fica bem abaixo da do ChatGPT (S ≈ 49% contra ≈ 83%), o que lê como "sólido e institucional" sem
perder a sensação de céu. Contraste da orb contra o fundo garantido pela nuvem clara. **Não usar** borda luminosa,
sombra azul nem gradiente radial em volta.

### 5.4 Áudio → orb

**Fontes**
- **Microfone:** `getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })`
  → `createMediaStreamSource` → `AnalyserNode` (sem conectar no destino).
- **TTS:** se o áudio chega por **WebRTC** (Realtime), crie um `MediaStreamSource` do stream remoto. Bug conhecido
  do Chrome: o stream remoto só flui para o Web Audio se também estiver ligado a um `<audio>` (pode ser
  `muted`/volume 0, tocando o som pelo próprio grafo). Se chega por **WebSocket/PCM** ou por arquivo, ligue o
  `AudioBufferSourceNode`/`<audio>` → analisador → destino.
- Um único `AudioContext`, criado ou retomado no **toque** que inicia a conversa (iOS exige).

**Medição** (a cada frame, dentro do mesmo rAF):
```ts
analyser.fftSize = 512;                // ~10,7 ms a 48 kHz: baixa latência
analyser.smoothingTimeConstant = 0;    // a suavização é nossa
analyser.getFloatTimeDomainData(buf);
let s = 0; for (const x of buf) s += x * x;
const rms = Math.sqrt(s / buf.length);
const db = 20 * Math.log10(rms + 1e-9);            // ~ -90..0 dBFS
let x = (db - (-58)) / ((-18) - (-58));            // janela útil de voz
x = Math.min(1, Math.max(0, x));
x = x < 0.06 ? 0 : x;                              // noise gate
x = Math.pow(x, 0.8);                              // curva perceptual
```
Variante melhor: **autocalibração** (piso cai na hora e sobe 0,15/s; pico sobe na hora e cai 0,05/s) e normalizar
entre os dois. É o que faz o `refs/orb/imuvrays-voice-orb/audio.ts` (MIT) e o que resolve a diferença de volume
entre celulares.

**Envelope (attack/release), independente do frame rate:**
```ts
const follow = (cur: number, target: number, dt: number, atk = 0.05, rel = 0.25) =>
  cur + (target - cur) * (1 - Math.exp(-dt / (target > cur ? atk : rel)));
```
Valores de referência: mic τ 120/320 ms e saída τ 90/300 ms (Codex); 210/380 ms (orb-ui balanced); taxas 28/8 s⁻¹
≈ τ 36/125 ms (UV). **Recomendado:** saída (TTS) 40/220 ms, mic 60/250 ms, estados 280 ms.

**Detecção de "quem está falando"** (quando não vier pronta do servidor): histerese, entra com nível > 0,08 e sai
com nível < 0,04 depois de 300 ms abaixo [C].

### 5.5 Desempenho no celular [I + C]
- `devicePixelRatio` limitado a **1,75** (o Codex usa 1,5, o orb-ui e o UV usam 2). **Qualidade adaptativa:** meça
  a média de `dt` em 60 frames. Acima de 20 ms, caia para DPR 1,25 e 3 oitavas. Acima de 28 ms, desligue a camada
  de fiapos.
- Contexto: `{ alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true,
  powerPreference: "default" }`. AA analítico no shader.
- Um contexto WebGL só, um programa só, um quad só. `gl.scissor` no bounding box da orb, se o canvas for maior.
- **Pausar** o rAF em `visibilitychange` (aba oculta), com `IntersectionObserver` e no estado `ended`. Tratar
  `webglcontextlost` / `restored`.
- Uniforms enviados uma vez por frame. Nada de alocação dentro do loop (reaproveitar o `Float32Array` do analisador).
- Metas: 60 fps num Galaxy A15 / Moto G54 / iPhone 11, < 4 ms de GPU por frame, sem esquentar em 5 minutos.

### 5.6 Reduced motion e fallbacks
- `prefers-reduced-motion: reduce` (e uma opção no app): **um frame estático** do shader (ou o fluxo a 5% da
  velocidade), **sem** pulsar com o áudio. O estado vira uma mudança de brilho/opacidade de 200 ms + texto
  ("Ouvindo…", "Falando…"). O `use-agent-motion.ts` do LiveKit (Apache-2.0) mostra o padrão full/calm/still.
- Sem WebGL: `div` redonda com `radial-gradient` em camadas nas cores da paleta (topo `#23417F` → base `#EEF2F8`),
  escala por `transform` com o mesmo envelope de áudio. Sem `filter: blur` grande.
- Sempre ter o estado em texto e os controles acessíveis. **A orb nunca é o único indicador nem o único controle.**

---

## 6. Recomendação final de implementação

1. **Base de código:** adaptar o `CloudTheme.tsx` do **orb-ui** (MIT): renderer WebGL1 de um passe, máquina de
   estados, entrada com overshoot e reduced motion. Trocar o fragment shader pelo da seção 5.2, que segue a
   arquitetura do FluidOrb (camadas de fbm com advecção, viés vertical, rampa de 4 cores) e foi escrito do zero.
2. **Áudio:** copiar e adaptar o `audio.ts` do **voice-orb by UV** (MIT, manter o cabeçalho) para os níveis de
   mic e TTS com autocalibração. Envelope com os tempos da seção 5.4.
3. **Movimento:** valores da tabela 2.2. Fala cresce até +9%, a voz do usuário contrai até −3,5%, pensar respira
   ±2,5% em 1,3 s e repouso respira ±1,2% em 5–6 s. Fluxo sempre acumulado.
4. **Não usar** o shader do `codex-voice-orb-study` (risco de proveniência) nem o do FluidOrb RN (sem licença).
   Eles servem para calibrar o olho e os números.
5. **Não usar** three.js/R3F só para a orb. Se a equipe insistir em R3F, um `<mesh>` com `planeGeometry` e
   `shaderMaterial`, `dpr={[1, 1.75]}` e `frameloop="always"` só enquanto a tela de voz estiver montada.
6. **Testes manuais obrigatórios:** Android intermediário (Chrome) e iPhone (Safari) com fone Bluetooth, falando em
   ambiente barulhento, interrompendo o guia, mutando no meio da fala e bloqueando a tela.

---

## 7. Checklist de aceitação (para o QA)

- [ ] A orb entra em ~500 ms, sem "pulo", e respira devagar quando ociosa.
- [ ] Ao falar, a orb contrai levemente e as nuvens aceleram. Ao parar, volta em ~250 ms.
- [ ] Quando o guia fala, a orb cresce no ritmo das sílabas (não do volume médio), sem tremer.
- [ ] Interromper o guia corta o áudio em < 150 ms e a orb muda de estado em ~200 ms.
- [ ] Mudo: botão invertido + orb dessaturada + legenda. Desmudar é instantâneo.
- [ ] X: som de saída + fade de 320 ms. O indicador de microfone do sistema apaga.
- [ ] Reduced motion: nada pulsa; os estados continuam claros em texto.
- [ ] 60 fps estáveis por 5 min no aparelho intermediário de referência; o app não esquenta.
- [ ] Nenhum glow, halo ou neon em nenhum estado.
- [ ] O guia nunca faz duas perguntas no mesmo turno e nunca repete o mesmo reconhecimento seguido.

---

## 8. Lacunas (o que não foi possível confirmar)

- Parâmetros exatos de animação da orb do ChatGPT (escala, tempos, easing): **não são públicos**. Os valores
  deste documento vêm das recriações ou são recomendação nossa.
- Se o GPT-Live mudou algo no shader ou nas cores da orb em 2026: nenhuma fonte encontrada.
- Sons de conexão e desconexão e hápticos do app ChatGPT: **não documentados**. A seção 3.3 é proposta nossa.
- O visual exato do botão de mudo no app atual: não documentado.
- Origem do `reference-orb.png` (app real ou recriação): o arquivo vem do repositório da recriação e mostra o
  layout do app oficial. As cores batem com a orb real observada, mas trate-as como aproximação.

---

## 9. Fontes

**OpenAI (oficial)**
- Introducing GPT-Live, 08/07/2026: https://openai.com/index/introducing-gpt-live
- Continuous voice interaction with GPT-Live (engenharia): https://openai.com/blog/continuous-voice-interaction-with-gpt-live
- ChatGPT Voice Mode FAQ: https://help.openai.com/en/articles/8400625-voice-mode-faq e https://help.openai.com/en/articles/20001274-chatgpt-voice-mode-faq
- ChatGPT Release Notes (entradas de voz 2023–2026): https://help.openai.com/en/articles/6825453-chatgpt-release-notes
- Realtime Prompting Guide (cookbook): https://developers.openai.com/cookbook/examples/realtime_prompting_guide
- Voice Agent Metaprompt: https://github.com/openai/openai-realtime-agents/blob/main/src/app/agentConfigs/voiceAgentMetaprompt.txt
- Realtime VAD: https://developers.openai.com/api/docs/guides/realtime-vad

**Imprensa**
- TechCrunch, "ChatGPT's new face is a black hole" (13/05/2024): https://techcrunch.com/2024/05/13/chatgpts-new-face-is-a-black-hole
- TechCrunch, AVM com novo visual (24/09/2024): https://techcrunch.com/2024/09/24/openai-rolls-out-advanced-voice-mode-with-more-voices-and-a-new-look
- TechCrunch, voz deixa de ser interface separada (25/11/2025): https://techcrunch.com/2025/11/25/chatgpts-voice-mode-is-no-longer-a-separate-interface/
- MacRumors, modo separado (26/11/2025): https://www.macrumors.com/2025/11/26/chatgpt-voice-mode-update-seamless-chat/
- Interesting Engineering, voz de 2023 (círculo cinza/branco, nuvem, quatro ovais): https://interestingengineering.com/culture/chatgpt-voice-feature-ios-android
- Futurism, ponto preto do Standard Voice (11/03/2025): https://futurism.com/openai-posts-orb
- Engadget, como usar o novo modo de voz (09/08/2026): https://engadget.com/2230975/how-to-use-chatgpt-voice-mode
- MacRumors, GPT-Live (08/07/2026): https://www.macrumors.com/2026/07/08/openai-gpt-live-voice/
- TechRadar, voz integrada ao chat: https://www.techradar.com/ai-platforms-assistants/chatgpt/chatgpts-new-voice-integration-feels-like-the-missing-piece-in-ai-chat-ive-tried-it-and-its-almost-perfect
- Fórum OpenAI, pedidos de personalização da orb (2026): https://community.openai.com/t/voice-mode-visual-improvements/1386614

**Design e implementação**
- Recriação da orb da tela de vozes (Skia): https://adithyavis.github.io/awesome-mobile-app-animations/docs/animations/chatgpt-voice-profiles
- 21st.dev, comparativo de voice orbs em React: https://21st.dev/blog/react-voice-orb-components
- dev.to, "GPT-Live needs an interruption UI": https://dev.to/babycat/gpt-live-needs-an-interruption-ui-not-just-a-microphone-button-41b6
- LiveKit Aura: https://docs.livekit.io/reference/components/agents-ui/component/agent-audio-visualizer-aura/
- ElevenLabs UI Orb: https://ui.elevenlabs.io/docs/components/orb
- Repositórios baixados: ver `refs/orb/README.md`.
