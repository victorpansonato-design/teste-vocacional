/**
 * Chamadas à HeyGen feitas SÓ no servidor (a chave nunca vai para o navegador).
 * - falar(): voz dinâmica (frases com o nome, a cidade…) com a mesma voz do roteiro gravado.
 * - transcrever(): fala da pessoa → texto (scribe-v2), para iPhone/Safari/Firefox, onde o
 *   reconhecimento do navegador não é confiável (ver docs/pesquisa/microfone.md).
 */
import { paraFala } from '../src/conversa/fala.ts'
import VOZES from '../scripts/vozes.json' with { type: 'json' }
import PRONUNCIAS_BRUTAS from '../scripts/pronuncias.json' with { type: 'json' }

const API = 'https://api.heygen.com'
export const PRONUNCIAS = Object.fromEntries(Object.entries(PRONUNCIAS_BRUTAS).filter(([k]) => !k.startsWith('_')))
export type GuiaVoz = keyof typeof VOZES
export const ehGuia = (g: unknown): g is GuiaVoz => typeof g === 'string' && Object.hasOwn(VOZES, g)

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

export type FalaGerada = { audio: string; duracao: number; letras?: number[] }

/** Texto → mp3 (base64) + instante de cada letra, para a legenda acompanhar a voz. */
export async function falar(chave: string, guia: GuiaVoz, texto: string): Promise<FalaGerada> {
  const voz = VOZES[guia]
  const falado = paraFala(texto)
  const corpo: Record<string, unknown> = {
    // turbo: ~1–2 s em vez de 3–8 s; as falas dinâmicas são curtas e acontecem no meio da conversa
    model: 'heygen-voice-1-turbo', voice_id: voz.voice_id, text: falado, language: 'pt',
    seed: voz.seed, speed: voz.speed, pronunciation_dictionary: PRONUNCIAS,
    output_format: { encoding: 'mp3', sample_rate_hertz: 44100, bitrate_bps: 64000 }, with_timestamps: true,
  }
  for (let tentativa = 1; ; tentativa++) {
    const r = await fetch(`${API}/v3/models/audio/tts`, {
      method: 'POST', headers: { 'X-Api-Key': chave, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
    })
    if (r.ok) {
      const d = ((await r.json()) as { data: { audio_url: string; duration: number; original_characters?: { start_time: number }[] } }).data
      const mp3 = Buffer.from(await (await fetch(d.audio_url)).arrayBuffer())
      const letras = (d.original_characters ?? []).map((c) => Math.round(c.start_time * 1000))
      return { audio: mp3.toString('base64'), duracao: Math.round(d.duration * 1000), letras: letras.length === falado.length ? letras : undefined }
    }
    // algumas frases quebram a inferência só quando pedimos os tempos por letra
    if (r.status >= 500 && corpo.with_timestamps) { delete corpo.with_timestamps; continue }
    if ((r.status === 429 || r.status >= 500) && tentativa < 3) { await esperar(700 * tentativa); continue }
    throw new Error(`heygen tts ${r.status}`)
  }
}

/** Áudio WAV → texto em português. */
export async function transcrever(chave: string, wav: Uint8Array): Promise<string> {
  const corpo = JSON.stringify({
    model: 'scribe-v2', language: 'pt', diarize: false, word_timestamps: false,
    audio: { type: 'base64', media_type: 'audio/wav', data: Buffer.from(wav).toString('base64') },
  })
  const idem = crypto.randomUUID()
  type Resposta = { id: string; status: 'pending' | 'completed' | 'failed'; text?: string | null; failure_code?: string }
  for (let tentativa = 1; ; tentativa++) {
    const r = await fetch(`${API}/v3/audio/transcriptions`, {
      method: 'POST', headers: { 'X-Api-Key': chave, 'Content-Type': 'application/json', 'Idempotency-Key': idem }, body: corpo,
    })
    if (r.ok) {
      let d = ((await r.json()) as { data: Resposta }).data
      // normalmente já volta "completed"; se não, consulta até ficar pronto
      for (let i = 0; d.status === 'pending' && i < 30; i++) {
        await esperar(350)
        const g = await fetch(`${API}/v3/audio/transcriptions/${encodeURIComponent(d.id)}`, { headers: { 'X-Api-Key': chave } })
        if (g.ok) d = ((await g.json()) as { data: Resposta }).data
      }
      if (d.status !== 'completed') throw new Error(`heygen stt ${d.status} ${d.failure_code ?? ''}`)
      return limparTranscricao(d.text ?? '')
    }
    if ((r.status === 429 || r.status >= 500 || r.status === 409) && tentativa < 3) { await esperar(500 * tentativa); continue }
    throw new Error(`heygen stt ${r.status}`)
  }
}

/** Tira marcações de som ("(risos)", "[música]") que o transcritor às vezes inclui. */
export function limparTranscricao(t: string) {
  return t.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim()
}
