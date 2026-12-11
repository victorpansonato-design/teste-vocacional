// Função da Vercel: GET /api/tts (ver servidor/rotas.ts)
// CUSTO ZERO por padrão: falas geradas na hora (com nome, cidade…) ficam desligadas — o guia mostra
// essas frases só escritas. Só gera voz se FALA_DINAMICA=1 estiver configurado de propósito.
import { rotaTts } from '../rotas.ts'

export function GET(req: Request) {
  const liberado = process.env.FALA_DINAMICA === '1'
  return rotaTts(req, liberado ? process.env.HEYGEN_API_KEY : undefined)
}
