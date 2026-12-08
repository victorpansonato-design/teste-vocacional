// Gera variações de falas problemáticas para comparar de ouvido e escolher a mais natural.
// Uso: node scripts/variantes.mjs   →  http://localhost:5180/prototipos/variantes-voz.html
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const KEY = process.env.HEYGEN_API_KEY
const vozes = JSON.parse(readFileSync('scripts/vozes.json', 'utf8'))
const PRONUNCIAS = Object.fromEntries(Object.entries(JSON.parse(readFileSync('scripts/pronuncias.json', 'utf8'))).filter(([k]) => !k.startsWith('_')))

// [grupo, guia, rótulo, texto enviado à voz]
const VARIANTES = [
  ['Abertura da Nina (o "Nina" soava "Niná")', 'nina', 'A', 'Oi! Aqui é a Nina, prazer.'],
  ['Abertura da Nina (o "Nina" soava "Niná")', 'nina', 'B', 'Oi, tudo bem? Eu sou a Nina, sua guia.'],
  ['Abertura da Nina (o "Nina" soava "Niná")', 'nina', 'C', 'Oi! Eu sou a Nína.'],
  ['Abertura da Nina (o "Nina" soava "Niná")', 'nina', 'D', 'Oi! Prazer, eu sou a Nina.'],
  ['Abertura do Theo (o "E aí" saía torto)', 'theo', 'A', 'Eaí! Eu sou o Theo.'],
  ['Abertura do Theo (o "E aí" saía torto)', 'theo', 'B', 'Eae! Aqui é o Theo.'],
  ['Abertura do Theo (o "E aí" saía torto)', 'theo', 'C', 'Eaí, tudo certo? Eu sou o Théo.'],
  ['Abertura do Theo (o "E aí" saía torto)', 'theo', 'D', 'Eae, beleza? Aqui é o Théo, seu guia.'],
  ['"Anchieta" (saía "Antchiéta")', 'nina', 'A', 'Então a Anxiéta é praticamente sua vizinha.'],
  ['"Anchieta" (saía "Antchiéta")', 'nina', 'B', 'Então a Anxieta é praticamente sua vizinha.'],
  ['"Anchieta" (saía "Antchiéta")', 'nina', 'C', 'Então a <pron ipa="ɐ̃ʃiˈɛtɐ">Anchieta</pron> é praticamente sua vizinha.'],
  ['"Anchieta" (saía "Antchiéta")', 'theo', 'A', 'Então a Anxiéta é praticamente sua vizinha.'],
  ['"Anchieta" (saía "Antchiéta")', 'theo', 'B', 'Então a Anxieta é praticamente sua vizinha.'],
  ['"Anchieta" (saía "Antchiéta")', 'theo', 'C', 'Então a <pron ipa="ɐ̃ʃiˈɛtɐ">Anchieta</pron> é praticamente sua vizinha.'],
  ['"WhatsApp" (saía "whotip")', 'nina', 'A', 'Qual é o seu uatsápi, com DDD?'],
  ['"WhatsApp" (saía "whotip")', 'nina', 'B', 'Qual é o seu uótsápi, com dê dê dê?'],
  ['"WhatsApp" (saía "whotip")', 'nina', 'C', 'Me passa seu zap, com DDD?'],
  ['"WhatsApp" (saía "whotip")', 'theo', 'A', 'Qual é o seu uatsápi, com DDD?'],
  ['"WhatsApp" (saía "whotip")', 'theo', 'B', 'Qual é o seu uótsápi, com dê dê dê?'],
  ['"WhatsApp" (saía "whotip")', 'theo', 'C', 'Me passa seu zap, com DDD?'],
]

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync('public/audio-teste/variantes', { recursive: true })
const feitas = []
for (const [grupo, guia, rotulo, texto] of VARIANTES) {
  const v = vozes[guia]
  const arquivo = `${guia}-${grupo.slice(0, 12).replace(/\W+/g, '')}-${rotulo}.mp3`
  let ok = false
  if (existsSync(`public/audio-teste/variantes/${arquivo}`)) { feitas.push({ grupo, guia, rotulo, texto, arquivo }); continue }
  for (let t = 1; t <= 4 && !ok; t++) {
    const r = await fetch('https://api.heygen.com/v3/models/audio/tts', {
      method: 'POST', headers: { 'X-Api-Key': KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'heygen-voice-1', voice_id: v.voice_id, text: texto, language: 'pt', seed: v.seed, speed: v.speed,
        pronunciation_dictionary: PRONUNCIAS, output_format: { encoding: 'mp3', sample_rate_hertz: 44100, bitrate_bps: 128000 } }),
    })
    if (r.ok) {
      const d = (await r.json()).data
      writeFileSync(`public/audio-teste/variantes/${arquivo}`, Buffer.from(await (await fetch(d.audio_url)).arrayBuffer()))
      feitas.push({ grupo, guia, rotulo, texto, arquivo })
      console.log(`ok  ${guia} ${rotulo}  ${texto}`)
      ok = true
    } else {
      const e = await r.text()
      console.log(`erro ${r.status} ${guia} ${rotulo}: ${e.slice(0, 120)}`)
      if (r.status === 400) break
      await esperar(3000 * t)
    }
    await esperar(2300)
  }
}

const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
const grupos = [...new Set(feitas.map((f) => f.grupo))]
writeFileSync('prototipos/variantes-voz.html', `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Variações de voz</title>
<style>body{margin:0;background:#202020;color:#f5f5f5;font:15px/1.45 Inter,system-ui,sans-serif;padding:24px 16px;max-width:720px}h1{font-size:24px;margin:0 0 6px}h2{margin:28px 0 10px;font-size:17px}
ul{list-style:none;padding:0;display:grid;gap:12px}li{background:#2a2a2a;border-radius:14px;padding:12px 14px}b{font-size:18px;margin-right:8px}audio{width:100%;height:36px;margin-top:6px}small{color:#8b8b8b}</style>
<h1>Escolha a melhor de cada</h1><p style="color:#a3a3a3">Me diga a letra que soar mais natural em cada grupo (ex.: "Nina B, Theo A, Anchieta A").</p>
${grupos.map((g) => `<h2>${esc(g)}</h2><ul>${feitas.filter((f) => f.grupo === g).map((f) => `<li><b>${f.guia === 'nina' ? 'Nina' : 'Theo'} ${f.rotulo}</b><small>${esc(f.texto)}</small><audio controls preload="none" src="/audio-teste/variantes/${f.arquivo}"></audio></li>`).join('')}</ul>`).join('')}</html>`)
console.log('\nhttp://localhost:5180/prototipos/variantes-voz.html')
