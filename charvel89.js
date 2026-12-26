import { bobbinGeometry } from './pickups.js'
import { charvelDecal, charvelHead, inlineTuners } from './headstocks.js'
import { carvedBody, armPlane } from './carvedBody.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  heightCanvasToNormalTexture,
  getLacquerMicroMaps,
  getKnurledMetalNormalMap,
  getPebbledPlasticMaps,
  getWoodPBR,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  mulberry32
} from './materials.js'

// ============================================================================
// ULTRA-DETAILED 1989 MIJ CHARVEL (CHUSHIN GAKKI) — CUSTOM PERSONAL BUILD
// Matched directly to the user's photo of their 1989 Charvel:
// - Classic rounded-horn Charvel Dinky/San Dimas superstrat body in vibrant
//   aged Tangelo Orange with subtle 35-year natural relicing (micro-checking,
//   honest edge dings/wood-peek along lower bout & horn, aged gloss patina)
// - TRUE 3D SCALLOPED dark Rosewood 24-fret fretboard (real concave U-scoops
//   between every fret wire!) with natural played patina & aged honey maple neck
// - Gloss Black pointy 6-in-line Charvel headstock with authentic white
//   "Charvel" Toothpaste script logo, 6 Chrome Gotoh/Jackson tuners, black
//   locking nut, and matching orange cloth FretWrap behind the nut!
// - Slanted white DiMarzio Invader-style single-coil (6 chunky hex poles) +
//   aged-white DiMarzio PAF Pro bridge humbucker (12 dark hex poles) inside a
//   black mounting ring
// - Two-tone Chrome Floyd Rose / JT-6 tremolo (chrome baseplate & saddles with
//   black rear fine-tuner block & black fine tuners), white Strat skirted Volume
//   knob, black-tipped toggle switch, and stamped chrome 4-bolt Charvel plate!
// ============================================================================

const SCALE = 0.648
const BRIDGE_Y = -0.156
const NUT_Y = BRIDGE_Y + SCALE // +0.492
const BODY_THICK = 0.043
const NUT_W = 0.042
const FB_END_W = 0.056
const FB_RADIUS = 0.355        // Classic 12"–16" compound Charvel feel
const FB_BASE_Z = 0.0054
const FB_CROWN = 0.0020

function fretY(n) {
  return NUT_Y - SCALE * (1 - Math.pow(2, -n / 12))
}
const FB_END_Y = fretY(24) - 0.0075

function neckWidthAtY(y) {
  const t = T.MathUtils.clamp((NUT_Y - y) / (NUT_Y - FB_END_Y), 0, 1)
  return T.MathUtils.lerp(NUT_W, FB_END_W, t)
}

function fbSurfaceZ(x) {
  const drop = FB_RADIUS - Math.sqrt(Math.max(0.0001, FB_RADIUS * FB_RADIUS - x * x))
  return FB_BASE_Z + FB_CROWN - drop
}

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
// 1. PROCEDURAL TEXTURES (AGED RELIC ORANGE, TOOTHPASTE LOGO, SCALLOPED ROSEWOOD)
// ============================================================================

