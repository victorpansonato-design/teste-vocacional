/**
 * Câmera da HQ: cada quadro é a arte original, inteira, sem retoque. A câmera só enquadra.
 *
 * Coordenadas sempre em fração da arte (0..1), então pontos clicáveis e focos não dependem do
 * tamanho da tela. `z = 1` é o enquadramento "cobrir a tela" (como object-fit: cover); acima disso
 * aproxima. O centro pedido é limitado para nunca mostrar a borda da arte.
 */
export type Camera = { x: number; y: number; z: number }
export type Tela = { w: number; h: number }
export type Arte = { src: string; w: number; h: number }

/** Tamanho da arte em z = 1 (cobrindo a tela). */
export function cobrir(arte: Arte, tela: Tela) {
  const a = arte.w / arte.h
  return tela.w / tela.h > a ? { w: tela.w, h: tela.w / a } : { w: tela.h * a, h: tela.h }
}

/** Translação (px) e escala que põem o ponto (x, y) da arte no centro da tela. */
export function transformar(cam: Camera, arte: Arte, tela: Tela) {
  const caixa = cobrir(arte, tela)
  const z = Math.max(0.2, cam.z)
  const lw = caixa.w * z
  const lh = caixa.h * z
  let tx = tela.w / 2 - cam.x * lw
  let ty = tela.h / 2 - cam.y * lh
  // sem borda: a arte sempre cobre a tela (quando é maior que ela)
  if (lw >= tela.w) tx = Math.min(0, Math.max(tela.w - lw, tx))
  else tx = (tela.w - lw) / 2
  if (lh >= tela.h) ty = Math.min(0, Math.max(tela.h - lh, ty))
  else ty = (tela.h - lh) / 2
  return { caixa, tx, ty, z }
}

export const curvas = {
  linear: (t: number) => t,
  suave: (t: number) => 1 - Math.pow(1 - t, 3), // desacelera (chegada)
  entrada: (t: number) => t * t * t, // acelera (partida, "entrar" na porta)
  acelera: (t: number) => t * t, // acelera desde o começo (a mão puxa a porta e a câmera já anda)
  cinema: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  respiro: (t: number) => 1 - Math.pow(1 - t, 2),
}
export type Curva = keyof typeof curvas

export const misturar = (a: Camera, b: Camera, t: number): Camera => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  // zoom interpolado em escala logarítmica: a aproximação parece constante, não "acelerada"
  z: Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * t),
})
