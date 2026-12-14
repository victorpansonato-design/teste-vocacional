import { copyFile, readFile } from 'node:fs/promises'

// Audit an experimental Vite output without replacing the playable export.
const checkOnly = process.argv[2] === '--check'
const input = (checkOnly && process.argv[3]) || 'dist/index.html'
const html = await readFile(input, 'utf8')
const images = Array.from(html.matchAll(/data:image\/webp;base64,([\w+/=]+)/g), m => m[1])
const unique = new Set(images)
if (unique.size !== images.length) throw new Error('WebP duplicado na exportação offline')

// The approved sheets, the studio and the scenery must survive byte for byte.
for (const key of [
  'partida', 'voo', 'troca', 'retorno', 'circuito', 'atelie', 'orbita',
  'prisma', 'cosmos', 'travessia', 'vale', 'pins', 'rosto', 'capa', 'lia', 'arco', 'pinheiro',
]) {
  const art = await readFile(`texturas/${key}.webp`, 'base64')
  if (!unique.has(art)) throw new Error(`Falta a arte aprovada em ${key}.webp`)
}
console.log(`Altitude · ${unique.size} WebP únicos · ${Buffer.byteLength(html)} bytes`)
if (!checkOnly) await copyFile(input, 'Altitude.html')
