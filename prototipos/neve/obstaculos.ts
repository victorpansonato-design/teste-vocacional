import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { desafios, centro, bonus, faixa, linhasRapidas, type Desafio } from './travessia.ts'
import { PI, sin, cos, curve, smooth, surface, gradients, type Run } from './run.ts'

const navy = 0x172456, coral = 0xff4429, gold = 0xffc122, mint = 0x36ffe7, white = 0xfffaff

// Bake highlights into the faces. A sign, wheel, aerial and flashing lights
// share a single mesh. The only moving parts are the complete props.
function modelo(d: Desafio) {
  const parts: T.BufferGeometry[] = []
  function add(g: T.BufferGeometry, cor: number, x:number,y:number,z:number,rz=0,rx=0) {
    const p = g.index ? g.toNonIndexed() : g
    p.rotateZ(rz).rotateX(rx).translate(x,y,z)
    p.deleteAttribute('uv')
    const n = p.getAttribute('normal'), c = new T.Color(cor)
    const color = new Float32Array(n.count*3)
    for(let i=0;i<n.count;i++){
      const f = .61 + .49 * Math.max(0, -.52*n.getX(i) + .62*n.getY(i) + .57*n.getZ(i))
      color.set([c.r*f,c.g*f,c.b*f],3*i)
    }
    p.setAttribute('color',new T.BufferAttribute(color,3))
    parts.push(p)
  }
  const bar = (c:number,x:number,y:number,z:number,w:number,h:number,depth:number,roll=0) =>
    add(new T.BoxGeometry(w,h,depth),c,x,y,z,roll)
  const ball = (c:number,x:number,y:number,z:number,r:number) =>
    add(new T.IcosahedronGeometry(r,1),c,x,y,z)
  const hoop = (c:number,r:number,tube:number,z:number) =>
    add(new T.TorusGeometry(r,tube,6,36),c,0,1.52,z)
  // The far side of each course has its own silhouettes. A goal keeps its
  // open centre, while a hazard fills the collision lane.
  if (d.s > 420 && d.tipo === 'cavalete') {
    // Village fireworks cart with two fins and three striped rockets.
    bar(navy,0,.45,0,2.75,.72,1.12)
    for (let i=-1;i<=1;i++) {
      const x=i*.81, y=i?1.48:1.88
      add(new T.CylinderGeometry(.32,.32,1.68,8),i?gold:coral,x,y,0)
      add(new T.ConeGeometry(.46,.78,8),coral,x,y+1.18,0)
      for(const dy of [-.32,.22]) add(new T.CylinderGeometry(.33,.33,.16,8),white,x,y+dy,0)
      if(i) ball(0x223876,x,.29,.53,.34)
    }
  } else if (d.s > 420 && d.tipo === 'bola') {
    // Snow globe rolling across the village.
    ball(0xe7fcff,0,0,0,1.25)
    for(let i=0;i<8;i++) {
      const a=i*PI/4
      bar(i%2?gold:coral,.71*cos(a),.71*sin(a),1,.97,.24,.14,a)
    }
    ball(gold,0,0,1.23,.28)
  } else if (d.s > 420 && d.tipo === 'quartzo') {
    // Geode, with an amethyst centre and a ring of glacial facets.
    add(new T.DodecahedronGeometry(1.45),0x293382,0,1.06,0)
    for(let i=0;i<10;i++) {
      const a=i*PI/5
      add(new T.OctahedronGeometry(1).scale(.34,.68,.48),i%2?mint:0x24a4ff,1.02*cos(a),1.22+1.02*sin(a),.79,a+PI/2)
    }
    add(new T.OctahedronGeometry(.8),0xfd47b8,0,1.22,1.06)
  } else if (d.s > 420 && d.tipo === 'rover') {
    // A surveying saucer, moving across the final turn.
    add(new T.SphereGeometry(1,10,6).scale(.83,.76,.83),mint,0,.29,0)
    add(new T.CylinderGeometry(.87,1.5,.46,12),navy,0,.12,0)
    add(new T.CylinderGeometry(1.5,.66,.32,12),0x7839be,0,-.25,0)
    for (let i=0;i<12;i++) ball(i%2?coral:gold,1.42*cos(i*PI/6),-.07,1.42*sin(i*PI/6),.13)
  } else if (d.s > 420 && bonus(d)) {
    const gelo = d.tipo === 'estrela'
    const vila = d.tipo === 'arco'
    const tone = vila ? gold : gelo ? mint : 0xff69da
    const lados = vila ? 8 : gelo ? 6 : 5
    for(let j=0;j<lados;j++) {
      const a = PI*2*j/lados
      const span = 4.1*Math.tan(PI/lados)
      bar(navy,2.06*sin(a),1.51+2.06*cos(a),0,span+.23,.42,.37,-a)
      bar(tone,2.06*sin(a),1.51+2.06*cos(a),.22,span,.23,.15,-a)
      if (vila) ball(white,2.06*sin(a),1.51+2.06*cos(a),.38,.12)
      if (gelo) add(new T.OctahedronGeometry(1).scale(.37,.7,.28),white,2.31*sin(a),1.51+2.31*cos(a),.35,-a)
    }
    if (!vila && !gelo) {
      ball(gold,0,3.77,.35,.48)
      add(new T.TorusGeometry(.69,.065,4,18),white,0,3.77,.35,.42,1.22)
    }
  } else if (bonus(d)) {
    const tone = d.tipo === 'arco' ? mint : d.tipo === 'cometa' ? 0xff78df : gold
    hoop(navy,2.03,.23,0)
    hoop(tone,2.02,.13,.19)
    hoop(white,1.86,.035,.2)
    for(let i=0;i<9;i++) {
      const a = i * PI / 8
      if (d.tipo === 'arco') add(new T.OctahedronGeometry(.27),white,2.11*cos(a),1.52+2.11*sin(a),.2,a)
      else ball(i%2 ? white : tone,2.1*cos(a),1.52+2.1*sin(a),.26,.14)
    }
    if (d.tipo==='cometa') {
      ball(gold,0,3.72,0,.49)
      for (let j=0;j<3;j++) bar(tone,.62+j*.28,3.92+j*.11,-.12,1.9,.1,.13,.32-j*.14)
    } else if(d.tipo==='estrela'){
      for(let j=0;j<5;j++){
        const a=j*PI*.4
        add(new T.ConeGeometry(.37,.93,4),gold,-.49*sin(a),3.65+.49*cos(a),.32,a)
      }
      ball(white,0,3.65,.45,.28)
    }
  } else if(d.tipo==='cavalete'){
    for(const side of [-1,1]){
      bar(navy,side, .61,0,.2,1.28,.24)
      bar(gold,side, .13,0,.6,.26,.74)
      ball(coral,side,1.5,0,.2)
    }
    bar(navy,0,1,0,2.85,.85,.21)
    bar(coral,0,1,.12,2.69,.69,.12)
    for (let i=-1;i<=1;i++) for(const side of [-1,1])
      bar(white,i*.78,1+side*.13,.23,.44,.14,.1,-side*.72)
  } else if(d.tipo==='trenó'){
    for(const side of [-1,1]){
      bar(navy,side*.6,.18,0,.19,.22,1.9)
      bar(gold,side*.6,.33,0,.16,.35,1.22)
    }
    bar(coral,0,.56,0,1.66,.22,1.53)
    bar(0xc81754,0,.85,.48,1.55,.52,.19)
    for(let i=-1;i<=1;i++){
      const h=i? .73:1.14
      bar(i===0?coral:i<0?gold:0x5166dd,i*.53,.65+h/2,-.18,.49,h,.66)
      bar(white,i*.53,.65+h/2,-.18,.11,h+.04,.68)
      ball(gold,i*.53,h+.75,-.2,.14)
    }
  } else if(d.tipo==='quartzo'){
    for(let i=-1;i<=1;i++){
      const h=i ? 1.64:2.52
      add(new T.OctahedronGeometry(1).scale(.77,h,.86),i===0?0xff3477:0x9533be,.74*i,.24,0,-.46*i)
      add(new T.OctahedronGeometry(1).scale(.085,.51,.09),white,.88*i,h*.48,.52,-.46*i)
    }
  } else if(d.tipo==='fenda'){
    for(let j=-1;j<=1;j++){
      add(new T.OctahedronGeometry(1).scale(.74,.17,1.8),navy,.78*j,.03,0,j*.05)
      for(let i=-1;i<=1;i+=2) add(new T.ConeGeometry(.37,.9+j*.21,5),i===1?0xff4942:mint,.88*j,.34,i*.79,-.2*j)
    }
  } else if(d.tipo==='bola'){
    ball(0xb4d0ff,0,0,0,1.28)
    for (let j=0;j<9;j++) ball(j%2?white:0x82bcf0,1.04*sin(j*2.4),1.04*cos(j*2.4),.32*sin(j*1.7),.36)
    for(const side of [-1,1]) add(new T.TorusGeometry(1.17,.1,4,20),coral,.49*side,0,0,0,PI/2)
  } else if(d.tipo==='meteoro'){
    add(new T.DodecahedronGeometry(1.13),0x773364,0,0,0,.52)
    for(let j=0;j<7;j++) ball(j%2?coral:gold,.82*sin(j*2.4),.82*cos(j*2.4),.59,.21)
    for(const side of [-1,1]) add(new T.ConeGeometry(.39,1.36,5),side===1?gold:coral,.38*side,.94,0,-.36)
  } else {
    const rover = d.tipo==='rover'
    bar(white,0,0,0,1.54,1.03,.94)
    bar(navy,0,0,.48,1.39,.74,.15)
    for (const k of [-1,1]) {
      bar(coral,k*.33,.05,.59,.21,.32,.08)
      if(rover) {
        ball(navy,k*.77,-.44,0,.49)
        ball(gold,k*.77,-.44,.35,.24)
      } else {
        bar(gold,k*1.16,0,0,.93,.82,.14)
        for(let j=0;j<3;j++) bar(0x3740ba,k*(.92+.27*j),0,.09,.22,.72,.1)
      }
    }
    bar(navy,0,.84,0,.11,.71,.16)
    ball(coral,0,1.21,0,.23)
  }
  return mergeGeometries(parts)
}

