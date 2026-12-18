import * as T from 'three'
import { curve, grade, halfRoad, type Run } from './run.ts'
import { Trecho } from './travessia.ts'

// Neon tubes in the festival bunting, in the original answer order (the
// flying companion has a different permutation). Local units span -5..5.
const estrela = [0, 5, 1, 2, 5, 2, 2, 0, 3, -4, 0, -2, -3, -4, -2, 0, -5, 2, -1, 2, 0, 5]
const antena = [
  [-2, -5, 0, 2, 2, -5],
  [-3, -1, -4, 2, -3, 5],
  [3, -1, 4, 2, 3, 5],
  [-1, 2, 1, 2],
]
const grupo = [
  [-5, -3, -4, 0, -2, 0, -1, -3],
  [-3, 2, -3, 3],
  [-2, -3, -1, 1, 1, 1, 2, -3],
  [0, 3, 0, 4],
  [1, -3, 2, 0, 4, 0, 5, -3],
  [3, 2, 3, 3],
]
const caixa = [-4, 3, 4, 3, 4, -4, -4, -4, -4, 3]
const letreiros = [
  // Festa das Luzes. The first choice also lights the village itself.
  [
    [
      [0, 5, 0, 3],
      [-2, 3, 2, 3, 3, 0, 2, -3, -2, -3, -3, 0, -2, 3],
      [0, -3, 0, -5],
    ],
    [estrela],
    grupo,
  ],
  // Radio waveform, speech balloon, playlist.
  [
    [[-5, 0, -3, 0, -2, 3, 0, -4, 2, 4, 3, 0, 5, 0]],
    [
      [-4, 3, 4, 3, 4, -2, 0, -2, -3, -4, -3, -2, -4, -2, -4, 3],
      [-2, 1, 2, 1],
    ],
    [
      [-4, 3, 0, 3],
      [-4, 0, 0, 0],
      [-4, -3, -2, -3],
      [1, -2, 3, -2, 3, 3, 5, 2],
    ],
  ],
  // Film, calendar and guides.
  [
    [
      [-5, -3, 1, -3, 1, 3, -5, 3, -5, -3],
      [1, 1, 5, 3, 5, -3, 1, -1],
    ],
    [caixa, [-4, 1, 4, 1], [-2, 2, -2, 5], [2, 2, 2, 5], [-2, -1, 0, -2, 2, 0]],
    grupo,
  ],
  // Conductor's wand, refraction, and stage lights.
  [
    [
      [-4, -4, 1, 2],
      [0, 4, -2, 5],
      [3, 3, 4, 5],
      [3, 0, 5, 0],
    ],
    [
      [-4, -3, 0, 4, 4, -3, -4, -3],
      [-5, 1, 1, 0, 5, 2],
      [1, 0, 5, -1],
    ],
    [
      [-4, 2, -2, 4, 1, 1, -1, -1, -4, 2],
      [0, -2, 1, -5],
      [1, -1, 4, -4],
      [2, 0, 5, -1],
    ],
  ],
  // Trail marker, walkie-talkie, first aid kit.
  [
    [
      [0, -5, 0, 4],
      [-4, 1, -4, 4, 2, 4, 5, 2.5, 2, 1, -4, 1],
    ],
    [
      [-3, -4, 3, -4, 3, 2, -3, 2, -3, -4],
      [-2, 2, -2, 5],
      [-1, 0, 1, 0],
      [-1, -2, 1, -2],
    ],
    [caixa, [-2, 3, -2, 5, 2, 5, 2, 3], [-2, 0, 2, 0], [0, 2, 0, -2]],
  ],
  // Budget chart, linked rings, windsock.
  [
    [
      [-4, -4, -4, -1],
      [-1, -4, -1, 2],
      [2, -4, 2, 4],
      [-5, -4, 5, -4],
    ],
    [
      [1, 2, -3, 2, -5, 0, -3, -2, 1, -2, 2, 0, 1, 2],
      [-1, 2, 3, 2, 5, 0, 3, -2, -1, -2, -2, 0, -1, 2],
    ],
    [
      [-4, -5, -4, 4, 5, 2, 5, 0, -4, -1],
      [0, 3, 0, 0],
      [3, 2, 3, 0],
    ],
  ],
  // Orbit, camera and aerial.
  [
    [
      [-5, -3, -3, 0, 3, 4, 5, 3, 3, 0, -3, -4, -5, -3],
      [0, 1, 1, 0, 0, -1, -1, 0, 0, 1],
    ],
    [caixa, [-2, 0, 0, 2, 2, 0, 0, -2, -2, 0], [-2, 3, -1, 4, 1, 4, 2, 3]],
    antena,
  ],
  // Welcome, rallying the crew, artwork.
  [
    [[0, -4, -4, 0, -4, 3, -2, 4, 0, 2, 2, 4, 4, 3, 4, 0, 0, -4]],
    [
      [-4, 1, -2, 1, 3, 4, 3, -3, -2, -1, -4, -1, -4, 1],
      [-2, -1, -1, -4],
      [5, 0, 5, 1],
    ],
    [
      [-4, -4, -3, -1, 2, 4, 4, 2, -1, -3, -4, -4],
      [0, 2, 2, 0],
      [0, -4, 5, -4],
    ],
  ],
]
const inicio = [316, 500, 135, 322, 493, 123, 321, 521]
const tintas = [0xffb732, 0xff65c5, 0x47ffe1]

