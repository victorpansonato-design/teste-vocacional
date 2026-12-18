import circuito from './texturas/circuito.webp'
import atelie from './texturas/atelie.webp'
import orbita from './texturas/orbita.webp'
import prisma from './texturas/prisma.webp'
import cosmos from './texturas/cosmos.webp'
import troca from './texturas/troca.webp'
import { classica } from './conjuntos.ts'
import { frames, skins } from './poses.ts'
import { ideias, type Leitura, type Resultado } from './perfil.ts'

// A mesma máscara de tecido do material 3D (transicao.ts), para o cartão
// funcionar inclusive em navegadores que não conseguem criar um contexto WebGL.
const linear = Array.from({ length: 256 }, (_, i) =>
  i <= 10 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4,
)
const srgb = (v: number) => 255 * (v < 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)
function tingir(ctx: CanvasRenderingContext2D, etapa: number, cor: number) {
  if (!etapa || cor === etapa - 1) return
  const imagem = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
  const d = imagem.data
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    const r = linear[d[i]],
      g = linear[d[i + 1]],
      b = linear[d[i + 2]]
    const gruta = etapa === 1
    const m = gruta ? (Math.min(g, b) - r - 0.015) / 0.145 : (b - g - 0.008) / 0.102
    if (m <= 0) continue
    const t = Math.min(1, m)
    const peso = t * t * (3 - 2 * t) * (gruta ? 0.92 : 0.95)
    const [x, y, z] = gruta
      ? cor === 1
        ? [b, r, g * 0.76]
        : [r, b * 1.04, g * 0.34]
      : cor === 0
        ? [b, r * 0.55, g]
        : [g, b * 0.89, r * 0.39 + b]
    d[i] = srgb(r + (x - r) * peso)
    d[i + 1] = srgb(g + (y - g) * peso)
    d[i + 2] = srgb(b + (z - b) * peso)
  }
  ctx.putImageData(imagem, 0, 0)
}

export function equipamentos(dados: Resultado) {
  return [dados.respostas[0], [0, 2, 1][dados.respostas[3]], 2 - dados.respostas[6]]
}

export async function vestirLia(dados: Resultado, etapa: number) {
  const cor = equipamentos(dados)[etapa]
  const modelo = etapa === 0 ? cor : etapa + 2
  const figura = new Image()
  figura.src = classica ? troca : [circuito, atelie, orbita, prisma, cosmos][modelo]
  await figura.decode()
  const [x, y, r, b] = classica ? frames.troca[cor]! : skins[modelo][0]
  const tela = document.createElement('canvas')
  tela.width = r - x
  tela.height = b - y
  const c = tela.getContext('2d')!
  c.drawImage(figura, x, y, r - x, b - y, 0, 0, r - x, b - y)
  if (!classica) tingir(c, etapa, cor)
  return tela
}

// Só o resumo que cabe na prévia. Nada de nome, contatos, respostas ou ID da partida.
export async function cartao(dados: Resultado, perfil: Leitura, etapa: number): Promise<File> {
  const [figura] = await Promise.all([vestirLia(dados, etapa), document.fonts.ready])
  const tela = document.createElement('canvas')
  tela.width = 1080
  tela.height = 1920
  const c = tela.getContext('2d')!
  const ceu = c.createLinearGradient(0, 0, 640, 1920)
  ceu.addColorStop(0, '#074ece')
  ceu.addColorStop(0.54, '#5328a4')
  ceu.addColorStop(1, '#041538')
  c.fillStyle = ceu
  c.fillRect(0, 0, 1080, 1920)
  c.save()
  c.translate(540, 725)
  c.rotate(-0.21)
  c.strokeStyle = '#72fcfb'
  c.lineWidth = 12
  c.beginPath()
  c.ellipse(0, 0, 666, 190, 0, 0, Math.PI * 2)
  c.stroke()
  c.restore()
  for (let i = 1; i < 88; i++) {
    c.fillStyle = i % 3 ? '#ffffff90' : '#ffdf42'
    c.fillRect((i * 617) % 1080, (i * i * 71) % 1040, (i % 9) + 2, (i % 9) + 2)
  }
  const largura = (790 * figura.width) / figura.height
  c.drawImage(figura, (1080 - largura) / 2, 290, largura, 790)
  c.textAlign = 'center'
  function texto(msg: string, altura: number, tamanho: number, cor = '#fff') {
    c.font = tamanho > 70 ? 'italic 900 ' + tamanho + 'px "Barlow Condensed"' : '700 ' + tamanho + 'px Barlow'
    c.fillStyle = cor
    c.fillText(msg, 540, altura, 946)
  }
  texto('ROTA RADICAL     /     SNOWBOARD', 109, 43, '#ffdc37')
  texto('ALTITUDE', 282, 199)
  texto('MINHAS ESCOLHAS', 1150, 48, '#7dfffa')
  const nomes = perfil.destaques.map((d) => ideias[d.tipo][0])
  nomes.forEach((nome, i) => texto(nome, 1410 + (i - (nomes.length - 1) / 2) * 113, 112))
  texto(
    '3 PISTAS    /    8 ESCOLHAS' + (dados.somenteEscolhas ? '' : '    /    ' + dados.coroas + ' COROAS'),
    1755,
    45,
    '#ffdc37',
  )
  texto('UniAnchieta   •   Teste vocacional', 1843, 40)
  return new Promise((resolve, reject) =>
    tela.toBlob((blob) => {
      if (blob) resolve(new File([blob], 'minha-altitude.png', { type: 'image/png' }))
      else reject(new Error('Cartão indisponível'))
    }),
  )
}
