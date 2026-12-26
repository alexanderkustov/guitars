import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { carvedBody } from './carvedBody.js'
import {
  heightCanvasToNormalTexture,
  getWoodPBR,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  mulberry32
} from './materials.js'

// ============================================================================
// GODIN MULTIAC ACS NYLON SA (NATURAL SEMI-GLOSS · 2008 · #08073226)
// Modeled directly from reference photos (front, close-up, back, headstock):
// - 648mm (25.5") scale, 47.6mm (1.875") nut, 406mm (16") radius, 22 frets
// - Solid Natural Semi-Gloss Cedar top with organic cathedral grain arches
//   over a chambered dark mahogany-stained Silver Leaf Maple back & belly cut
// - Signature circular 10-port RMC control cluster (5 vertical EQ/Vol/Synth
//   sliders, 2 synth program buttons, mid switch) + vertical Godin script
// - Jet-black Richlite fretboard with small bass-side offset pearloid dots
// - Sculpted Rosewood bridge with 6 individual RMC Polydrive piezo saddles
// - Slotted headstock with ivory rollers, antique-brass open-gear tuners,
//   white pearloid oval buttons, front Godin logo & back ACS SA / serial stamp
// - 4-bolt contoured heel, dual back access covers, 1/4" + 13-pin synth jacks
// ============================================================================

const SCALE = 0.648
const BRIDGE_Y = -0.158
const NUT_Y = BRIDGE_Y + SCALE // +0.490
const BODY_THICK = 0.044
const NUT_W = 0.0476
const FB_END_W = 0.059
const FB_RADIUS = 0.406
const FB_BASE_Z = 0.0054
const FB_CROWN = 0.0018

function fretY(n) {
  return NUT_Y - SCALE * (1 - Math.pow(2, -n / 12))
}
const FB_END_Y = fretY(22) - 0.007 // ~ +0.0168

function neckWidthAtY(y) {
  const t = T.MathUtils.clamp((NUT_Y - y) / (NUT_Y - FB_END_Y), 0, 1)
  return T.MathUtils.lerp(NUT_W, FB_END_W, t)
}

function fbSurfaceZ(x) {
  const drop = FB_RADIUS - Math.sqrt(Math.max(0.0001, FB_RADIUS * FB_RADIUS - x * x))
  return FB_BASE_Z + FB_CROWN - drop
}

// Flat-face outline in mm relative to y=0 (6mm edge roll added around perimeter)
const GODIN_OUTLINE_MM = [
  [-28, 140],
  [ 26, 134],
  // Soft rounded Godin Venetian single-cutaway
  [ 34,  92],
  [ 48,  66],
  [ 72,  65],
  [ 96,  86],
  [114, 102],
  [126,  94],
  [129,  62],
  [118,  10],
  [112, -26], // Treble waist
  [124, -68],
  [158, -126],
  [178, -182],
  [174, -228],
  [146, -264],
  [ 92, -284],
  [  0, -296], // Broad asymmetric lower bout
  [-92, -290],
  [-152, -264],
  [-180, -218],
  [-182, -168],
  [-154, -104],
  [-116, -28], // Bass waist
  [-128,  26],
  [-146,  76],
  [-142, 122],
  [-114, 150], // Full rounded upper bass bout (houses RMC rosette)
  [ -66, 152]
]

function roundedRectShape(w, h, r) {
  const hw = w * 0.5, hh = h * 0.5
  const cr = Math.min(r, hw, hh)
  const s = new T.Shape()
  s.moveTo(-hw + cr, -hh)
  s.lineTo(hw - cr, -hh)
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr)
  s.lineTo(hw, hh - cr)
  s.quadraticCurveTo(hw, hh, hw - cr, hh)
  s.lineTo(-hw + cr, hh)
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr)
  s.lineTo(-hw, -hh + cr)
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh)
  s.closePath()
  return s
}

// ============================================================================
// 1. PROCEDURAL PBR TEXTURES
// ============================================================================

