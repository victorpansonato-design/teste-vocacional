import * as T from 'three'
import { lerp, smooth } from './run.ts'

function preset(
  sun: string,
  intensity: number,
  rim: string,
  sky: string,
  fog: string,
  piste: number[],
  ambient: string,
) {
  return {
    sun: new T.Color(sun),
    intensity,
    rim: new T.Color(rim),
    sky: new T.Color(sky),
    fog: new T.Color(fog),
    snow: new T.Vector3(...piste),
    ambient: new T.Color(ambient),
  }
}
const scenes = new Map([
  ['manha', preset('#ffe5cd', 2.35, '#ffe7d0', '#ffffff', '#aecbff', [1, 1, 1], '#fffbff')],
  ['tarde', preset('#ffd8b9', 2.45, '#ffc188', '#ffdabf', '#e1b4de', [1.03, 0.92, 0.93], '#f1e8ff')],
  ['crepusculo', preset('#e3ceff', 1.74, '#ffa76d', '#9775cb', '#9068bb', [0.69, 0.67, 0.87], '#b9c7ff')],
  ['vila', preset('#ffdcad', 2.05, '#ffae54', '#bd99e5', '#af9bcf', [0.84, 0.82, 0.974], '#e1d5ff')],
  ['glaciar', preset('#ffe7de', 2.25, '#61faff', '#92deff', '#85d4ed', [0.86, 0.99, 1.03], '#c9edff')],
  ['gruta', preset('#a2dcff', 1.9, '#81faff', '#4949c0', '#377dbe', [0.56, 0.86, 1.02], '#9fbaff')],
  ['porto', preset('#ffdbab', 2.1, '#84baff', '#302178', '#6157a2', [0.79, 0.79, 1], '#c5baff')],
  ['aurora', preset('#ffe6bc', 2.24, '#6dffef', '#212777', '#4e69ab', [0.77, 0.86, 1], '#b3c8ff')],
])

// Roofs are modelled in cenarios.ts. Let the light adapt on either side of each opening.
export const caverns = [
  [54, 118],
  [155, 189],
  [315, 380],
  [425, 454],
  [504, 572],
  [594, 632],
] as const
export function shelter(s: number) {
  let amount = 0
  for (const [a, b] of caverns) amount += smooth(s, a - 13, a + 9) * (1 - smooth(s, b - 5, b + 11))
  return amount
}

export function atmosphere(scene: T.Scene, sky: T.MeshBasicMaterial) {
  const forced = scenes.get(new URLSearchParams(location.search).get('luz') || '')
  const starts = [scenes.get('manha')!, scenes.get('glaciar')!, scenes.get('porto')!]
  const ends = [scenes.get('vila')!, scenes.get('gruta')!, scenes.get('aurora')!]
  const sun = new T.DirectionalLight(),
    rim = new T.DirectionalLight(0xffffff, 2.6)
  const hemi = new T.HemisphereLight('#fffbff', '#a0a1fc', 1.75)
  const fog = new T.FogExp2(starts[0].fog, 0.0061)
  scene.fog = fog
  sun.position.set(-6, 8, 2)
  rim.position.set(2, 4, -6)
  scene.add(hemi, sun, rim)
  const snow = new T.Vector3()
  const dawn = new T.Color('#065bec')
  const background = scene.background as T.Color
  return {
    snow,
    update(s: number, chapter = 0) {
      const day = forced ?? starts[chapter]
      const village = forced ?? ends[chapter]
      const k = chapter === 1 ? shelter(s) : smooth(s, 282, 398)
      fog.density = chapter === 1 ? lerp(0.01, 0.015, k) : chapter === 2 ? 0.008 : 0.0061
      sun.color.lerpColors(day.sun, village.sun, k)
      sun.intensity = lerp(day.intensity, village.intensity, k)
      hemi.color.lerpColors(day.ambient, village.ambient, k)
      rim.color.lerpColors(day.rim, village.rim, k)
      fog.color.lerpColors(day.fog, village.fog, k)
      sky.color.lerpColors(day.sky, village.sky, k)
      background.copy(dawn).multiply(sky.color)
      snow.lerpVectors(day.snow, village.snow, k)
    },
  }
}
