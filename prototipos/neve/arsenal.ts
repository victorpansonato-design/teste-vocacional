import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PI, sin, smooth, type Run } from './run.ts'

export const kits = [
  { nome: 'Circuito solar', pecas: 'Fones de pulso e asas de energia' },
  { nome: 'Ateliê da aurora', pecas: 'Boina e pincéis de luz' },
  { nome: 'Mestra das estrelas', pecas: 'Capelo e livro orbital' },
] as const

// Each design is built in the local frame of the bone that carries it.
// Bake vertex colours once. Eight static batches instead of one call per detail.
function piece(parent: T.Group) {
  const pivot = new T.Group()
  parent.add(pivot)
  const parts: T.BufferGeometry[][] = [[], []]
  function place(shape: T.BufferGeometry, color: string, x: number, y: number, z: number, roll=0, yaw=0, glow=false) {
    const g = shape.index ? shape.toNonIndexed() : shape
    const c = new T.Color(color)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i=0; i<colors.length; i+=3) c.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.rotateZ(roll).rotateY(yaw).translate(x,y,z)
    parts[Number(glow)].push(g)
  }
  function disk(color:string,x:number,y:number,z:number,w:number,h:number,d:number,a=0, glow=false) {
    place(new T.SphereGeometry(1,16,10).scale(w,h,d),color,x,y,z,a,0,glow)
  }
  function bar(color:string,x:number,y:number,z:number,w:number,h:number,d:number,a=0, glow=false) {
    place(new T.BoxGeometry(w,h,d),color,x,y,z,a,0,glow)
  }
  function bake() {
    parts.forEach((geos,i) => {
      if (!geos.length) return
      const mat = i ? new T.MeshBasicMaterial({vertexColors:true}) : new T.MeshStandardMaterial({vertexColors:true,roughness:.58})
      pivot.add(new T.Mesh(mergeGeometries(geos), mat))
      geos.forEach(g=>g.dispose())
    })
  }
  return {pivot,place,disk,bar,bake}
}

export function arsenal(head:T.Group, torso:T.Group, board:T.Group) {
  const ink='#140e38', pearl='#fff6dc', cyan='#58fff1', lemon='#fff482', pink='#ff1678'
  const sets = kits.map(()=>[piece(head),piece(torso),piece(board)])
  const [[phones, jet, solar],[beret, paints, art],[cap, book, sky]] = sets
  for (const side of [-1,1]) {
    // Headphones with concentric LED earcups and a boom mic.
    phones.disk(ink,side*.211,.012,.025,.073,.113,.101)
    phones.disk('#fa481d',side*.244,.015,.025,.061,.089,.088)
    phones.place(new T.TorusGeometry(.056,.012,6,24),cyan,side*.298,.014,.024,0,PI/2,true)
    phones.disk(lemon,side*.305,.015,.024,.009,.029,.029,0,true)
    phones.bar(ink,side*.214,.115,0,.054,.173,.053,side*.18)
    for(let i=0;i<3;i++){
      const len=.37-i*.067
      const x=side*(.27-i*.026), y=.29-i*.083
      jet.bar(ink,x,y,-.227,len,.095,.07,side*.49)
      jet.bar('#ff4b18',x,y,-.227,len+.008,.069,.078,side*.49)
      jet.bar(i===0?cyan:lemon,x,y,-.227,len+.012,.022,.083,side*.49,true)
      solar.bar(lemon,side*.131,.054,side*(.37+i*.067),.04,.008,.047,side*.28,true)
    }
    // Two oversized brushes secured on the pack, with contrasting bristles.
    const a=-side*.55
    paints.bar('#492069',.225*side,.273,-.24,.063,.66,.068,a)
    paints.bar('#ffb734',.38*side,.52,-.24,.091,.136,.079,a)
    paints.disk(side===1?cyan:lemon,.44*side,.615,-.24,.057,.115,.052,a,true)
    paints.disk(pink,.439*side,.609,-.24,.053,.074,.055,a)
    for (let j=0;j<6;j++) {
      art.disk([pink,cyan,lemon][j%3],.09*sin(j*4),.051,side*(.35+j*.04),.047,.006,.043)
    }
    // A gilded, open book and tracing lines of starlight on both edges.
    book.bar('#0752b1',side*.115,.23,-.32,.246,.29,.048,side*.07)
    book.bar(pearl,side*.114,.23,-.349,.21,.25,.023,side*.07)
    for(let j=0;j<4;j++) book.bar('#087ca6',side*.111,.18+j*.034,-.362,.13,.011,.005,side*.07)
    sky.bar(cyan,side*.143,.053,0,.018,.009,1.19,0,true)
  }
  // Distinct silhouettes and details also read from the front at the apex.
  jet.disk('#fa4a17',0,.228,.211,.104,.104,.024)
  jet.disk(cyan,0,.228,.23,.066,.066,.019,0,true)
  for (let i=0;i<5;i++) {
    paints.disk([lemon,cyan,pink][i%3],.07*sin(i*3.9),.085+i*.051,.194,.036,.025,.021,.25,true)
  }
  for(const side of [-1,1]) {
    book.bar('#ffba2c',side*.083,.306,.166,.068,.265,.069,side*.56)
    book.bar('#32efd7',side*.161,.15,.14,.051,.31,.073,side*.063)
    jet.bar('#ff622a',side*.153,.162,.136,.07,.298,.069,-side*.31)
    paints.bar('#f87ec4',side*.165,.172,.141,.062,.336,.065,-side*.22)
  }
  book.disk(lemon,0,.193,.212,.045,.055,.021,0,true)
  phones.bar(ink,-.173,-.064,.134,.026,.025,.24)
  phones.disk(cyan,-.16,-.065,.248,.032,.022,.025,0,true)
  jet.disk('#fe6724',0,.207,-.302,.126,.12,.056)
  jet.disk(cyan,0,.207,-.341,.085,.085,.028,0,true)
  beret.disk('#57095b',0,.203,-.014,.244,.065,.242,.18)
  beret.disk(pink,-.033,.265,-.018,.292,.113,.259,.19)
  beret.disk('#fa5da1',-.09,.363,-.02,.035,.024,.035)
  beret.disk(lemon,-.156,.257,.197,.037,.038,.023,0,true)
  cap.disk('#06376b',0,.205,-.014,.219,.099,.216)
  cap.bar(ink,0,.302,0,.545,.046,.53,-.09)
  cap.bar(cyan,0,.323,0,.546,.009,.532,-.09,true)
  cap.bar('#ffb718',.267,.134,.114,.014,.313,.015)
  cap.disk(lemon,.267,-.028,.114,.024,.065,.022,0,true)
  book.place(new T.TorusGeometry(.323,.012,6,42).scale(1,.51,1),'#ffda47',0,.212,-.36,.62,0,true)
  book.disk(cyan,.253,.37,-.36,.06,.06,.06,0,true)
  for(const set of sets) for(const p of set) {p.bake();p.pivot.visible=false}
  return (r:Run, reduced:boolean, studio:boolean) => {
    for(const [i,set] of sets.entries()) {
      const visible = r.pick===i && (studio || r.t>=16.45)
      for(const {pivot} of set) {
        pivot.visible=visible
        if(!visible) continue
        const k=studio?1:smooth(r.t,16.45,16.76)
        pivot.scale.setScalar(reduced?1:k+.14*sin(k*PI))
      }
    }
    jet.pivot.rotation.z=reduced?0:.043*sin(r.age*8)
    book.pivot.rotation.y=reduced?0:.11*sin(r.age*4)
    paints.pivot.rotation.z=reduced?0:.09*r.braidLean
  }
}