// Natural Semi-Gloss Solid Cedar Top with bold organic cathedral arches on flanks
function createCedarTopTextures() {
  const w = 1024, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rand = mulberry32(8073226)

  // Warm blonde-honey natural cedar base with subtle vertical plank variation
  const baseGrad = ctx.createLinearGradient(0, 0, w, 0)
  baseGrad.addColorStop(0.00, '#cfa064')
  baseGrad.addColorStop(0.24, '#dfba80')
  baseGrad.addColorStop(0.50, '#e3be84')
  baseGrad.addColorStop(0.76, '#ddb579')
  baseGrad.addColorStop(1.00, '#cea063')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, w, h)

  hCtx.fillStyle = '#848484'
  hCtx.fillRect(0, 0, w, h)

  // Pixel-level cathedral wood grain (straight tight grain near center, sweeping arches on sides!)
  const img = ctx.getImageData(0, 0, w, h)
  const hImg = hCtx.getImageData(0, 0, w, h)
  const d = img.data, hd = hImg.data

  for (let y = 0; y < h; y++) {
    const v = y / h
    for (let x = 0; x < w; x++) {
      const u = x / w
      // Bookmatch / 2-piece plank cathedral wave matching reference photos
      const distCenter = Math.abs(u - 0.49)
      const sideSign = u < 0.49 ? -1 : 1
      const archCenter = sideSign < 0 ? 0.19 : 0.80
      const dx = (u - archCenter) * 6.4
      const dy = (v - (sideSign < 0 ? 0.62 : 0.44)) * 2.2
      const radial = Math.sqrt(dx * dx + dy * dy * 0.42)
      const wobble = Math.sin(v * 9.5 + u * 5.0) * 0.08 + Math.cos(v * 21.0 - u * 7.0) * 0.03

      // Blend from fine straight center grain to broad sweeping side cathedral rings
      const straightPhase = u * 115 + Math.sin(v * 5.2 + u * 4) * 1.2
      const cathedralPhase = (radial + wobble) * 16.5
      const blend = T.MathUtils.smoothstep(distCenter, 0.08, 0.24)

      const straightRing = Math.pow(0.5 + 0.5 * Math.sin(straightPhase), 3.0)
      const catRing = Math.pow(0.5 + 0.5 * Math.sin(cathedralPhase), 4.5)
      const grain = straightRing * (1 - blend * 0.55) * 0.52 + catRing * blend * 0.92

      // Slight warm tint inside latewood bands
      const idx = (y * w + x) * 4
      const dark = grain * 0.19
      d[idx] = Math.max(0, Math.min(255, Math.round(d[idx] * (1 - dark * 0.78))))
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(d[idx + 1] * (1 - dark * 1.08))))
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(d[idx + 2] * (1 - dark * 1.42))))

      const hv = Math.round(132 - grain * 26)
      hd[idx] = hd[idx + 1] = hd[idx + 2] = hv
    }
  }
  ctx.putImageData(img, 0, 0)
  hCtx.putImageData(hImg, 0, 0)

  // Subtle fine vertical spruce/cedar medullary striations
  for (let i = 0; i < 420; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.35
      ? `rgba(145, 92, 38, ${0.04 + rand() * 0.08})`
      : `rgba(255, 240, 210, ${0.04 + rand() * 0.06})`
    ctx.lineWidth = 0.7 + rand() * 1.4
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 10, h * 0.35, x + (rand() - 0.5) * 10, h * 0.7, x, h)
    ctx.stroke()
  }

  // Subtle bookmatch center seam
  ctx.fillStyle = 'rgba(130, 82, 34, 0.14)'
  ctx.fillRect(w * 0.49 - 0.8, 0, 1.6, h)

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const normalMap = heightCanvasToNormalTexture(hCanvas, 0.9, false)
  return { map, normalMap }
}

// Dark Cherry-Brown Mahogany-Stained Chambered Back, Sides & Neck
function createGodinMahoganyTextures() {
  const w = 1024, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rand = mulberry32(200845)

  // Warm reddish-chestnut dark brown matching Photo 7!
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.52, w * 0.06, w * 0.5, h * 0.52, w * 0.56)
  grad.addColorStop(0.0, '#6a3322')
  grad.addColorStop(0.55, '#532518')
  grad.addColorStop(1.0, '#36160e')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  hCtx.fillStyle = '#848484'
  hCtx.fillRect(0, 0, w, h)

  for (let i = 0; i < 360; i++) {
    const x = rand() * w
    const isLight = rand() > 0.55
    ctx.strokeStyle = isLight
      ? `rgba(148, 76, 46, ${0.06 + rand() * 0.11})`
      : `rgba(28, 10, 6, ${0.10 + rand() * 0.16})`
    ctx.lineWidth = 1.5 + rand() * 10
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 20, h * 0.33, x + (rand() - 0.5) * 20, h * 0.66, x, h)
    ctx.stroke()
  }

  for (let i = 0; i < 8000; i++) {
    const px = rand() * w, py = rand() * h, len = 4 + rand() * 20
    const a = 0.12 + rand() * 0.22
    ctx.fillStyle = `rgba(22, 8, 5, ${a})`
    ctx.fillRect(px, py, 0.8, len)
    hCtx.fillStyle = `rgba(48, 48, 48, ${a})`
    hCtx.fillRect(px, py, 0.8, len)
  }

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  const normalMap = heightCanvasToNormalTexture(hCanvas, 1.4, true)
  return { map, normalMap }
}

