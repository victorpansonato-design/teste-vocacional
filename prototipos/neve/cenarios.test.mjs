import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { landscapeFor } from './cenarios.ts'
import { Run, grade, halfRoad, finish, land, lift, surface } from './run.ts'
import { caverns, shelter } from './luz.ts'
import { pisteGeometry } from './neve.ts'

// Geometry tests only. The temporary browser harness covers the real Canvas2D mask.
function chapterScene(chapter) {
  const ctx = {
    setTransform() {},
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {},
  }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  try {
    return landscapeFor(chapter)
  } finally {
    delete globalThis.document
  }
}

test('iluminação das cavernas deixa o salto e a aterrissagem a céu aberto', () => {
  for (const [a, b] of caverns) assert.equal(shelter((a + b) / 2), 1)
  for (let s = lift - 14; s <= land; s++) assert.equal(shelter(s), 0)
})

test('a troca de capítulo curva o relevo e preserva o centro da rampa', () => {
  const piste = pisteGeometry(),
    original = new Run()
  for (const chapter of [1, 2, 0]) {
    const r = new Run(chapter)
    piste.course(chapter)
    const { position, uv } = piste.geo.attributes
    for (let i = 0; i < position.count; i++) {
      const s = uv.getY(i)
      assert.ok(Math.abs(position.getX(i) - uv.getX(i) - r.center(s)) < 0.00002)
      if (s >= lift - 14 && s <= land) assert.equal(r.center(s), original.center(s))
    }
  }
})

for (const chapter of [1, 2]) {
  test(`cenário ${chapter} preserva o corredor e limita os lotes visíveis`, () => {
    const scene = chapterScene(chapter)
    const cam = new PerspectiveCamera()
    const r = new Run(chapter)
    const point = new Vector3()
    scene.root.updateMatrixWorld()
    let count = 0
    scene.root.traverse((node) => {
      if (!node.isMesh) return
      const { position } = node.geometry.attributes
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld)
        const s = -point.z
        assert.ok(Number.isFinite(point.x + point.y + s))
        if (s < 0 || s > finish) continue
        count++
        const dx = point.x - r.center(s)
        if (Math.abs(dx) > halfRoad(s) - 1) continue
        const height = point.y - surface(s, dx)
        assert.ok(height > 5.5, `s=${s}, x=${dx}, altura=${height}`)
      }
    })
    assert.ok(count > 1000)
    for (let i = 0; i <= 60; i++) {
      r.t = i * 0.5
      r.age = r.t
      cam.position.set(r.x, grade(r.s) + 6, 8 - r.s)
      scene.update(r, cam, false)
      let batches = 0
      scene.root.traverseVisible((node) => {
        if (node.isMesh || node.isPoints) batches++
      })
      assert.ok(batches <= 18, `${batches} lotes em ${r.s} m`)
    }
  })
}
