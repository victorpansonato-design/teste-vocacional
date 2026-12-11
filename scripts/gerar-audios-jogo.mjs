// Gera as falas da abertura do jogo (src/jogo/abertura/falas.ts) com a HeyGen, com cache por hash.
// Guarda também o instante de cada letra: a legenda anda com a voz e a boca da Lia é animada por ele.
//
// Uso:
//   node scripts/gerar-audios-jogo.mjs --dry        lista o que falta (sem gastar nada)
//   node scripts/gerar-audios-jogo.mjs              gera o que mudou
//   node scripts/gerar-audios-jogo.mjs --refazer lia:lia.close   regera com outra semente
//
// Saída: public/audio/abertura/<voz>/<chave>.<hash>.mp3 + manifest.json
// A Dona Cida (voz "cida") grava todas as falas de src/jogo/salas/falasCida.ts; a chave é o próprio texto.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { FALAS, legenda, vozesDa } from '../src/jogo/abertura/falas.ts'
import { paraFala } from '../src/conversa/fala.ts'
import { todasAsFalasDaCida } from '../src/jogo/salas/falasCida.ts'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const iRef = args.indexOf('--refazer')
const REFAZER = new Set(iRef >= 0 ? (args[iRef + 1] ?? '').split(',') : [])
const MODELO = 'heygen-voice-1'
const KEY = process.env.HEYGEN_API_KEY
if (!DRY && !KEY) { console.error('Faltou HEYGEN_API_KEY em .env.local'); process.exit(1) }

const vozes = JSON.parse(readFileSync('scripts/vozes.json', 'utf8'))
const PRONUNCIAS = Object.fromEntries(Object.entries(JSON.parse(readFileSync('scripts/pronuncias.json', 'utf8'))).filter(([k]) => !k.startsWith('_')))
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

let ultima = 0
async function tts(texto, voz, variante) {
  const espera = ultima + 2400 - Date.now()
  if (espera > 0) await esperar(espera)
  ultima = Date.now()
  const corpo = {
    model: MODELO, voice_id: voz.voice_id, text: texto, language: 'pt',
    seed: (voz.seed ?? 2026) + variante, ...(voz.speed != null && { speed: voz.speed }),
    pronunciation_dictionary: PRONUNCIAS,
    output_format: { encoding: 'mp3', sample_rate_hertz: 44100, bitrate_bps: 128000 },
    with_timestamps: true,
  }
  for (let t = 1; ; t++) {
    const r = await fetch('https://api.heygen.com/v3/models/audio/tts', {
      method: 'POST', headers: { 'X-Api-Key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
    })
    if (r.ok) return (await r.json()).data
    const erro = await r.text()
    if ((r.status === 429 || r.status >= 500) && t < 5) { await esperar(4000 * t); continue }
    throw new Error(`HeyGen ${r.status}: ${erro.slice(0, 300)}`)
  }
}

let geradas = 0
// [chave, voz, texto com marcações, legenda]: as falas do roteiro e as da Dona Cida
const pedidos = [
  ...Object.entries(FALAS).flatMap(([chave, fala]) => vozesDa(chave).map((v) => [chave, v, fala.texto, legenda(fala.texto)])),
  ...todasAsFalasDaCida().map((f) => [f.texto, 'cida', f.tom + f.texto, f.texto]),
]
const ARQ = (chave, voz) => (voz === 'cida' ? `cida-${createHash('sha1').update(chave).digest('hex').slice(0, 6)}` : chave)
{
  for (const [chave, nomeVoz, texto, textoLegenda] of pedidos) {
    const voz = vozes[nomeVoz]
    // personagem ainda sem voz escolhida: fica sem gravação (o jogo mostra a legenda no ritmo da fala)
    if (!voz) { console.log(`[${nomeVoz}] sem voz em scripts/vozes.json: ${chave} pulada`); continue }
    const pasta = `public/audio/abertura/${nomeVoz}`
    mkdirSync(pasta, { recursive: true })
    const caminho = `${pasta}/manifest.json`
    const manifest = existsSync(caminho) ? JSON.parse(readFileSync(caminho, 'utf8')) : {}
    const falado = paraFala(texto)
    const variante = (manifest[chave]?.variante ?? 0) + (REFAZER.has(`${nomeVoz}:${chave}`) ? 1 : 0)
    const hash = createHash('sha1').update(JSON.stringify([MODELO, voz, falado, PRONUNCIAS, variante])).digest('hex').slice(0, 8)
    const arquivo = `${ARQ(chave, nomeVoz)}.${hash}.mp3`
    if (manifest[chave]?.arquivo === arquivo && existsSync(`${pasta}/${arquivo}`)) continue
    if (DRY) { console.log(`[${nomeVoz}] ${chave}: ${falado}`); continue }

    process.stdout.write(`[${nomeVoz}] ${chave} … `)
    const d = await tts(falado, voz, variante)
    writeFileSync(`${pasta}/${arquivo}`, Buffer.from(await (await fetch(d.audio_url)).arrayBuffer()))
    const tmp = `${pasta}/${arquivo}.tmp.mp3`
    if (spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', `${pasta}/${arquivo}`, '-ac', '1', '-ar', '44100', '-b:a', '64k', tmp]).status === 0) renameSync(tmp, `${pasta}/${arquivo}`)
    // [letra, início ms, fim ms] de cada caractere do texto enviado (com as marcações, se a API as devolver)
    // a API devolve os tempos na ordem do texto enviado (com as marcações), sem o caractere: pegamos do texto
    const letras = (d.original_characters ?? []).map((c, i) => [falado[i] ?? '', Math.round(c.start_time * 1000), Math.round(c.end_time * 1000)])
    const antigo = manifest[chave]?.arquivo
    if (antigo && antigo !== arquivo && existsSync(`${pasta}/${antigo}`)) unlinkSync(`${pasta}/${antigo}`)
    manifest[chave] = { arquivo, duracao: Math.round(d.duration * 1000), legenda: textoLegenda, letras, ...(variante && { variante }) }
    writeFileSync(caminho, JSON.stringify(manifest))
    geradas++
    console.log(`${d.duration.toFixed(1)}s, ${letras.length} letras`)
  }
}
// falas da Dona Cida que saíram do jogo: some a gravação antiga
{
  const pasta = 'public/audio/abertura/cida'
  const caminho = `${pasta}/manifest.json`
  if (!DRY && existsSync(caminho)) {
    const atuais = new Set(todasAsFalasDaCida().map((f) => f.texto))
    const manifest = JSON.parse(readFileSync(caminho, 'utf8'))
    for (const [k, it] of Object.entries(manifest)) if (!atuais.has(k)) { if (existsSync(`${pasta}/${it.arquivo}`)) unlinkSync(`${pasta}/${it.arquivo}`); delete manifest[k] }
    writeFileSync(caminho, JSON.stringify(manifest))
  }
}
console.log(DRY ? 'ok (dry)' : `${geradas} falas geradas`)