// Naturally Aged 1989 Tangelo Orange Finish with Subtle Honest Play-Wear & Relic Checking
function createRelicOrangeTextures() {
  const w = 1024, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const ctx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rCanvas = document.createElement('canvas')
  rCanvas.width = w; rCanvas.height = h
  const rCtx = rCanvas.getContext('2d')

  const rand = mulberry32(198901)

  // Vivid glossy 1989 Charvel Tangerine / Safety Orange calibrated directly from the user's photo
  // (sampled median #fa8d04 / #fd9204 -> pure zero-blue tangerine under Khronos PBR Neutral!)
  const grad = ctx.createRadialGradient(w * 0.48, h * 0.48, w * 0.06, w * 0.50, h * 0.50, w * 0.64)
  grad.addColorStop(0.0, '#ff8e00')
  grad.addColorStop(0.55, '#fa7c00')
  grad.addColorStop(1.0, '#e66200')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  hCtx.fillStyle = '#c8c8c8'
  hCtx.fillRect(0, 0, w, h)
  // Liquid wet gloss polyurethane base (~0.07 roughness) with subtle played pick-wear haze
  rCtx.fillStyle = '#242424'
  rCtx.fillRect(0, 0, w, h)

  // Subtle pick-swirl wear haze between pickups & volume knob (honest 35-year player wear!)
  const pickWear = rCtx.createRadialGradient(w * 0.56, h * 0.55, 10, w * 0.56, h * 0.55, 155)
  pickWear.addColorStop(0.0, 'rgba(84, 84, 84, 0.46)')
  pickWear.addColorStop(1.0, 'rgba(20, 20, 20, 0.0)')
  rCtx.fillStyle = pickWear
  rCtx.fillRect(0, 0, w, h)

  // Fine hairline pick scratches in the strumming zone
  for (let i = 0; i < 110; i++) {
    const px = w * 0.44 + rand() * w * 0.24
    const py = h * 0.44 + rand() * h * 0.22
    const len = 12 + rand() * 34
    const ang = -0.55 + (rand() - 0.5) * 0.45
    hCtx.strokeStyle = 'rgba(155, 155, 155, 0.28)'
    hCtx.lineWidth = 0.8
    hCtx.beginPath()
    hCtx.moveTo(px, py); hCtx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len)
    hCtx.stroke()
    rCtx.strokeStyle = 'rgba(115, 115, 115, 0.34)'
    rCtx.lineWidth = 1.0
    rCtx.beginPath()
    rCtx.moveTo(px, py); rCtx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len)
    rCtx.stroke()
  }

  // Fine vintage lacquer checking micro-lines (catches light gently at glancing angles without darkening paint)
  for (let i = 0; i < 22; i++) {
    const sx = w * (0.14 + rand() * 0.72)
    const sy = h * (0.16 + rand() * 0.72)
    const len = 35 + rand() * 115
    hCtx.strokeStyle = 'rgba(142, 142, 142, 0.35)'
    hCtx.lineWidth = 0.8
    hCtx.beginPath()
    hCtx.moveTo(sx, sy)
    hCtx.quadraticCurveTo(sx + len * 0.5, sy + (rand() - 0.5) * 14, sx + len, sy + (rand() - 0.5) * 10)
    hCtx.stroke()
  }

  // Subtle organic micro-worn rim chips tucked strictly on the outer body perimeter edges!
  function paintOrganicChip(cx, cy, size, seedOff) {
    const verts = []
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2
      const r = size * (0.55 + ((Math.sin(k * 3.7 + seedOff) + 1) * 0.32))
      verts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.65])
    }
    const trace = c => {
      c.beginPath()
      c.moveTo(verts[0][0], verts[0][1])
      for (let k = 1; k < verts.length; k++) c.lineTo(verts[k][0], verts[k][1])
      c.closePath()
    }
    // Natural golden-amber aged alder peek right on the rim edge
    ctx.fillStyle = 'rgba(148, 86, 36, 0.82)'
    trace(ctx); ctx.fill()
    ctx.strokeStyle = 'rgba(205, 112, 22, 0.45)'
    ctx.lineWidth = 1.2
    ctx.stroke()

    hCtx.fillStyle = '#727272'
    trace(hCtx); hCtx.fill()
    rCtx.fillStyle = '#c4c4c4'
    trace(rCtx); rCtx.fill()
  }
  // Tucked right along the outer lower-bout rim and horn perimeter (never floating in the center face!)
  paintOrganicChip(w * 0.025, h * 0.78, 8, 1.1)
  paintOrganicChip(w * 0.14, h * 0.965, 7, 2.4)
  paintOrganicChip(w * 0.935, h * 0.86, 8, 3.8)
  paintOrganicChip(w * 0.09, h * 0.035, 6, 5.2)
  paintOrganicChip(w * 0.975, h * 0.72, 6, 6.7)

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8

  const normalMap = heightCanvasToNormalTexture(hCanvas, 1.35, false)
  const roughnessMap = new T.CanvasTexture(rCanvas)
  roughnessMap.anisotropy = 8

  return { map, normalMap, roughnessMap }
}

