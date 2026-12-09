import { describe, expect, it } from 'vitest'
import { codificarWav } from '../src/voz/ouvir'
import { rotaStt, rotaTts } from './rotas'

const tts = (q: string, chave?: string) => rotaTts(new Request(`http://x/api/tts?${q}`), chave)

describe('/api/tts', () => {
  it('recusa texto que não é fala do roteiro (proteção dos créditos)', async () => {
    for (const t of ['Compre bitcoin agora', 'Prazer, Lucas! E mais um monte de texto', '', 'Oi! Prazer, eu sou a Nina.']) {
      expect((await tts(`g=theo&t=${encodeURIComponent(t)}`, 'chave')).status).toBe(400)
    }
  })
  it('recusa guia desconhecido e método errado', async () => {
    expect((await tts(`g=hacker&t=${encodeURIComponent('Prazer, Lucas!')}`, 'chave')).status).toBe(400)
    expect((await rotaTts(new Request('http://x/api/tts', { method: 'POST' }), 'chave')).status).toBe(405)
  })
  it('sem chave configurada: 503 (o app segue só com legenda)', async () => {
    expect((await tts(`g=nina&t=${encodeURIComponent('Prazer, Lucas!')}`)).status).toBe(503)
  })
})

describe('/api/stt', () => {
  const post = (body: BodyInit, chave = 'chave') => rotaStt(new Request('http://x/api/stt', { method: 'POST', body }), chave)
  it('recusa o que não é WAV, áudio curto demais ou longo demais', async () => {
    expect((await post('lixo')).status).toBe(400)
    expect((await post(codificarWav([new Float32Array(1000)], 16000) as BodyInit)).status).toBe(400) // 0,06 s
    expect((await post(codificarWav([new Float32Array(16000 * 30)], 16000) as BodyInit)).status).toBe(400) // 30 s
  })
  it('só POST', async () => {
    expect((await rotaStt(new Request('http://x/api/stt'), 'chave')).status).toBe(405)
  })
})