// Paint the actual collision zone, even while a moving hazard is still
// approaching it. Each course is a single small mesh draped over the bank.
export function marcas(chapter: number) {
  const positions: number[] = [], colors: number[] = []
  function stroke(x: number, s: number, dx: number, ds: number, width: number, color: number, h: number) {
    const ink = new T.Color(color)
    const k = width * .5 / Math.hypot(dx, ds)
    const steps = Math.ceil(Math.hypot(dx, ds))
    for (let i = 0; i < steps; i++) {
      for (const [j, side] of [[0, -1], [0, 1], [1, 1], [1, 1], [1, -1], [0, -1]]) {
        const u = (i + j) / steps
        const off = x + u * dx - ds * side * k
        const at = s + u * ds + dx * side * k
        positions.push(curve(at, chapter) + off, surface(at, off) + h, -at)
        colors.push(ink.r, ink.g, ink.b)
      }
    }
  }
  function setas(x: number, s: number, raio: number) {
    for (const side of [-1, 1]) {
      stroke(x, s, side * raio, -1.35, .88, navy, .065)
      stroke(x, s, side * raio, -1.35, .53, mint, .085)
    }
  }
  for (const d of desafios[chapter]) {
    if (bonus(d)) {
      setas(d.x, d.s - 2, d.raio * .72)
      setas(d.x, d.s - 5, d.raio * .72)
    } else {
      for (const side of [-1, 1]) {
        const w = d.raio * side * .88
        stroke(d.x - w, d.s - 5, 2*w, 3.5, .96, navy, .065)
        stroke(d.x - w, d.s - 5, 2*w, 3.5, .65, coral, .085)
      }
    }
  }
  for (const { x, s } of linhasRapidas[chapter]) {
    const w = faixa.largura / 2
    for (const side of [-1, 1])
      stroke(x + side*w, s - faixa.comprimento, 0, faixa.comprimento, .14, navy, .06)
    for (let i = 0; i <= 3; i++) setas(x, s - i * faixa.comprimento / 3, w * .82)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geo
}

export function montarObstaculos(scene:T.Scene, glow:T.Texture) {
  const mat = new T.MeshBasicMaterial({vertexColors:true})
  const pintura = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const pistas = desafios.map((_, i) => new T.Mesh(marcas(i), pintura))
  scene.add(...pistas)
  // Keep the warning upright above rolling and drifting props.
  const alerta = new T.BufferGeometry()
  const pontos: number[] = [], cores: number[] = []
  function face(cor: number, z: number, xy: number[]) {
    const c = new T.Color(cor)
    for (let i = 0; i < xy.length; i += 2) {
      pontos.push(xy[i], xy[i + 1], z)
      cores.push(c.r, c.g, c.b)
    }
  }
  face(navy, 0, [-1,-.64, 1,-.64, 0,1.1])
  face(coral, .02, [-.81,-.53, .81,-.53, 0,.88])
  for (const [a,b] of [[-.4,-.19],[-.08,.39]])
    face(white,.04, [-.1,a, .1,a, .1,b, .1,b, -.1,b, -.1,a])
  alerta.setAttribute('position', new T.Float32BufferAttribute(pontos, 3))
  alerta.setAttribute('color', new T.Float32BufferAttribute(cores, 3))
  const shade = new T.MeshBasicMaterial({map:glow,color:0x273578,transparent:true,opacity:.75,depthWrite:false})
  const plane = new T.PlaneGeometry(1,1)
  const lista = desafios.flatMap((itens, chapter) => itens.map(d => {
    const prop = new T.Mesh(modelo(d),mat), shadow = new T.Mesh(plane,shade)
    const aviso = new T.Mesh(alerta, mat)
    scene.add(prop, shadow, aviso)
    prop.visible = shadow.visible = aviso.visible = false
    return {d,chapter,prop,shadow,aviso,anel:bonus(d)}
  }))
  return (r:Run,reduced:boolean) => {
    pistas.forEach((pista, i) => { pista.visible = i === r.chapter })
    for(const {d,chapter,prop,shadow,aviso,anel} of lista) {
      const dist=d.s-r.s
      prop.visible=chapter===r.chapter && dist<92 && dist> -3
      shadow.visible=prop.visible && !anel
      aviso.visible = shadow.visible && dist > 4
      if(!prop.visible) continue
      const x=centro(d,r.s), y=surface(d.s,x), t=reduced?0:r.age
      const {ds,dx}=gradients(d.s,x,chapter)
      const scale=(1-smooth(dist,74,92))*smooth(dist,-3,0)
      prop.position.set(r.center(d.s)+x,y,-d.s)
      if (aviso.visible) {
        aviso.position.copy(prop.position)
        aviso.position.y += d.s > 420 && d.tipo === 'cavalete' ? 4.3 : 3.65
        aviso.rotation.y = Math.atan2(r.x - aviso.position.x, dist + 8)
        aviso.scale.setScalar(scale * smooth(dist, 4, 11))
      }
      shadow.position.copy(prop.position)
      shadow.position.y+=.082
      shadow.rotation.set(-PI/2+Math.atan(ds),Math.atan(dx),0)
      shadow.scale.set(4.2*d.raio*scale,3.5*scale,1)
      prop.scale.setScalar(scale)
      prop.rotation.set(Math.atan(ds),Math.atan((r.center(d.s-2)-r.center(d.s+2))/4),Math.atan(dx))
      if (d.tipo==='bola') {
        prop.position.y+=1.18
        prop.rotation.z=reduced?0:dist*.12
      } else if(d.tipo==='rover') prop.position.y+=.88+.035*sin(t*16)
      else if(d.tipo==='satélite'||d.tipo==='meteoro'){
        prop.position.y+=1.42+.15*sin(t*5)
        prop.rotation.z=.35*sin(t*4)
      }
    }
  }
}
