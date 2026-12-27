import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { carvedBody, armPlane } from '../lib/carvedBody.js'
import { inlineTuners } from '../lib/headstocks.js'
import { partGroup } from '../lib/luthierParts.js'
import { createBlackPlasticMaterial, createWoodMaterial, createContactShadow, getLacquerMicroMaps, mulberry32 } from '../lib/materials.js'

// Classic JP7 with the chrome piezo bridge and matching head. Dimensions in
// mm from the end of the rosewood board. The 10 mm roll surrounds this face.
const outline = [
  [-26, 77], [5, 81], [21, 74], [25, 60], [25, 26], [29, 6],
  [40, -6], [57, -10], [75, -6], [91, 6], [103, 25], [109, 46], [111, 50],
  [115, 52], [119, 50], [121, 46], [122, 33], [119, 14], [107, -20],
  [102, -46], [107, -71], [124, -106], [141, -145], [148, -181],
  [145, -214], [131, -243], [107, -265], [77, -279], [38, -287],
  [0, -290], [-42, -285], [-78, -276], [-111, -259], [-133, -237],
  [-147, -203], [-150, -168], [-144, -135], [-127, -98], [-108, -57],
  [-100, -26], [-100, 4], [-111, 46], [-124, 92], [-125, 119],
  [-119, 140], [-110, 150], [-104, 150], [-101, 141], [-98, 116],
  [-90, 93], [-76, 77], [-58, 70], [-42, 71]
]
const scale = 648, bridgeY = -154, nutY = bridgeY + scale
const fretY = n => bridgeY + scale * 2 ** (-n / 12)
const width = y => 47.6 + 18.3 * (nutY - y) / (nutY - fretY(24))
const crown = x => 7.4 + Math.sqrt(381 ** 2 - x ** 2) - 381
const v = (x, y, z) => new T.Vector3(x, y, z).multiplyScalar(0.001)

