// Função da Vercel: POST /api/stt (ver servidor/rotas.ts)
import { rotaStt } from '../rotas.ts'

export function POST(req: Request) {
  return rotaStt(req, { heygen: process.env.HEYGEN_API_KEY, elevenlabs: process.env.ELEVENLABS_API_KEY })
}
