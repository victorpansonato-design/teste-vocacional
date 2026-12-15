import * as T from 'three'

export function texture(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function crown(c: CanvasRenderingContext2D, x: number, y: number, z: number, color = '#ffcc1c') {
  c.save()
  c.translate(x, y)
  c.scale(z, z)
  c.fillStyle = color
  c.fill(
    new Path2D(
      'M-50 -22 L-21 -6 L0 -40 L19 -6 L51 -26 L36 20 Q0 10 -37 20 Z M-34 27 Q0 17 34 27 L33 33 Q0 26 -33 33 Z',
    ),
  )
  c.restore()
}
export function spot(white: boolean) {
  return texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    const color = white ? '255,255,255' : '43,39,125'
    g.addColorStop(0, 'rgba(' + color + ',1)')
    g.addColorStop(0.38, 'rgba(' + color + ',.58)')
    g.addColorStop(1, 'rgba(' + color + ',0)')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
export function seedRandom(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export const flag = (dark: boolean) =>
  texture(256, 512, (c) => {
    c.fillStyle = dark ? '#14378c' : '#ffab00'
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(256, 0)
    c.lineTo(256, 512)
    c.lineTo(128, 444)
    c.lineTo(0, 512)
    c.fill()
    c.clip()
    c.fillStyle = dark ? '#1e55c4' : '#ffcf1d'
    c.fill(new Path2D('M0 340 L256 207 L256 310 L0 472Z M0 493 L256 331 L256 352 L0 523Z'))
    crown(c, 125, 195, 1.8, dark ? '#ffd625' : '#102e77')
  })
export const takeoff = (chapter: number) =>
  texture(384, 768, (c) => {
    c.scale(.75, .75)
    const [start, mid, end, trim, inset, flare] = [
      ['#2261d7','#193982','#6091ec','#ff8000','#ffe143','#56fffd'],
      ['#17c7f9','#3023a4','#139ece','#0a4fae','#67ffff','#b5ffff'],
      ['#6d219c','#280f69','#ac42be','#ea3487','#ffe38b','#ffdb70'],
    ][chapter]
    const g = c.createLinearGradient(0, 0, 0, 1024)
    g.addColorStop(0, start)
    g.addColorStop(0.6, mid)
    g.addColorStop(1, end)
    c.fillStyle = g
    c.fillRect(0, 0, 512, 1024)
    for (const x of [0, 476]) {
      c.fillStyle = trim
      c.fillRect(x, 0, 36, 1024)
      c.fillStyle = inset
      c.fillRect(x + 8, 0, 20, 1024)
    }
    c.shadowColor = flare
    c.shadowBlur = 22
    c.fillStyle = flare
    const seta = new Path2D([
      'M-150 130L0 0L150 130L150 212L0 90L-150 212Z',
      'M0 8L40 97L0 152L-40 97Z M-60 48L-151 150L-151 205L-46 126Z M60 48L151 150L151 205L46 126Z',
      'M-162 178L0 15L162 178L58 133L0 197L-58 133Z',
    ][chapter])
    for (let y = -12; y < 900; y += 215) {
      c.save()
      c.translate(256, y)
      c.fill(seta)
      c.restore()
    }
  })