function createScriptDecal(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, w, h)
  draw(ctx, w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// ============================================================================
// 2. BUILD GODIN MULTIAC ACS NYLON SA
// ============================================================================

export function buildGodinAcs() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const cedarTex = createCedarTopTextures()
  const mahogTex = createGodinMahoganyTextures()
  const rosewoodPBR = getWoodPBR('rosewood')
  const ebonyPBR = getWoodPBR('ebony')

  // Natural Semi-Gloss Solid Cedar top
  const cedarTopMat = new T.MeshPhysicalMaterial({
    map: cedarTex.map,
    normalMap: cedarTex.normalMap,
    normalScale: new T.Vector2(0.28, 0.28),
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.52,
    clearcoatRoughness: 0.24
  })
  const cedarEdgeMat = new T.MeshPhysicalMaterial({
    color: 0xd9b177,
    roughness: 0.36,
    clearcoat: 0.45,
    clearcoatRoughness: 0.26
  })

  // Semi-gloss dark mahogany-stained Silver Leaf Maple back & neck
  const mahoganyMat = new T.MeshPhysicalMaterial({
    map: mahogTex.map,
    normalMap: mahogTex.normalMap,
    normalScale: new T.Vector2(0.42, 0.42),
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 0.68,
    clearcoatRoughness: 0.16
  })

  // Jet-black Richlite / Ebony fretboard
  const richliteMat = new T.MeshPhysicalMaterial({
    map: ebonyPBR.map,
    normalMap: ebonyPBR.normalMap,
    normalScale: new T.Vector2(0.25, 0.25),
    color: 0x26282e,
    roughness: 0.46,
    clearcoat: 0.14,
    clearcoatRoughness: 0.38
  })

  // Warm streaky Rosewood bridge & headstock face veneer
  const rosewoodMat = new T.MeshPhysicalMaterial({
    map: rosewoodPBR.map,
    normalMap: rosewoodPBR.normalMap,
    normalScale: new T.Vector2(0.45, 0.45),
    color: 0x8c5942,
    roughness: 0.50,
    clearcoat: 0.20,
    clearcoatRoughness: 0.34
  })

  const chromeMat = createMetalMaterial('chrome')
  const brassMat = createMetalMaterial('satinGold')
  const rmcSaddleMat = new T.MeshStandardMaterial({ color: 0xcab98e, metalness: 0.85, roughness: 0.26 })
  const blackPlastic = createPlasticMaterial(0x141519, true)
  const darkRecessMat = new T.MeshStandardMaterial({ color: 0x09090c, roughness: 0.92 })
  const pearloidMat = new T.MeshPhysicalMaterial({
    color: 0xf4f2eb,
    roughness: 0.18,
    clearcoat: 0.88,
    clearcoatRoughness: 0.10,
    iridescence: 0.35
  })
  const ivoryMat = createPlasticMaterial(0xf2ece0, false)
  const silverWoundMat = new T.MeshStandardMaterial({ color: 0xdce2ea, metalness: 0.92, roughness: 0.28 })
  const clearNylonMat = new T.MeshPhysicalMaterial({
    color: 0xf5f2e8,
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  })

  // --------------------------------------------------------------------------
  // A. CARVED THINLINE CHAMBERED BODY (CEDAR TOP CAP + MAHOGANY BACK & BELLY CUT)
  // --------------------------------------------------------------------------
  const bodyGeo = carvedBody(GODIN_OUTLINE_MM, {
    thickness: BODY_THICK,
    radius: 0.0055,
    backRadius: 0.009,
    cap: 0.0046,
    drop: () => 0,
    lift(x, y) {
      // Smooth contoured belly scoop along bass waist edge, clear of both back covers (Photo 7)
      const d = 1 - Math.hypot((x + 0.168) / 0.112, (y + 0.088) / 0.112)
      return 0.014 * T.MathUtils.smoothstep(d, 0, 0.78)
    }
  })
  const bodyMesh = new T.Mesh(bodyGeo, [cedarTopMat, cedarEdgeMat, mahoganyMat])
  bodyMesh.castShadow = true
  bodyMesh.receiveShadow = true
  group.add(bodyMesh)

  // Semicircular recessed truss-rod access notch right under the 22nd fret!
  const trussNotch = new T.Mesh(
    new T.CylinderGeometry(0.0095, 0.0095, 0.0008, 20),
    darkRecessMat
  )
  trussNotch.rotation.x = Math.PI / 2
  trussNotch.position.set(0, FB_END_Y - 0.002, 0.0001)
  group.add(trussNotch)

  // --------------------------------------------------------------------------
  // B. SIGNATURE GODIN RMC CONTROL ROSETTE (10 VENT PORTS + 5 SLIDERS + 2 BUTTONS)
  // --------------------------------------------------------------------------
  const ctrlGroup = new T.Group()
  ctrlGroup.position.set(-0.088, 0.082, 0.0002)
  group.add(ctrlGroup)

  // Dark crosshatched acoustic mesh texture inside the 10 circular rosette holes
  const meshTex = createScriptDecal(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0c0b0d'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#383436'
    ctx.lineWidth = 5
    for (let p = 12; p < w; p += 16) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke()
    }
  })
  const holeMeshMat = new T.MeshStandardMaterial({ map: meshTex, roughness: 0.85 })

  // 10 circular holes framing the preamp cluster (matching Photo 4 exact geometry!)
  const ringPorts = [
    // Top 5 ports
    [-0.030,  0.022, 0.0027],
    [-0.017,  0.031, 0.0038],
    [ 0.000,  0.035, 0.0046],
    [ 0.017,  0.031, 0.0038],
    [ 0.030,  0.022, 0.0027],
    // Bottom 5 ports
    [-0.029, -0.024, 0.0032],
    [-0.016, -0.032, 0.0044],
    [ 0.000, -0.036, 0.0052],
    [ 0.016, -0.032, 0.0044],
    [ 0.029, -0.024, 0.0032]
  ]
  for (const [px, py, pr] of ringPorts) {
    // Chamfered wood shadow rim + recessed mesh disc
    const rim = new T.Mesh(new T.RingGeometry(pr * 0.92, pr * 1.15, 20), new T.MeshBasicMaterial({ color: 0x3b2412, transparent: true, opacity: 0.65, depthWrite: false }))
    rim.position.set(px, py, 0.00015)
    ctrlGroup.add(rim)
    const hole = new T.Mesh(new T.CircleGeometry(pr, 20), holeMeshMat)
    hole.position.set(px, py, 0.00022)
    ctrlGroup.add(hole)
  }

  // Top row inside rosette: 2 black round Synth Program buttons + center mini mid-freq switch
  for (const bx of [-0.0155, 0.0155]) {
    const well = new T.Mesh(new T.CylinderGeometry(0.0058, 0.0058, 0.001, 18), darkRecessMat)
    well.rotation.x = Math.PI / 2
    well.position.set(bx, 0.014, 0.0002)
    ctrlGroup.add(well)

    const btn = new T.Mesh(new T.CylinderGeometry(0.0046, 0.0051, 0.0042, 20), blackPlastic)
    btn.rotation.x = Math.PI / 2
    btn.position.set(bx, 0.014, 0.0022)
    btn.castShadow = true
    ctrlGroup.add(btn)
  }
  // Center mini 3-way mid-shift slide switch
  const miniSlot = new T.Mesh(new RoundedBoxGeometry(0.0042, 0.0115, 0.001, 1, 0.0005), darkRecessMat)
  miniSlot.position.set(0, 0.014, 0.0002)
  ctrlGroup.add(miniSlot)
  const miniKnob = new T.Mesh(new RoundedBoxGeometry(0.0036, 0.0046, 0.0042, 1, 0.0006), blackPlastic)
  miniKnob.position.set(0, 0.016, 0.0022)
  ctrlGroup.add(miniKnob)

  // Middle row: 5 vertical recessed EQ / Vol / Synth Vol slider tracks & black caps
  const sliderOffsets = [0.0025, 0.000, -0.0015, 0.001, 0.002]
  for (let i = 0; i < 5; i++) {
    const sx = (i - 2) * 0.0112
    const track = new T.Mesh(new RoundedBoxGeometry(0.0034, 0.022, 0.001, 1, 0.0006), darkRecessMat)
    track.position.set(sx, -0.007, 0.0002)
    ctrlGroup.add(track)

    const cap = new T.Mesh(new RoundedBoxGeometry(0.0052, 0.0044, 0.0048, 2, 0.0008), blackPlastic)
    cap.position.set(sx, -0.007 + sliderOffsets[i], 0.0024)
    cap.castShadow = true
    ctrlGroup.add(cap)
  }

  // Vertical black cursive "Godin" body signature along the bass side of the fretboard
  const bodyGodinTex = createScriptDecal(256, 512, (ctx, w, h) => {
    ctx.save()
    ctx.translate(w * 0.52, h * 0.50)
    ctx.rotate(-Math.PI / 2)
    ctx.fillStyle = '#1d1612'
    ctx.font = 'italic 500 96px "Snell Roundhand", "Brush Script MT", Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Godin', 0, 4)
    ctx.restore()
  })
  const bodyLogo = new T.Mesh(
    new T.PlaneGeometry(0.022, 0.046),
    new T.MeshBasicMaterial({ map: bodyGodinTex, transparent: true, depthWrite: false, alphaTest: 0.05 })
  )
  bodyLogo.position.set(-0.043, 0.068, 0.0003)
  group.add(bodyLogo)

  // --------------------------------------------------------------------------
  // C. MAHOGANY NECK + 4-BOLT CONTOURED HEEL + RICHLITE FRETBOARD (22 FRETS)
  // --------------------------------------------------------------------------
  {
    const segY = 30, segU = 18
    const positions = [], uvs = [], indices = []
    for (let j = 0; j <= segY; j++) {
      const ty = j / segY
      const y = T.MathUtils.lerp(0.095, NUT_Y + 0.006, ty)
      const halfW = neckWidthAtY(y) * 0.5
      const heelBlend = Math.pow(1 - T.MathUtils.clamp(ty * 4.8, 0, 1), 2)
      const neckDepth = T.MathUtils.lerp(0.0172, 0.0155, ty) + heelBlend * 0.022
      for (let i = 0; i <= segU; i++) {
        const u = i / segU, theta = Math.PI * u
        positions.push(-Math.cos(theta) * halfW, y, -Math.pow(Math.sin(theta), 0.78) * neckDepth)
        uvs.push(u, ty * 2.0)
      }
    }
    const stride = segU + 1
    for (let j = 0; j < segY; j++) {
      for (let i = 0; i < segU; i++) {
        const a = j * stride + i, b = a + 1, c = a + stride, d = c + 1
        indices.push(a, c, b, b, c, d)
      }
    }
    const neckGeo = new T.BufferGeometry()
    neckGeo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    neckGeo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    neckGeo.setIndex(indices)
    neckGeo.computeVertexNormals()
    const neckMesh = new T.Mesh(neckGeo, mahoganyMat)
    neckMesh.castShadow = true
    group.add(neckMesh)
  }

  // 16"-Radius Jet-Black Richlite Fretboard
  const fbGroup = new T.Group()
  group.add(fbGroup)

  const fbSegX = 16, fbSegY = 24
  const fbPos = [], fbUV = [], fbIdx = []
  for (let j = 0; j <= fbSegY; j++) {
    const ty = j / fbSegY
    const y = T.MathUtils.lerp(FB_END_Y, NUT_Y, ty)
    const halfW = neckWidthAtY(y) * 0.5
    for (let i = 0; i <= fbSegX; i++) {
      const u = i / fbSegX
      const x = T.MathUtils.lerp(-halfW, halfW, u)
      fbPos.push(x, y, fbSurfaceZ(x))
      fbUV.push(u, ty * 2.2)
    }
  }
  const fbStride = fbSegX + 1
  for (let j = 0; j < fbSegY; j++) {
    for (let i = 0; i < fbSegX; i++) {
      const a = j * fbStride + i, b = a + 1, c = a + fbStride, d = c + 1
      fbIdx.push(a, b, c, b, d, c)
    }
  }
  const fbGeo = new T.BufferGeometry()
  fbGeo.setAttribute('position', new T.Float32BufferAttribute(fbPos, 3))
  fbGeo.setAttribute('uv', new T.Float32BufferAttribute(fbUV, 2))
  fbGeo.setIndex(fbIdx)
  fbGeo.computeVertexNormals()
  const fbMesh = new T.Mesh(fbGeo, richliteMat)
  fbMesh.receiveShadow = true
  fbGroup.add(fbMesh)

  for (const s of [-1, 1]) {
    const sPos = []
    for (let i = 0; i <= 1; i++) {
      const y = i === 0 ? FB_END_Y : NUT_Y
      const x = s * neckWidthAtY(y) * 0.5
      sPos.push(x, y, fbSurfaceZ(x), x, y, 0)
    }
    const sGeo = new T.BufferGeometry()
    sGeo.setAttribute('position', new T.Float32BufferAttribute(sPos, 3))
    sGeo.setIndex(s > 0 ? [0, 1, 2, 1, 3, 2] : [1, 0, 2, 3, 1, 2])
    sGeo.computeVertexNormals()
    fbGroup.add(new T.Mesh(sGeo, richliteMat))
  }
  const fbCap = new T.Mesh(new T.BoxGeometry(FB_END_W, 0.0022, FB_BASE_Z + 0.0014), richliteMat)
  fbCap.position.set(0, FB_END_Y, (FB_BASE_Z + 0.0014) * 0.5)
  fbGroup.add(fbCap)

  // 22 Nickel-Silver Frets + Small Bass-Side Offset Pearloid Dots (matching Photos 4 & 6!)
  const dotGeo = new T.CylinderGeometry(0.00135, 0.00135, 0.0005, 16)
  dotGeo.rotateX(Math.PI / 2)
  const sdGeo = new T.CylinderGeometry(0.0010, 0.0010, 0.0006, 12)
  sdGeo.rotateZ(Math.PI / 2)

  for (let n = 1; n <= 22; n++) {
    const fy = fretY(n)
    const halfW = neckWidthAtY(fy) * 0.5 - 0.0006
    const pts = []
    for (let k = 0; k <= 10; k++) {
      const x = T.MathUtils.lerp(-halfW, halfW, k / 10)
      pts.push(new T.Vector3(x, fy, fbSurfaceZ(x) + 0.00055))
    }
    fbGroup.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.0008, 8, false), chromeMat))

    if ([3, 5, 7, 9, 12, 15, 17, 19, 21].includes(n)) {
      const yMid = (fretY(n - 1) + fy) * 0.5
      const wMid = neckWidthAtY(yMid)
      // Tiny crisp bass-side offset dots (double dot on 12th fret!)
      const xs = n === 12 ? [-wMid * 0.34, wMid * 0.34] : [-wMid * 0.34]
      for (const dx of xs) {
        const dot = new T.Mesh(dotGeo, pearloidMat)
        dot.position.set(dx, yMid, fbSurfaceZ(dx) + 0.0001)
        fbGroup.add(dot)
      }
      const xEdge = -wMid * 0.5 - 0.0002
      for (const dy of n === 12 ? [-0.0028, 0.0028] : [0]) {
        const sd = new T.Mesh(sdGeo, pearloidMat)
        sd.position.set(xEdge, yMid + dy, FB_BASE_Z * 0.56)
        fbGroup.add(sd)
      }
    }
  }

  // 47.6mm Tusq/Ivory Nut
  const nutMesh = new T.Mesh(new RoundedBoxGeometry(NUT_W + 0.0005, 0.005, 0.0066, 2, 0.0008), ivoryMat)
  nutMesh.position.set(0, NUT_Y + 0.0024, FB_BASE_Z + 0.0023)
  fbGroup.add(nutMesh)

  // --------------------------------------------------------------------------
  // D. SLOTTED HEADSTOCK (IVORY ROLLERS, BRASS OPEN-GEARS, WHITE PEARLOID BUTTONS)
  // --------------------------------------------------------------------------
  const HEAD_ANGLE = T.MathUtils.degToRad(13.5)
  const headGroup = new T.Group()
  headGroup.position.set(0, NUT_Y + 0.004, FB_BASE_Z + 0.0005)
  headGroup.rotation.x = -HEAD_ANGLE
  group.add(headGroup)

  // Distinctive tapered Godin slotted headstock with chamfered crown (matches Photos 1 & 6!)
  const headShape = new T.Shape()
  headShape.moveTo(-0.0238, 0.000)
  headShape.lineTo(-0.036, 0.020)
  headShape.lineTo(-0.0365, 0.146)
  headShape.quadraticCurveTo(-0.034, 0.160, -0.020, 0.172)
  headShape.lineTo( 0.020, 0.172)
  headShape.quadraticCurveTo( 0.034, 0.160,  0.0365, 0.146)
  headShape.lineTo( 0.036, 0.020)
  headShape.lineTo( 0.0238, 0.000)
  headShape.closePath()

  // Two smooth stadium-shaped through-cut slots
  for (const sx of [-0.0175, 0.0175]) {
    const sw = 0.0072, y0 = 0.028, y1 = 0.128, r = 0.0072
    const slot = new T.Path()
    slot.absarc(sx, y0 + r, r, Math.PI, Math.PI * 2, false)
    slot.absarc(sx, y1 - r, r, 0, Math.PI, false)
    slot.closePath()
    headShape.holes.push(slot)
  }

  const HEAD_THICK = 0.0185
  const normalizeUVs = geo => {
    geo.computeBoundingBox()
    const { min, max } = geo.boundingBox
    const sx = max.x - min.x, sy = max.y - min.y
    const pos = geo.attributes.position, uv = geo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - min.x) / sx, (pos.getY(i) - min.y) / sy)
    }
    uv.needsUpdate = true
  }

  const headFrontGeo = new T.ExtrudeGeometry(headShape, {
    depth: 0.0022, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0005, bevelThickness: 0.0005
  })
  headFrontGeo.translate(0, 0, -0.0027)
  normalizeUVs(headFrontGeo)
  headGroup.add(new T.Mesh(headFrontGeo, [rosewoodMat, cedarEdgeMat]))

  const headBackGeo = new T.ExtrudeGeometry(headShape, {
    depth: HEAD_THICK - 0.0044, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0006, bevelThickness: 0.0006
  })
  headBackGeo.translate(0, 0, -HEAD_THICK + 0.0008)
  normalizeUVs(headBackGeo)
  headGroup.add(new T.Mesh(headBackGeo, mahoganyMat))

  // Front "Godin" cursive script on top crown
  const headFrontLogoTex = createScriptDecal(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ede7da'
    ctx.font = 'italic 600 94px "Snell Roundhand", "Brush Script MT", Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Godin', w * 0.5, h * 0.54)
  })
  const headFrontLogo = new T.Mesh(
    new T.PlaneGeometry(0.052, 0.026),
    new T.MeshBasicMaterial({ map: headFrontLogoTex, transparent: true, alphaTest: 0.05, depthWrite: false })
  )
  headFrontLogo.position.set(0, 0.150, 0.0006)
  headGroup.add(headFrontLogo)

  // Back headstock markings matching Photo 1: "Multiac / ACS SA", serial "08073226", "Assembled in the USA..."
  const headBackTex = createScriptDecal(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#e5cf9d'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    // Lower near nut: Multiac + ACS SA
    ctx.font = 'italic 600 72px "Snell Roundhand", Georgia, serif'
    ctx.fillText('Multiac', w * 0.5, h * 0.90)
    ctx.font = '600 32px Georgia, serif'
    ctx.fillText('ACS SA', w * 0.5, h * 0.83)
    // Center strut: stamped serial number 08073226
    ctx.save()
    ctx.translate(w * 0.5, h * 0.50)
    ctx.rotate(-Math.PI / 2)
    ctx.fillStyle = 'rgba(26, 12, 8, 0.72)'
    ctx.font = '700 30px "Courier New", monospace'
    ctx.fillText('0 8 0 7 3 2 2 6', 0, 0)
    ctx.restore()
    // Top crown: Assembled in the USA from parts hand-crafted in Canada
    ctx.fillStyle = '#e5cf9d'
    ctx.font = '600 22px Georgia, serif'
    ctx.fillText('Assembled in the', w * 0.5, h * 0.065)
    ctx.font = '700 34px Georgia, serif'
    ctx.fillText('USA', w * 0.5, h * 0.105)
    ctx.font = '600 21px Georgia, serif'
    ctx.fillText('from parts', w * 0.5, h * 0.145)
    ctx.fillText('hand-crafted in', w * 0.5, h * 0.180)
    ctx.font = '700 26px Georgia, serif'
    ctx.fillText('Canada', w * 0.5, h * 0.215)
  })
  const headBackDecal = new T.Mesh(
    new T.PlaneGeometry(0.064, 0.162),
    new T.MeshBasicMaterial({ map: headBackTex, transparent: true, alphaTest: 0.05, depthWrite: false })
  )
  headBackDecal.rotation.y = Math.PI
  headBackDecal.position.set(0, 0.086, -HEAD_THICK - 0.0005)
  headGroup.add(headBackDecal)

  // 3+3 White Ivory Rollers, Antique-Brass Open-Gear Plates & White Pearloid Oval Buttons
  const rollerPositions = []
  const mHead = new T.Matrix4().compose(headGroup.position, headGroup.quaternion, headGroup.scale)
  const rollerYs = [0.046, 0.079, 0.112]

  for (const s of [-1, 1]) {
    const plate = new T.Mesh(new RoundedBoxGeometry(0.0024, 0.104, 0.013, 2, 0.0006), brassMat)
    plate.position.set(s * 0.0372, 0.079, -HEAD_THICK * 0.52)
    headGroup.add(plate)

    for (let k = 0; k < 3; k++) {
      const ry = rollerYs[k]
      // White ivory string roller spanning slot
      const roller = new T.Mesh(new T.CylinderGeometry(0.0048, 0.0048, 0.017, 16), ivoryMat)
      roller.rotation.z = Math.PI / 2
      roller.position.set(s * 0.0175, ry, -HEAD_THICK * 0.50)
      headGroup.add(roller)

      // Brass cog & shaft extending outward to side
      const gear = new T.Mesh(new T.CylinderGeometry(0.0055, 0.0055, 0.0026, 16), brassMat)
      gear.rotation.z = Math.PI / 2
      gear.position.set(s * 0.0392, ry, -HEAD_THICK * 0.52)
      headGroup.add(gear)

      const shaft = new T.Mesh(new T.CylinderGeometry(0.0020, 0.0020, 0.016, 12), brassMat)
      shaft.rotation.z = Math.PI / 2
      shaft.position.set(s * 0.046, ry, -HEAD_THICK * 0.52)
      headGroup.add(shaft)

      // Sculpted oval white pearloid classical tuning button!
      const btn = new T.Mesh(new T.SphereGeometry(0.0082, 18, 14), pearloidMat)
      btn.scale.set(0.55, 1.15, 0.72)
      btn.position.set(s * 0.056, ry, -HEAD_THICK * 0.52)
      btn.rotation.x = [0.22, -0.45, 0.35][k] * s
      headGroup.add(btn)
    }
  }
  for (let i = 0; i < 6; i++) {
    const s = i < 3 ? -1 : 1
    const ry = i < 3 ? rollerYs[i] : rollerYs[5 - i]
    rollerPositions.push(new T.Vector3(s * 0.0175, ry, -HEAD_THICK * 0.34).applyMatrix4(mHead))
  }

  // --------------------------------------------------------------------------
  // E. SCULPTED ROSEWOOD BRIDGE + 6 INDIVIDUAL RMC POLYDRIVE PIEZO SADDLES
  // --------------------------------------------------------------------------
  const bridgeGroup = new T.Group()
  bridgeGroup.position.set(0, BRIDGE_Y, 0)
  group.add(bridgeGroup)

  const bridgeAO = createContactShadow(0.200, 0.044, 0.42)
  bridgeAO.position.set(0, -0.009, 0.0002)
  bridgeGroup.add(bridgeAO)

  // Tapered Godin classical rosewood bridge silhouette (matches Photo 4!)
  const brShape = new T.Shape()
  brShape.moveTo(-0.088, 0.007)
  brShape.lineTo( 0.088, 0.007)
  brShape.quadraticCurveTo( 0.089, -0.009,  0.075, -0.014)
  brShape.quadraticCurveTo( 0.044, -0.016,  0.032, -0.022)
  brShape.lineTo(-0.032, -0.022)
  brShape.quadraticCurveTo(-0.044, -0.016, -0.075, -0.014)
  brShape.quadraticCurveTo(-0.089, -0.009, -0.088,  0.007)
  brShape.closePath()

  const brGeo = new T.ExtrudeGeometry(brShape, {
    depth: 0.0078, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.0012, bevelThickness: 0.0012
  })
  const brMesh = new T.Mesh(brGeo, rosewoodMat)
  brMesh.castShadow = true
  brMesh.receiveShadow = true
  bridgeGroup.add(brMesh)

  // 6 individual RMC Polydrive hex piezo saddle transducers + tie holes!
  const bridgeSpacing = 0.0114
  const nutSpacing = 0.0077
  for (let i = 0; i < 6; i++) {
    const sx = (i - 2.5) * bridgeSpacing
    const compY = i === 2 ? -0.0008 : i === 3 ? 0.0009 : (i - 2.5) * 0.0003
    // Individual dark piezo isolation cradle
    const cradle = new T.Mesh(new RoundedBoxGeometry(0.0092, 0.0044, 0.0022, 1, 0.0004), darkRecessMat)
    cradle.position.set(sx, compY, 0.0094)
    bridgeGroup.add(cradle)
    // Metallic champagne/brass-nickel RMC transducer saddle element
    const saddleEl = new T.Mesh(new RoundedBoxGeometry(0.0076, 0.0030, 0.0034, 2, 0.0007), rmcSaddleMat)
    saddleEl.position.set(sx, compY, 0.0108)
    saddleEl.castShadow = true
    bridgeGroup.add(saddleEl)
    // Recessed tie-block hole behind each saddle
    const tieHole = new T.Mesh(new T.CylinderGeometry(0.0026, 0.0026, 0.001, 14), darkRecessMat)
    tieHole.rotation.x = Math.PI / 2
    tieHole.position.set(sx, -0.0125, 0.0091)
    bridgeGroup.add(tieHole)
  }

  // --------------------------------------------------------------------------
  // F. BACK HARDWARE (4-BOLT HEEL, DUAL ACCESS PLATES, 1/4" & 13-PIN SYNTH JACK)
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK - 0.0001
  const screwGeo = new T.CylinderGeometry(0.0015, 0.0015, 0.0009, 10)
  screwGeo.rotateX(Math.PI / 2)

  // 4-bolt contoured heel (recessed chrome ferrules + Phillips bolts, matching Photo 7!)
  for (const [bx, by] of [[-0.014, 0.118], [0.015, 0.112], [-0.018, 0.088], [0.012, 0.078]]) {
    const ferrule = new T.Mesh(new T.CylinderGeometry(0.0052, 0.0052, 0.0014, 18), chromeMat)
    ferrule.rotation.x = Math.PI / 2
    ferrule.position.set(bx, by, backZ - 0.0004)
    group.add(ferrule)
    const head = new T.Mesh(new T.CylinderGeometry(0.0034, 0.0034, 0.0016, 16), chromeMat)
    head.rotation.x = Math.PI / 2
    head.position.set(bx, by, backZ - 0.001)
    group.add(head)
  }

  // Upper bass bout preamp access cover plate (matching Photo 7!)
  const upperCover = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(0.084, 0.088, 0.008), { depth: 0.002, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005 }),
    blackPlastic
  )
  upperCover.position.set(-0.086, 0.072, backZ - 0.0018)
  group.add(upperCover)
  for (const [sx, sy] of [[-0.122, 0.109], [-0.050, 0.109], [-0.122, 0.072], [-0.050, 0.072], [-0.122, 0.035], [-0.050, 0.035]]) {
    const sc = new T.Mesh(screwGeo, chromeMat)
    sc.position.set(sx, sy, backZ - 0.0024)
    group.add(sc)
  }

  // Lower center-back RMC piezo electronics cover plate (matching Photo 7!)
  const lowerCover = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(0.140, 0.054, 0.007), { depth: 0.002, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005 }),
    blackPlastic
  )
  lowerCover.position.set(-0.006, -0.156, backZ - 0.0018)
  group.add(lowerCover)
  for (const sx of [-0.070, -0.006, 0.058]) {
    for (const sy of [-0.134, -0.178]) {
      const sc = new T.Mesh(screwGeo, chromeMat)
      sc.position.set(sx, sy, backZ - 0.0024)
      group.add(sc)
    }
  }

  // Dual rim output plate on lower treble bout: 1/4" Guitar Out + 13-pin Roland GK Synth Access port
  const jackGroup = new T.Group()
  jackGroup.position.set(0.118, -0.278, -BODY_THICK * 0.5)
  jackGroup.rotation.set(Math.PI / 2, 0, 0.56, 'ZXY')
  group.add(jackGroup)
  const jPlate = new T.Mesh(new RoundedBoxGeometry(0.056, 0.024, 0.0024, 2, 0.0015), blackPlastic)
  jackGroup.add(jPlate)
  // 1/4" Jack
  const qJack = new T.Mesh(new T.CylinderGeometry(0.0052, 0.0052, 0.004, 16), chromeMat)
  qJack.rotation.x = Math.PI / 2; qJack.position.set(-0.014, 0, 0.0018); jackGroup.add(qJack)
  const qHole = new T.Mesh(new T.CylinderGeometry(0.0031, 0.0031, 0.0044, 14), darkRecessMat)
  qHole.rotation.x = Math.PI / 2; qHole.position.set(-0.014, 0, 0.0022); jackGroup.add(qHole)
  // 13-pin Synth DIN port
  const dinRing = new T.Mesh(new T.CylinderGeometry(0.0074, 0.0074, 0.004, 20), chromeMat)
  dinRing.rotation.x = Math.PI / 2; dinRing.position.set(0.012, 0, 0.0018); jackGroup.add(dinRing)
  const dinRecess = new T.Mesh(new T.CylinderGeometry(0.0056, 0.0056, 0.0044, 18), darkRecessMat)
  dinRecess.rotation.x = Math.PI / 2; dinRecess.position.set(0.012, 0, 0.0022); jackGroup.add(dinRecess)

  // Chrome Strap Pins
  for (const [px, py, rotZ] of [[-0.088, 0.156, 0.25], [0, -0.303, Math.PI]]) {
    const pin = new T.Group()
    pin.position.set(px, py, -BODY_THICK * 0.5)
    pin.rotation.z = rotZ
    group.add(pin)
    const stem = new T.Mesh(new T.CylinderGeometry(0.0036, 0.0046, 0.0085, 16), chromeMat)
    stem.position.y = 0.004; pin.add(stem)
    const cap = new T.Mesh(new T.CylinderGeometry(0.0062, 0.0042, 0.0035, 18), chromeMat)
    cap.position.y = 0.009; pin.add(cap)
  }

  // --------------------------------------------------------------------------
  // G. 6 NYLON STRINGS (3 SILVER-WOUND BASS + 3 CLEAR NYLON TREBLE)
  // --------------------------------------------------------------------------
  for (let i = 0; i < 6; i++) {
    const xBridge = (i - 2.5) * bridgeSpacing
    const xNut = (i - 2.5) * nutSpacing
    const zNut = fbSurfaceZ(xNut) + 0.0025
    const zSaddle = 0.0128
    const r = i < 3 ? (0.00062 - i * 0.00006) : (0.00052 - (i - 3) * 0.00006)
    const sMat = i < 3 ? silverWoundMat : clearNylonMat

    // Tie loop tucked behind RMC saddle
    const tieLoop = new T.Mesh(new T.TorusGeometry(0.0028, r * 1.15, 8, 12), sMat)
    tieLoop.rotation.y = Math.PI / 2
    tieLoop.position.set(xBridge, BRIDGE_Y - 0.0125, 0.0102)
    group.add(tieLoop)

    const pTie = new T.Vector3(xBridge, BRIDGE_Y - 0.012, 0.0108)
    const pSaddle = new T.Vector3(xBridge, BRIDGE_Y, zSaddle)
    const pNut = new T.Vector3(xNut, NUT_Y + 0.0024, zNut)
    const pRoller = rollerPositions[i]

    for (const [a, b] of [[pTie, pSaddle], [pSaddle, pNut], [pNut, pRoller]]) {
      const dir = new T.Vector3().subVectors(b, a)
      const len = dir.length()
      const sMesh = new T.Mesh(new T.CylinderGeometry(r, r, len, 8, 1), sMat)
      sMesh.position.copy(a).addScaledVector(dir, 0.5)
      sMesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
      group.add(sMesh)
    }
  }

  return group
}
