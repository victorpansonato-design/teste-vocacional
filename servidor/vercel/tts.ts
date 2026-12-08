// Função da Vercel: GET /api/tts (ver servidor/rotas.ts)
import { rotaTts } from '../rotas.ts'

export function GET(req: Request) {
  return rotaTts(req, process.env.HEYGEN_API_KEY)
}
