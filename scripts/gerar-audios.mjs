// Gera os áudios de todas as falas fixas do roteiro com a HeyGen (heygen-voice-1), com cache.
// Só paga o que mudou: cada fala tem um hash (texto + voz + parâmetros); se o hash não mudou, pula.
//
// Uso:
//   node scripts/gerar-audios.mjs --dry               mostra quantas falas/caracteres (sem gastar nada)
//   node scripts/gerar-audios.mjs --guia nina --amostra 5   gera só 5 falas da Nina (teste de voz)
//   node scripts/gerar-audios.mjs                     gera tudo que falta, das duas vozes
//   node scripts/gerar-audios.mjs --refazer theo:nascimento.invalido.0,nina:email.pergunta.1   regera com outra semente (voz saiu errada)
//   node scripts/gerar-audios.mjs --teste             lote curto de revisão (public/audio-teste) + prototipos/revisao-vozes.html
//
// Saída: public/audio/<guia>/<chave>.<n>.mp3  +  public/audio/<guia>/manifest.json
// O manifest guarda duração e o instante de cada letra, para a legenda acompanhar a voz.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { listarFalas } from '../src/conversa/roteiro.ts'
import { paraFala } from '../src/conversa/fala.ts'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const args = process.argv.slice(2)
const opt = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? null : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true }
const DRY = !!opt('dry')
const AMOSTRA = opt('amostra') ? Number(opt('amostra')) : Infinity
const GUIAS = opt('guia') ? [opt('guia')] : ['nina', 'theo']
const MODELO = 'heygen-voice-1'
const VERSAO = 1 // incremente para forçar regerar tudo

