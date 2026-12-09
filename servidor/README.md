# API (servidor)

Duas rotas, escritas no formato padrão da Web (`Request → Response`) em `rotas.ts`:

| Rota | O que faz |
|---|---|
| `GET /api/tts?g=<theo\|nina>&t=<texto>` | Gera a voz de uma fala **dinâmica** do roteiro (com nome, cidade, e-mail). Só aceita textos que batem com um modelo do roteiro (`src/conversa/validar-fala.ts`), para ninguém usar a rota para gastar créditos. Resposta imutável (o CDN guarda). |
| `POST /api/stt?campo=<pergunta>` (corpo `audio/wav`) | Transcreve a resposta falada: ElevenLabs Scribe v3 com termos-chave da pergunta (se `ELEVENLABS_API_KEY` existir), senão HeyGen `scribe-v2`. Limite: 25 s / 2,5 MB. |

As chaves ficam **só no servidor**: `HEYGEN_API_KEY` e `ELEVENLABS_API_KEY` (local: `.env.local`, que não vai para o git).

## Onde roda

- **Desenvolvimento / preview**: o `vite.config.ts` monta as mesmas rotas como middleware (`npm run dev`).
  As falas dinâmicas ficam em cache em `.cache/tts`.
- **Vercel**: `servidor/vercel/*.ts` são as funções. O `npm run build` (via `scripts/construir-api.mjs`) empacota cada
  uma num arquivo único `api/*.js` — sem imports relativos, que quebram em ESM na Vercel. Não edite `api/*.js` à mão.

## Deploy

1. Na Vercel, defina `HEYGEN_API_KEY` e `ELEVENLABS_API_KEY` (Production e Preview) e faça um novo deploy.
2. `vercel --prod` (ou push no GitHub com o projeto conectado). O `vercel.json` já define build, saída e cache dos áudios.
