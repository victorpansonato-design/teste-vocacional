import { afterEach, describe, expect, it, vi } from 'vitest'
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

describe('/api/stt: ElevenLabs primeiro, HeyGen de reserva', () => {
  const wav = () => codificarWav([new Float32Array(16000)], 16000) as BodyInit
  const pedido = (campo?: string) => new Request(`http://x/api/stt${campo ? `?campo=${campo}` : ''}`, { method: 'POST', body: wav() })
  type Chamada = { url: string; modelo?: string; termos: string[] }
  function simular(respostas: ((c: Chamada) => Response)[]) {
    const chamadas: Chamada[] = []
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      const form = init?.body instanceof FormData ? init.body : null
      const c = { url: String(url), modelo: form?.get('model_id') as string | undefined, termos: (form?.getAll('keyterms') ?? []) as string[] }
      chamadas.push(c)
      return respostas[Math.min(chamadas.length - 1, respostas.length - 1)](c)
    })
    return chamadas
  }
  afterEach(() => vi.unstubAllGlobals())

  it('usa o Scribe mais novo, com os termos da pergunta da cidade', async () => {
    const ch = simular([() => Response.json({ text: 'Moro em Cabreúva' })])
    const r = await rotaStt(pedido('cidade'), { elevenlabs: 'k', heygen: 'h' })
    expect(await r.json()).toEqual({ texto: 'Moro em Cabreúva', via: 'elevenlabs' })
    expect(ch[0].modelo).toBe('scribe_v3')
    expect(ch[0].termos).toContain('Cabreúva')
  })
  it('modelo ou termos não aceitos (400): tenta sem termos e depois o modelo anterior', async () => {
    const ch = simular([() => new Response('x', { status: 400 }), () => new Response('x', { status: 400 }), () => Response.json({ text: 'Itupeva' })])
    const r = await rotaStt(pedido('cidade'), { elevenlabs: 'k' })
    expect((await r.json()).texto).toBe('Itupeva')
    expect(ch.map((c) => [c.modelo, c.termos.length > 0])).toEqual([['scribe_v3', true], ['scribe_v3', false], ['scribe_v2', true]])
  })
  it('ElevenLabs fora do ar ou sem crédito: cai na HeyGen sem a pessoa perceber', async () => {
    const ch = simular([
      () => new Response('sem credito', { status: 402 }),
      () => Response.json({ data: { id: 't1', status: 'completed', text: 'Jundiaí' } }),
    ])
    const r = await rotaStt(pedido('cidade'), { elevenlabs: 'k', heygen: 'h' })
    expect(await r.json()).toEqual({ texto: 'Jundiaí', via: 'heygen' })
    expect(ch[1].url).toContain('api.heygen.com')
  })
})
