# Pesquisa: microfone e reconhecimento de fala no navegador (dez/2026)

Objetivo: a pessoa responde falando, em **iPhone, Android e computador**, com ondas sonoras ao vivo enquanto fala.

## O que descobrimos

| Plataforma | Web Speech API (`webkitSpeechRecognition`) | `getUserMedia` junto com o reconhecimento |
|---|---|---|
| **iPhone (iOS 26/27)** | Só a **1ª sessão** por abertura do Safari funciona; as seguintes ficam "surdas" (bug WebKit 321436, aberto). Vale também para Chrome do iPhone e apps de tela inicial. Exige Siri/Ditado ativado. | Não usar: o microfone do medidor fica mudo e o som do site cai para "volume de ligação". |
| **Apps (Instagram, WhatsApp…)** | Falha com `service-not-allowed` (o app precisa declarar permissão de fala). | `getUserMedia` às vezes também falha. |
| **Android (Chrome)** | Funciona bem, rápido, com texto parcial. Faz um "bip" do sistema a cada início. | **Conflita**: o sistema entrega o microfone para um só; o outro recebe silêncio. |
| **Computador (Chrome)** | Funciona bem. | Funciona ao mesmo tempo. |
| **Edge** | Existe, mas quebra de tempos em tempos com erro `network`. | — |
| **Safari Mac / Firefox / Brave / Opera** | Instável ou inexistente. | — |

Fontes principais: bugs.webkit.org/show_bug.cgi?id=321436, bugs.webkit.org/show_bug.cgi?id=236219 (volume),
source.android.com/docs/core/audio/concurrent, caniuse.com/speech-recognition, MDN Audio Session API.

## Decisão (atualizada em 09/12/2026, implementada em `src/voz/ouvir.ts` e `servidor/`)

**Em todos os aparelhos**: gravação com detector de início/fim de fala (energia + piso de ruído adaptativo) →
WAV 16 kHz → `/api/stt?campo=<pergunta>` → transcrição no servidor.

- O reconhecimento do navegador (Web Speech) **não é mais o padrão**: entende pior (nomes, cidades), corta a resposta
  na primeira pausa e é instável fora do Chrome. Continua disponível para teste com `?stt=navegador`.
- **Transcritor**: **ElevenLabs Scribe v3** (`scribe_v3`, com termos-chave por pergunta — ex.: lista de cidades da
  região na pergunta da cidade), quando `ELEVENLABS_API_KEY` existe. Se a ElevenLabs falhar ou não houver chave,
  cai sozinho para a **HeyGen `scribe-v2`** (mesma chave da voz).
- Fim da resposta: 1,2 s de silêncio (1,7 s em nome, data, telefone, e-mail e cidade — onde as pessoas pausam).
- **Half-duplex**: o microfone só abre na vez da pessoa e fecha logo depois (devolve o volume normal no iPhone).
- A voz do guia toca por **AudioBuffer** e **sempre** (também no modo texto). Se o iPhone travar o áudio, a fala
  espera um toque em "Toque para continuar ouvindo" em vez de sair muda.
- Microfone que não abre → "não consigo te ouvir" e texto. Transcrição que falha 2× → "minha audição oscilou" e texto.

### Por que ElevenLabs Scribe (pesquisa de dez/2026)

| Opção | Português | Observação |
|---|---|---|
| **ElevenLabs Scribe v3 / v3 Live** | Scribe v2 já era o melhor em pt (WER 2,83% no Open ASR; 5,01% na tabela da AssemblyAI); v3 promete −27% de erros | termos-chave (até 1000), streaming com token de uso único (~0,08 s) |
| AssemblyAI Sync `universal-3-6-pro` | FLEURS 5,5 / CV 4,9 (dados do fornecedor) | melhor contexto em texto livre (`prompt`), uma chamada HTTP |
| Microsoft MAI-Transcribe-2.5 | sem número em pt publicado | mais barato; vale teste A/B |
| HeyGen `scribe-v2` | mesmo modelo da geração anterior | sem termos-chave; ~3,5 s por resposta (sobrecarga da HeyGen) |
| Deepgram Nova-3, Azure clássico, Gladia | piores em pt (WER 9–14%) | — |

Próximo passo possível: streaming (Scribe v3 Live) para o texto aparecer enquanto a pessoa fala.

## Latência medida

- HeyGen `scribe-v2`: 3,0–5,0 s por resposta (média ~3,9 s).
- ElevenLabs direto: a medir quando a chave estiver configurada (o fornecedor indica fração de segundo).

## Precisa de teste em aparelho real antes do lançamento

iPhone com iOS 26 e 27 (Safari e tela inicial, chave do silencioso ligada e desligada), Android (Chrome e Samsung
Internet), Edge no Windows. Os testes automáticos (Chrome headless com microfone simulado) cobrem a lógica, não o hardware.
