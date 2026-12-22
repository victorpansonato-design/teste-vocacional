# Teste Vocacional — UniAnchieta

Teste vocacional conversado, mobile first, para o Grupo Anchieta. Um guia (Theo ou Nina) conduz a conversa por
**voz ou texto**, coleta os dados de contato e leva à abertura do teste vocacional e à escolha de personagem.

## Como rodar

```bash
npm install
# chaves (este arquivo não vai para o git)
echo HEYGEN_API_KEY=... > .env.local        # vozes do Theo e da Nina (+ transcrição de reserva)
echo ELEVENLABS_API_KEY=... >> .env.local   # transcrição mais precisa (opcional, recomendada)
npm run dev        # http://localhost:5180
npm test
npm run build      # build de produção (gera também api/*.js para a Vercel)
```

Use [a prévia local da Rota](http://localhost:5180/?rota) para testar o jogo direto, sem passar pelo cadastro.

Parâmetros úteis na URL: `?vinheta` (rever a vinheta), `?stt=servidor` / `?stt=navegador` (forçar o motor de
reconhecimento), `?medir` (ferramentas de medição de quadros).

## Teste rápido do Uni por um dia (`/uni`)

Mesma entrada (nome, guia, personagem) e mesmo resultado do jogo, sem a história: quinze perguntas por imagem, em 3 a
4 minutos. O código fica em `src/uni` e as perguntas, com os pesos do diagnóstico, em `src/uni/perguntas.ts`.
[Prévia do resultado](http://localhost:5180/uni?final=lia&perfil=saude). As fotos são do Pexels (autores em
`public/jogo/uni/creditos.json`); `python scripts/baixar-fotos-uni.py <id>` refaz uma delas. Os sons são gravações
CC0 montadas por `scripts/preparar-sons-uni.py` (fontes em `public/jogo/uni/som/creditos.json`).

## Estrutura

| Pasta | O quê |
|---|---|
| `src/telas` | Vinheta, Boas-vindas (carrossel de guias) e Conversa |
| `src/jogo` | Abertura, seleção de personagem e áudio do teste vocacional |
| `src/conversa` | `roteiro.ts` (todas as falas), `motor.ts` (quem conduz a conversa), `entender.ts` (interpreta respostas), `fala.ts` (grafia falada) |
| `src/voz` | `audio.ts` (toca a voz, mede volume), `ouvir.ts` (microfone em qualquer aparelho) |
| `src/components` | Orbe WebGL, ondas do microfone, balões, barra de voz |
| `servidor` | API `/api/tts` e `/api/stt` (ver `servidor/README.md`) |
| `scripts` | `gerar-audios.mjs` (gera as falas na HeyGen), `construir-api.mjs` (empacota a API) |
| `public/audio` | Falas pré-gravadas (nome com hash: o CDN guarda para sempre) |
| `docs/pesquisa` | Decisões de voz, orbe e microfone |

## Voz

- Todas as falas fixas são **pré-gravadas** (`node scripts/gerar-audios.mjs` gera só o que mudou).
  Uma fala saiu com pronúncia errada? `node scripts/gerar-audios.mjs --refazer theo:chave.0` regera com outra semente.
- Falas com nome/cidade/e-mail são geradas na hora pelo servidor, só se baterem com um modelo do roteiro.
- Pronúncia: `scripts/pronuncias.json` (IPA) e `src/conversa/fala.ts` (grafia falada: "Anchieta" → "Anxieta").

## Microfone

Em todos os aparelhos: gravação com detecção de fala + transcrição no servidor (ElevenLabs Scribe v3 com
termos-chave por pergunta; HeyGen como reserva). Detalhes e fontes: `docs/pesquisa/microfone.md`.

## Variáveis na Vercel

`HEYGEN_API_KEY` (obrigatória) e `ELEVENLABS_API_KEY` (recomendada), em Production e Preview. Sem a da HeyGen,
as falas com o nome da pessoa ficam mudas e a transcrição não funciona.

## Testes

- `src/conversa/*.test.ts`: interpretação de respostas reais (inclusive como o reconhecimento de voz escreve),
  conversas simuladas do começo ao fim e **fuzz de 800 conversas** com respostas aleatórias; cada fala é conferida
  contra o áudio gravado (texto idêntico), regras de escrita (sem duração, sem gênero) e "duas perguntas seguidas".
- `src/voz/ouvir.test.ts`: detector de fala (sala silenciosa, barulho, pausas) e WAV.
- `servidor/rotas.test.ts`: proteções da API.

## Celular

- O app ocupa sempre a **área visível** (`src/lib/viewport.ts`): com o teclado aberto no iPhone, a conversa
  encolhe acima dele (topo e abas recolhem, orbe fica pequeno) em vez de a página inteira ser empurrada.
- A página não rola nem dá zoom (pinça, toque duplo); só a conversa rola. Celular deitado pede para girar.
- Tocar na conversa **não** interrompe o guia. Rolar para cima para reler não é puxado de volta:
  aparece "Novas mensagens".
- Toques duplos e com dois dedos em "Começar", opções e "enviar" contam uma vez só.
- Microfone pausa com "Sair da conversa?" aberto e quando a pessoa sai do app; volta sozinho.
- Voltar do Android / gesto de voltar do iPhone abre "Sair da conversa?" em vez de sair do site.
- Ligação/Siri no meio da fala: a fala pausa e continua de onde parou (com "Toque para continuar ouvindo").
