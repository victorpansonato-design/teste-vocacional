/// <reference types="vitest/config" />
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import { createHash } from 'node:crypto'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import { rotaStt, rotaTts, type CacheFalas } from './servidor/rotas.ts'

/** Cache em disco das falas dinâmicas no desenvolvimento (em produção quem guarda é o CDN da Vercel). */
function cacheEmDisco(pasta: string): CacheFalas {
  mkdirSync(pasta, { recursive: true })
  const arq = (k: string) => path.join(pasta, createHash('sha1').update(k).digest('hex').slice(0, 16) + '.json')
  return {
    async ler(k) { return existsSync(arq(k)) ? JSON.parse(readFileSync(arq(k), 'utf8')) : null },
    async gravar(k, v) { writeFileSync(arq(k), JSON.stringify(v)) },
  }
}

/** Adapta o middleware do Node (Vite) para as rotas no formato Request → Response (as mesmas da Vercel). */
function adaptar(rota: (r: Request) => Promise<Response>): Connect.NextHandleFunction {
  return (req: IncomingMessage, res: ServerResponse) => {
    void (async () => {
      const partes: Buffer[] = []
      for await (const p of req) partes.push(p as Buffer)
      const corpo = partes.length ? Buffer.concat(partes) : undefined
      const url = `http://${req.headers.host ?? 'localhost'}${(req as Connect.IncomingMessage).originalUrl ?? req.url}`
      const pedido = new Request(url, {
        method: req.method,
        headers: req.headers as Record<string, string>,
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : corpo,
      })
      const resposta = await rota(pedido)
      res.statusCode = resposta.status
      resposta.headers.forEach((v, k) => res.setHeader(k, v))
      res.end(Buffer.from(await resposta.arrayBuffer()))
    })().catch((e) => { res.statusCode = 500; res.end(String(e)) })
  }
}

/** /api/tts e /api/stt no dev e no preview — a chave da HeyGen fica no servidor. */
function apiLocal(chave: string | undefined, chaveElevenLabs: string | undefined): Plugin {
  const cache = cacheEmDisco(path.join(import.meta.dirname, '.cache/tts'))
  const montar = (m: Connect.Server) => {
    m.use('/api/tts', adaptar((r) => rotaTts(r, chave, cache)))
    m.use('/api/stt', adaptar((r) => rotaStt(r, { heygen: chave, elevenlabs: chaveElevenLabs })))
  }
  return { name: 'api-local', configureServer: (s) => montar(s.middlewares), configurePreviewServer: (s) => montar(s.middlewares) }
}

// O arquivo distribuído avulso continua autocontido. Na web, o histórico e o
// modo texto podem abrir sem baixar as folhas 3D. Cada imagem é cacheável.
function altitudeWeb(): Plugin {
  return {
    name: 'altitude-web',
    apply: 'build',
    enforce: 'pre',
    load(id) {
      if (!id.endsWith('/prototipos/neve/Altitude.html?url&no-inline')) return
      const origem = id.split('?')[0]
      this.addWatchFile(origem)
      const html = readFileSync(origem, 'utf8').replace(/data:image\/webp;base64,([\w+/=]+)/g, (_, base64: string) => {
        const source = Buffer.from(base64, 'base64')
        const hash = createHash('sha256').update(source).digest('hex').slice(0, 20)
        const fileName = 'assets/neve/' + hash + '.webp'
        this.emitFile({ type:'asset', fileName, source })
        return './neve/' + hash + '.webp'
      })
      const ref = this.emitFile({ type:'asset', name:'Altitude.html', source:html })
      return 'export default import.meta.ROLLUP_FILE_URL_' + ref
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, '')
  return {
    plugins: [altitudeWeb(), react(), tailwindcss(), apiLocal(env.HEYGEN_API_KEY, env.ELEVENLABS_API_KEY)],
    resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
    server: {
      host: true,
      port: 5180,
      strictPort: true,
      // áudios gerados durante o uso não devem recarregar a página
      watch: { ignored: ['**/public/audio-teste/**', '**/public/sfx/**', '**/.cache/**', '**/api/**'] },
    },
    preview: { port: 5181, strictPort: true },
    test: { include: ['src/**/*.test.ts', 'servidor/**/*.test.ts'] },
  }
})
