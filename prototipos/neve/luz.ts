import * as T from 'three'
import { lerp, smooth } from './run.ts'

function preset(sun:string, intensity:number, rim:string, sky:string, fog:string, piste:number[], ambient:string) {
  return {
    sun:new T.Color(sun), intensity, rim:new T.Color(rim), sky:new T.Color(sky),
    fog:new T.Color(fog), snow:new T.Vector3(...piste), ambient:new T.Color(ambient),
  }
}
const scenes = new Map([
  ['manha',preset('#ffe5cd',2.35,'#ffe7d0','#ffffff','#aecbff',[1,1,1],'#fffbff')],
  ['tarde',preset('#ffd8b9',2.45,'#ffc188','#ffdabf','#e1b4de',[1.03,.92,.93],'#f1e8ff')],
  ['crepusculo',preset('#e3ceff',1.74,'#ffa76d','#9775cb','#9068bb',[.69,.67,.87],'#b9c7ff')],
  ['vila',preset('#ffdcad',2.05,'#ffae54','#bd99e5','#af9bcf',[.84,.82,.974],'#e1d5ff')],
])

export function atmosphere(scene:T.Scene, sky:T.MeshBasicMaterial) {
  const forced = scenes.get(new URLSearchParams(location.search).get('luz') || '')
  const day = forced ?? scenes.get('manha')!
  const village = forced ?? scenes.get('vila')!
  const sun = new T.DirectionalLight(), rim = new T.DirectionalLight(0xffffff,2.6)
  const hemi = new T.HemisphereLight('#fffbff','#a0a1fc',1.75)
  const fog = new T.FogExp2(day.fog, .0061)
  scene.fog = fog
  sun.position.set(-6,8,2)
  rim.position.set(2,4,-6)
  scene.add(hemi, sun, rim)
  const snow = new T.Vector3()
  const dawn = new T.Color('#065bec')
  const background = scene.background as T.Color
  return {
    snow,
    update(s:number) {
      const k = smooth(s,282,398)
      sun.color.lerpColors(day.sun,village.sun,k)
      sun.intensity = lerp(day.intensity,village.intensity,k)
      hemi.color.lerpColors(day.ambient,village.ambient,k)
      rim.color.lerpColors(day.rim,village.rim,k)
      fog.color.lerpColors(day.fog,village.fog,k)
      sky.color.lerpColors(day.sky,village.sky,k)
      background.copy(dawn).multiply(sky.color)
      snow.lerpVectors(day.snow,village.snow,k)
    },
  }
}