export function festaNaPista(scene: T.Scene, leve: boolean) {
  // One batched draw. Rewrite only after confirmation, a portal or a replay.
  const tubos = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 512)
  tubos.frustumCulled = false
  tubos.visible = false
  tubos.name = 'Festa das escolhas'
  scene.add(tubos)
  const pose = new T.Object3D(),
    cor = new T.Color()
  let ultimo: Trecho | undefined,
    quantidade = -1
  function barra(x: number, y: number, z: number, w: number, h: number, tom: number, angulo = 0) {
    pose.position.set(x, y, z)
    pose.rotation.z = angulo
    pose.scale.set(w, h, 0.13)
    pose.updateMatrix()
    tubos.setMatrixAt(tubos.count, pose.matrix)
    tubos.setColorAt(tubos.count++, cor.setHex(tom))
  }
  function faixa(pista: number, s: number, escolha: number, opcao: number, lado = 0) {
    const centro = curve(s, pista),
      x = centro + lado * 2,
      y = grade(s) + 7.2
    const largura = halfRoad(s),
      tinta = tintas[opcao]
    if (lado <= 0) {
      barra(centro, y + 1.68, -s, 2 * largura, 0.1, 0x27335e)
      for (const sinal of [-1, 1]) {
        barra(centro + sinal * largura, y - 3.32, -s, 0.15, 10, 0x27335e)
        for (let i = 0; i < (leve ? 2 : 4); i++)
          barra(centro + sinal * (largura - 0.55 - i * 0.68), y + 1.45, -s, 0.3, 0.42, tinta, Math.PI / 4)
      }
    }
    barra(x, y, -s, 3.42, 3.42, tinta)
    barra(x, y, -s + 0.15, 3.1, 3.1, 0x132556)
    for (const caminho of letreiros[escolha][opcao]) {
      for (let i = 2; i < caminho.length; i += 2) {
        const a = caminho[i - 2],
          b = caminho[i - 1],
          dx = caminho[i] - a,
          dy = caminho[i + 1] - b
        barra(
          x + 0.25 * (a + dx / 2),
          y + 0.25 * (b + dy / 2),
          -s + 0.3,
          0.25 * Math.hypot(dx, dy) + 0.15,
          0.23,
          0xfffbe6,
          Math.atan2(dy, dx),
        )
      }
    }
  }
  return (r: Run) => {
    if (!(r instanceof Trecho)) {
      tubos.visible = false
      ultimo = undefined
      return
    }
    if (ultimo === r && quantidade === r.respostas.length) return
    ultimo = r
    quantidade = r.respostas.length
    tubos.count = 0
    const escolha = r.indice - 1
    // The village already has its lanterns, projection or arches in world.ts.
    if (quantidade && escolha > 0) {
      const opcao = r.respostas[quantidade - 1]
      for (let i = 0; i < (leve ? 1 : 2); i++) faixa(r.chapter, inicio[escolha] + 38 * i, escolha, opcao)
      if (escolha === 7 && r.lembrancas.length === 5) {
        const historia = [...r.lembrancas, ...r.respostas]
        historia.forEach((o, i) => faixa(2, 592 + 19 * Math.floor(i / 2), i, o, i % 2 ? 1 : -1))
      }
    }
    tubos.visible = tubos.count > 0
    tubos.instanceMatrix.needsUpdate = true
    if (tubos.instanceColor) tubos.instanceColor.needsUpdate = true
  }
}
