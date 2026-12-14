// Lista as vozes públicas em português da HeyGen e gera uma página local para ouvir as amostras.
// Uso:  node scripts/heygen-vozes.mjs        (lê HEYGEN_API_KEY de .env.local)
// Não consome créditos: só lista vozes e usa as amostras prontas da própria HeyGen.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const KEY = process.env.HEYGEN_API_KEY
if (!KEY) {
  console.error('Faltou a chave. Crie o arquivo .env.local com:  HEYGEN_API_KEY=sua_chave')
  process.exit(1)
}

async function listar(gender) {
  const vozes = []
  let token = null
  do {
    const q = new URLSearchParams({ type: 'public', language: 'pt', gender, limit: '100' })
    if (token) q.set('token', token)
    const r = await fetch(`https://api.heygen.com/v3/models/audio/voices?${q}`, { headers: { 'X-Api-Key': KEY } })
    if (!r.ok) throw new Error(`HeyGen ${r.status}: ${await r.text()}`)
    const j = await r.json()
    vozes.push(...j.data)
    token = j.has_more ? j.next_token : null
  } while (token)
  return vozes.filter((v) => v.status === 'ACTIVE')
}

// vozes da SUA conta (clones/criadas no HeyGen), que são as que vamos usar
async function listarPrivadas() {
  const vozes = []
  let token = null
  do {
    const q = new URLSearchParams({ type: 'private', limit: '100' })
    if (token) q.set('token', token)
    const r = await fetch(`https://api.heygen.com/v3/models/audio/voices?${q}`, { headers: { 'X-Api-Key': KEY } })
    if (!r.ok) throw new Error(`HeyGen ${r.status}: ${await r.text()}`)
    const j = await r.json()
    vozes.push(...j.data)
    token = j.has_more ? j.next_token : null
  } while (token)
  return vozes
}
const privadas = await listarPrivadas()
console.log('\nVOZES DA SUA CONTA:')
for (const v of privadas) console.log(`  ${v.name.padEnd(30)} ${v.voice_id}  ${v.mode}  ${v.status}  ${v.gender ?? ''} ${v.language ?? ''}`)
const [femininas, masculinas] = await Promise.all([listar('female'), listar('male')])
const ordenar = (vs) => vs.sort((a, b) => (b.locale === 'pt-BR') - (a.locale === 'pt-BR') || a.name.localeCompare(b.name))
ordenar(femininas)
ordenar(masculinas)

mkdirSync('docs', { recursive: true })
writeFileSync('docs/vozes-heygen.json', JSON.stringify({ privadas, femininas, masculinas }, null, 2))

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const linha = (v) => `
  <li><div><b>${esc(v.name)}</b><small>${esc(v.locale ?? v.language)} · ${esc((v.tags ?? []).join(', '))}</small>
  <code>${esc(v.voice_id)}</code></div>${v.preview_audio_url ? `<audio controls preload="none" src="${esc(v.preview_audio_url)}"></audio>` : '<em>sem amostra</em>'}</li>`
const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vozes HeyGen</title><style>
body{margin:0;background:#202020;color:#f5f5f5;font:15px/1.4 Inter,system-ui,sans-serif;padding:24px 16px}
h1{font-size:24px;margin:0 0 4px}p{color:#a3a3a3;margin:0 0 24px}h2{font-size:17px;margin:28px 0 8px}
ul{list-style:none;padding:0;margin:0;display:grid;gap:8px}li{background:#2a2a2a;border-radius:14px;padding:12px 14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}
small{display:block;color:#a3a3a3;font-size:12px}code{font-size:11px;color:#6b6b6b}audio{height:36px;max-width:100%}
</style><h1>Vozes em português (HeyGen)</h1><p>Amostras oficiais da HeyGen. pt-BR aparece primeiro. Copie o <code>voice_id</code> escolhido para scripts/vozes.json.</p>
<h2>Da sua conta (${privadas.length})</h2><ul>${privadas.map(linha).join('')}</ul>
<h2>Femininas públicas (${femininas.length})</h2><ul>${femininas.map(linha).join('')}</ul>
<h2>Masculinas públicas (${masculinas.length})</h2><ul>${masculinas.map(linha).join('')}</ul></html>`
mkdirSync('prototipos', { recursive: true })
writeFileSync('prototipos/vozes-heygen.html', html)
console.log(`${femininas.length} femininas, ${masculinas.length} masculinas → prototipos/vozes-heygen.html`)
