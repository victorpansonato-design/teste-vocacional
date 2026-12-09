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

## Decisão (implementada em `src/voz/ouvir.ts`)

Dois motores com a mesma interface:

1. **`navegador`** — Web Speech, só no **Chrome/Edge de Android e computador** (detectado por `navigator.userAgentData`).
   No Android as ondas são animadas pelos eventos do reconhecimento (o sistema ocupa o microfone).
2. **`servidor`** — grava a fala com detector de início/fim (energia + piso de ruído adaptativo), gera um WAV 16 kHz
   e envia para `/api/stt`, que transcreve com **HeyGen `scribe-v2`** (mesma chave da voz). Usado no iPhone, Safari,
   Firefox, apps embutidos e **automaticamente** se o `navegador` falhar (`network`, `service-not-allowed`, sessão surda).

Outras regras:
- **Half-duplex**: o microfone só abre na vez da pessoa e fecha logo depois (devolve o volume normal no iPhone).
- A voz do guia toca por **AudioBuffer** (não `<audio>`): mais confiável no iPhone fora de um toque.
- Permissão do microfone é pedida **no toque de "Começar"**; se negada, a conversa segue por texto.
- Microfone que não abre → "não consigo te ouvir" e texto. Transcrição que falha 2× → "minha audição oscilou" e texto.
- Forçar um motor para testes: `?stt=servidor` ou `?stt=navegador`.

## Latência medida (dez/2026)

- `navegador`: ~0,3 s após a pessoa parar de falar.
- `servidor` (scribe-v2): **3,0–4,8 s** por resposta (média 3,7 s em 40 chamadas), quase todo esse tempo é do serviço.
  Durante a espera aparece "Entendendo…" e um balão com reticências do lado da pessoa.
- Para reduzir no futuro: trocar o provedor em `servidor/heygen.ts` (`transcrever`) por um STT de baixa latência
  (ex.: Deepgram, OpenAI `gpt-4o-mini-transcribe`) — exige outra chave; a interface não muda.

## Precisa de teste em aparelho real antes do lançamento

iPhone com iOS 26 e 27 (Safari e tela inicial, chave do silencioso ligada e desligada), Android (Chrome e Samsung
Internet), Edge no Windows. Os testes automáticos (Chrome headless com microfone simulado) cobrem a lógica, não o hardware.