// Aged Played Scalloped Rosewood Fretboard Texture (subtle lighter finger-wear sheen in scalloped troughs!)
function createPlayedRosewoodTexture() {
  const w = 512, h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const rand = mulberry32(198924)

  ctx.fillStyle = '#3a261e'
  ctx.fillRect(0, 0, w, h)

  for (let i = 0; i < 360; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() < 0.58
      ? `rgba(22, 12, 8, ${0.18 + rand() * 0.30})`
      : `rgba(98, 66, 48, ${0.14 + rand() * 0.22})`
    ctx.lineWidth = 1 + rand() * 9
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 18, h * 0.33, x + (rand() - 0.5) * 18, h * 0.66, x, h)
    ctx.stroke()
  }

  // Subtle naturally worn lighter rosewood patina right in the middle of each scalloped fret trough!
  for (let n = 1; n <= 24; n++) {
    const yMid = (fretY(n - 1) + fretY(n)) * 0.5
    const cy = (1 - (yMid - FB_END_Y) / (NUT_Y - FB_END_Y)) * h
    const spanPx = Math.abs(fretY(n) - fretY(n - 1)) / (NUT_Y - FB_END_Y) * h
    const g = ctx.createRadialGradient(w * 0.52, cy, 4, w * 0.52, cy, Math.max(12, spanPx * 0.65))
    g.addColorStop(0.0, 'rgba(138, 102, 78, 0.22)')
    g.addColorStop(1.0, 'rgba(58, 38, 30, 0.0)')
    ctx.fillStyle = g
    ctx.fillRect(0, cy - spanPx, w, spanPx * 2)
  }

  // Fine dark open rosewood pores
  for (let i = 0; i < 8000; i++) {
    ctx.fillStyle = `rgba(14, 7, 5, ${0.22 + rand() * 0.32})`
    ctx.fillRect(rand() * w, rand() * h, 0.7 + rand() * 0.9, 4 + rand() * 20)
  }

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// 1989 Stamped Chrome Charvel 4-Bolt Neck Plate Texture
function createCharvelNeckPlateTexture() {
  const w = 512, h = 512
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')

  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0.0, '#dce2ea')
  g.addColorStop(0.5, '#f0f4f8')
  g.addColorStop(1.0, '#bec6d0')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = 'rgba(28, 30, 36, 0.80)'
  ctx.textAlign = 'center'
  ctx.font = 'italic 900 78px "Brush Script MT", Georgia, serif'
  ctx.fillText('Charvel', w / 2, 188)
  ctx.font = '700 24px Arial, sans-serif'
  ctx.fillText('P.O. BOX 2344 · FORT WORTH, TX', w / 2, 265)
  ctx.font = '700 28px "Courier New", monospace'
  ctx.fillText('C 893417', w / 2, 345)

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Aged Cream "VOLUME" Strat Skirted Knob Top Texture
function createVolumeKnobTexture() {
  const s = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = s
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#efe2c2'
  ctx.fillRect(0, 0, s, s)
  ctx.fillStyle = '#5a5244'
  ctx.font = '700 32px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('VOLUME', s / 2, s / 2)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// ============================================================================
// 2. CLASSIC 1989 CHARVEL DINKY / SAN DIMAS BODY SILHOUETTE (ROUNDED 80s HORNS!)
// ============================================================================

// Compact Dinky shoulders and a deeper, narrower treble cutaway.
const CHARVEL_OUTLINE_MM = [
  [-26, 69], [26, 47], [30, 22], [44, 7], [61, 5],
  [79, 14], [94, 37], [105, 68], [114, 84], [121, 78],
  [124, 58], [120, 30], [108, -8], [101, -38], [103, -63],
  [118, -98], [139, -142], [149, -179], [148, -217],
  [134, -249], [108, -271], [65, -285], [4, -290],
  [-55, -286], [-100, -274], [-132, -252], [-149, -220],
  [-152, -190], [-143, -147], [-121, -94], [-106, -55],
  [-104, -28], [-113, 10], [-127, 59], [-130, 97],
  [-125, 128], [-114, 145], [-105, 144], [-100, 128],
  [-96, 100], [-86, 74], [-69, 58], [-49, 56]
]

function dinkyArmDrop(x, y) {
  const d = -0.77 * x - 0.638 * y - 0.171
  return armPlane(d, 0.032, 0.224)
}

function dinkyBellyLift(x, y) {
  const edge = -x - 0.035 - 4.8 * (y + 0.046) ** 2
  return 0.016 * T.MathUtils.smoothstep(edge, 0, 0.099)
}

// ============================================================================
// 3. BUILD THE COMPLETE 1989 MIJ CHARVEL MASTERPIECE
// ============================================================================

export function buildCharvel1989() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const relicTex = createRelicOrangeTextures()
  const logoTex = charvelDecal()
  const rosewoodTex = createPlayedRosewoodTexture()
  const neckPlateTex = createCharvelNeckPlateTexture()
  const volKnobTex = createVolumeKnobTexture()
  const rosewoodPBR = getWoodPBR('rosewood')
  const agedMaplePBR = getWoodPBR('vintageMaple')
  const lacquerMicro = getLacquerMicroMaps()
  const pebbled = getPebbledPlasticMaps()

  const chromeMat = createMetalMaterial('chrome')
  // Bright studio-calibrated chrome for front-facing Floyd Rose plate/saddles & tuners
  // (slightly wider lobe so it gleams bright silver-chrome under dark-wall obsidian lighting!)
  const brightChromeMat = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.86,
    roughness: 0.22,
    clearcoat: 0.72,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.75
  })
  const blackMetal = createMetalMaterial('black')
  const cosmoMetal = createMetalMaterial('cosmo')
  const knurledBlack = blackMetal.clone()
  knurledBlack.normalMap = getKnurledMetalNormalMap()
  knurledBlack.normalScale = new T.Vector2(0.8, 0.8)

  const blackPlastic = createPlasticMaterial(0x131418, true)
  const glossBlackHead = new T.MeshPhysicalMaterial({
    color: 0x0d0e12,
    roughness: 0.16,
    roughnessMap: lacquerMicro.roughnessMap,
    clearcoat: 0.92,
    clearcoatRoughness: 0.06,
    reflectivity: 0.72
  })
  const agedWhitePickupMat = createPlasticMaterial(0xf5eedb, false)
  const crispWhitePickupMat = createPlasticMaterial(0xf7f6f0, false)
  const darkCavity = new T.MeshStandardMaterial({ color: 0x060709, roughness: 0.88 })

  // Gloss Aged Tangerine / Safety Orange Body with Wet Clearcoat & Subtle Play-Wear!
  const orangeBodyMat = new T.MeshPhysicalMaterial({
    map: relicTex.map,
    normalMap: relicTex.normalMap,
    normalScale: new T.Vector2(0.24, 0.24),
    roughnessMap: relicTex.roughnessMap,
    roughness: 0.94,
    metalness: 0.0,
    clearcoat: 0.9,
    clearcoatRoughnessMap: relicTex.roughnessMap,
    clearcoatRoughness: 0.88,
    clearcoatNormalMap: lacquerMicro.normalMap,
    clearcoatNormalScale: new T.Vector2(0.08, 0.08),
    ior: 1.5
  })

  // Warm Honey-Aged Satin Quartersawn Maple Neck
  const agedMapleMat = new T.MeshPhysicalMaterial({
    map: agedMaplePBR.map,
    normalMap: agedMaplePBR.normalMap,
    normalScale: new T.Vector2(0.38, 0.38),
    color: 0xf4dfb8,
    roughness: 0.44,
    clearcoat: 0.24,
    clearcoatRoughness: 0.38
  })

  // Naturally Played Scalloped Rosewood Fretboard
  const scallopedRosewoodMat = new T.MeshPhysicalMaterial({
    map: rosewoodTex,
    normalMap: rosewoodPBR.normalMap,
    normalScale: new T.Vector2(0.55, 0.55),
    roughnessMap: rosewoodPBR.roughnessMap,
    roughness: 0.62,
    clearcoat: 0.14,
    clearcoatRoughness: 0.40
  })

  // Matching Vibrant Tangerine-Orange Cloth FretWrap behind the locking nut (matches photo!)
  const fretWrapMat = new T.MeshStandardMaterial({
    color: 0xff6e00,
    normalMap: pebbled.normalMap,
    normalScale: new T.Vector2(0.60, 0.60),
    roughness: 0.84,
    metalness: 0.0
  })

  const woundStringMat = new T.MeshStandardMaterial({ color: 0xc8ced7, metalness: 0.92, roughness: 0.30 })
  const plainStringMat = new T.MeshStandardMaterial({ color: 0xedf2f8, metalness: 0.98, roughness: 0.14 })
  const tinyScrewGeo = new T.CylinderGeometry(0.0014, 0.0014, 0.0009, 10)
  tinyScrewGeo.rotateX(Math.PI / 2)

  // --------------------------------------------------------------------------
  // A. CLASSIC 1989 CHARVEL ROUNDED-HORN SUPERSTRAT BODY
  // --------------------------------------------------------------------------
  const bodyGeo = carvedBody(CHARVEL_OUTLINE_MM, {
    thickness: BODY_THICK, radius: 0.006, drop: dinkyArmDrop, lift: dinkyBellyLift
  })
  const bodyMesh = new T.Mesh(bodyGeo, orangeBodyMat)
  bodyMesh.castShadow = true
  bodyMesh.receiveShadow = true
  group.add(bodyMesh)

  // --------------------------------------------------------------------------
  // B. AGED HONEY-MAPLE NECK + TRUE 3D SCALLOPED 24-FRET ROSEWOOD FRETBOARD!
  // --------------------------------------------------------------------------
  {
    const segY = 30, segU = 18
    const positions = [], uvs = [], indices = []
    for (let j = 0; j <= segY; j++) {
      const ty = j / segY
      const y = T.MathUtils.lerp(FB_END_Y + 0.008, NUT_Y + 0.006, ty)
      const halfW = neckWidthAtY(y) * 0.5
      const heelBlend = Math.pow(1 - T.MathUtils.clamp(ty * 4.4, 0, 1), 2)
      const neckDepth = T.MathUtils.lerp(0.0155, 0.0132, ty) + heelBlend * 0.013
      for (let i = 0; i <= segU; i++) {
        const u = i / segU, theta = Math.PI * u
        positions.push(-Math.cos(theta) * halfW, y, -Math.pow(Math.sin(theta), 0.74) * neckDepth)
        uvs.push(u, ty * 2.2)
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
    const neckMesh = new T.Mesh(neckGeo, agedMapleMat)
    neckMesh.castShadow = true
    group.add(neckMesh)
  }

  // TRUE 3D SCALLOPED FRETBOARD GEOMETRY!
  // Samples 5 longitudinal slices per fret span so EVERY SINGLE FRET SPACE is physically carved concave!
  const fbGroup = new T.Group()
  group.add(fbGroup)

  const fbYs = []
  const fbScallopDepths = []
  const subsPerFret = 5
  // End tongue below fret 24
  fbYs.push(FB_END_Y); fbScallopDepths.push(0)
  for (let n = 24; n >= 1; n--) {
    const yLo = fretY(n)
    const yHi = fretY(n - 1)
    for (let s = 0; s < subsPerFret; s++) {
      const t = s / subsPerFret // 0 at fret n, 0.5 at mid-scoop, approaching fret n-1
      const y = T.MathUtils.lerp(yLo, yHi, t)
      // Smooth sine-arch scallop scoop: 0 right at each fret wire, ~1.5mm concave carve at center!
      const depth = Math.sin(t * Math.PI) * 0.00155
      fbYs.push(y)
      fbScallopDepths.push(depth)
    }
  }
  fbYs.push(NUT_Y); fbScallopDepths.push(0)

  const fbSegX = 14
  const fbPos = [], fbUV = [], fbIdx = []
  for (let j = 0; j < fbYs.length; j++) {
    const y = fbYs[j]
    const scoop = fbScallopDepths[j]
    const ty = (y - FB_END_Y) / (NUT_Y - FB_END_Y)
    const halfW = neckWidthAtY(y) * 0.5
    for (let i = 0; i <= fbSegX; i++) {
      const u = i / fbSegX
      const x = T.MathUtils.lerp(-halfW, halfW, u)
      // Gently taper scallop slightly at very edges so fretboard binding edge stays crisp
      const edgeKeep = 0.72 + 0.28 * Math.sin(u * Math.PI)
      fbPos.push(x, y, fbSurfaceZ(x) - scoop * edgeKeep)
      fbUV.push(u, ty)
    }
  }
  const fbStride = fbSegX + 1
  for (let j = 0; j < fbYs.length - 1; j++) {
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
  const fbMesh = new T.Mesh(fbGeo, scallopedRosewoodMat)
  fbMesh.receiveShadow = true
  fbGroup.add(fbMesh)

  // Scalloped Rosewood Side Skirts (following the scalloped wave edges!)
  for (const s of [-1, 1]) {
    const sPos = [], sIdx = []
    for (let j = 0; j < fbYs.length; j++) {
      const y = fbYs[j]
      const x = s * neckWidthAtY(y) * 0.5
      const zTop = fbSurfaceZ(x) - fbScallopDepths[j] * 0.72
      sPos.push(x, y, zTop, x, y, 0)
      if (j < fbYs.length - 1) {
        const b = j * 2
        if (s > 0) sIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
        else sIdx.push(b + 1, b, b + 2, b + 3, b + 1, b + 2)
      }
    }
    const sGeo = new T.BufferGeometry()
    sGeo.setAttribute('position', new T.Float32BufferAttribute(sPos, 3))
    sGeo.setIndex(sIdx)
    sGeo.computeVertexNormals()
    fbGroup.add(new T.Mesh(sGeo, scallopedRosewoodMat))
  }
  const fbCap = new T.Mesh(new T.BoxGeometry(FB_END_W, 0.002, FB_BASE_Z + 0.0014), scallopedRosewoodMat)
  fbCap.position.set(0, FB_END_Y, (FB_BASE_Z + 0.0014) * 0.5)
  fbGroup.add(fbCap)

  // 24 Jumbo Curved Frets standing proud above the scalloped rosewood valleys!
  for (let n = 1; n <= 24; n++) {
    const fy = fretY(n)
    const halfW = neckWidthAtY(fy) * 0.5 - 0.0004
    const pts = []
    for (let k = 0; k <= 10; k++) {
      const x = T.MathUtils.lerp(-halfW, halfW, k / 10)
      pts.push(new T.Vector3(x, fy, fbSurfaceZ(x) + 0.00065))
    }
    fbGroup.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.00095, 8, false), chromeMat))
  }

  // Subtle vintage pearloid side dots on bass fretboard edge
  const sdGeo = new T.CylinderGeometry(0.0010, 0.0010, 0.0006, 12)
  sdGeo.rotateZ(Math.PI / 2)
  for (const f of [3, 5, 7, 9, 12, 15, 17, 19, 21, 24]) {
    const yMid = (fretY(f - 1) + fretY(f)) * 0.5
    const xEdge = -neckWidthAtY(yMid) * 0.5 - 0.0002
    for (const dy of (f === 12 || f === 24) ? [-0.0028, 0.0028] : [0]) {
      const sd = new T.Mesh(sdGeo, agedWhitePickupMat)
      sd.position.set(xEdge, yMid + dy, FB_BASE_Z * 0.52)
      fbGroup.add(sd)
    }
  }

  // Black 42mm Locking Nut
  const lockBase = new T.Mesh(new RoundedBoxGeometry(NUT_W + 0.001, 0.013, 0.0068, 2, 0.0008), blackMetal)
  lockBase.position.set(0, NUT_Y + 0.003, FB_BASE_Z + 0.0022)
  fbGroup.add(lockBase)
  for (const cx of [-NUT_W * 0.30, 0, NUT_W * 0.30]) {
    const clamp = new T.Mesh(new RoundedBoxGeometry(0.009, 0.009, 0.0024, 2, 0.0006), cosmoMetal)
    clamp.position.set(cx, NUT_Y + 0.003, FB_BASE_Z + 0.0062)
    fbGroup.add(clamp)
  }

  // --------------------------------------------------------------------------
  // C. GLOSS BLACK POINTY 1989 CHARVEL HEADSTOCK + WHITE TOOTHPASTE LOGO + ORANGE FRETWRAP!
  // --------------------------------------------------------------------------
  const HEAD_ANGLE = T.MathUtils.degToRad(13)
  const headGroup = new T.Group()
  headGroup.position.set(0, NUT_Y + 0.004, FB_BASE_Z + 0.0005)
  headGroup.rotation.x = -HEAD_ANGLE
  group.add(headGroup)

  // Iconic sharp pointy Jackson/Charvel 6-in-line headstock silhouette (matches photo!)
  const headShape = charvelHead()
  const HEAD_THICK = 0.015

  // Gloss black headstock face cap + natural honey-aged maple back!
  const headFrontGeo = new T.ExtrudeGeometry(headShape, {
    depth: 0.0022, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0005, bevelThickness: 0.0005
  })
  headFrontGeo.translate(0, 0, -0.0027)
  headGroup.add(new T.Mesh(headFrontGeo, glossBlackHead))

  const headBackGeo = new T.ExtrudeGeometry(headShape, {
    depth: HEAD_THICK - 0.0032, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0006, bevelThickness: 0.0006
  })
  headBackGeo.translate(0, 0, -HEAD_THICK + 0.0006)
  headGroup.add(new T.Mesh(headBackGeo, agedMapleMat))

  // Iconic White 1989 Charvel "Toothpaste" Logo Decal!
  const logoPlane = new T.Mesh(
    new T.PlaneGeometry(0.100, 0.180),
    new T.MeshPhysicalMaterial({ map: logoTex, transparent: true, alphaTest: 0.05, roughness: 0.18, clearcoat: 0.9, depthWrite: false })
  )
  logoPlane.position.set(0.020, 0.090, 0.00018)
  headGroup.add(logoPlane)

  const cover = new T.Shape([
    new T.Vector2(-0.016, 0.004), new T.Vector2(-0.004, 0.047),
    new T.Vector2(0.004, 0.047), new T.Vector2(0.016, 0.004)
  ])
  const coverMesh = new T.Mesh(new T.ExtrudeGeometry(cover, {
    depth: 0.001, bevelThickness: 0.00025, bevelSize: 0.00025, bevelSegments: 2
  }), blackPlastic)
  headGroup.add(coverMesh)
  const screw = new T.Mesh(new T.CylinderGeometry(0.0015, 0.0015, 0.001, 12), brightChromeMat)
  screw.rotateX(Math.PI / 2)
  screw.position.set(0, 0.042, 0.0014)
  headGroup.add(screw)

  // Matching Orange Cloth FretWrap wrapped snugly right behind the locking nut (exact personal detail in photo!)
  const fretWrap = new T.Mesh(
    new RoundedBoxGeometry(NUT_W + 0.009, 0.019, 0.022, 3, 0.006),
    fretWrapMat
  )
  fretWrap.position.set(0, 0.016, -0.0025)
  headGroup.add(fretWrap)

  // 6-in-Line Chrome Jackson/Gotoh Tuners along bass edge (matches photo!)
  const tunerPostPositions = inlineTuners(headGroup, {
    start: [-25, 44], step: [13, 18.6], metal: brightChromeMat,
    wound: woundStringMat, plain: plainStringMat, thickness: HEAD_THICK
  })

  // --------------------------------------------------------------------------
  // D. EXACT SH PICKUPS: SLANTED WHITE DIMARZIO INVADER SINGLE + WHITE PAF PRO IN BLACK RING!
  // --------------------------------------------------------------------------
  const saddleSpacing = 0.0106

  // 1. Slanted White DiMarzio Invader-Style Neck Single-Coil (6 chunky hex poles!)
  {
    const scG = new T.Group()
    scG.position.set(0, -0.044, 0)
    scG.rotation.z = -0.22 // Steep classic Charvel slanted neck single-coil angle (matches photo!)
    group.add(scG)

    const scCav = new T.Mesh(
      new T.ExtrudeGeometry(roundedRectShape(0.084, 0.022, 0.010), { depth: 0.0008, bevelEnabled: false }),
      darkCavity
    )
    scCav.position.z = -0.0002
    scG.add(scCav)

    // White oval-ended single-coil cover
    const cover = new T.Mesh(bobbinGeometry(0.079, 0.019, 0.0115), crispWhitePickupMat)
    cover.position.z = 0.0058
    cover.castShadow = true
    cover.receiveShadow = true
    scG.add(cover)

    // 6 chunky silver/chrome Invader-style oversized hex cap pole pieces!
    for (let i = 0; i < 6; i++) {
      const px = (i - 2.5) * 0.0104
      const pole = new T.Mesh(new T.CylinderGeometry(0.0031, 0.0031, 0.0018, 12), brightChromeMat)
      pole.rotation.x = Math.PI / 2; pole.position.set(px, 0, 0.0118)
      scG.add(pole)
      const hexRecess = new T.Mesh(new T.CylinderGeometry(0.0014, 0.0014, 0.0010, 6), darkCavity)
      hexRecess.rotation.x = Math.PI / 2; hexRecess.position.set(px, 0, 0.0124)
      scG.add(hexRecess)
    }
  }

  // 2. Aged-White DiMarzio PAF Pro Bridge Humbucker inside Matte-Black Mounting Ring!
  {
    const hbG = new T.Group()
    hbG.position.set(0, -0.106, 0)
    group.add(hbG)

    const hbAO = createContactShadow(0.106, 0.058, 0.45)
    hbAO.position.z = 0.0003
    hbG.add(hbAO)

    // Matte-black humbucker mounting ring with 4 chrome corner screws + 2 height screws (matches photo!)
    const ringW = 0.090, ringH = 0.045
    const ringShape = roundedRectShape(ringW, ringH, 0.0036)
    ringShape.holes.push(roundedRectShape(0.072, 0.038, 0.0028))
    const ring = new T.Mesh(
      new T.ExtrudeGeometry(ringShape, { depth: 0.0055, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005, bevelSegments: 2 }),
      blackPlastic
    )
    ring.castShadow = true
    hbG.add(ring)

    for (const sx of [-0.0405, 0.0405]) {
      for (const sy of [-0.0185, 0.0185]) {
        const rs = new T.Mesh(tinyScrewGeo, brightChromeMat)
        rs.position.set(sx, sy, 0.0062)
        hbG.add(rs)
      }
      const hs = new T.Mesh(tinyScrewGeo, brightChromeMat)
      hs.scale.set(1.2, 1.2, 1.2)
      hs.position.set(sx - Math.sign(sx) * 0.0015, 0, 0.0064)
      hbG.add(hs)
    }

    // Dual aged-white/cream DiMarzio PAF Pro bobbins with 12 bright satin-steel Allen hex poles!
    for (const dy of [-0.0094, 0.0094]) {
      const bobbin = new T.Mesh(bobbinGeometry(0.0685, 0.0172, 0.0112), agedWhitePickupMat)
      bobbin.position.set(0, dy, 0.0058)
      bobbin.castShadow = true
      bobbin.receiveShadow = true
      hbG.add(bobbin)

      for (let i = 0; i < 6; i++) {
        const px = (i - 2.5) * saddleSpacing
        const pole = new T.Mesh(new T.CylinderGeometry(0.0024, 0.0024, 0.0014, 12), brightChromeMat)
        pole.rotation.x = Math.PI / 2; pole.position.set(px, dy, 0.0118)
        hbG.add(pole)
        const hexSocket = new T.Mesh(new T.CylinderGeometry(0.0011, 0.0011, 0.0008, 6), darkCavity)
        hexSocket.rotation.x = Math.PI / 2; hexSocket.position.set(px, dy, 0.0124)
        hbG.add(hexSocket)
      }
    }
  }

  // --------------------------------------------------------------------------
  // E. TWO-TONE CHROME FLOYD ROSE / JT-6 TREMOLO WITH BLACK FINE TUNERS! (PHOTO!)
  // --------------------------------------------------------------------------
  const bridgeGroup = new T.Group()
  bridgeGroup.position.set(0, BRIDGE_Y, 0)
  group.add(bridgeGroup)

  const bridgeW = 6 * saddleSpacing + 0.022
  const saddleX = []
  for (let i = 0; i < 6; i++) saddleX.push((i - 2.5) * saddleSpacing)

  const bridgeAO = createContactShadow(bridgeW + 0.020, 0.088, 0.50)
  bridgeAO.position.set(0, -0.016, 0.0003)
  bridgeGroup.add(bridgeAO)

  // Bright Gleaming Chrome Main Baseplate (prominent top & saddle bay matching photo!)
  const bp = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(bridgeW + 0.006, 0.048, 0.004), { depth: 0.0052, bevelEnabled: true, bevelSize: 0.0010, bevelThickness: 0.0010, bevelSegments: 3 }),
    brightChromeMat
  )
  bp.position.set(0, -0.009, 0.0014)
  bp.castShadow = true
  bridgeGroup.add(bp)

  // Contrasting Black Rear Fine-Tuner Deck & Block along bottom edge (exact two-tone chrome + black look in photo!)
  const blackDeck = new T.Mesh(new RoundedBoxGeometry(bridgeW - 0.004, 0.016, 0.0085, 2, 0.0015), blackMetal)
  blackDeck.position.set(0, -0.036, 0.0056)
  bridgeGroup.add(blackDeck)

  for (const sx of [-bridgeW * 0.48, bridgeW * 0.48]) {
    const stud = new T.Mesh(new T.CylinderGeometry(0.0048, 0.0048, 0.006, 16), brightChromeMat)
    stud.rotation.x = Math.PI / 2; stud.position.set(sx, 0.012, 0.0044)
    bridgeGroup.add(stud)
  }

  for (let i = 0; i < 6; i++) {
    const sx = saddleX[i]
    // Gleaming Bright Chrome Locking Saddles
    const saddle = new T.Mesh(new RoundedBoxGeometry(0.0094, 0.025, 0.0082, 2, 0.0014), brightChromeMat)
    saddle.position.set(sx, -0.001, 0.0096)
    saddle.castShadow = true
    bridgeGroup.add(saddle)

    // Chrome string-lock collar + black clamp screw
    const lockBolt = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.014, 10), brightChromeMat)
    lockBolt.position.set(sx, -0.019, 0.0094)
    bridgeGroup.add(lockBolt)

    // Black Knurled Fine-Tuner Thumbscrew
    const ft = new T.Mesh(new T.CylinderGeometry(0.0039, 0.0039, 0.0068, 16), knurledBlack)
    ft.rotation.x = Math.PI / 2
    ft.position.set(sx, -0.036, 0.0114)
    bridgeGroup.add(ft)
  }

  // --------------------------------------------------------------------------
  // F. FRONT CONTROLS: AGED WHITE SKIRTED VOLUME KNOB + BLACK-TIPPED TOGGLE SWITCH!
  // --------------------------------------------------------------------------
  const knobG = new T.Group()
  knobG.position.set(0.068, -0.114, 0)
  group.add(knobG)

  const kAO = createContactShadow(0.032, 0.032, 0.46)
  kAO.position.z = 0.0003
  knobG.add(kAO)

  const kSkirt = new T.Mesh(new T.CylinderGeometry(0.0118, 0.0132, 0.0040, 28), agedWhitePickupMat)
  kSkirt.rotation.x = Math.PI / 2; kSkirt.position.z = 0.0021
  knobG.add(kSkirt)

  const kBody = new T.Mesh(new T.CylinderGeometry(0.0092, 0.0102, 0.0105, 28), agedWhitePickupMat)
  kBody.rotation.x = Math.PI / 2; kBody.position.z = 0.0092; kBody.castShadow = true
  knobG.add(kBody)

  const kTop = new T.Mesh(
    new T.CircleGeometry(0.0088, 24),
    new T.MeshStandardMaterial({ map: volKnobTex, roughness: 0.32 })
  )
  kTop.position.z = 0.0146
  knobG.add(kTop)

  // Black-tipped 3-way toggle switch cleanly below-right of Volume knob (exact photo placement!)
  const togG = new T.Group()
  togG.position.set(0.104, -0.168, 0)
  group.add(togG)

  const togWasher = new T.Mesh(new T.CylinderGeometry(0.0072, 0.0072, 0.0014, 18), chromeMat)
  togWasher.rotation.x = Math.PI / 2; togWasher.position.z = 0.0007
  togG.add(togWasher)

  const togNut = new T.Mesh(new T.CylinderGeometry(0.0048, 0.0048, 0.0036, 6), chromeMat)
  togNut.rotation.x = Math.PI / 2; togNut.position.z = 0.0028
  togG.add(togNut)

  const togShaft = new T.Mesh(new T.CylinderGeometry(0.0018, 0.0016, 0.015, 12), chromeMat)
  togShaft.rotation.x = Math.PI / 2 + 0.22; togShaft.position.set(0, -0.0012, 0.0105)
  togG.add(togShaft)

  const togTip = new T.Mesh(new T.CapsuleGeometry(0.0034, 0.006, 8, 14), blackPlastic)
  togTip.rotation.x = Math.PI / 2 + 0.22; togTip.position.set(0, -0.0032, 0.0188); togTip.castShadow = true
  togG.add(togTip)

  // Side Output Jack & Chrome Strap Pins
  const rimJackG = new T.Group()
  rimJackG.position.set(0.145, -0.242, -BODY_THICK * 0.5)
  rimJackG.rotation.set(0, Math.PI / 2, -0.48, 'ZYX')
  group.add(rimJackG)
  const jPlate = new T.Mesh(new RoundedBoxGeometry(0.024, 0.036, 0.002, 2, 0.003), chromeMat)
  rimJackG.add(jPlate)
  const jBarrel = new T.Mesh(new T.CylinderGeometry(0.0056, 0.0056, 0.005, 16), chromeMat)
  jBarrel.rotation.x = Math.PI / 2; jBarrel.position.z = 0.002; rimJackG.add(jBarrel)

  function addStrapPin(pos, rotZ) {
    const sp = new T.Group()
    sp.position.set(...pos); sp.rotation.z = rotZ
    const stem = new T.Mesh(new T.CylinderGeometry(0.0038, 0.003, 0.0075, 14), chromeMat)
    stem.position.y = 0.004; sp.add(stem)
    const cap = new T.Mesh(new T.CylinderGeometry(0.0065, 0.0058, 0.003, 16), chromeMat)
    cap.position.y = 0.0085; sp.add(cap)
    group.add(sp)
  }
  addStrapPin([-0.114, 0.152, -BODY_THICK * 0.5], 0.22)
  addStrapPin([0.000, -0.296, -BODY_THICK * 0.5], Math.PI)

  // --------------------------------------------------------------------------
  // G. BACK HARDWARE: 1989 STAMPED CHROME CHARVEL NECK PLATE + TREM & CONTROL COVERS
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK - 0.0002

  // Stamped Chrome 4-Bolt Charvel Neck Plate (classic 1989 MIJ Fort Worth plate!)
  const npGasket = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(0.055, 0.067, 0.005), { depth: 0.0014, bevelEnabled: false }),
    blackPlastic
  )
  npGasket.position.set(0, 0.022, backZ - 0.0012)
  group.add(npGasket)

  const npGeo = new T.ExtrudeGeometry(roundedRectShape(0.051, 0.063, 0.004), {
    depth: 0.0022, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005, bevelSegments: 2
  })
  npGeo.computeBoundingBox()
  {
    const { min, max } = npGeo.boundingBox
    const p = npGeo.attributes.position, u = npGeo.attributes.uv
    for (let i = 0; i < p.count; i++) {
      u.setXY(i, 1 - (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y))
    }
  }
  const npMat = new T.MeshPhysicalMaterial({ map: neckPlateTex, metalness: 0.92, roughness: 0.18, clearcoat: 0.3 })
  const npMesh = new T.Mesh(npGeo, [npMat, chromeMat])
  npMesh.position.set(0, 0.022, backZ - 0.0032)
  group.add(npMesh)

  for (const [sx, sy] of [[-0.0185, 0.046], [0.0185, 0.046], [-0.0185, -0.002], [0.0185, -0.002]]) {
    const sc = new T.Mesh(tinyScrewGeo, chromeMat)
    sc.scale.set(1.9, 1.9, 1.6)
    sc.position.set(sx, sy, backZ - 0.0039)
    group.add(sc)
  }

  // Matte-black recessed Floyd Rose spring cavity cover + control cover
  const tremPlate = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(0.092, 0.142, 0.008), { depth: 0.0022, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005 }),
    blackPlastic
  )
  tremPlate.position.set(0, -0.156, backZ - 0.0020)
  group.add(tremPlate)
  for (const sy of [-0.118, -0.188]) {
    const slot = new T.Mesh(new RoundedBoxGeometry(0.056, 0.0085, 0.0014, 1, 0.002), darkCavity)
    slot.position.set(0, sy, backZ - 0.0025)
    group.add(slot)
  }

  const ctrlPlate = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(0.068, 0.106, 0.016), { depth: 0.0022, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005 }),
    blackPlastic
  )
  ctrlPlate.position.set(0.092, -0.152, backZ - 0.0020)
  ctrlPlate.rotation.z = 0.24
  group.add(ctrlPlate)

  // --------------------------------------------------------------------------
  // H. 6 GRADUATED METALLIC STRINGS
  // --------------------------------------------------------------------------
  const nutSpacing = 0.0068
  for (let i = 0; i < 6; i++) {
    const xNut = (i - 2.5) * nutSpacing
    const xBridge = saddleX[i]
    const zNut = fbSurfaceZ(xNut) + 0.0024
    const zBridge = 0.0132
    const r = 0.00068 - i * 0.00008
    const sMat = i < 3 ? woundStringMat : plainStringMat

    const pTail = new T.Vector3(xBridge, BRIDGE_Y - 0.014, 0.0074)
    const pSaddle = new T.Vector3(xBridge, BRIDGE_Y, zBridge)
    const pNut = new T.Vector3(xNut, NUT_Y + 0.0022, zNut)
    const pPost = tunerPostPositions[i]

    for (const [a, b] of [[pTail, pSaddle], [pSaddle, pNut], [pNut, pPost]]) {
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
