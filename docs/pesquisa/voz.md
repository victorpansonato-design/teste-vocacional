# Pesquisa: stack de voz do Teste Vocacional (pt-BR)

> Data da pesquisa: 08/12/2026. Preços e status de projetos mudam rápido. Tudo o que está marcado **(confirmar)** não foi verificado numa fonte primária ou tem fontes conflitantes.
> Escopo: abertura guiada por voz (guia feminina ou masculina, escolhida pelo usuário), roteiro finito (cerca de 150 a 300 falas por voz), coleta de nome, escolaridade, cidade, data de nascimento, telefone e e-mail, com modo texto sempre disponível. Meta de qualidade: natural e calorosa, no nível do ChatGPT Advanced Voice.

---

## 0. Resumo executivo

| Decisão | Recomendação |
|---|---|
| **Arquitetura de TTS** | **Pré-renderizar todas as falas no build** (arquivos estáticos em CDN). Nada de TTS em tempo real no caminho principal. |
| **Motor de TTS** | **HeyGen API, modelo `heygen-voice-1`** (`POST /v3/models/audio/tts`), porque o cliente já tem conta. Áudio sem vídeo, cobrado por caractere: US$ 15 por 1M caracteres (300 créditos por 1M) segundo a central de ajuda; a página do modelo diz US$ 30 por 1M. O roteiro inteiro custa **menos de US$ 10**. Benchmark pago alternativo: ElevenLabs Multilingual v2/v3. |
| **Melhor open-source com licença comercial** | **Chatterbox Multilingual, fine-tune oficial pt-BR** (MIT, clonagem, marca d'água inaudível; projeto "aposentado" em ago/2026) e **Qwen3-TTS 1.7B** (Apache 2.0, pt, clonagem de 3 s e *voice design*). As duas pedem GPU NVIDIA na prática. |
| **Esta máquina** | Intel Core Ultra 5 125U, GPU integrada Intel, 16 GB de RAM, **sem NVIDIA/CUDA**. Roda Kokoro, Piper e Supertonic em CPU, mas a qualidade pt-BR fica abaixo da meta. Chatterbox e Qwen3-TTS só rodariam em CPU, de forma lenta (viável apenas para lote noturno). Para open-source de qualidade, use GPU alugada ou Colab. |
| **"Voice studio" open-source** | Os candidatos mais prováveis são **debpalash/VoiceStudio** (AGPL; motor padrão OmniVoice com pesos **não comerciais**) ou **jamiepine/voicebox** ("The open-source AI voice studio", MIT; usa Qwen3-TTS, Chatterbox e Kokoro). Os dois são **interfaces**: a licença que importa é a dos pesos do motor escolhido. Servem para testar vozes, não como produção. |
| **STT** | Gravar com **VAD no navegador (@ricky0123/vad-web, Silero)** e enviar cada fala ao backend, que transcreve com **OpenAI `gpt-4o-mini-transcribe` / `gpt-transcribe`** (US$ 0,003 a 0,0045 por minuto) ou Deepgram Nova-3. **Não depender da Web Speech API** (iOS exige Siri ativada e não funciona em PWA). **Telefone e e-mail por teclado**; data por voz com confirmação. |
| **Backend mínimo** | 2 a 3 funções serverless (`/api/transcribe`, `/api/interpret` opcional, `/api/tts-name` opcional). Chaves só em variáveis de ambiente do servidor. |

---

## 1. HeyGen: TTS só de áudio?

### 1.1 Resposta curta
**Sim.** A API da HeyGen tem TTS só de áudio, sem avatar e sem vídeo, e ele **consome créditos da carteira da API** (pay-as-you-go em USD). Não há franquia gratuita útil: o modelo `heygen-voice-1-turbo-free` dá **3 gerações grátis por workspace**.

### 1.2 Endpoints (API v3, "HeyGen Voice 1")
Fonte: [Text to Speech: guia](https://developers.heygen.com/docs/voices/speech.md) e [referência `generate-model-speech`](https://developers.heygen.com/reference/generate-model-speech.md).

| Método | Caminho | Uso |
|---|---|---|
| POST | `https://api.heygen.com/v3/models/audio/tts` | Síncrono: espera terminar e devolve `audio_url` e `duration` |
| POST | `/v3/models/audio/tts/stream` | Streaming SSE (partes WAV em base64) ou bytes crus, se `output_format` for informado |
| WS | `wss://api.heygen.com/v3/models/audio/tts/stream-input?voice_id=…` | Texto enviado em pedaços |
| WS | `…/tts/multi-stream-input` | Até 5 contextos por socket |
| POST | `/v3/models/audio/tts/stream-input/tokens` | Token de uso único para o navegador (sem expor a chave) |
| GET | `/v3/models/audio/voices` | Lista vozes (`type=public` ou `private`; filtros `language` (código, ex. `pt`), `gender`, `age`, `query`) ([overview](https://developers.heygen.com/docs/voices/overview.md)) |
| GET | `/v3/models/audio/voices/languages` | Valores aceitos de idioma e locale |
| POST | `/v3/models/audio/voices` com `mode: design` | **Voice design**: cria voz a partir de descrição textual |

Existem também endpoints legados "Starfish" (`POST /v1/audio/text_to_speech`, `GET /v1/audio/voices`; ver [docs.heygen.com/docs/starfish](https://docs.heygen.com/docs/starfish)) e um `POST /v3/voices/speech`. A documentação atual aponta para `/v3/models/audio/tts`; use esse.

**Parâmetros relevantes:**
- `model`: `heygen-voice-1` (padrão; aceita vozes públicas, clones *instant* e *professional*), `heygen-voice-1-turbo` (menor latência; só vozes *instant*/públicas) e `heygen-voice-1-turbo-free` (grátis, só para protótipo, sem garantia).
- `text`: 1 a 10.000 caracteres. Vozes públicas e *instant* aceitam *audio tags* (ex. `[laughs]`) e IPA (`<pron ipa="…">`). Vozes *professional* aceitam `<break time="0.5s"/>`. Nenhum outro SSML é aceito.
- `language`: código ISO 639-1 base (`pt`). **`pt-BR` retorna 400**, porque o sotaque vem da voz escolhida.
- `speed` (0,75 a 1,25), `pitch_shift` (−4 a 4), `pitch_variance`, `expressiveness_boost` (só *instant*), `seed` (repetibilidade "best effort"), `pronunciation_dictionary` (até 100 termos em IPA, útil para o nome da universidade e de cursos), `apply_text_normalization`.
- `output_format`: `pcm`, `mp3`, `ulaw` ou `alaw`, **sempre mono**. Sample rates de 8k a 48k; MP3 de 64 a 192 kbps a 44,1/48 kHz. **Padrão: WAV PCM16 mono 44,1 kHz.**
- `with_timestamps`: timestamps por caractere e por palavra (úteis para legenda sincronizada ou para animar o "orb").
- `previous_request_ids` / `next_request_ids`: costura de prosódia entre trechos (só clones *instant* com retenção ativa, IDs com menos de 2 h).

**Rate limit:** 30 requisições por minuto por membro do workspace, por endpoint (padrão). **Latência:** a HeyGen **não publica** números de tempo até o primeiro áudio. Só diz que Turbo tem "latência menor" e que o Turbo Free não tem garantia. Para pré-renderização isso não importa.

### 1.3 Créditos e preço
Fonte primária: [HeyGen API pricing (central de ajuda, atualizada em 09/11/2026)](https://intercom.help/heygen/en/articles/10060327-new-heygen-api-plans).

| Item | USD | Créditos |
|---|---|---|
| **Instant voice speech** (TTS com voz pública ou clone instant) | **US$ 15 por 1M caracteres** | **300 por 1M caracteres** |
| Turbo speech (vozes instant) | US$ 4 por 1M caracteres | 80 por 1M caracteres |
| Text-to-Speech, modelo Starfish (legado) | US$ 0,12 por minuto | 2 por minuto |
| Speech-to-speech | US$ 0,12 por minuto | 2,4 por minuto |

Pela tabela, 1 crédito equivale a cerca de US$ 0,05.

- **Conflito:** a [página do modelo HeyGen Voice](https://www.heygen.com/models/heygen-voice) diz "API text-to-speech: **$30 per 1M characters**" e "Turbo: $15 per 1M". O [OpenRouter](https://openrouter.ai/heygen/heygen-voice-1) lista US$ 15 por 1M. **(confirmar no painel da carteira da API)**. Nas duas hipóteses o custo deste projeto é irrisório (ver §5.6).
- **Plano:** a API é **pay-as-you-go**, "no plan, no subscription needed", créditos em USD que **expiram em 12 meses**. Os créditos grátis de API acabaram em fev/2026, e os planos API Pro/Scale foram descontinuados ([central de ajuda](https://help.heygen.com/en/articles/10060327-heygen-api-pricing-explained)). **Os créditos do plano web (Creator/Pro) e a carteira da API são coisas separadas.** Não encontrei nenhuma indicação de que os créditos do plano web paguem chamadas de API **(confirmar com o suporte)**.
- **Clonagem:** *instant clone* a partir de uma gravação. *Professional clone* exige mais de 20 min de áudio, conta habilitada e add-on "a partir de US$ 29/mês" ([página do modelo](https://www.heygen.com/models/heygen-voice)). Clone de pessoa real exige **autorização por escrito** da pessoa.

### 1.4 Vozes pt-BR
- A HeyGen afirma ter vozes **pt-BR e pt-PT** na biblioteca ("300+ voices spanning 175+ languages") ([página Portuguese TTS](https://www.heygen.com/text-to-speech/portuguese)). O idioma `pt` está na lista oficial do endpoint ([guia](https://developers.heygen.com/docs/voices/speech.md)).
- **Não encontrei uma lista pública com nomes ou quantidade de vozes pt-BR.** Para listar com a chave do cliente, rode no backend ou num script local:
  `GET https://api.heygen.com/v3/models/audio/voices?type=public&language=pt&limit=100` com o header `x-api-key`.
  Depois filtre por `gender` e ouça as amostras.
- Alternativa: **voice design** ("mulher brasileira, ~30 anos, voz calorosa e sorridente, sotaque neutro"). O suporte a pt no design **(confirmar)**.

### 1.5 App web: exportar só o áudio
- O **AI Voice Generator** do app gera o áudio "without rendering a complete avatar video" e baixa em **MP3** ([blog HeyGen, nov/2026](https://www.heygen.com/blog/generate-audio-only-in-heygen)). A página do gerador diz que o **download de áudio e SRT é para planos pagos** ([AI voice generator](https://www.heygen.com/tool/ai-voice-generator)).
- [Preços web](https://www.heygen.com/pricing): Creator (US$ 29/mês, ou 24 no anual, 600 créditos) inclui "HeyGen Voice, with **up to 10 hours of text to speech**". Pro (US$ 49/mês) inclui "16+ hours" e 1 Professional Voice Clone. A página do modelo diz que "**Instant Voices are free in the app**".
- **Conclusão:** dentro de um plano pago, o app web parece permitir gerar e baixar MP3 só de áudio **sem gastar créditos de vídeo**, dentro da franquia de horas de TTS. Isso é inferência a partir de páginas de marketing; não há artigo de ajuda explícito **(confirmar na conta do cliente)**. Para 300 a 600 arquivos, fazer isso à mão no app é inviável (nomes de arquivo, retrabalho, consistência). **Use a API** e deixe o app para testar e escolher as vozes.

---

## 2. TTS open-source para pt-BR (estado em dez/2026)

### 2.1 Tabela comparativa

Legenda de licença: ✅ uso comercial permitido · ⚠️ condicional ou ambíguo · ❌ não comercial

| Modelo | pt-BR | Qualidade percebida (pt-BR) | Licença dos **pesos** | Clonagem | Hardware | Windows | Fontes |
|---|---|---|---|---|---|---|---|
| **Chatterbox Multilingual V3 + fine-tune `Chatterbox-Multilingual-pt-br`** (Resemble AI) | ✅ fine-tune oficial pt-BR (e pt-PT) | Alta para open-source; expressivo (controle de "exaggeration"). Sem MOS publicado para pt | ✅ **MIT**. Toda saída leva marca d'água **Perth** (inaudível) | ✅ zero-shot, ~10 s de referência | GPU recomendada; ~3,5 GB de VRAM (multilingual, segundo a NVIDIA); checkpoint de ~2,1 GB; roda em CPU devagar | pip, Python 3.11; CUDA no Windows funciona | [repo](https://github.com/resemble-ai/chatterbox), [pt-br](https://huggingface.co/ResembleAI/Chatterbox-Multilingual-pt-br), [NVIDIA](https://docs.nvidia.com/ace-for-games/chatterbox-tts/nvigi-chatterbox-model-card.html) |
| **Qwen3-TTS** (Alibaba, jan/2026) 0.6B / 1.7B | ✅ pt entre 10 idiomas | Alta. WER pt: 1,526 (1.7B-Base) contra 1,331 do ElevenLabs no benchmark do próprio autor | ✅ **Apache 2.0** | ✅ 3 s (Base); **Voice Design** por texto (só 1.7B); 9 vozes prontas (CustomVoice), nenhuma brasileira nativa | GPU CUDA; VRAM sem número oficial (guias: 4 a 8 GB no 0.6B, 6 a 16 GB no 1.7B) | Sem notas de Windows; flash-attn é difícil no Windows (opcional) | [README](https://raw.githubusercontent.com/QwenLM/Qwen3-TTS/HEAD/README.md), [HF](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base) |
| **F5-TTS pt-BR** (firstpixel e derivados) | ✅ só pt | Boa em clonagem; o próprio card diz "preliminary test" | ❌ **CC-BY-NC-4.0** (herdada do F5 base) | ✅ | GPU ~6 a 8 GB **(confirmar)** | Sim | [HF](https://huggingface.co/firstpixel/F5-TTS-pt-br) |
| **XTTS-v2** (Coqui) | ✅ pt | Boa (2023/24), hoje superada | ❌ **CPML**, não comercial. A Coqui fechou e não há quem venda licença comercial ("limbo") | ✅ 6 s | GPU ~4 GB+ ou CPU lento | Sim (fork Idiap ativo) | [discussão](https://github.com/coqui-ai/TTS/discussions/4145), [Cekura](https://www.cekura.ai/blogs/open-source-tts) |
| **Kokoro-82M** | ✅ `pf_dora` (F), `pm_alex` e `pm_santa` (M) | **Média/baixa em pt-BR**: dados de treino limitados (grade "C" segundo terceiros), prosódia correta mas pouco calorosa | ✅ **Apache 2.0** | ❌ só vozes prontas | **CPU basta** (82M); roda até no navegador | Sim (precisa de espeak-ng) | [VOICES.md](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md), [offlinetts](https://offlinetts.com/voice/pf-dora/) |
| **Piper** `pt_BR` (faber, edresson, jeff, cadu) | ✅ | **Robótica** (VITS leve), boa só para acessibilidade | ⚠️ motor GPL-3.0; cada voz herda a licença do dataset (ex. jeff = CC0) | ❌ (só fine-tune) | CPU, tempo real até em Raspberry Pi | Sim, nativo | [piper-voices](https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR) |
| **Fish Audio S2-Pro** / OpenAudio S1-mini | ✅ pt | Muito alta (S2) | ❌ S2: Fish Audio Research License (comercial exige licença paga). S1-mini: **CC-BY-NC-SA-4.0** | ✅ 10 a 30 s | S2: **24 GB+ de VRAM** | Sim (com GPU) | [S2 HF](https://huggingface.co/fishaudio/s2-pro), [S1-mini](https://huggingface.co/fishaudio/openaudio-s1-mini) |
| **Orpheus** (Canopy) | ⚠️ a release multilíngue oficial não confirma pt; só fine-tunes da comunidade | Muito natural em inglês | ⚠️ Apache, mas base Llama-3.2 (termos Llama) | ❌ base não clona | 3B, GPU | Via llama.cpp | [coleção](https://huggingface.co/collections/canopylabs/orpheus-multilingual-research-release) |
| **Higgs Audio v2 / Higgs TTS 3** (Boson AI) | ? sem confirmação de pt | Muito alta (inglês) | ❌/⚠️ pesos sob licença de pesquisa/não comercial; v2 tem cláusula de 100 mil usuários ativos anuais | ✅ | **24 GB de VRAM** | Com GPU | [discussão](https://huggingface.co/bosonai/higgs-audio-v2-tokenizer/discussions/8), [Cekura](https://www.cekura.ai/blogs/open-source-tts) |
| **Sesame CSM-1B** | ❌ README: "likely won't do well" fora do inglês | n/a | Apache 2.0 | — | GPU | — | [Cekura](https://www.cekura.ai/blogs/open-source-tts) |
| **IndexTTS-2 / 2.5** (Bilibili) | ❌ zh, en (2.5: + ja, es, ar) | n/a para pt | ⚠️ Bilibili Model License | ✅ | GPU | Sim | [HF 2.5](https://huggingface.co/indexteam/indextts-2.5), [paper](https://arxiv.org/html/2601.03888) |
| **OmniVoice** (k2-fsa), motor padrão do VoiceStudio | ✅ (600+ idiomas); fine-tunes BR-PT da comunidade | Promissor, pouco avaliado em pt | ❌ **CC-BY-NC** (dados Emilia) | ✅ + voice design | Leve (RTF 0,025 em GPU); GGUF/Vulkan | Sim | [HF](https://huggingface.co/k2-fsa/OmniVoice), [paper](https://arxiv.org/html/2604.00688v2) |
| **Supertonic 3** (Supertone, abr/2026) | ✅ pt (31 idiomas) | Desconhecida em pt **(testar)** | ⚠️ **OpenRAIL-M** (comercial permitido com restrições de uso) | ❌ | **CPU** (ONNX), ~400 MB | Sim | [HF](https://huggingface.co/Supertone/supertonic-2), [PyPI](https://pypi.org/project/supertonic/1.2.2/) |
| **Kyutai Pocket TTS** | ✅ pt | Média; relatos de saídas estranhas | ⚠️ pesos CC-BY-4.0; algumas vozes não comerciais | ✅ | CPU (2 núcleos), ~200 ms | Sim | [Cekura](https://www.cekura.ai/blogs/open-source-tts) |
| **CosyVoice 3** | ? pt não citado | — | ⚠️ Apache com aviso "academic purposes" | ✅ | GPU | — | [Cekura](https://www.cekura.ai/blogs/open-source-tts) |

**Nota acadêmica:** um artigo de 2026 (UFMT, [STIL 2026](https://aclanthology.org/2026.stil-1.29.pdf)) relata que modelos neurais de TTS rendem menos em pt-BR do que os resultados publicados sugerem. **Teste com as frases reais do roteiro** antes de decidir.

### 2.2 O "voice studio" que o cliente citou
Há dois candidatos fortes, além de vários menores:

1. **[debpalash/VoiceStudio](https://github.com/debpalash/VoiceStudio)**, o projeto literalmente chamado "VoiceStudio" (antes "OmniVoice Studio"). App local para "clone, design, dub, dictate, transcribe and narrate in 646 languages". Tem instalador para Windows 10/11 (EXE ou `irm …/install.ps1 | iex`), roda em CPU, usa Vulkan para motores GGUF em GPUs **Intel**, AMD e NVIDIA (relevante para esta máquina), tem API local e MCP. **Licença do app: AGPL-3.0. Pesos padrão OmniVoice: CC-BY-NC, ou seja, não comerciais.** Outros motores (ex. CosyVoice GGUF) ficam no Model Manager, cada um com a sua licença. É popular (a página mostrava ~124 mil estrelas; outra listagem dizia ~9,9 mil **(confirmar)**).
2. **[jamiepine/voicebox](https://github.com/jamiepine/voicebox)**, que se descreve como "**The open-source AI voice studio**". Código MIT (binários distribuídos como GPL-3.0). Motores: Qwen3-TTS (0.6B/1.7B, CustomVoice, VoiceDesign), Chatterbox Multilingual e Turbo, Kokoro, LuxTTS, TADA e OmniVoice (opt-in, não comercial). Instalador MSI para Windows; CUDA baixado pelo app; **Intel Arc só compilando do código-fonte**; API REST local compatível com OpenAI (`/v1/audio/speech`).
3. Outros com nome parecido: [LatentForge/VoiceStudio](https://latentforge.github.io/VoiceStudio) (toolkit de pesquisa), msrbuilds/voice-studio, além de AllTalk TTS (interface para XTTS e outros), Applio (conversão de voz RVC, não é TTS em primeiro lugar) e Coqui Studio (SaaS que acabou com a Coqui).

**Avaliação:** as duas opções são **boas para audição e prototipagem** (comparar Chatterbox pt-BR, Qwen3-TTS e Kokoro na mesma interface). **Elas não mudam a qualidade nem a licença**, que vêm do motor e dos pesos. Para uso comercial, os motores aceitáveis são Chatterbox (MIT) e Qwen3-TTS (Apache 2.0); **OmniVoice (padrão do VoiceStudio), XTTS-v2, F5 pt-BR, Fish e Higgs ficam fora**. O AGPL do VoiceStudio não contamina o áudio gerado, mas incorporar o app num serviço web obrigaria a publicar o código. Use-o só como ferramenta offline.

### 2.3 Microsoft edge-tts (Francisca, Antonio, Thalita)
- **Qualidade:** as vozes neurais pt-BR da Azure (`pt-BR-FranciscaNeural`, `pt-BR-AntonioNeural`, `pt-BR-ThalitaMultilingualNeural` e outras) são **muito boas e estáveis**, mas soam mais "locutora de URA/leitura" do que conversa calorosa, abaixo do nível ChatGPT Voice ou ElevenLabs em expressividade.
- **Risco de termos de uso:** o `edge-tts` usa o endpoint não oficial do "Read Aloud" do Edge. Um moderador Microsoft disse que uso comercial sem assinatura Azure "could be a violation of our terms of service" ([Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/2088770/are-opensource-edge-tts-free-for-commercial-use)). Os termos do Edge proíbem usar tokens do software para chamar serviços Azure fora dele ([Edge terms](https://explore.microsoft.com/en-us/edge/terms)). Também há fragilidade técnica: SSML custom bloqueado, exigência de User-Agent do Edge ([edge-tts](https://github.com/rany2/edge-tts)). **Não use em produção de uma universidade.**
- **Caminho legal:** as mesmas vozes via **Azure AI Speech, camada paga** (a camada gratuita não dá direitos de uso comercial da saída) ([Microsoft Q&A](https://learn.microsoft.com/answers/a/12933078)). Preço por 1M de caracteres no [Azure pricing](https://azure.microsoft.com/en-us/pricing/details/speech/) (a página não exibiu valores na pesquisa; historicamente ~US$ 15 a 16 por 1M nas vozes Neural **(confirmar)**). Para o roteiro deste projeto custaria centavos.

### 2.4 Benchmarks pagos

| Serviço | Preço | Observação |
|---|---|---|
| **ElevenLabs** ([pricing/api](https://elevenlabs.io/pricing/api)) | Flash/Turbo ~US$ 0,04 a 0,05 por 1 mil caracteres; **Multilingual v2 / v3 ~US$ 0,08 a 0,10 por 1 mil caracteres**; planos de US$ 6 a 990/mês | Referência de mercado em naturalidade pt-BR, com grande biblioteca de vozes brasileiras da comunidade. O roteiro inteiro sai por ~US$ 5 a 15 |
| **OpenAI `gpt-4o-mini-tts`** ([modelo](https://developers.openai.com/api/docs/models/gpt-4o-mini-tts)) | US$ 0,60 por 1M de tokens de texto e US$ 12 por 1M de tokens de áudio (~US$ 0,015 por minuto, estimativa) | Vozes multilíngues com *instructions* de estilo ("fale de forma calorosa…"); o sotaque em pt-BR pode soar não nativo **(testar)** |
| **HeyGen Voice 1** | US$ 15 (ou 30) por 1M de caracteres | A HeyGen alega vitória sobre ElevenLabs v4 em testes cegos próprios (benchmarks do fabricante) ([página do modelo](https://www.heygen.com/models/heygen-voice)) |
| **Azure Neural** | ver §2.3 | Estável e barato, menos expressivo |

---

## 3. Hardware desta máquina (verificado em 08/12/2026)

| Item | Resultado |
|---|---|
| `nvidia-smi` | **Não existe**. Não há GPU NVIDIA nem CUDA |
| GPU (`Win32_VideoController`) | **Intel(R) Graphics** (integrada ao Meteor Lake), driver 32.0.101.8991; `AdapterRAM` = 4.293.918.720 bytes (~4 GB, memória **compartilhada**; o WMI limita o valor em 4 GB) |
| CPU (`Win32_Processor`) | **Intel Core Ultra 5 125U**: 12 núcleos, 14 threads, chip de notebook de 15 W |
| RAM (`Win32_ComputerSystem`) | 16.619.384.832 bytes (**~15,5 GiB**). Lenovo 21M8 |
| ffmpeg | ✅ 9.0.1 (gyan.dev full build, via winget) |
| python / pip | ✅ **Python 3.14.5** em `C:\Python314` (também há `py` e um alias `python3`). **A maioria das libs de TTS exige Python 3.10 a 3.12** (Chatterbox foi testado em 3.11), então seria preciso um ambiente separado |
| uv | ❌ não instalado |
| node | ✅ (o projeto é Vite + React + TypeScript) |

**O que roda aqui:**
- ✅ **Bem, em CPU:** Piper, Kokoro, Supertonic e Pocket TTS (tempo real ou mais rápido). A qualidade pt-BR está **abaixo da meta**.
- ⚠️ **Só em lote e devagar:** Chatterbox pt-BR e Qwen3-TTS 0.6B em CPU (PyTorch). Sem números confiáveis; espere várias vezes mais lento que o tempo real. Dá para pré-renderizar algumas centenas de falas durante a noite, mas iterar ajustando tom e seed fica penoso. Intel Arc/XPU via PyTorch XPU ou OpenVINO é possível em tese, mas experimental para esses modelos.
- ❌ Fish S2, Higgs (24 GB de VRAM) e Qwen3-TTS 1.7B em velocidade razoável.
- **Se for open-source:** alugar GPU por hora (RunPod, Vast, Lambda) ou usar Google Colab com T4/L4. Uma tarde de GPU basta para renderizar tudo (estimativa: poucos dólares).

---

## 4. STT (respostas faladas do usuário em pt-BR)

### 4.1 Web Speech API (`SpeechRecognition`)
- **Suporte:** o [caniuse](https://caniuse.com/speech-recognition) marca suporte **parcial** em Chrome Android, Safari iOS 14.5+ (até 27.x) e Samsung Internet; no Firefox vem desativada.
- **Android Chrome:** usa o reconhecedor do Google **na nuvem** (precisa de rede). Funciona bem em pt-BR, mas **não há garantia de privacidade nem de SLA**, o áudio vai para o Google sem contrato, e o comportamento de `continuous`/`interimResults` varia. O modo on-device (`processLocally`, Chrome 139+) **só existe no desktop; Android e ChromeOS não têm** ([blink-dev](https://groups.google.com/a/chromium.org/g/blink-dev/c/VNOok2dbmHM)).
- **iOS Safari:** usa o reconhecimento da Apple e **exige Siri/Ditado ativados** (senão retorna `service-not-allowed`) ([WebKit bug 225298](https://bugs.webkit.org/show_bug.cgi?id=225298)). **Não funciona em WKWebView, SFSafariViewController nem em PWA na tela inicial** ([WebKit bug 239816](https://bugs.webkit.org/show_bug.cgi?id=239816)). Há bugs de `interimResults` ([Apple forums](https://developer.apple.com/forums/thread/775699)) e não funciona offline ([addpipe](https://blog.addpipe.com/apple-speechanalyzer-api/)). Navegadores in-app (Instagram, WhatsApp) também falham, e boa parte do tráfego de campanha universitária chega por eles.
- **Veredito:** **não usar como caminho principal**. No máximo como fallback "grátis" se o backend cair.

### 4.2 Whisper no aparelho (transformers.js / whisper-web)
- [whisper-web](https://github.com/xenova/whisper-web) e [transformers.js com WebGPU](https://huggingface.co/docs/transformers.js/guides/webgpu) funcionam bem no **desktop**. Modelos: tiny (39M), base (74M) e small (244M). Download de ~40 a 250 MB, com quantização.
- **No celular:** o WebGPU no Safari iOS ainda é irregular, o fallback WASM é lento, e há relatos de **abas travando por limite de memória** ([relato](https://dev.to/maikidev/client-side-audio-transcription-using-parakeet-v3-and-webgpu-1916), [Fora Soft](https://www.forasoft.com/learn/ai-for-video-engineering/articles-ai/client-side-asr-faster-whisper-wasm-browser)). Tiny e base erram muito em pt-BR com nomes próprios e números.
- **Veredito:** **não recomendado** para este público (celulares variados, rede móvel, primeira visita). Baixar dezenas de MB antes da primeira pergunta mata a experiência.

### 4.3 STT na nuvem (recomendado)

| Serviço | Preço | Notas |
|---|---|---|
| **OpenAI `gpt-4o-mini-transcribe`** | **US$ 0,003 por minuto** ([pricing](https://developers.openai.com/api/docs/pricing)) | Ótimo em pt-BR; aceita `prompt` com contexto ("Resposta a: qual sua cidade?") |
| **OpenAI `gpt-transcribe`** | **US$ 0,0045 por minuto** ([modelo](https://developers.openai.com/api/docs/models/gpt-transcribe)) | Modelo mais novo, com "language hints"; o `gpt-4o-transcribe` (US$ 0,006) aparece como *deprecated* |
| **Deepgram Nova-3** (multilingual/pt) | ~US$ 0,0058 por minuto em lote, ~US$ 0,0092 por minuto em streaming ([pricing](https://deepgram.com/pricing)) | Muito rápido; *keyterm prompting* (+US$ 0,0013 por minuto) para nomes de cursos e cidades |
| **Google Speech-to-Text V2 (Chirp)** | US$ 0,016 por minuto (standard); US$ 0,003 por minuto em dynamic batch ([pricing](https://cloud.google.com/speech-to-text/pricing/)) | Bom em pt-BR; configuração mais trabalhosa |
| **ElevenLabs Scribe** | US$ 0,20 por hora em lote ([pricing](https://elevenlabs.io/pricing/api)) | Alternativa barata |

As respostas são curtas (2 a 8 s), então **transcrição em lote por turno** (envia o arquivo, recebe o texto) basta. Não precisa de streaming. Latência típica de 0,5 a 1,5 s **(medir)**, que fica escondida atrás de uma animação de "pensando" do orb.

### 4.4 Detecção de fim de fala: `@ricky0123/vad-web` (Silero)
Como funciona ([algoritmo](https://docs.vad.ricky0123.com/user-guide/algorithm/), [API](https://docs.vad.ricky0123.com/user-guide/api/), [Silero v5](https://docs.vad.ricky0123.com/user-guide/silero-v5/)):
- Roda o modelo **Silero VAD (ONNX)** no navegador via onnxruntime-web, num AudioWorklet, sobre áudio do microfone reamostrado para 16 kHz. Cada frame (512 amostras, ~32 ms no v5) recebe uma probabilidade de fala.
- Um frame com prob. > `positiveSpeechThreshold` inicia ou mantém a fala. Frames com prob. < `negativeSpeechThreshold` contam como silêncio. Quando o silêncio dura **`redemptionMs`** (padrão **1400 ms**) sem nenhum frame positivo no meio, o segmento termina e dispara **`onSpeechEnd(audio: Float32Array 16 kHz)`**. Se a fala tiver menos de `minSpeechMs` (padrão 400 ms), dispara `onVADMisfire` (tosse, clique).
- `preSpeechPadMs` inclui um pouco do áudio anterior, para não cortar o começo da palavra.
- O v5 é **opt-in** (`model: "v5"`) e os limiares precisam ser recalibrados.
- **Ajustes sugeridos:** `redemptionMs` de ~900 a 1200 ms em respostas curtas (nome, cidade); ~1500 a 1800 ms em data, porque as pessoas pausam ("dia… doze… de março"). Ponha um **teto de duração** (ex. 15 s) e mostre um **botão "terminei"** como saída manual. **Mantenha o microfone mudo enquanto a guia fala** (meio-duplex). Isso evita eco e falso positivo, e o "barge-in" fica para uma v2. Use `getUserMedia({audio:{echoCancellation:true, noiseSuppression:true, autoGainControl:true}})`.
- O pacote antigo `@ricky0123/vad` foi descontinuado; use `@ricky0123/vad-web`. Os assets (wasm do onnxruntime e modelo) somam alguns MB e devem ser servidos do próprio domínio.

### 4.5 E-mail, telefone e data falados em português
Problemas reais do pt-BR falado:
- **Telefone:** "meia" = 6 ("nove nove **meia** dois…"), pares ("noventa e oito"), DDD dito ou omitido, "zero onze". Um STT genérico devolve misturas como "99 meia 2".
- **E-mail:** "arroba", "ponto", "underline/underscore", "traço/hífen", "tudo junto", soletração ("m de maria"), nomes estrangeiros, domínios ("gmail", "hotmail", "outlook", "bol", "uol"). A taxa de erro é alta, e um erro em e-mail **invalida o lead**.
- **Data:** "doze do três de dois mil e oito", "12/03/08", "dia doze de março". Isso dá para normalizar com regras ou com um LLM pequeno.

**Recomendação:**
- **Nome, cidade e escolaridade: por voz** (com confirmação visual do texto transcrito e opção de editar).
- **Data de nascimento: por voz**, normalizada no backend (regras + LLM com saída estruturada `{"dia":12,"mes":3,"ano":2008}`) e confirmada pela guia ("Doze de março de 2008, certo?"), que é uma fala pré-renderizada com variações. Também dá para mostrar um seletor de data como atalho.
- **Telefone e e-mail: teclado.** A guia diz "Agora, pra eu não anotar errado, digita seu WhatsApp aqui embaixo 😉" (fala pré-renderizada). Use `<input type="tel" inputmode="numeric" autocomplete="tel-national">` com máscara `(99) 99999-9999`, e `<input type="email" inputmode="email" autocomplete="email">` com sugestão de domínio ("você quis dizer gmail.com?"). Isso também resolve a privacidade: ninguém quer falar o telefone em voz alta num ônibus.
- **LGPD:** voz é dado pessoal, e boa parte do público tem menos de 18 anos. **Não armazene áudio**: transcreva e descarte. Escolha provedores com política de não-treinamento ou zero-retention e registre o consentimento antes de abrir o microfone.

---

## 5. Arquitetura recomendada

### 5.1 Pré-renderizar vs. tempo real

| Critério | (a) Pré-renderizar no build | (b) TTS em tempo real |
|---|---|---|
| Latência | **~0 ms** (arquivo em cache e CDN; dá para fazer preload da próxima fala) | 300 ms a 2 s por fala, mais a variância da API |
| Qualidade | **Curada**: cada fala é ouvida, regenerada com outra seed e aprovada | Loteria a cada chamada (prosódia e pronúncia variam) |
| Custo | Uma vez só (< US$ 10) | Por sessão, cresce com o tráfego |
| Confiabilidade | Funciona com a API fora do ar; sem rate limit | Depende de rede, de cota (30 req/min!) e da chave |
| Segurança | Nenhuma chave no cliente e nenhum endpoint abusável | Exige proxy, rate limit e anti-abuso |
| Flexibilidade | Só o que está no roteiro | Qualquer texto |

Com um roteiro finito de 150 a 300 falas por voz, **(a) vence em tudo**. A "flexibilidade" de (b) só faria falta para o **nome do usuário** e para respostas fora do roteiro. Respostas fora do roteiro devem ser tratadas com **falas genéricas de redirecionamento** pré-gravadas ("Haha, boa! Mas me conta: …"), escolhidas por um classificador (ver §5.4), e não com texto gerado na hora.

### 5.2 O nome do usuário
Opções, em ordem de recomendação:
1. **Evitar o nome no áudio na maioria das falas** e mostrá-lo no balão de texto ("Prazer, **Ana**!" no texto, "Prazer em te conhecer!" no áudio). Custo zero e sem risco de pronúncia errada.
2. **Pré-renderizar uma frase curta com nome** para os nomes mais comuns: "Que nome bonito, {Nome}!" e/ou "Prazer, {Nome}!", **a frase inteira por nome** (nunca colar um áudio de nome no meio de outra fala, porque a prosódia quebra). Fonte dos nomes: **IBGE, Censo 2022, "Nomes no Brasil"** ([censo2022.ibge.gov.br/nomes](https://censo2022.ibge.gov.br/nomes); top: Maria, José, Ana, João, Antônio…, segundo a [CNN Brasil](https://www.cnnbrasil.com.br/nacional/brasil/ibge-revela-nomes-e-sobrenomes-mais-populares-do-brasil-veja-ranking/)). Filtre por faixa etária do público (nascidos de 2005 a 2010: Gabriel, Lucas, Maria Eduarda, Júlia, Ana Clara…), pegue os **top ~300 a 500 primeiros nomes** e normalize acentos e compostos ("Maria Eduarda" → `maria-eduarda`). Custo: 500 nomes × 2 vozes × ~25 caracteres = 25 mil caracteres, ou **~US$ 0,40 a 0,75 na HeyGen**. A cobertura fica longe de 100% por causa da enorme diversidade de nomes no Brasil; meça com os dados do IBGE.
3. **Fallback em tempo real só para o nome** (opcional): se o nome não estiver no cache, o backend chama a HeyGen (`/v3/models/audio/tts`, mesma voz, `seed` fixa), devolve o MP3 e **guarda o resultado** (Vercel Blob, R2 ou S3) para os próximos usuários. Se demorar mais de ~1,5 s ou falhar, toca a versão genérica sem nome. Exige rate limit por IP/sessão e validação do nome (só letras, até 30 caracteres; bloquear palavrões para ninguém fazer a guia falar besteira).

**Sugestão:** comece com 1 + 2. Adicione o 3 só se os testes mostrarem que faz diferença.

### 5.3 Stack concreta

```
Cliente (Vite + React, já existente)
 ├─ Player: um único <audio> (ou AudioContext) "desbloqueado" no toque de escolha da voz
 │          (o toque em "guia feminina/masculina" conta como gesto do usuário e libera o autoplay no iOS)
 ├─ Roteiro: state machine (XState ou reducer próprio) com IDs de fala
 ├─ Áudio:   /audio/{voz}/{id}.{hash}.webm (Opus) + .mp3 fallback, manifest.json
 ├─ Mic:     @ricky0123/vad-web → WAV 16 kHz → POST /api/transcribe
 └─ Modo texto: o mesmo fluxo; o input de texto substitui o microfone

Backend mínimo (serverless: Vercel Functions, Cloudflare Workers ou Netlify)
 ├─ POST /api/transcribe   → OpenAI gpt-4o-mini-transcribe (ou Deepgram); limite de 1 MB / 20 s
 ├─ POST /api/interpret    → (opcional) LLM pequeno com saída estruturada:
 │                            {campo, valor_normalizado, intencao: ok|fora_do_tema|duvida|recusa, fala_reacao_id}
 └─ POST /api/tts-name     → (opcional) nome fora do cache → HeyGen → blob cache
 Segurança: chaves só em env vars; CORS restrito ao domínio; rate limit por IP + sessão
            (Upstash/KV); sem logs de áudio; Turnstile/hCaptcha se houver abuso.
```

### 5.4 Pipeline de produção do áudio (build time)

**Passo 1: roteiro como fonte da verdade.** `content/roteiro/falas.yaml`:
```yaml
- id: saudacao.01
  texto:
    f: "Oi! Que bom te ver por aqui. Eu sou a Lia, e vou te acompanhar nesse teste."
    m: "Oi! Que bom te ver por aqui. Eu sou o Léo, e vou te acompanhar nesse teste."
  notas: "animada, sorrindo"
- id: nome.pergunta.01
  texto: "Pra começar, como você gostaria que eu te chamasse?"
- id: reacao.positiva.01 … .08      # várias variantes para não repetir
- id: redireciona.fora_tema.01 … .06
- id: email.pedir_teclado.01
```
- Separe as falas que mudam com o **gênero da guia** ("a Lia" / "o Léo", "obrigada" / "obrigado").
- Tenha **3 a 8 variações** para reações frequentes ("Legal!", "Anotado!", "Show!"), sorteadas sem repetição.
- Escreva para o ouvido: frases curtas, contrações naturais ("pra", "tá"), números por extenso quando houver ambiguidade, e o `pronunciation_dictionary` da HeyGen para siglas e o nome da universidade.

**Passo 2: script de render** (`scripts/tts-render.mjs`, Node, roda localmente ou no CI, **nunca no cliente**):
1. Lê `falas.yaml` e `vozes.json` (`{"f": {"voice_id": "...", "seed": 1234, "speed": 1.0}, "m": {...}}`).
2. Para cada (voz, fala), calcula `hash = sha1(texto + voice_id + model + seed + speed + versão)`.
3. Se `audio-src/{voz}/{id}.{hash}.wav` já existir, pula (**cache incremental**: só o que mudou é regerado e pago).
4. Chama `POST https://api.heygen.com/v3/models/audio/tts` com `model: "heygen-voice-1"`, `language: "pt"`, `output_format: {encoding: "pcm", sample_rate_hertz: 48000}` (master sem perdas) e `with_timestamps: true`. Respeita 30 req/min com uma fila de ~25 req/min e backoff em 429/503.
5. Baixa o `audio_url` e salva o WAV, os timestamps (`.json`) e o `X-Request-Id`.

**Passo 3: revisão humana.** Uma página simples (`/dev/revisao`) lista todas as falas com player, texto e botões "aprovar" e "regerar com outra seed". O resultado vai para `aprovacoes.json`. Prosódia ruim se resolve regerando 2 ou 3 vezes; para isso existe o orçamento de "×3".

**Passo 4: pós-processamento com ffmpeg** (`scripts/audio-post.mjs`):
```bash
# 1) aparar silêncio inicial e final, deixando ~80 ms de respiro
# 2) loudnorm EBU R128 em duas passadas: -16 LUFS integrado, true peak -1.5 dBTP (padrão para voz em mobile/web)
ffmpeg -i in.wav -af "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=7:print_format=json" -f null -
ffmpeg -i in.wav -af "…,loudnorm=I=-16:TP=-1.5:LRA=7:measured_I=…:measured_TP=…:measured_LRA=…:measured_thresh=…:offset=…:linear=true" -ar 48000 -ac 1 norm.wav
# 3) encodes
ffmpeg -i norm.wav -c:a libopus -b:a 40k -application voip  out.webm   # ~5 KB por segundo
ffmpeg -i norm.wav -c:a libmp3lame -b:a 64k -ar 44100 out.mp3          # fallback universal
```
- **Formato:** Opus em WebM é o menor e tem a melhor qualidade em bitrate baixo. O Safari iOS só tem suporte completo a partir do **18.4** ([caniuse](https://caniuse.com/opus)), então mantenha **MP3 64 kbps mono** como fallback (ou AAC `.m4a`) e escolha via `audio.canPlayType('audio/webm; codecs=opus')`. Se quiser um formato só, **MP3 64 kbps mono** é o mais simples e seguro (~8 KB/s; 300 falas de ~4 s ≈ 10 MB por voz, baixados sob demanda).
- **Nome final com hash de conteúdo:** `public/audio/f/saudacao.01.3fa9c2.webm`, servido com `Cache-Control: public, max-age=31536000, immutable`.

**Passo 5: manifesto.** `public/audio/manifest.json` (ou importado como módulo TS):
```json
{ "f": { "saudacao.01": { "webm": "f/saudacao.01.3fa9c2.webm", "mp3": "f/saudacao.01.3fa9c2.mp3",
                          "dur": 4.12, "texto": "Oi! Que bom…", "palavras": [[0.00,0.21,"Oi!"], …] } } }
```
Os timestamps por palavra servem para legenda sincronizada (acessibilidade e modo sem som) e para animar o orb.

**Passo 6: runtime.**
- **Preload** da próxima fala (e das reações mais prováveis) enquanto o usuário responde.
- Um Service Worker (opcional) faz cache das falas já tocadas, para a sessão continuar se a rede oscilar.
- Fila de reprodução: *reação curta* ("Anotado!") seguida da *próxima pergunta*, com 150 a 250 ms entre arquivos para soar natural.
- **Modo texto:** mesmas falas, sem áudio ou com áudio opcional; o input substitui o microfone. O backend `/api/interpret` é o mesmo.

### 5.5 Como a guia "reage" e "redireciona" sem TTS em tempo real
- Para cada pergunta, o backend `/api/interpret` recebe `{pergunta_id, transcricao}` e devolve, via LLM pequeno com **JSON schema** ou regras, `{intencao, valor, fala_reacao_id}`. `fala_reacao_id` **só pode ser um ID existente no roteiro** (enum no schema), então nada é inventado. Exemplos:
  - Resposta válida: `reacao.positiva.*` e a próxima pergunta.
  - "Por que você quer saber minha cidade?": `explica.cidade.01` ("É pra eu te mostrar os campi e cursos mais perto de você!") e repete a pergunta.
  - Piada ou fora do tema: `redireciona.fora_tema.*`.
  - Inaudível ou vazio: `repete.nao_entendi.*`, e na segunda falha sugere digitar.
- O LLM é opcional: para a v1, regras simples (regex de data, lista de cidades do IBGE, níveis de escolaridade) mais palavras-chave já cobrem bastante.

### 5.6 Estimativa de custos

| Item | Volume | HeyGen (US$ 15 a 30 por 1M) | ElevenLabs (US$ 0,08 a 0,10 por 1 mil) |
|---|---|---|---|
| Roteiro: 300 falas × 2 vozes × ~90 caracteres | 54 mil caracteres | US$ 0,81 a 1,62 | US$ 4,30 a 5,40 |
| Retakes (×3 no total) | ~160 mil caracteres | **~US$ 2,40 a 4,90** | ~US$ 13 a 16 |
| Nomes: 500 × 2 vozes × 25 caracteres (×2 retakes) | 50 mil caracteres | ~US$ 0,75 a 1,50 | ~US$ 4 a 5 |
| **Total TTS (uma vez)** | | **< US$ 10** | **~US$ 20** |
| STT por sessão (~6 respostas faladas × ~5 s ≈ 30 a 45 s) | | US$ 0,0015 a 0,0035 por sessão (gpt-4o-mini-transcribe / gpt-transcribe) | |
| **10 mil sessões/mês** | | **STT ≈ US$ 15 a 35/mês** + LLM de interpretação (centavos por mil chamadas com modelo pequeno) + hospedagem serverless (camada gratuita provavelmente basta) | |
| TTS em tempo real (para comparação), ~2 mil caracteres por sessão | 20M caracteres/mês | US$ 300 a 600/mês | US$ 1.600 a 2.000/mês |

Observação: a carteira de API da HeyGen é pré-paga e os créditos expiram em 12 meses. Compre pouco (ex. US$ 10 a 20).

### 5.7 Passo a passo sugerido
1. **Escolha de vozes (1 dia):** com a chave do cliente, liste `GET /v3/models/audio/voices?type=public&language=pt`. Gere as **mesmas 10 falas de teste** (saudação, pergunta, reação, redirecionamento, confirmação de data) com 3 vozes F e 3 vozes M da HeyGen. Para comparar às cegas com o cliente, gere também 1 F e 1 M no ElevenLabs Multilingual v2/v3 e, opcionalmente, Chatterbox pt-BR e Qwen3-TTS via Colab ou voicebox numa GPU alugada.
2. Congele `voice_id`, `seed`, `speed` e `model` em `vozes.json`.
3. Escreva `falas.yaml` (roteiro completo, com variantes por gênero da guia).
4. Implemente `scripts/tts-render.mjs` (cache por hash) e `scripts/audio-post.mjs` (ffmpeg loudnorm + encodes). A chave fica em `.env.local` e **não é commitada** (adicionar ao `.gitignore`).
5. Crie a página de revisão e aprove as falas.
6. Gere o manifest e faça o deploy estático.
7. Crie o backend `/api/transcribe` (e depois `/api/interpret`), com rate limit e CORS.
8. Cliente: VAD, microfone meio-duplex, fila de áudio, legendas e modo texto.
9. Teste em aparelhos reais: iPhone com Safari, Android de entrada com Chrome, navegador in-app do Instagram e WhatsApp, e rede 4G ruim.

---

## 6. Riscos e pontos em aberto
- **Preço da HeyGen por caractere** (US$ 15 contra US$ 30 por 1M) e **se o plano web inclui acesso à API**: confirmar no painel. O impacto no custo é desprezível.
- **Quantidade e qualidade das vozes pt-BR da HeyGen:** não verificável sem a chave; listar via API.
- **Termos de uso comercial do áudio HeyGen:** confirmar nos termos de serviço (uso em site institucional; clones exigem consentimento).
- **Chatterbox está "retired" desde ago/2026:** funciona e é MIT, mas não recebe mais correções. Para pré-renderização isso não é problema.
- **Público menor de idade + LGPD:** consentimento, minimização e não armazenar áudio.
- **iOS:** o autoplay exige gesto do usuário (resolvido pelo toque de escolha da voz). O microfone exige HTTPS e permissão explícita; trate a recusa caindo para o modo texto.

---

## 7. Fontes principais
- HeyGen: [TTS guide](https://developers.heygen.com/docs/voices/speech.md) · [Generate speech reference](https://developers.heygen.com/reference/generate-model-speech.md) · [Voices overview](https://developers.heygen.com/docs/voices/overview.md) · [API pricing (help, 09/11/2026)](https://intercom.help/heygen/en/articles/10060327-new-heygen-api-plans) · [API pricing explained](https://help.heygen.com/en/articles/10060327-heygen-api-pricing-explained) · [HeyGen Voice model page](https://www.heygen.com/models/heygen-voice) · [Pricing web](https://www.heygen.com/pricing) · [Audio-only blog](https://www.heygen.com/blog/generate-audio-only-in-heygen) · [AI voice generator](https://www.heygen.com/tool/ai-voice-generator) · [Portuguese TTS](https://www.heygen.com/text-to-speech/portuguese) · [Starfish (legado)](https://docs.heygen.com/docs/starfish) · [OpenRouter HeyGen Voice](https://openrouter.ai/heygen/heygen-voice-1)
- Open-source: [Chatterbox](https://github.com/resemble-ai/chatterbox) · [Chatterbox pt-BR](https://huggingface.co/ResembleAI/Chatterbox-Multilingual-pt-br) · [NVIDIA Chatterbox card](https://docs.nvidia.com/ace-for-games/chatterbox-tts/nvigi-chatterbox-model-card.html) · [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) · [F5-TTS pt-br](https://huggingface.co/firstpixel/F5-TTS-pt-br) · [Kokoro VOICES](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) · [Piper voices](https://huggingface.co/rhasspy/piper-voices) · [Fish S2-Pro](https://huggingface.co/fishaudio/s2-pro) · [OpenAudio S1-mini](https://huggingface.co/fishaudio/openaudio-s1-mini) · [Orpheus multilingual](https://huggingface.co/collections/canopylabs/orpheus-multilingual-research-release) · [Higgs license discussion](https://huggingface.co/bosonai/higgs-audio-v2-tokenizer/discussions/8) · [IndexTTS 2.5](https://huggingface.co/indexteam/indextts-2.5) · [OmniVoice](https://huggingface.co/k2-fsa/OmniVoice) · [Supertonic](https://pypi.org/project/supertonic/1.2.2/) · [XTTS licensing discussion](https://github.com/coqui-ai/TTS/discussions/4145) · [Cekura: license review of 16 open TTS models (nov/2026)](https://www.cekura.ai/blogs/open-source-tts) · [STIL 2026 (UFMT)](https://aclanthology.org/2026.stil-1.29.pdf)
- Voice studios: [debpalash/VoiceStudio](https://github.com/debpalash/VoiceStudio) · [jamiepine/voicebox](https://github.com/jamiepine/voicebox) · [LatentForge/VoiceStudio](https://latentforge.github.io/VoiceStudio)
- Microsoft: [edge-tts](https://github.com/rany2/edge-tts) · [Q&A commercial use](https://learn.microsoft.com/en-us/answers/questions/2088770/are-opensource-edge-tts-free-for-commercial-use) · [Edge terms](https://explore.microsoft.com/en-us/edge/terms) · [Azure Speech pricing](https://azure.microsoft.com/en-us/pricing/details/speech/)
- Pagos: [ElevenLabs API pricing](https://elevenlabs.io/pricing/api) · [OpenAI pricing](https://developers.openai.com/api/docs/pricing) · [gpt-4o-mini-tts](https://developers.openai.com/api/docs/models/gpt-4o-mini-tts) · [gpt-transcribe](https://developers.openai.com/api/docs/models/gpt-transcribe) · [Deepgram pricing](https://deepgram.com/pricing) · [Google STT pricing](https://cloud.google.com/speech-to-text/pricing/)
- STT no navegador: [caniuse speech-recognition](https://caniuse.com/speech-recognition) · [WebKit 225298](https://bugs.webkit.org/show_bug.cgi?id=225298) · [WebKit 239816](https://bugs.webkit.org/show_bug.cgi?id=239816) · [Apple forum interimResults](https://developer.apple.com/forums/thread/775699) · [Chrome on-device Web Speech](https://groups.google.com/a/chromium.org/g/blink-dev/c/VNOok2dbmHM) · [MDN processLocally](https://developer.mozilla.org/docs/Web/API/SpeechRecognition/processLocally) · [whisper-web](https://github.com/xenova/whisper-web) · [transformers.js WebGPU](https://huggingface.co/docs/transformers.js/guides/webgpu) · [vad-web docs](https://docs.vad.ricky0123.com/user-guide/algorithm/) · [caniuse Opus](https://caniuse.com/opus)
- Nomes: [IBGE Nomes no Brasil (Censo 2022)](https://censo2022.ibge.gov.br/nomes) · [CNN Brasil ranking](https://www.cnnbrasil.com.br/nacional/brasil/ibge-revela-nomes-e-sobrenomes-mais-populares-do-brasil-veja-ranking/)
