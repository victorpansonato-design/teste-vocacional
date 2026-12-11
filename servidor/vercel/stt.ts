// Função da Vercel: POST /api/stt (ver servidor/rotas.ts)
// CUSTO ZERO por padrão: a transcrição paga (HeyGen/ElevenLabs) só roda se STT_SERVIDOR=1 estiver
// configurado de propósito. Sem isso, mesmo com a chave na Vercel, responde 503 e não gasta nada
// (o app ouve pelo reconhecimento grátis do navegador ou segue por texto).
import { rotaStt } from '../rotas.ts'

export function POST(req: Request) {
  const liberado = process.env.STT_SERVIDOR === '1'
  return rotaStt(req, liberado ? { heygen: process.env.HEYGEN_API_KEY, elevenlabs: process.env.ELEVENLABS_API_KEY } : undefined)
}
