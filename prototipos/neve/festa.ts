import * as T from 'three'

// Each garland uses a single texture, tint and diameter. Keep the wires as
// lines and submit the bulbs, housings and additive halos once per material.
export function agruparLuzes(group:T.Group) {
  const series = new Map<T.Material, T.Mesh[]>()
  const halos: T.Sprite[] = []
  for (const node of group.children) {
    if (node instanceof T.Sprite) halos.push(node)
    if (node instanceof T.Mesh && !Array.isArray(node.material)) {
      if (!series.has(node.material)) series.set(node.material, [])
      series.get(node.material)!.push(node)
    }
  }
  const lotes:T.InstancedMesh[]=[]
  for(const [mat, nodes] of series) {
    if(nodes.length===1) continue
    const batch = new T.InstancedMesh(nodes[0].geometry, mat, nodes.length)
    nodes.forEach((node,i)=>{
      node.updateMatrix()
      batch.setMatrixAt(i,node.matrix)
      group.remove(node)
    })
    batch.computeBoundingSphere()
    group.add(batch)
    lotes.push(batch)
  }
  const first=halos[0]
  const material=new T.PointsMaterial({
    size:first.scale.x*1.7, color:first.material.color, map:first.material.map,
    transparent:true,opacity:first.material.opacity,depthWrite:false,blending:T.AdditiveBlending,
  })
  const geo=new T.BufferGeometry().setFromPoints(halos.map(h=>h.position))
  group.remove(...halos)
  group.add(new T.Points(geo,material))
  return (color:string, fraction:number)=>{
    material.color.set(color)
    const n = Math.ceil(halos.length*fraction)
    geo.setDrawRange(0,n)
    for(const batch of lotes) batch.count=n
  }
}
