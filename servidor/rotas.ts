/**
 * Rotas da API no formato padrão da Web (Request → Response): rodam iguais no Vite (dev/preview)
 * e nas funções da Vercel (produção). Ver servidor/README.md.
 *
 *   GET  /api/tts?g=theo&t=Prazer%2C%20Lucas!   → { audio (mp3 base64), duracao, letras }
 *        Só aceita falas DINÂMICAS do roteiro (validarFalaDinamica). Resposta imutável: o CDN guarda.
 *   POST /api/stt   (corpo: audio/wav, mono)     → { texto }
 */
import { validarFalaDinamica } from '../src/conversa/validar-fala.ts'
import { ehGuia, falar, transcrever, type FalaGerada } from './heygen.ts'

export type CacheFalas = { ler(chave: string): Promise<FalaGerada | null>; gravar(chave: string, valor: FalaGerada): Promise<void> }

const json = (status: number, corpo: unknown, cache = 'no-store') =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache } })

export async function rotaTts(req: Request, chave: string | undefined, cache?: CacheFalas): Promise<Response> {
  if (req.method !== 'GET') return json(405, { erro: 'use GET' })
  const url = new URL(req.url)
  const guia = url.searchParams.get('g')
  const texto = url.searchParams.get('t') ?? ''
  if (!ehGuia(guia) || !validarFalaDinamica(texto)) return json(400, { erro: 'fala não permitida' })
  if (!chave) return json(503, { erro: 'voz indisponível' })
  const id = `${guia}:${texto}`
  try {
    const salvo = await cache?.ler(id)
    const fala = salvo ?? (await falar(chave, guia, texto))
    if (!salvo) await cache?.gravar(id, fala)
    // mesma frase + mesma voz = mesmo áudio: navegador e CDN podem guardar para sempre
    return json(200, fala, 'public, max-age=31536000, s-maxage=31536000, immutable')
  } catch (e) {
    console.error('[tts]', (e as Error).message)
    return json(502, { erro: 'voz indisponível' })
  }
}

/** Limites do áudio aceito: só fala curta (uma resposta), WAV PCM. */
const MAX_BYTES = 2_500_000
const MAX_SEGUNDOS = 25

export function lerCabecalhoWav(b: Uint8Array) {
  if (b.length < 44) return null
  const txt = (i: number) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3])
  if (txt(0) !== 'RIFF' || txt(8) !== 'WAVE') return null
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const canais = v.getUint16(22, true)
  const taxa = v.getUint32(24, true)
  const bytesPorSeg = v.getUint32(28, true)
  if (!canais || !taxa || !bytesPorSeg) return null
  return { canais, taxa, segundos: (b.length - 44) / bytesPorSeg }
}

export async function rotaStt(req: Request, chave: string | undefined): Promise<Response> {
  if (req.method !== 'POST') return json(405, { erro: 'use POST' })
  if (!chave) return json(503, { erro: 'transcrição indisponível' })
  const tamanho = Number(req.headers.get('content-length') ?? 0)
  if (tamanho > MAX_BYTES) return json(413, { erro: 'áudio longo demais' })
  const corpo = new Uint8Array(await req.arrayBuffer())
  if (corpo.length > MAX_BYTES) return json(413, { erro: 'áudio longo demais' })
  const wav = lerCabecalhoWav(corpo)
  if (!wav || wav.segundos > MAX_SEGUNDOS || wav.segundos < 0.2) return json(400, { erro: 'áudio inválido' })
  try {
    return json(200, { texto: await transcrever(chave, corpo) })
  } catch (e) {
    console.error('[stt]', (e as Error).message)
    return json(502, { erro: 'transcrição indisponível' })
  }
}
