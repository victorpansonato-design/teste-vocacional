import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
await mkdir('texturas', { recursive: true })
for (const name of [
  'vale',
  'pinheiro',
  'lia',
  'pins',
  'rosto',
  'arte/ciclo',
  'arte/troca',
  'arte/voo',
  'arte/pista',
  'arte/curva',
  'arte/arco',
  'arte/capa',
  'arte/retorno',
  'arte/partida',
  'arte/circuito',
  'arte/atelie',
  'arte/orbita',
  'arte/prisma',
  'arte/cosmos',
]) {
  const key = name.split('/').pop()
  if (process.argv.length > 2 && !process.argv.slice(2).includes(key)) continue
  const source = sharp(name + '.png')
  const { width, height, hasAlpha } = await source.metadata()
  console.log(key, width, height, hasAlpha)
  if (key === 'lia') source.resize({ height: 300 })
  if (key === 'pinheiro') source.resize({ height: 800 })
  if (key === 'pins') source.resize({ width: 864 })
  if (key === 'partida') source.resize({ height: 860 })
  await source
    .webp({ quality: 93, alphaQuality: 100, smartSubsample: true, effort: 5 })
    .toFile('texturas/' + key + '.webp')
}