const vozes = JSON.parse(readFileSync('scripts/vozes.json', 'utf8'))
// dicionário de pronúncia pt-BR (IPA) — ver scripts/pronuncias.json
const PRONUNCIAS = Object.fromEntries(Object.entries(JSON.parse(readFileSync('scripts/pronuncias.json', 'utf8'))).filter(([k]) => !k.startsWith('_')))
const TESTE = !!opt('teste')
const REFAZER = new Set(typeof opt('refazer') === 'string' ? opt('refazer').split(',') : [])
// falas que cobrem o que mais importa soar natural: abertura, perguntas, reação, número, nomes próprios, LGPD
const FALAS_TESTE = [
  'abertura.oi.0', 'abertura.proposta.0', 'abertura.antes_do_jogo.0', 'nome.pergunta.1', 'nascimento.pergunta.0',
  'nascimento.invalido.0', 'escolaridade.reacao.em_completo.0', 'cidade.reacao.jundiai.0', 'telefone.pergunta.0',
  'telefone.porque.0', 'email.pergunta.0', 'consentimento.pergunta.0', 'global.voltar_ao_ponto.0', 'global.preco.0', 'transicao.convite.0',
]
const KEY = process.env.HEYGEN_API_KEY
if (!DRY && !KEY) { console.error('Faltou HEYGEN_API_KEY em .env.local'); process.exit(1) }

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
let ultimaChamada = 0
async function tts(texto, voz, variante = 0) {
  // 30 req/min na HeyGen: mantemos ~25/min
  const espera = ultimaChamada + 2400 - Date.now()
  if (espera > 0) await esperar(espera)
  ultimaChamada = Date.now()
  const corpo = {
    model: MODELO, voice_id: voz.voice_id, text: texto, language: 'pt',
    ...(voz.seed != null && { seed: voz.seed + variante }),
    ...(voz.speed != null && { speed: voz.speed }),
    ...(voz.expressiveness_boost != null && { expressiveness_boost: voz.expressiveness_boost }),
    pronunciation_dictionary: voz.pronuncias ?? PRONUNCIAS,
    output_format: { encoding: 'mp3', sample_rate_hertz: 44100, bitrate_bps: 128000 },
    with_timestamps: true,
  }
  for (let tentativa = 1; ; tentativa++) {
    const r = await fetch('https://api.heygen.com/v3/models/audio/tts', {
      method: 'POST', headers: { 'X-Api-Key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo),
    })
    if (r.ok) return (await r.json()).data
    const erro = await r.text()
    if (r.status === 400 && corpo.with_timestamps && /timestamp/i.test(erro)) { delete corpo.with_timestamps; continue }
    // algumas falas quebram a inferência só quando pedimos os tempos por letra: tenta sem eles
    if (r.status >= 500 && corpo.with_timestamps && tentativa >= 2) { delete corpo.with_timestamps; continue }
    if ((r.status === 429 || r.status >= 500) && tentativa < 5) { await esperar(4000 * tentativa); continue }
    throw new Error(`HeyGen ${r.status}: ${erro}`)
  }
}

let totalCaracteres = 0
let geradas = 0
for (const guia of GUIAS) {
  const voz = vozes[guia]
  if (!DRY && !voz?.voice_id) { console.error(`Defina o voice_id de "${guia}" em scripts/vozes.json`); process.exit(1) }
  const pasta = `public/${TESTE ? 'audio-teste' : 'audio'}/${guia}`
  mkdirSync(pasta, { recursive: true })
  const caminhoManifest = `${pasta}/manifest.json`
  const manifest = existsSync(caminhoManifest) ? JSON.parse(readFileSync(caminhoManifest, 'utf8')) : {}

  const falas = listarFalas(guia).filter((f) => !f.dinamica && (!TESTE || FALAS_TESTE.includes(`${f.chave}.${f.indice}`))).slice(0, AMOSTRA)
  for (const f of falas) {
    const id = `${f.chave}.${f.indice}`
    const falado = paraFala(f.texto) // grafia que a voz pronuncia certo (a legenda continua com f.texto)
    // variante > 0 = regerada com outra semente porque a voz saiu errada (ver --refazer)
    const refazer = REFAZER.has(`${guia}:${id}`)
    const variante = (manifest[id]?.variante ?? 0) + (refazer ? 1 : 0)
    const hash = createHash('sha1').update(JSON.stringify(variante ? [VERSAO, MODELO, voz, falado, PRONUNCIAS, variante] : [VERSAO, MODELO, voz, falado, PRONUNCIAS])).digest('hex').slice(0, 10)
    // nome com hash: o CDN pode guardar para sempre e nunca toca um áudio velho
    const arquivo = `${id}.${hash.slice(0, 8)}.mp3`
    const antigo = manifest[id]?.arquivo
    if (manifest[id]?.hash === hash && antigo && existsSync(`${pasta}/${antigo}`)) {
      if (antigo !== arquivo) { renameSync(`${pasta}/${antigo}`, `${pasta}/${arquivo}`); manifest[id].arquivo = arquivo; writeFileSync(caminhoManifest, JSON.stringify(manifest)) }
      continue
    }
    totalCaracteres += f.texto.length
    if (DRY) { console.log(`[${guia}] ${id}: ${falado}`); continue }

    process.stdout.write(`[${guia}] ${id} … `)
    const d = await tts(falado, voz, variante)
    const audio = Buffer.from(await (await fetch(d.audio_url)).arrayBuffer())
    writeFileSync(`${pasta}/${arquivo}`, audio)
    // voz não precisa de 128 kbps: 64 kbps mono soa igual e pesa metade (celular agradece)
    const tmp = `${pasta}/${arquivo}.tmp.mp3`
    if (spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', `${pasta}/${arquivo}`, '-ac', '1', '-ar', '44100', '-b:a', '64k', tmp]).status === 0) renameSync(tmp, `${pasta}/${arquivo}`)
    // instante (ms) em que cada letra do texto começa a ser falada
    const letras = (d.original_characters ?? []).map((c) => Math.round(c.start_time * 1000))
    // letras = instante de cada letra do texto FALADO; o app mapeia proporcionalmente para a legenda
    if (antigo && antigo !== arquivo && existsSync(`${pasta}/${antigo}`)) unlinkSync(`${pasta}/${antigo}`)
    manifest[id] = { hash, arquivo, duracao: Math.round(d.duration * 1000), texto: f.texto, falado, letras: letras.length === falado.length ? letras : undefined, ...(variante && { variante }) }
    writeFileSync(caminhoManifest, JSON.stringify(manifest))
    geradas++
    console.log(`${d.duration.toFixed(1)}s`)
  }
  // falas que saíram do roteiro: apaga o áudio e a entrada
  if (!TESTE && AMOSTRA === Infinity && !DRY) {
    const vivas = new Set(falas.map((f) => `${f.chave}.${f.indice}`))
    for (const id of Object.keys(manifest)) if (!vivas.has(id)) {
      if (existsSync(`${pasta}/${manifest[id].arquivo}`)) unlinkSync(`${pasta}/${manifest[id].arquivo}`)
      delete manifest[id]
      console.log(`[${guia}] removida: ${id}`)
    }
    writeFileSync(caminhoManifest, JSON.stringify(manifest))
  }
}
if (TESTE && !DRY) {
  const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
  const blocos = ['nina', 'theo'].filter((g) => existsSync(`public/audio-teste/${g}/manifest.json`)).map((g) => {
    const man = JSON.parse(readFileSync(`public/audio-teste/${g}/manifest.json`, 'utf8'))
    return `<h2>${g === 'nina' ? 'Nina' : 'Theo'}</h2><ol>` + FALAS_TESTE.filter((id) => man[id]).map((id) =>
      `<li><p>${esc(man[id].texto)}</p><audio controls preload="none" src="/audio-teste/${g}/${man[id].arquivo}"></audio><code>${id} · ${(man[id].duracao / 1000).toFixed(1)}s</code></li>`).join('') + '</ol>'
  }).join('')
  const dic = Object.entries(PRONUNCIAS).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')
  writeFileSync('prototipos/revisao-vozes.html', `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Revisão das vozes</title>
<style>body{margin:0;background:#202020;color:#f5f5f5;font:15px/1.45 Inter,system-ui,sans-serif;padding:24px 16px;max-width:720px}h1{font-size:24px;margin:0 0 6px}h2{margin:28px 0 10px;font-size:18px}
ol{padding-left:20px;display:grid;gap:14px}li p{margin:0 0 6px}audio{width:100%;height:36px}code{font-size:11px;color:#6b6b6b}table{border-collapse:collapse;font-size:13px}td{padding:4px 10px;border-bottom:1px solid #333}</style>
<h1>Revisão das vozes</h1><p style="color:#a3a3a3">Ouça cada fala e anote o número das que soarem artificiais, com sotaque errado ou entonação estranha.</p>${blocos}
<h2>Dicionário de pronúncia aplicado (IPA)</h2><table>${dic}</table></html>`)
  console.log('Página de revisão: http://localhost:5180/prototipos/revisao-vozes.html')
}
const custo = (totalCaracteres / 1e6) * 30
console.log(`\n${DRY ? 'Faltam' : 'Geradas'} ${DRY ? '' : geradas + ' falas, '}${totalCaracteres} caracteres (≈ US$ ${custo.toFixed(2)} no pior preço, US$ 30/1M).`)