// Mystic Dream changes hue as the surface turns away from the eye. Calculate
// the pigment before the lighting pass so the clearcoat reflections stay white.
function mysticDream() {
  const maps = getLacquerMicroMaps()
  const paint = new T.MeshPhysicalMaterial({
    metalness: 0.45, roughness: 0.29, clearcoat: 1, clearcoatRoughness: 0.064,
    normalMap: maps.normalMap, normalScale: new T.Vector2(0.035, 0.035),
    clearcoatNormalMap: maps.normalMap, clearcoatNormalScale: new T.Vector2(0.08, 0.08)
  })
  paint.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec3 eye = isOrthographic ? vec3(0., 0., 1.) : normalize(vViewPosition);
      float falloff = 1. - clamp(dot(normal, eye), 0., 1.);
      vec3 pigment = mix(vec3(.018,.116,.119), vec3(.048,.026,.115),
                         smoothstep(.014,.155,falloff));
      pigment = mix(pigment, vec3(.123,.026,.177), smoothstep(.14,.38,falloff));
      pigment = mix(pigment, vec3(.055,.012,.041), smoothstep(.42,.78,falloff));
      diffuseColor.rgb *= pigment;
    `)
  }
  return paint
}

function silhouette(points, depth, bevel = 0.5) {
  const path = new T.CatmullRomCurve3(points.map(([x, y]) => v(x, y, 0)), true)
  const shape = new T.Shape(path.getPoints(points.length * 5).slice(0,-1).map(p => new T.Vector2(p.x, p.y)))
  const geo = new T.ExtrudeGeometry(shape, {
    depth: (depth - 2 * bevel) / 1000, bevelThickness: bevel / 1000,
    bevelSize: bevel / 1000, bevelSegments: 4, curveSegments: 1
  })
  geo.translate(0, 0, (bevel - depth) / 1000)
  geo.computeBoundingBox()
  const { min, max } = geo.boundingBox
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) - min.x) / (max.x - min.x), (position.getY(i) - min.y) / (max.y - min.y))
  }
  return geo
}

// Sweep the neck and fingerboard cross sections separately, including the
// widened heel and the cylindrical playing surface.
function neckSection(board) {
  const pos = [], uv = [], index = []
  const rows = 52, cols = 32
  for (let j = 0; j <= rows; j++) {
    const y = (board ? nutY : nutY + 6) * j / rows
    const w = width(y) / 2
    const heel = 1 - T.MathUtils.smoothstep(y, 40, 115)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols
      const x = board ? w * (2 * u - 1) : -w * Math.cos(Math.PI * u)
      const z = board ? crown(x) : -(13.2 + 2 * (1 - j / rows) + 18 * heel) * Math.sin(Math.PI * u) ** 0.75
      pos.push(x / 1000, y / 1000, z / 1000)
      uv.push(u, j / rows)
      if (i && j) {
        const d = j * (cols + 1) + i, a = d - cols - 2
        if (board) index.push(a, a + 1, d, a, d, d - 1)
        else index.push(a, d, a + 1, a, d - 1, d)
      }
    }
  }
  if (board) {
    for (const i of [0, cols]) {
      const b = pos.length / 3
      for (let j = 0; j <= rows; j++) {
        const n = j * (cols + 1) + i
        pos.push(pos[3*n], pos[3*n+1], 0)
        uv.push(i / cols, j / rows)
        if (j) {
          const prev = n - cols - 1, k = b + j
          if (i) index.push(prev, k - 1, k, prev, k, n)
          else index.push(prev, k, k - 1, prev, n, k)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

export function buildJP7() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055
  const paint = mysticDream()
  const maple = createWoodMaterial('maple')
  // Add birdseye figuring on a local copy of the shared maple texture.
  const grain = document.createElement('canvas')
  grain.width = grain.height = 1024
  const ctx = grain.getContext('2d')
  ctx.drawImage(maple.map.image,0,0,1024,1024)
  ctx.fillStyle = 'rgba(242,204,156,0.42)'
  ctx.fillRect(0,0,1024,1024)
  const random = mulberry32(7542)
  ctx.scale(1,0.38)
  for (let i = 0; i < 170; i++) {
    const x = random()*1024, y = random()*1024/0.38, r = 6+random()*22
    const eye = ctx.createRadialGradient(x,y,0,x,y,r)
    eye.addColorStop(0,'#75411dbb')
    eye.addColorStop(0.25,'#a7673144')
    eye.addColorStop(0.52,'#ffedc177')
    eye.addColorStop(1,'#a9754200')
    ctx.fillStyle = eye
    ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  maple.map = new T.CanvasTexture(grain)
  maple.map.colorSpace = T.SRGBColorSpace
  maple.map.anisotropy = 8
  const rosewood = createWoodMaterial('rosewood')
  const chrome = new T.MeshStandardMaterial({ color: 0xe1e2e4, metalness: 0.87, roughness: 0.18 })
  const steel = new T.MeshStandardMaterial({ color: 0xbcc0c6, metalness: 0.78, roughness: 0.35 })
  const black = createBlackPlasticMaterial()
  const recess = new T.MeshStandardMaterial({ color: 0x040407, roughness: 0.85 })
  const gloss = new T.MeshPhysicalMaterial({ color: 0x0a090d, roughness: 0.19, clearcoat: 1, clearcoatRoughness: 0.09 })
  const pearl = new T.MeshPhysicalMaterial({ color: 0xe4e3d6, roughness: 0.23, iridescence: 0.34 })
  const cover = new T.MeshStandardMaterial({ color: 0x24242c, roughness: 0.52 })

  function add(geo, mat, x = 0, y = 0, z = 0, parent = group) {
    const mesh = new T.Mesh(geo, mat)
    mesh.position.copy(v(x, y, z))
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const box = (x,y,z,w,h,d,r,mat,parent) =>
    add(new RoundedBoxGeometry(w/1000,h/1000,d/1000,3,r/1000),mat,x,y,z,parent)
  // Corner radius in plan is independent of the small bevel on the rim.
  function plate(x,y,z,w,h,d,r,mat,parent) {
    const shape = new T.Shape()
    const bevel = Math.min(0.5,d/4)
    for (let i = 0; i < 4; i++) {
      const cx = (i === 0 || i === 3 ? 1 : -1)*(w/2-r)
      const cy = (i < 2 ? 1 : -1)*(h/2-r)
      shape.absarc(cx,cy,r-bevel,i*Math.PI/2,(i+1)*Math.PI/2,false)
    }
    shape.closePath()
    const geo = new T.ExtrudeGeometry(shape,{
      depth:d-2*bevel, bevelSize:bevel, bevelThickness:bevel, bevelSegments:3, curveSegments:5
    })
    geo.translate(0,0,bevel-d/2).scale(0.001,0.001,0.001)
    return add(geo,mat,x,y,z,parent)
  }
  function disc(x,y,z,r,h,mat,segments = 24,parent) {
    return add(new T.CylinderGeometry(r/1000,r/1000,h/1000,segments).rotateX(Math.PI/2),mat,x,y,z,parent)
  }
  function screw(x,y,z,parent) {
    disc(x,y,z,1.55,0.8,steel,16,parent)
    for (const a of [0, Math.PI/2]) box(x,y,z+0.42,2,0.36,0.1,0.04,recess,parent).rotation.z = a
  }
  function label(x,y,z,w,h,draw,parent = group,back = false) {
    const canvas = document.createElement('canvas')
    canvas.width = w * 12
    canvas.height = h * 12
    const ctx = canvas.getContext('2d')
    ctx.scale(12,12)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#e7e6d9'
    draw(ctx)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const mesh = add(new T.PlaneGeometry(w/1000,h/1000), new T.MeshBasicMaterial({
      map, transparent: true, depthWrite: false, alphaTest: 0.1
    }),x,y,z,parent)
    mesh.castShadow = false
    if (back) mesh.rotateY(Math.PI)
    return mesh
  }

  // The asymmetric crescent on the lower bass bout is a concave arm scoop.
  const body = carvedBody(outline, {
    thickness: 0.0445, radius: 0.010,
    drop(x,y) {
      const d = 0.170 - Math.hypot(x + 0.210, y + 0.297)
      return armPlane(d, 0.009, 0.20)
    },
    lift(x,y) {
      const d = 1 - Math.hypot((x + 0.186) / 0.133, (y + 0.077) / 0.145)
      return 0.018 * T.MathUtils.smoothstep(d, 0, 0.77)
    }
  })
  add(body, paint)
  add(neckSection(false), maple)
  add(neckSection(true), rosewood)
  box(0,1,3.25,65.8,3,6.5,0.7,rosewood)
  disc(0,-3,2,5.3,4,steel)
  disc(0,-3,4.1,2.2,0.4,recess)
  for (let n = 1; n <= 24; n++) {
    const y = fretY(n)
    const path = Array.from({length:17}, (_, i) => {
      const x = (width(y) - 0.6) * (i / 16 - 0.5)
      return v(x, y, crown(x) + 0.36)
    })
    add(new T.TubeGeometry(new T.CatmullRomCurve3(path),16,0.00093,8), chrome)
    if (![1,3,5,7,9,12,15,17,19,21,24].includes(n)) continue
    const mid = (y + fretY(n-1)) / 2
    for (const x of n % 12 === 0 ? [-24.7,24.7] : [0]) {
      const size = n === 1 ? 14 : n >= 15 ? 4.5 : 5.6
      const shield = new T.Shape([[0,-0.85],[-0.46,-0.36],[-0.49,0.65],[0.49,0.65],[0.46,-0.36]]
        .map(([u,t]) => new T.Vector2(u*size/1000,t*size/1000)))
      const inlay = add(new T.ShapeGeometry(shield),pearl,x,mid,crown(x)+0.08)
      inlay.rotation.y = Math.asin(x / 381)
      disc(-width(mid)/2,mid,3.4,1,0.45,pearl).rotateY(Math.PI/2)
    }
  }
  label(0,(nutY+fretY(1))/2,7.55,14,24,ctx => {
    ctx.strokeStyle = '#373439'
    ctx.lineWidth = 0.65
    ctx.stroke(new Path2D('M1 3 H13 V16 L7 22 L1 16 Z M2 5 H6 V16 L4 18 M8 20 V5 H11 V14 H8'))
  })
  box(0,nutY+1.7,7,47.6,3.6,5.4,0.55,black)

  // Short, asymmetric 5+2 Music Man head with a matching painted face.
  const head = new T.Group()
  head.position.copy(v(0,nutY+3,-2))
  group.add(head)
  const profile = [
    [-23,0],[-25,8],[-33,15],[-39,20],[-38,29],[-11,126],[-6,139],
    [3,147],[15,149],[26,145],[32,136],[33,123],[26,117],[22,109],
    [23,94],[33,60],[37,42],[31,32],[24,20],[23,0]
  ]
  add(silhouette(profile,15,0.65),maple,0,0,0,head)
  add(silhouette(profile,1.15,0.35),paint,0,0,0.8,head)
  box(0,1.5,4.2,47,7,9,1.5,maple,head)
  const common = { locking:true, metal:chrome, wound:steel, plain:chrome }
  const posts = [
    ...inlineTuners(head,{...common,count:5,start:[-23.8,35],step:[6.55,22.4]}),
    ...inlineTuners(head,{...common,count:2,start:[22.3,57.4],step:[-6.6,22.4],reverse:true,wound:chrome})
  ]
  label(1,77,0.96,48,106,ctx => {
    ctx.translate(24,53)
    ctx.rotate(-Math.PI/2)
    ctx.fillStyle = ctx.strokeStyle = '#dcc591'
    ctx.font = '900 6.5px Arial'
    ctx.fillText('MUSIC MAN',-23,1,42)
    ctx.font = 'bold 3.8px Georgia'
    ctx.fillText('ERNIE BALL',-33,-4,22)
    ctx.lineWidth = 0.48
    ctx.stroke(new Path2D('M12 19 Q17 2 32 2 Q48 3 9 21 Q7 13 39 15 C8 6 38 -4 30 8 S27 17 42 14 Q59 22 19 11 L37 19 M26 14 L51 23'))
  },head)

  // Direct-mount LiquiFire and Crunch Lab. The bridge blade faces the neck.
  for (const [y,blade] of [[-28,false],[-109,true]]) {
    const pickup = partGroup(group, blade ? 'bridgePickup' : 'neckPickup', v(0,y,0))
    plate(0,y,0.35,85,42,2,9,recess)
    for (const x of [-43,43]) {
      disc(x,y,0.5,6.3,1.6,recess)
      screw(x,0,1.6,pickup)
    }
    for (const dy of [-9.2,9.2]) {
      plate(0,dy,5,78,18.2,10,9,black,pickup)
      if (blade && dy > 0) box(0,dy,10.25,66,3.7,1.5,0.6,steel,pickup)
      else for (let i = -3; i <= 3; i++) {
        const x = i * (blade ? 10.1 : 9.5)
        disc(x,dy,10,2.45,1.2,steel,24,pickup)
        disc(x,dy,10.63,1.15,0.16,recess,6,pickup)
      }
    }
  }

  // Floating tremolo with seven individual Powerbridge saddles, pivot posts,
  // engraved front lip and the push-in arm socket shown empty in the photos.
  const spacing = 10.55
  const shadow = createContactShadow(0.129,0.075,0.65)
  shadow.position.copy(v(5,bridgeY-10,0.1))
  group.add(shadow)
  plate(5,bridgeY-9,0.7,103,53,2.2,6,recess)
  // Rock the entire deck around the line through the two stationary studs.
  const bridge = partGroup(group, 'bridge', v(0,bridgeY+10,7.3))
  const deck = new T.Group()
  deck.position.copy(bridge.position).negate()
  bridge.add(deck)
  plate(5,bridgeY-9,4.2,98,47,6,5,chrome,deck)
  box(5,bridgeY-24,9,95,15,10,4,chrome,deck)
  for (const x of [-37,42]) {
    disc(x,bridgeY+10,7.3,4.6,2.4,chrome)
    disc(x,bridgeY+10,8.6,2.2,0.4,recess,6)
  }
  label(2,bridgeY+9,7.35,40,7,ctx=>{
    ctx.fillStyle = '#28282b'
    ctx.font = 'italic bold 4px Georgia'
    ctx.fillText('Music Man',20,3.5)
  },deck)
  disc(44,bridgeY-16,13,5.9,2.2,chrome,24,deck)
  disc(44,bridgeY-16,14.2,4.2,0.4,recess,24,deck)
  const tails = partGroup(deck, 'tails')
  const strings = partGroup(group, 'strings')
  for (let i = 0; i < 7; i++) {
    const x = (i-3)*spacing
    const y = bridgeY - (6-i)*0.48
    box(x,y-5,9.25,9.7,18,5,1.2,steel,deck)
    box(x,y,11.7,8.7,4,2,0.7,chrome,deck)
    box(x,y,12.6,1.7,3.8,0.5,0.2,black,deck)
    for (const dx of [-3.1,3.1]) disc(x+dx,y-5,11.8,0.89,0.45,recess,6,deck)
    const nx = (i-3)*6.72
    const r = [0.71,0.585,0.46,0.33,0.22,0.165,0.13][i]/1000
    const nut = v(nx,nutY+1.7,crown(nx)+2.42)
    const points = [v(x,y-10,10.5),v(x,y,13.3),nut,posts[i]]
    for (let j = 1; j < points.length; j++) {
      const span = add(new T.TubeGeometry(new T.LineCurve3(points[j-1],points[j]),1,r,8),
        i < 4 ? steel : chrome,0,0,0,j === 1 ? tails : strings)
      if (j === 2) span.userData.tremoloSpan = { saddle: points[1], nut }
    }
  }

  // Upper horn selects piezo / both / magnetic. The lower switch selects
  // the magnetic pickups. The three knobs follow the treble-side arc.
  for (const [name,x,y] of [['source',-77,46],['pickup',78,-78]]) {
    disc(x,y,0.75,8.3,1.5,chrome)
    disc(x,y,2.2,6,2.4,steel,6)
    const lever = partGroup(group, name, v(x,y,3))
    lever.rotation.x = 0.35
    lever.rotation.y = -0.23
    disc(0,0,6,2,13,chrome,16,lever)
    box(0,0,14,5,5,9,2.3,chrome,lever)
  }
  for (const [name,x,y] of [['volume',103,-122],['tone',123,-170],['piezoVolume',118,-221]]) {
    disc(x,y,0.65,11.5,1.3,recess)
    const dial = partGroup(group, name, v(x,y,0))
    disc(0,0,7,10.4,12,gloss,36,dial)
    const knob = add(new T.SphereGeometry(0.0104,32,16),gloss,0,0,13,dial)
    knob.scale.z = 0.52
    disc(-6,6,16,0.66,0.9,pearl,24,dial)
  }

  const back = -44.5
  // Five-bolt sculpted heel and asymmetric polished neck plate.
  const heel = [[-24,6],[-25,69],[-19,81],[-3,79],[14,66],[22,53],[23,8]]
  add(silhouette(heel,2.3),chrome,0,0,back)
  for (const [x,y] of [[-19,74],[-19,41],[-19,13],[17,13],[16,54]]) {
    disc(x,y,back-2.4,4.5,1.1,steel)
    disc(x,y,back-3,2.4,0.5,recess,6)
  }
  label(-2,42,back-2.5,16,52,ctx=>{
    ctx.translate(8,26)
    ctx.rotate(-Math.PI/2)
    ctx.fillStyle = '#34363b'
    ctx.font = '900 6.7px Arial'
    ctx.fillText('MUSIC MAN',0,1,45)
    ctx.font = 'bold 3.5px Arial'
    ctx.fillText('ERNIE BALL',-11,-4)
  },group,true)

  // Tremolo access cover and string-through openings.
  const rear = partGroup(group, 'cover')
  plate(0,-122,back-0.8,92,154,2,5,cover,rear)
  for (const x of [-42,42]) for (const y of [-50,-122,-194]) screw(x,y,back-2,rear)
  for (let i = -3; i <= 3; i++) {
    box(i*spacing,-166,back-1.9,7.8,14,0.6,0.3,recess,rear)
    disc(i*spacing,-166,back-2.24,2.6,0.3,steel,24,rear)
    disc(i*spacing,-166,back-2.45,1.3,0.2,recess,24,rear)
  }
  const cavity = [[53,-69],[58,-55],[74,-51],[88,-57],[114,-109],
    [137,-161],[138,-194],[129,-222],[110,-228],[99,-220],[82,-163]]
  add(silhouette(cavity,1.8),black,0,0,back)
  for (const [x,y] of [[67,-58],[105,-107],[130,-161],[116,-219],[89,-167],[68,-110]]) {
    screw(x,y,back-2)
  }
  const selectorCover = plate(-76,46,back-0.75,28,43,2,11,black)
  selectorCover.rotation.z = -0.54
  for (const d of [-1,1]) screw(-76+d*8,46+d*14,back-1.8)
  box(-5,-223,back-1,67,31,2.6,1.2,cover)
  box(-5,-223,back-2.7,53,24,1.6,0.75,recess)
  box(-5,-223,back-3.7,49,21,1.3,0.5,black)
  box(-24,-223,back-4.6,6,15,1.8,0.75,cover)
  for (const x of [-35,25]) for (const y of [-234,-212]) screw(x,y,back-2.5)

  // JP piezo preamp trim panel along the lower edge above the two jacks.
  const panel = new T.Group()
  panel.position.copy(v(62,-257,back))
  panel.rotation.z = 0.34
  group.add(panel)
  plate(0,0,-1,63,38,2.2,4,black,panel)
  for (const x of [-27,27]) for (const y of [-15,15]) screw(x,y,-2.3,panel)
  for (const x of [-15,0,15]) {
    disc(x,3,-2.25,3.3,0.6,recess,20,panel)
    disc(x,3,-2.55,2.1,0.3,steel,20,panel)
    box(x,3,-2.74,3.5,0.6,0.15,0.05,black,panel)
  }
  label(0,0,-2.24,54,30,ctx=>{
    ctx.font = 'bold 2.9px Arial'
    for (const [i,name] of ['BASS','TREBLE','MIX'].entries()) ctx.fillText(name,12+i*15,5)
    ctx.fillText('STEREO',11,25)
    ctx.fillText('MONO',43,25)
  },panel,true)
  for (const [x,y,angle] of [[47,-295.6,0.17],[77,-289.3,0.30]]) {
    const jack = new T.Group()
    jack.position.copy(v(x,y,-23))
    jack.rotation.set(Math.PI/2,0,angle,'ZXY')
    group.add(jack)
    disc(0,0,0,7.6,5,chrome,6,jack)
    disc(0,0,3,5.2,2,chrome,24,jack)
    disc(0,0,4.15,3.25,0.4,recess,24,jack)
  }
  for (const [x,y,a] of [[-106,160,0.07],[0,-299,Math.PI]]) {
    const pin = new T.Group()
    pin.position.copy(v(x,y,-22))
    pin.rotation.z = a
    group.add(pin)
    add(new T.CylinderGeometry(0.0035,0.005,0.009,24),chrome,0,3,0,pin)
    add(new T.CylinderGeometry(0.006,0.0035,0.004,24),chrome,0,9,0,pin)
  }
  return group
}
