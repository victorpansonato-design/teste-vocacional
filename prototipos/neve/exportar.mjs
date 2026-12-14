import { copyFile, readFile } from 'node:fs/promises'

// Never overwrite the playable export with a build missing the approved Lia.
const html = await readFile('dist/index.html', 'utf8')
for (const pose of ['partida', 'voo', 'troca', 'retorno', 'circuito', 'atelie', 'orbita']) {
  const art = await readFile(`texturas/${pose}.webp`, 'base64')
  if (!html.includes(art)) throw new Error(`Falta a arte aprovada da Lia em ${pose}.webp`)
}
await copyFile('dist/index.html', 'Altitude.html')
