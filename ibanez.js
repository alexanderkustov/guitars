import { holyDiverPrint, webCoil, middlePickupLabel, jackDepth, jackSamples, addSaberJack, addZR } from './s1xxv.js'
import { stringAction } from './stringAction.js'
import { bobbinGeometry, pickupCapsule } from './pickups.js'
import { ibanezDecal, ibanezHead, inlineTuners } from './headstocks.js'
import { rgBody, aanjHeelLift } from './rgBody.js'
import { carvedBody } from './carvedBody.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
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
// ULTRA-DETAILED IBANEZ CUSTOM SHOP BUILDER (FRONT + BACK AUTHENTICITY)
// Shared precision architecture for all Ibanez RG & S-Series models:
// - Ibanez Prestige RG752M-DY (7-string Neon Yellow, 5-pc Maple/Wenge, Lo-Pro Edge 7)
// - Ibanez PGM301 (Paul Gilbert White, painted f-holes, reverse head, GTC101 hardtail, 5-pc Maple/Walnut)
// - Ibanez RG550 Genesis (Desert Sun Yellow, 3-ply black guard, 1987 Tilt-Joint plate, Edge tremolo)
// - Ibanez S1XXV (25th Anniversary Saber, double-arched ultra-thin mahogany body, ZR + ZPS2 thumbwheel,
//   "S 25th Anniversary" backplate, rosewood with yellow dots, custom Holy Divers)
// ============================================================================

const SCALE = 0.648
const BRIDGE_Y = -0.155
const NUT_Y = BRIDGE_Y + SCALE // +0.493
const FB_RADIUS = 0.430        // Ibanez Super Wizard / Prestige 430mmR
const FB_BASE_Z = 0.0052
const FB_CROWN = 0.0019

function fretY(n) {
  return NUT_Y - SCALE * (1 - Math.pow(2, -n / 12))
}
const FB_END_Y = fretY(24) - 0.0075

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
// 1. BODY OUTLINES & WATERTIGHT SUBDIVIDED SCULPTING (RG + DOUBLE-ARCHED SABER)
// ============================================================================

// Rounder, swept S-series horns and a longer lower bout.
const S_OUTLINE_MM = [
  [-25, 65], [25, 45], [32, 18], [47, 5], [65, 4], [86, 17],
  [103, 43], [115, 78], [124, 92], [131, 87], [134, 65],
  [128, 31], [110, -17], [104, -44], [110, -79], [127, -119],
  [146, -165], [152, -204], [145, -244], [124, -272], [93, -292],
  [51, -303], [0, -307], [-55, -302], [-99, -289], [-131, -266],
  [-150, -234], [-154, -197], [-145, -153], [-123, -101],
  [-107, -57], [-105, -26], [-117, 20], [-133, 69], [-136, 104],
  [-130, 135], [-117, 154], [-106, 153], [-101, 134], [-95, 98],
  [-82, 71], [-62, 57], [-43, 56]
]

// Leave a flat spine under the tremolo and taper both faces toward the rim.
function saberArch(x, y) {
  const u = Math.max(0, Math.abs(x) - 0.043) / 0.114
  const v = Math.max(0, Math.abs(y + 0.102) - 0.111) / 0.100
  return 0.0105 * T.MathUtils.smoothstep(Math.hypot(u, v), 0, 1.04)
}

function seatOnArch(part) {
  const { x, y } = part.position
  const h = 0.0005
  const slope = (saberArch(x + h, y) - saberArch(x - h, y)) / (2 * h)
  part.position.z -= saberArch(x, y)
  part.rotation.y = Math.atan(slope)
}

// ============================================================================
// 2. PROCEDURAL AUTHENTIC TEXTURES (NECK STRIPES, LOGOS, PGM F-HOLES, BACKPLATES)
// ============================================================================

// Multi-piece laminated satin maple neck (3-pc maple, 5-pc maple/walnut, or 5-pc maple/wenge)
function createLaminatedNeckTexture(laminate = '3pc-maple') {
  const w = 512, h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const rand = mulberry32(laminate.length * 9137)

  ctx.fillStyle = '#e7cfab'
  ctx.fillRect(0, 0, w, h)

  if (laminate === '5pc-walnut' || laminate === '5pc-wenge') {
    // Two iconic thin dark laminate stripes running down the back of 5-piece Ibanez necks!
    const stripeColor = laminate === '5pc-wenge' ? '#2c1e16' : '#5e3821'
    const stripeGrain = laminate === '5pc-wenge' ? '#170f0a' : '#3e2112'
    const stripeW = w * 0.068
    for (const cx of [w * 0.34, w * 0.66]) {
      ctx.fillStyle = stripeColor
      ctx.fillRect(cx - stripeW * 0.5, 0, stripeW, h)
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = stripeGrain
        ctx.globalAlpha = 0.25 + rand() * 0.35
        ctx.fillRect(cx - stripeW * 0.5 + rand() * stripeW, 0, 1 + rand() * 1.5, h)
      }
      ctx.globalAlpha = 1
    }
  } else {
    // 3-piece maple laminate subtle tone shift
    ctx.fillStyle = 'rgba(195, 158, 112, 0.16)'
    ctx.fillRect(w * 0.34, 0, w * 0.32, h)
    ctx.fillStyle = 'rgba(130, 96, 62, 0.22)'
    ctx.fillRect(w * 0.34, 0, 2, h)
    ctx.fillRect(w * 0.66, 0, 2, h)
  }

  for (let i = 0; i < 240; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.5
      ? `rgba(176, 140, 96, ${0.05 + rand() * 0.09})`
      : `rgba(255, 246, 226, ${0.06 + rand() * 0.09})`
    ctx.lineWidth = 0.8 + rand() * 2.0
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 10, h * 0.35, x + (rand() - 0.5) * 10, h * 0.7, x, h)
    ctx.stroke()
  }

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Rear Headstock Serial / Team J. Craft / Made in Japan Decal
function createHeadstockBackDecal(modelCode, serial, subtitle = 'MADE IN JAPAN', teamJCraft = false) {
  const w = 512, h = 512
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, w, h)

  ctx.fillStyle = 'rgba(24, 22, 20, 0.80)'
  ctx.textAlign = 'center'

  if (teamJCraft) {
    ctx.font = 'italic 700 32px Georgia, serif'
    ctx.fillText('Team J. Craft', w / 2, 128)
    ctx.fillRect(w * 0.24, 146, w * 0.52, 3)
  }
  ctx.font = '700 36px Arial, sans-serif'
  ctx.fillText(modelCode, w / 2, 202)
  ctx.font = '600 26px "Courier New", monospace'
  ctx.fillText(serial, w / 2, 252)
  ctx.font = '700 22px Arial, sans-serif'
  ctx.fillText(subtitle, w / 2, 294)

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// PGM301-WH artwork in mm from the string centreline and fretboard end.
// Positive y runs towards the strap pin at the tail. The two points sit at
// different heights, and each eye curls back into the stem with a sharp cusp.
function createPGM301TopTexture(min, max) {
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 2048
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#f5f6f3'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const scroll = new Path2D(`
    M 77.4 78.4
    C 83.2 91.6 87.8 110.6 87.8 127.6
    C 87.8 138.2 86.6 145.3 83.2 151.5
    Q 89.5 159.8 91.1 170.8
    C 94.2 189.6 98.6 201.1 103.4 214.0
    C 107.1 224.1 111.4 230.9 118.0 230.9
    C 124.8 230.9 130.1 224.8 130.1 218.3
    C 130.1 210.3 121.7 205.6 112.2 212.0
    C 105.8 189.3 104.7 161.6 111.6 138.0
    Q 104.7 131.1 102.7 121.3
    C 98.4 99.9 90.9 81.5 81.0 65.5
    C 76.9 58.5 69.2 56.8 63.0 60.3
    C 56.6 63.9 56.3 73.4 61.4 78.2
    C 65.5 82.1 72.1 83.0 77.4 78.4 Z
  `)

  // Use independent UV scales so the eyes remain round on the body.
  ctx.scale(canvas.width / (max.x - min.x), canvas.height / (max.y - min.y))
  ctx.translate(-min.x, max.y)
  ctx.scale(0.001, 0.001)
  ctx.fillStyle = '#09090b'
  ctx.fill(scroll)
  ctx.scale(-1, 1)
  ctx.fill(scroll)

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// S1XXV Special "S 25th Anniversary" Rear Tremolo Backplate Graphic
function createS1XXVBackplateTexture() {
  const w = 1024, h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#15161a'
  ctx.fillRect(0, 0, w, h)

  // Subtle printed commemorative silver/neon-green "S 25th ANNIVERSARY" emblem on the backplate
  ctx.save()
  ctx.translate(w * 0.5, h * 0.25)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font = 'italic 900 130px Georgia, serif'
  ctx.fillStyle = '#c8f028'
  ctx.fillText('S 25th', 0, -24)

  ctx.font = '700 44px Arial, Helvetica, sans-serif'
  ctx.fillStyle = '#e5eae8'
  ctx.fillText('ANNIVERSARY · 1987–2012', 0, 62)
  ctx.restore()

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Classic 1987 RG550 Stamped Metal Tilt-Joint Neck Plate Texture
function createRG550NeckPlateTexture() {
  const w = 512, h = 512
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#1b1d23'
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = 'rgba(220,226,236,0.22)'
  ctx.lineWidth = 8
  ctx.strokeRect(20, 20, w - 40, h - 40)

  ctx.fillStyle = 'rgba(218, 224, 234, 0.72)'
  ctx.textAlign = 'center'
  ctx.font = 'italic 900 72px Georgia, serif'
  ctx.fillText('Ibanez', w / 2, 185)
  ctx.font = '700 28px "Courier New", monospace'
  ctx.fillText('F2418550', w / 2, 345)
  ctx.font = '600 22px Arial, sans-serif'
  ctx.fillText('MADE IN JAPAN', w / 2, 392)

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// ============================================================================
// 3. MASTER IBANEZ GUITAR BUILDER
// ============================================================================

export function buildIbanezModel(config) {
  const {
    modelId,           // 'rg752m' | 'pgm301' | 'rg550' | 's1xxv'
    strings = 6,
    bodyStyle = 'rg',  // 'rg' | 'saber'
    color = 0xf2e400,
    reverse = false,
    paintedFHoles = false,
    pickguard = false,
    boardWood = 'maple', // 'maple' | 'rosewood'
    inlayColor = 'black', // 'black' | 'yellow'
    neckLaminate = '5pc-walnut', // '3pc-maple' | '5pc-walnut' | '5pc-wenge'
    neckJoint = 'aanj',  // 'aanj' | 'tilt-plate'
    bridgeType = 'edge', // 'edge' | 'lopro7' | 'gtc101' | 'zr'
    hardware = 'black',  // 'black' | 'cosmo'
    coils = 'HSH',       // 'HH' | 'HSH'
    pickupColor = 'black', // 'black' | 'white'
    pickupRings = false,
    knobStyle = 'dome',  // 'dome' | 'tophat'
    knobCount = 2,
    headLogoInk = '#101114',
    headLogoSub = '',
    backSerial = { model: 'RG550', serial: 'F2418550', sub: 'MADE IN JAPAN', teamJCraft: false }
  } = config

  const isSaber = bodyStyle === 'saber'
  const isLocking = bridgeType !== 'gtc101'
  const nutW = strings === 7 ? 0.048 : 0.043
  const endW = strings === 7 ? 0.068 : 0.058
  const neckWidthAtY = y => {
    const t = T.MathUtils.clamp((NUT_Y - y) / (NUT_Y - FB_END_Y), 0, 1)
    return T.MathUtils.lerp(nutW, endW, t)
  }

  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  // Shared PBR Materials
  const lacquerMicro = getLacquerMicroMaps()
  const pebbled = getPebbledPlasticMaps()
  const hwMetal = createMetalMaterial(hardware === 'cosmo' ? 'cosmo' : 'black')
  const chromeMat = createMetalMaterial('chrome')
  const knurledHw = hwMetal.clone()
  knurledHw.normalMap = getKnurledMetalNormalMap()
  knurledHw.normalScale = new T.Vector2(0.8, 0.8)

  const blackPlastic = createPlasticMaterial(0x131418, true)
  const glossBlackPlastic = createPlasticMaterial(0x0f1014, false)
  const whitePlastic = createPlasticMaterial(0xf5f2e8, false)
  const darkCavity = new T.MeshStandardMaterial({ color: 0x060709, roughness: 0.85 })
  const yellowDotMat = createPlasticMaterial(0xffc322, false)
  const woundStringMat = new T.MeshStandardMaterial({ color: 0xc8ced7, metalness: 0.92, roughness: 0.30 })
  const plainStringMat = new T.MeshStandardMaterial({ color: 0xedf2f8, metalness: 0.98, roughness: 0.14 })

  const neckTex = createLaminatedNeckTexture(neckLaminate)
  const satinNeckMat = new T.MeshPhysicalMaterial({
    map: neckTex,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.44
  })

  const boardPBR = getWoodPBR(boardWood === 'rosewood' ? 'rosewood' : 'maple')
  const boardMat = new T.MeshPhysicalMaterial({
    map: boardPBR.map,
    normalMap: boardPBR.normalMap,
    normalScale: new T.Vector2(0.55, 0.55),
    roughnessMap: boardPBR.roughnessMap,
    roughness: boardWood === 'rosewood' ? 0.64 : 0.48,
    metalness: 0.0,
    clearcoat: boardWood === 'rosewood' ? 0.12 : 0.24,
    clearcoatRoughness: 0.38
  })

  const tinyScrewGeo = new T.CylinderGeometry(0.0014, 0.0014, 0.0009, 10)
  tinyScrewGeo.rotateX(Math.PI / 2)

  // --------------------------------------------------------------------------
  // A. SCULPTED SUBDIVIDED BODY (RG OR DOUBLE-ARCHED ULTRA-THIN SABER!)
  // --------------------------------------------------------------------------
  const BODY_THICK = isSaber ? 0.036 : 0.044
  const bodyGeo = isSaber
    ? carvedBody(S_OUTLINE_MM, { thickness: BODY_THICK, radius: 0.005, lift: saberArch,
        drop: (x, y) => saberArch(x, y) + jackDepth(x, y), detailPoints: jackSamples() })
    : rgBody(BODY_THICK, neckJoint === 'aanj')
  const { min: bodyMin, max: bodyMax } = bodyGeo.boundingBox

  const bodyMat = new T.MeshPhysicalMaterial({
    color: paintedFHoles ? 0xffffff : color,
    map: paintedFHoles ? createPGM301TopTexture(bodyMin, bodyMax) : null,
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: isSaber ? 0.085 : 0.075,
    clearcoatNormalMap: lacquerMicro.normalMap,
    clearcoatNormalScale: new T.Vector2().setScalar(isSaber ? 0.035 : 0.15),
    ior: 1.5
  })

  let finish = bodyMat
  if (paintedFHoles) {
    // carvedBody emits the top and its roll first. Switch to plain lacquer
    // at the rim so no triangles interpolate through the artwork on the sides.
    const { index, attributes: { normal } } = bodyGeo
    let split = 0
    while (split < index.count && normal.getZ(index.getX(split)) > 0.5) split += 3
    bodyGeo.addGroup(0, split, 0)
    bodyGeo.addGroup(split, index.count - split, 1)
    const plain = bodyMat.clone()
    plain.map = null
    plain.color.set(0xf5f6f3)
    finish = [bodyMat, plain]
  }
  const bodyMesh = new T.Mesh(bodyGeo, finish)
  bodyMesh.castShadow = true
  bodyMesh.receiveShadow = true
  group.add(bodyMesh)

  // --------------------------------------------------------------------------
  // B. EXACT PHOTO-TRACED 3-PLY BLACK/WHITE/BLACK PICKGUARD (RG550 GENESIS!)
  // --------------------------------------------------------------------------
  if (pickguard) {
    const gPts = [
      [-28,  42],
      [-48,  48],
      [-55,  32],
      [-49,   8],
      [-46, -18],
      [-48, -46],
      [-52, -76],
      [-59, -104],
      [-67, -133],
      [-52, -135],
      [-40, -128],
      [ 43, -128],
      [ 47, -138],
      [ 66, -148],
      [ 90, -163],
      [112, -185],
      [128, -193],
      [140, -186],
      [142, -166],
      [135, -138],
      [121, -106],
      [104,  -68],
      [100,  -42],
      [108,  -10],
      [122,   26],
      [128,   58],
      [121,   86],
      [115,   76],
      [111,   54],
      [ 98,   30],
      [ 78,   12],
      [ 54,    6],
      [ 36,   20],
      [ 28,   36]
    ]
    const gCurve = new T.CatmullRomCurve3(gPts.map(([x, y]) => new T.Vector3(x * 0.001, y * 0.001, 0)), true, 'centripetal', 0.4)
    const gShape = new T.Shape(gCurve.getPoints(gPts.length * 6).map(p => new T.Vector2(p.x, p.y)))

    // Crisp white middle ply bevel reveal (classic 3-ply B/W/B RG550 guard!)
    const whitePly = new T.Mesh(
      new T.ExtrudeGeometry(gShape, { depth: 0.0008, bevelEnabled: true, bevelSize: 0.0007, bevelThickness: 0.0004, bevelSegments: 2 }),
      whitePlastic
    )
    whitePly.position.z = 0.0003
    group.add(whitePly)

    // Gloss black top ply
    const blackPly = new T.Mesh(
      new T.ExtrudeGeometry(gShape, { depth: 0.0012, bevelEnabled: true, bevelSize: 0.0003, bevelThickness: 0.0003, bevelSegments: 2 }),
      glossBlackPlastic
    )
    blackPly.position.z = 0.0010
    blackPly.receiveShadow = true
    group.add(blackPly)

    // Exact perimeter pickguard screws matching the RG550 reference photo
    const guardScrews = [
      [-0.044, 0.036], [-0.044, -0.042], [-0.058, -0.124],
      [0.056, -0.136], [0.126, -0.184], [0.132, -0.138],
      [0.100, -0.042], [0.120, 0.052], [0.070, 0.020], [0.036, 0.028]
    ]
    for (const [sx, sy] of guardScrews) {
      const sc = new T.Mesh(tinyScrewGeo, chromeMat)
      sc.position.set(sx, sy, 0.0026)
      group.add(sc)
    }
  }

  // --------------------------------------------------------------------------
  // C. SCULPTED MULTI-PIECE WIZARD NECK (WITH VISIBLE WALNUT / WENGE STRIPES!)
  // --------------------------------------------------------------------------
  {
    const segY = 32, segU = 18
    const positions = [], uvs = [], indices = []
    const neckStartY = FB_END_Y + 0.008
    const neckEndY = NUT_Y + 0.006
    for (let j = 0; j <= segY; j++) {
      const ty = j / segY
      const y = T.MathUtils.lerp(neckStartY, neckEndY, ty)
      const halfW = neckWidthAtY(y) * 0.5
      const heelBlend = Math.pow(1 - T.MathUtils.clamp(ty * 4.4, 0, 1), 2)
      const neckDepth = T.MathUtils.lerp(0.015, 0.0124, ty) + heelBlend * 0.012
      for (let i = 0; i <= segU; i++) {
        const u = i / segU
        const theta = Math.PI * u
        const x = -Math.cos(theta) * halfW
        const z = -Math.pow(Math.sin(theta), 0.72) * neckDepth
        positions.push(x, y, z)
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
    const neckMesh = new T.Mesh(neckGeo, satinNeckMat)
    neckMesh.castShadow = true
    neckMesh.receiveShadow = true
    group.add(neckMesh)
  }

  // --------------------------------------------------------------------------
  // D. CURVED 430MM-RADIUS FRETBOARD + 24 CURVED FRETS + MODEL INLAYS + SIDE DOTS
  // --------------------------------------------------------------------------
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
      fbUV.push(u, ty * 2.4)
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
  const fbMesh = new T.Mesh(fbGeo, boardMat)
  fbMesh.receiveShadow = true
  fbGroup.add(fbMesh)

  // Fretboard side skirts & bottom end cap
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
    fbGroup.add(new T.Mesh(sGeo, boardMat))
  }
  const fbCap = new T.Mesh(new T.BoxGeometry(endW, 0.002, FB_BASE_Z + 0.0014), boardMat)
  fbCap.position.set(0, FB_END_Y, (FB_BASE_Z + 0.0014) * 0.5)
  fbGroup.add(fbCap)

  // 24 Curved Jumbo Frets
  for (let n = 1; n <= 24; n++) {
    const fy = fretY(n)
    const halfW = neckWidthAtY(fy) * 0.5 - 0.0005
    const pts = []
    for (let k = 0; k <= 10; k++) {
      const x = T.MathUtils.lerp(-halfW, halfW, k / 10)
      pts.push(new T.Vector3(x, fy, fbSurfaceZ(x) + 0.0006))
    }
    const fGeo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.00088, 8, false)
    fbGroup.add(new T.Mesh(fGeo, chromeMat))
  }

  // Fretboard Dot Inlays & Side Dots
  const inlayGeo = new T.CylinderGeometry(0.0028, 0.0028, 0.0005, 18)
  inlayGeo.rotateX(Math.PI / 2)
  const inlayMat = inlayColor === 'yellow' ? yellowDotMat : blackPlastic

  const sideDotGeo = new T.CylinderGeometry(0.0010, 0.0010, 0.0006, 12)
  sideDotGeo.rotateZ(Math.PI / 2)
  const sideDotMat = boardWood === 'rosewood'
    ? (inlayColor === 'yellow' ? yellowDotMat : whitePlastic)
    : blackPlastic

  for (const f of [3, 5, 7, 9, 12, 15, 17, 19, 21, 24]) {
    const yMid = (fretY(f - 1) + fretY(f)) * 0.5
    const xs = f % 12 === 0 ? [-0.0115, 0.0115] : [0]
    for (const x of xs) {
      const dot = new T.Mesh(inlayGeo, inlayMat)
      dot.position.set(x, yMid, fbSurfaceZ(x) + 0.0001)
      fbGroup.add(dot)
    }
    const xEdge = -neckWidthAtY(yMid) * 0.5 - 0.0002
    for (const dy of (f === 12 || f === 24) ? [-0.0028, 0.0028] : [0]) {
      const sd = new T.Mesh(sideDotGeo, sideDotMat)
      sd.position.set(xEdge, yMid + dy, FB_BASE_Z * 0.58)
      fbGroup.add(sd)
    }
  }

  // Nut (Top-Lok III / Barless Top-Lok Locking Nut vs Standard PGM301 Nut)
  if (isLocking) {
    const lockBase = new T.Mesh(new RoundedBoxGeometry(nutW + 0.001, 0.013, 0.0068, 2, 0.0008), hwMetal)
    lockBase.position.set(0, NUT_Y + 0.003, FB_BASE_Z + 0.0022)
    fbGroup.add(lockBase)
    for (const cx of [-nutW * 0.30, 0, nutW * 0.30]) {
      const clamp = new T.Mesh(new RoundedBoxGeometry(0.0095, 0.0095, 0.0024, 2, 0.0006), chromeMat)
      clamp.position.set(cx, NUT_Y + 0.003, FB_BASE_Z + 0.0062)
      fbGroup.add(clamp)
    }
  } else {
    // Authentic PGM301 43mm black plastic nut (verified from Ibanez Wiki PGM301!)
    const stdNut = new T.Mesh(new T.BoxGeometry(nutW + 0.0004, 0.0044, 0.0054), blackPlastic)
    stdNut.position.set(0, NUT_Y + 0.0022, FB_BASE_Z + 0.0022)
    fbGroup.add(stdNut)
  }

  // --------------------------------------------------------------------------
  // E. 13°-ANGLED MATCHING IBANEZ WIZARD HEADSTOCK (FRONT COLOR + NATURAL MAPLE BACK!)
  // --------------------------------------------------------------------------
  const HEAD_ANGLE = T.MathUtils.degToRad(13)
  const headGroup = new T.Group()
  headGroup.position.set(0, NUT_Y + 0.004, FB_BASE_Z + 0.0005)
  headGroup.rotation.x = -HEAD_ANGLE
  group.add(headGroup)

  const headShape = ibanezHead(strings, reverse)
  const HEAD_THICK = 0.015

  const headFaceMat = new T.MeshPhysicalMaterial({
    color,
    roughness: 0.26,
    metalness: 0.0,
    clearcoat: 0.88,
    clearcoatRoughness: 0.07,
    ior: 1.5
  })

  // 2-layer headstock: 2.2mm color-matched front cap + 12.8mm natural satin maple back!
  const headCapGeo = new T.ExtrudeGeometry(headShape, {
    depth: 0.0020, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0005, bevelThickness: 0.0005
  })
  headCapGeo.translate(0, 0, -0.0025)
  const headCapMesh = new T.Mesh(headCapGeo, headFaceMat)
  headCapMesh.castShadow = true
  headGroup.add(headCapMesh)

  const headBackGeo = new T.ExtrudeGeometry(headShape, {
    depth: HEAD_THICK - 0.0026, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0006, bevelThickness: 0.0006
  })
  headBackGeo.translate(0, 0, -HEAD_THICK + 0.0004)
  headBackGeo.computeBoundingBox()
  {
    const { min, max } = headBackGeo.boundingBox
    const p = headBackGeo.attributes.position, u = headBackGeo.attributes.uv
    for (let i = 0; i < p.count; i++) {
      u.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y))
    }
  }
  const headBackMesh = new T.Mesh(headBackGeo, satinNeckMat)
  headBackMesh.castShadow = true
  headGroup.add(headBackMesh)

  // Authentic Headstock Front Logo Decal
  const logoTex = ibanezDecal({
    ink: headLogoInk,
    subText: headLogoSub,
    seven: strings === 7,
    reverse
  })
  const logoMat = new T.MeshPhysicalMaterial({
    map: logoTex,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.18,
    clearcoat: 0.9,
    depthWrite: false
  })
  const logoPlane = new T.Mesh(new T.PlaneGeometry(0.080, 0.200), logoMat)
  logoPlane.position.set(0, 0.100, 0.00018)
  headGroup.add(logoPlane)

  // Rear Headstock Serial / Team J. Craft / Made in Japan Decal
  const backDecalTex = createHeadstockBackDecal(
    backSerial.model, backSerial.serial, backSerial.sub, backSerial.teamJCraft
  )
  const backDecal = new T.Mesh(
    new T.PlaneGeometry(0.028, 0.036),
    new T.MeshBasicMaterial({ map: backDecalTex, transparent: true, depthWrite: false })
  )
  backDecal.position.set(reverse ? -0.012 : 0.012, 0.098, -HEAD_THICK - 0.0004)
  backDecal.rotation.y = Math.PI
  headGroup.add(backDecal)

  // 2 Rear Locking-Nut Mounting Bolts on back of headstock (for RG550 & RG752M!)
  if (isLocking && bridgeType !== 'zr') {
    for (const bx of [-0.009, 0.009]) {
      const nb = new T.Mesh(tinyScrewGeo, hwMetal)
      nb.scale.set(1.3, 1.3, 1.3)
      nb.position.set(bx, 0.008, -HEAD_THICK - 0.0005)
      headGroup.add(nb)
    }
    // Front string retainer bar behind locking nut
    const retainer = new T.Mesh(new RoundedBoxGeometry(nutW * 0.74, 0.0032, 0.0038, 2, 0.0006), hwMetal)
    retainer.position.set(0, 0.022, 0.0022)
    headGroup.add(retainer)
  }

  // Matte-Black Teardrop Truss Rod Cover
  const trcShape = new T.Shape()
  trcShape.moveTo(-0.0132, 0.002)
  trcShape.quadraticCurveTo(-0.0155, 0.006, -0.0132, 0.014)
  trcShape.lineTo(-0.0065, 0.046)
  trcShape.quadraticCurveTo(0.0, 0.052, 0.0065, 0.046)
  trcShape.lineTo(0.0132, 0.014)
  trcShape.quadraticCurveTo(0.0155, 0.006, 0.0132, 0.002)
  trcShape.closePath()
  const trcMesh = new T.Mesh(
    new T.ExtrudeGeometry(trcShape, { depth: 0.0014, bevelEnabled: true, bevelSize: 0.0004, bevelThickness: 0.0004, bevelSegments: 2 }),
    blackPlastic
  )
  trcMesh.position.set(0, isLocking ? 0.012 : 0.0005, 0.0002)
  headGroup.add(trcMesh)

  // 6 or 7 In-Line Gotoh Tuners along angled edge
  const tunerPostPositions = inlineTuners(headGroup, {
    count: strings, reverse, metal: hwMetal,
    start: [(reverse ? 1 : -1) * (strings === 7 ? 24 : 21), 42], step: [reverse ? -6 : 6, 20.8],
    wound: woundStringMat, plain: plainStringMat, thickness: HEAD_THICK
  })

  // --------------------------------------------------------------------------
  // F. PICKUPS (UNIFIED IBANEZ SPACING: -0.028, -0.073, -0.118)
  // --------------------------------------------------------------------------
  const saddleSpacing = strings === 7 ? 0.0103 : 0.0108
  const setup = stringAction({
    count: strings, nutSpacing: strings === 7 ? 0.0068 : 0.0070, saddleSpacing,
    nutY: () => NUT_Y + 0.0022, bridgeY: () => BRIDGE_Y,
    surface: fbSurfaceZ, fretHeight: 0.00148, bass: 0.0020, treble: 0.00155
  })
  const puWidth = strings * saddleSpacing + 0.006
  const satinBlack = isSaber ? new T.MeshStandardMaterial({ color: 0x232228, roughness: 0.52 }) : null
  const puMat = isSaber ? satinBlack : pickupColor === 'white' ? whitePlastic : blackPlastic
  const poleMat = pickupColor === 'white' ? hwMetal : chromeMat
  const zSurface = pickguard ? 0.0022 : 0.0

  const pgm = modelId === 'pgm301'
  const bobbinGeo = bobbinGeometry(puWidth, 0.0172, 0.0108)
  const web = isSaber ? holyDiverPrint() : null
  const nickel = isSaber ? new T.MeshStandardMaterial({ color: 0xc7b8ab, metalness: 0.55, roughness: 0.42 }) : null
  const pickupTypes = [...coils]
  for (let idx = 0; idx < pickupTypes.length; idx++) {
    const type = pickupTypes[idx]
    const yPos = isSaber ? [-0.024, -0.066, -0.108][idx] : pickupTypes.length === 3 ? [-0.025, -0.063, -0.109][idx] : [-0.025, -0.109][idx]
    const puG = new T.Group()
    puG.position.set(0, yPos, zSurface)
    group.add(puG)

    const isH = type === 'H'
    if (pickupRings && isH) {
      // Nickel surrounds with dark cavities beneath the exposed bobbins.
      const ringW = puWidth + 0.018, ringH = 0.044
      const ringShape = roundedRectShape(ringW, ringH, 0.0038)
      ringShape.holes.push(roundedRectShape(puWidth + 0.002, 0.0375, 0.0028))
      const ring = new T.Mesh(
        new T.ExtrudeGeometry(ringShape, { depth: 0.0046, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005, bevelSegments: 2 }),
        nickel
      )
      puG.add(ring)
      const cavity = new T.Mesh(new T.BoxGeometry(puWidth + 0.003, 0.038, 0.001), darkCavity)
      puG.add(cavity)
      for (const side of [-1, 1]) {
        const adjust = new T.Mesh(tinyScrewGeo, nickel)
        adjust.position.set(side * 0.040, 0, 0.0052)
        adjust.scale.setScalar(1.5)
        puG.add(adjust)
      }
      for (const sx of [-ringW * 0.44, ringW * 0.44]) {
        for (const sy of [-0.018, 0.018]) {
          const rs = new T.Mesh(tinyScrewGeo, hwMetal)
          rs.position.set(sx, sy, 0.0052)
          puG.add(rs)
        }
      }
    } else {
      // Dark routed direct-mount or pickguard opening
      const opening = (pgm || isSaber) && !isH
        ? pickupCapsule(0.087, 0.020)
        : roundedRectShape(puWidth + 0.004, isH ? 0.040 : 0.020, 0.0035)
      const cav = new T.Mesh(
        new T.ExtrudeGeometry(opening, { depth: 0.0008, bevelEnabled: false }),
        darkCavity
      )
      cav.position.z = -0.0002
      puG.add(cav)
      if (pgm || isSaber) {
        for (const side of [-1, 1]) {
          if (isH) {
            const tab = new T.Mesh(new RoundedBoxGeometry(0.012, 0.012, 0.0006, 2, 0.00025), darkCavity)
            tab.rotation.z = Math.PI / 4
            tab.position.set(side * 0.036, 0, 0.0003)
            puG.add(tab)
          }
          const screw = new T.Mesh(tinyScrewGeo, hwMetal)
          screw.position.set(side * 0.039, 0, 0.001)
          puG.add(screw)
        }
      }
    }

    // Recess the coils and poles together, leaving the mounting ring on the face.
    const top = setup.pickupTop(yPos, isH ? 0.018 : 0.009, 0,
      idx === 0 ? 0.0026 : idx === pickupTypes.length - 1 ? 0.002 : 0.0023)
    const lift = top - zSurface - 0.0119
    if (isSaber && !isH) middlePickupLabel(puG, top - 0.00105)
    const poleFinish = isSaber ? (isH ? satinBlack : nickel) : poleMat
    for (const dy of isH ? [-0.0092, 0.0092] : [0]) {
      const bobbin = isSaber && isH ? webCoil(bobbinGeo, dy, web) : new T.Mesh(bobbinGeo, puMat)
      bobbin.position.set(0, dy, 0.0054 + lift)
      bobbin.castShadow = true
      bobbin.receiveShadow = true
      puG.add(bobbin)

      for (let s = 0; s < strings; s++) {
        const px = (s - (strings - 1) / 2) * saddleSpacing
        const pole = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.0014, 14), poleFinish)
        pole.rotation.x = Math.PI / 2
        pole.position.set(px, dy, 0.0112 + lift)
        puG.add(pole)
      }
    }
  }

  // --------------------------------------------------------------------------
  // G. MODEL-EXACT BRIDGE (GTC101 / EDGE / LO-PRO EDGE 7 / ZR BALL-BEARING)
  // --------------------------------------------------------------------------
  const bridgeGroup = new T.Group()
  bridgeGroup.position.set(0, BRIDGE_Y, 0)
  group.add(bridgeGroup)

  const bridgeW = strings * saddleSpacing + 0.018
  const bridgeAO = createContactShadow(bridgeW + 0.022, isLocking ? 0.088 : 0.056, 0.50)
  bridgeAO.position.set(0, isLocking ? -0.016 : -0.006, 0.0003)
  bridgeGroup.add(bridgeAO)


  if (bridgeType === 'gtc101') {
    // Gotoh GTC101 fixed hardtail bridge (PGM301!)
    const bp = new T.Mesh(
      new T.ExtrudeGeometry(roundedRectShape(bridgeW, 0.040, 0.0035), { depth: 0.0042, bevelEnabled: true, bevelSize: 0.0006, bevelThickness: 0.0006, bevelSegments: 2 }),
      hwMetal
    )
    bp.position.set(0, -0.006, 0)
    bp.castShadow = true
    bridgeGroup.add(bp)
    const rearLip = new T.Mesh(new RoundedBoxGeometry(bridgeW - 0.004, 0.006, 0.009, 2, 0.0012), hwMetal)
    rearLip.position.set(0, -0.023, 0.0052)
    bridgeGroup.add(rearLip)
    for (let i = 0; i < strings; i++) {
      const s = new T.Mesh(new RoundedBoxGeometry(0.0094, 0.018, 0.0076, 2, 0.0012), hwMetal)
      s.position.set(setup.strings[i].xBridge, 0.001, setup.strings[i].saddleTop - 0.0038)
      s.castShadow = true
      bridgeGroup.add(s)
    }
  } else if (bridgeType === 'zr') {
    addZR(bridgeGroup, setup.strings, knurledHw, hwMetal, darkCavity)
  } else {
    // Edge and Lo-Pro Edge double-locking tremolos.
    const isLoPro = bridgeType === 'lopro7'

    // Dark recessed tremolo cavity rout under bridge
    const rout = new T.Mesh(
      new T.ExtrudeGeometry(roundedRectShape(bridgeW + 0.014, 0.078, 0.006), { depth: 0.0012, bevelEnabled: false }),
      darkCavity
    )
    rout.position.set(0, -0.018, -0.0003)
    bridgeGroup.add(rout)

    // Machined tremolo baseplate
    const bp = new T.Mesh(
      new T.ExtrudeGeometry(roundedRectShape(bridgeW + 0.008, 0.058, 0.0045), { depth: 0.0052, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 3 }),
      hwMetal
    )
    bp.position.set(0, -0.016, 0.0012)
    bp.castShadow = true
    bridgeGroup.add(bp)

    // 2 Tremolo pivot studs
    for (const sx of [-bridgeW * 0.48, bridgeW * 0.48]) {
      const stud = new T.Mesh(new T.CylinderGeometry(0.0048, 0.0048, 0.006, 18), hwMetal)
      stud.rotation.x = Math.PI / 2
      stud.position.set(sx, 0.012, 0.0042)
      bridgeGroup.add(stud)
    }

    // Individual locking saddles + fine-tuner thumbscrews (sloped low-profile on Lo-Pro / rounded on ZR)
    for (let i = 0; i < strings; i++) {
      const sx = setup.strings[i].xBridge
      const saddle = new T.Mesh(new RoundedBoxGeometry(0.0088, 0.026, 0.0072, 2, 0.0012), hwMetal)
      saddle.position.set(sx, -0.003, setup.strings[i].saddleTop - 0.0036)
      saddle.castShadow = true
      bridgeGroup.add(saddle)

      // String-lock hex bolt extending behind saddle
      const lockBolt = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.014, 10), chromeMat)
      lockBolt.position.set(sx, -0.022, 0.0088)
      bridgeGroup.add(lockBolt)

      // Knurled fine-tuner screw
      const ft = new T.Mesh(new T.CylinderGeometry(0.0036, 0.0036, 0.0055, 16), knurledHw)
      ft.rotation.x = Math.PI / 2
      ft.position.set(sx, isLoPro ? -0.036 : -0.032, isLoPro ? 0.0088 : 0.0108)
      bridgeGroup.add(ft)
    }

    // Curved Ibanez Pop-In Tremolo Whammy Bar
    const armCurve = new T.CatmullRomCurve3([
      new T.Vector3(bridgeW * 0.5 + 0.001, -0.010, 0.010),
      new T.Vector3(bridgeW * 0.5 + 0.012, -0.048, 0.028),
      new T.Vector3(bridgeW * 0.5 + 0.034, -0.118, 0.034)
    ])
    const armMesh = new T.Mesh(new T.TubeGeometry(armCurve, 18, 0.0024, 10), hwMetal)
    armMesh.castShadow = true
    bridgeGroup.add(armMesh)
  }

  // --------------------------------------------------------------------------
  // H. FRONT CONTROLS (KNOBS + 5-WAY BLADE SWITCH + RECESSED SIDE JACK)
  // --------------------------------------------------------------------------
  for (let i = 0; i < knobCount; i++) {
    const kx = isSaber ? [0.068, 0.116][i] : paintedFHoles ? 0.119 : pickguard ? (i === 0 ? 0.068 : 0.116) : 0.066 + i * 0.028
    const ky = isSaber ? [-0.134, -0.201][i] : paintedFHoles ? -0.220 : pickguard ? (i === 0 ? -0.124 : -0.170) : -0.116 - i * 0.038
    const kG = new T.Group()
    kG.position.set(kx, ky, zSurface)
    if (isSaber) seatOnArch(kG)
    group.add(kG)

    const kAO = createContactShadow(0.030, 0.030, 0.48)
    kAO.position.z = 0.0003
    kG.add(kAO)

    if (knobStyle === 'tophat' || knobStyle === 'strat') {
      // Authentic PGM301 Black Top-Hat or RG550 Black Skirted Strat Volume/Tone Knob!
      const skirt = new T.Mesh(new T.CylinderGeometry(0.0112, 0.0126, 0.0040, 28), glossBlackPlastic)
      skirt.rotation.x = Math.PI / 2; skirt.position.z = 0.0021
      kG.add(skirt)
      const body = new T.Mesh(new T.CylinderGeometry(0.0086, 0.0096, 0.0108, 28), glossBlackPlastic)
      body.rotation.x = Math.PI / 2; body.position.z = 0.0090; body.castShadow = true
      kG.add(body)
      if (knobStyle === 'strat') {
        // Subtle white top ring trim seen on RG550 VOLUME/TONE skirted knobs
        const ring = new T.Mesh(new T.RingGeometry(0.0055, 0.0074, 24), whitePlastic)
        ring.position.z = 0.0146
        kG.add(ring)
      }
    } else {
      const cyl = new T.Mesh(new T.CylinderGeometry(0.0094, 0.0096, 0.015, 32), knurledHw)
      cyl.rotation.x = Math.PI / 2; cyl.position.z = 0.0082; cyl.castShadow = true
      kG.add(cyl)
      const dome = new T.Mesh(new T.SphereGeometry(0.0094, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hwMetal)
      dome.rotation.x = Math.PI / 2; dome.scale.set(1, 0.3, 1); dome.position.z = 0.0157
      kG.add(dome)
    }
  }

  // 5-Way Blade Switch (photo-matched RG550 / PGM301 / RG position!)
  const bladeG = new T.Group()
  bladeG.position.set(paintedFHoles ? 0.101 : pickguard ? 0.094 : 0.098, paintedFHoles ? -0.144 : pickguard ? -0.084 : -0.094, zSurface)
  bladeG.rotation.z = paintedFHoles ? 0.16 : 0.62
  if (isSaber) {
    bladeG.position.set(0.101, -0.137, 0)
    bladeG.rotation.z = 0.60
    seatOnArch(bladeG)
    const surround = new T.Mesh(new T.ExtrudeGeometry(pickupCapsule(0.067, 0.015), {
      depth: 0.003, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 4
    }), satinBlack)
    surround.rotation.z = Math.PI / 2
    surround.position.z = -0.0036
    bladeG.add(surround)
    bladeG.position.z += 0.0036
  }
  group.add(bladeG)

  const swSlot = new T.Mesh(new T.BoxGeometry(0.0024, 0.034, 0.0014), darkCavity)
  swSlot.position.z = 0.0004
  bladeG.add(swSlot)
  for (const sy of [-0.020, 0.020]) {
    const sc = new T.Mesh(tinyScrewGeo, hwMetal)
    if (isSaber) sc.scale.setScalar(1.8)
    sc.position.set(0, sy, 0.0009)
    bladeG.add(sc)
  }
  const swLever = new T.Mesh(new T.BoxGeometry(0.0016, 0.0055, 0.014), chromeMat)
  swLever.position.set(0, -0.004, 0.0075); swLever.rotation.x = -0.2
  bladeG.add(swLever)
  const swTip = new T.Mesh(new RoundedBoxGeometry(0.0056, 0.0125, 0.0105, 2, 0.002), blackPlastic)
  swTip.position.set(0, -0.006, 0.0165); swTip.rotation.x = -0.2; swTip.castShadow = true
  bladeG.add(swTip)

  if (isSaber) {
    addSaberJack(group, saberArch, nickel, darkCavity)
  } else {
    const rimJackG = new T.Group()
    rimJackG.position.set(0.142, -0.242, -BODY_THICK * 0.5)
    rimJackG.rotation.set(0, Math.PI / 2, -0.56, 'ZYX')
    group.add(rimJackG)
    const jBarrel = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, 0.005, 16), hwMetal)
    jBarrel.rotation.x = Math.PI / 2; rimJackG.add(jBarrel)
    const jHole = new T.Mesh(new T.CylinderGeometry(0.0035, 0.0035, 0.006, 12), darkCavity)
    jHole.rotation.x = Math.PI / 2; jHole.position.z = 0.0005; rimJackG.add(jHole)
  }

  const pinMetal = isSaber ? new T.MeshStandardMaterial({ color: 0xe3a550, metalness: 0.8, roughness: 0.23 }) : hwMetal
  function addStrapPin(pos, rotZ) {
    const sp = new T.Group()
    sp.position.set(...pos); sp.rotation.z = rotZ
    const stem = new T.Mesh(new T.CylinderGeometry(0.0038, 0.003, 0.0075, 14), pinMetal)
    stem.position.y = 0.004; sp.add(stem)
    const cap = new T.Mesh(new T.CylinderGeometry(0.0065, 0.0058, 0.003, 16), pinMetal)
    cap.position.y = 0.0085; sp.add(cap)
    group.add(sp)
  }
  addStrapPin([isSaber ? -0.116 : -0.105, isSaber ? 0.159 : 0.163, -BODY_THICK * 0.5], isSaber ? 0.35 : 0.18)
  addStrapPin([0.000, isSaber ? -0.312 : -0.284, -BODY_THICK * 0.5], Math.PI)

  // --------------------------------------------------------------------------
  // I. MODEL-EXACT BACK HARDWARE (AANJ vs 1987 TILT PLATE, FERRULES vs TREMOLO vs ZPS2!)
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK - 0.0002

  // 1. Neck Joint on Back
  if (neckJoint === 'tilt-plate') {
    // Classic 1987 RG550 Genesis Square Stamped Metal Tilt-Joint Plate!
    const plateMat = new T.MeshPhysicalMaterial({
      map: createRG550NeckPlateTexture(),
      metalness: 0.85,
      roughness: 0.24,
      clearcoat: 0.3
    })
    const plateGeo = new T.ExtrudeGeometry(roundedRectShape(0.052, 0.064, 0.005), {
      depth: 0.0024, bevelEnabled: true, bevelSize: 0.0006, bevelThickness: 0.0006, bevelSegments: 2
    })
    plateGeo.computeBoundingBox()
    {
      const { min, max } = plateGeo.boundingBox
      const p = plateGeo.attributes.position, u = plateGeo.attributes.uv
      for (let i = 0; i < p.count; i++) {
        u.setXY(i, 1 - (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y))
      }
    }
    const np = new T.Mesh(plateGeo, [plateMat, hwMetal])
    np.position.set(0, 0.022, backZ - 0.0024)
    group.add(np)
    for (const [sx, sy] of [[-0.019, 0.046], [0.019, 0.046], [-0.019, -0.002], [0.019, -0.002]]) {
      const sc = new T.Mesh(tinyScrewGeo, chromeMat)
      sc.scale.set(1.9, 1.9, 1.6)
      sc.position.set(sx, sy, backZ - 0.0032)
      group.add(sc)
    }
    // Iconic tilt-adjustment micro-hex hole
    const tiltHole = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.0018, 12), darkCavity)
    tiltHole.rotation.x = Math.PI / 2
    tiltHole.position.set(0, 0.005, backZ - 0.0028)
    group.add(tiltHole)
  } else {
    // Sculpted All-Access Neck Joint (AANJ) 4 recessed ferrules & bolts!
    const bolts = [[-0.016, 0.044], [0.016, 0.032], [-0.016, 0.002], [0.016, 0.002]]
    for (const [bx, by] of bolts) {
      const hLift = isSaber ? 0 : aanjHeelLift(bx, by)
      const bz = backZ + hLift
      const fer = new T.Mesh(new T.CylinderGeometry(0.0072, 0.0072, 0.002, 20), hwMetal)
      fer.rotation.x = Math.PI / 2; fer.position.set(bx, by, bz - 0.0004)
      group.add(fer)
      const bh = new T.Mesh(new T.CylinderGeometry(0.0046, 0.0046, 0.0022, 16), darkCavity)
      bh.rotation.x = Math.PI / 2; bh.position.set(bx, by, bz - 0.0008)
      group.add(bh)
    }
  }

  // 2. Back Bridge Hardware (String-Through Ferrules on PGM301 vs Tremolo Cavity Plate vs S1XXV ZPS2!)
  if (bridgeType === 'gtc101') {
    // 6 Recessed Cosmo Black String-Through Ferrules (PGM301!)
    for (let i = 0; i < 6; i++) {
      const fx = setup.strings[i].xBridge, fy = BRIDGE_Y - 0.012
      const fer = new T.Mesh(new T.TorusGeometry(0.0034, 0.0011, 10, 18), hwMetal)
      fer.position.set(fx, fy, backZ - 0.0002)
      group.add(fer)
      const h = new T.Mesh(new T.CylinderGeometry(0.0025, 0.0025, 0.0018, 12), darkCavity)
      h.rotation.x = Math.PI / 2; h.position.set(fx, fy, backZ + 0.0004)
      group.add(h)
    }
  } else if (bridgeType === 'zr') {
    // S1XXV Special "S 25th Anniversary" ZR / ZPS2 Tremolo Backplate + Exposed ZPS2 Tension Thumbwheel!
    const zpsW = 0.094, zpsH = 0.146
    const zpsGeo = new T.ExtrudeGeometry(roundedRectShape(zpsW, zpsH, 0.012), {
      depth: 0.0022, bevelEnabled: true, bevelSize: 0.0006, bevelThickness: 0.0006, bevelSegments: 2
    })
    zpsGeo.computeBoundingBox()
    {
      const { min, max } = zpsGeo.boundingBox
      const p = zpsGeo.attributes.position, u = zpsGeo.attributes.uv
      for (let i = 0; i < p.count; i++) {
        u.setXY(i, 1 - (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y))
      }
    }
    const zpsMat = new T.MeshPhysicalMaterial({
      map: createS1XXVBackplateTexture(),
      normalMap: pebbled.normalMap,
      normalScale: new T.Vector2(0.16, 0.16),
      roughnessMap: pebbled.roughnessMap,
      roughness: 0.48
    })
    const zpsPlate = new T.Mesh(zpsGeo, [zpsMat, blackPlastic])
    // On arched Saber back, slightly tuck Z to match center spine thickness
    zpsPlate.position.set(0, -0.142, backZ - 0.0018)
    group.add(zpsPlate)

    // Exposed circular cutout + metallic knurled ZPS2 spring tension thumbwheel!
    const wheelRecess = new T.Mesh(new T.CylinderGeometry(0.016, 0.016, 0.0014, 24), darkCavity)
    wheelRecess.rotation.x = Math.PI / 2
    wheelRecess.position.set(0, -0.166, backZ - 0.0022)
    group.add(wheelRecess)

    const thumbwheel = new T.Mesh(new T.CylinderGeometry(0.0135, 0.0135, 0.0028, 28), knurledHw)
    thumbwheel.rotation.x = Math.PI / 2
    thumbwheel.position.set(0, -0.166, backZ - 0.0028)
    group.add(thumbwheel)

    for (const [sx, sy] of [[-0.039, -0.076], [0.039, -0.076], [-0.039, -0.142], [0.039, -0.142], [-0.039, -0.208], [0.039, -0.208]]) {
      const sc = new T.Mesh(tinyScrewGeo, hwMetal)
      sc.position.set(sx, sy, backZ - 0.0026)
      group.add(sc)
    }
  } else {
    // Classic RG Recessed Black Tremolo Spring Cavity Backplate (RG550 Genesis & RG752M!)
    const tremW = 0.092, tremH = 0.142
    const tremPlate = new T.Mesh(
      new T.ExtrudeGeometry(roundedRectShape(tremW, tremH, 0.008), { depth: 0.0022, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005, bevelSegments: 2 }),
      blackPlastic
    )
    tremPlate.position.set(0, -0.155, backZ - 0.0020)
    group.add(tremPlate)

    // Spring-claw adjustment slots in the tremolo cover
    for (const sy of [-0.118, -0.188]) {
      const slot = new T.Mesh(new RoundedBoxGeometry(0.056, 0.0085, 0.0014, 1, 0.002), darkCavity)
      slot.position.set(0, sy, backZ - 0.0025)
      group.add(slot)
    }
    for (const [sx, sy] of [[-0.040, -0.092], [0.040, -0.092], [-0.040, -0.155], [0.040, -0.155], [-0.040, -0.218], [0.040, -0.218]]) {
      const sc = new T.Mesh(tinyScrewGeo, hwMetal)
      sc.position.set(sx, sy, backZ - 0.0028)
      group.add(sc)
    }
  }

  // 3. Matte-Black Control Cavity Cover Plate on Back
  const ctrlShape = new T.Shape()
  ctrlShape.moveTo(0.048, -0.094)
  ctrlShape.quadraticCurveTo(0.064, -0.078, 0.088, -0.090)
  ctrlShape.lineTo(0.130, -0.172)
  ctrlShape.quadraticCurveTo(0.142, -0.204, 0.120, -0.220)
  ctrlShape.lineTo(0.074, -0.194)
  ctrlShape.quadraticCurveTo(0.044, -0.168, 0.040, -0.126)
  ctrlShape.closePath()
  const ctrlPlate = new T.Mesh(
    new T.ExtrudeGeometry(ctrlShape, { depth: 0.0022, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005, bevelSegments: 2 }),
    blackPlastic
  )
  ctrlPlate.position.z = backZ - 0.0020
  if (isSaber) {
    const pos = ctrlPlate.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setZ(i, pos.getZ(i) + saberArch(pos.getX(i), pos.getY(i)))
    }
    ctrlPlate.geometry.computeVertexNormals()
  }
  group.add(ctrlPlate)

  for (const [cx, cy] of [[0.056, -0.098], [0.122, -0.196], [0.066, -0.178], [0.088, -0.116]]) {
    const sc = new T.Mesh(tinyScrewGeo, hwMetal)
    sc.position.set(cx, cy, backZ - 0.0026 + (isSaber ? saberArch(cx, cy) : 0))
    group.add(sc)
  }

  // --------------------------------------------------------------------------
  // J. GRADUATED METALLIC STRINGS
  // --------------------------------------------------------------------------
  for (let i = 0; i < strings; i++) {
    const { xNut, xBridge, yNut, zNut, zBridge, radius: r } = setup.strings[i]
    const sMat = i < (strings === 7 ? 4 : 3) ? woundStringMat : plainStringMat

    const pTail = new T.Vector3(xBridge, BRIDGE_Y - 0.014, 0.0072)
    const pSaddle = new T.Vector3(xBridge, BRIDGE_Y, zBridge)
    const pNut = new T.Vector3(xNut, yNut, zNut)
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

// ============================================================================
// 4. PRECONFIGURED MASTER BUILDERS FOR EACH IBANEZ MODEL IN THE COLLECTION
// ============================================================================

export function buildRG752M() {
  return buildIbanezModel({
    modelId: 'rg752m',
    strings: 7,
    bodyStyle: 'rg',
    color: 0xf0df00,
    boardWood: 'maple',
    inlayColor: 'black',
    neckLaminate: '5pc-wenge',
    neckJoint: 'aanj',
    bridgeType: 'lopro7',
    hardware: 'cosmo',
    coils: 'HH',
    pickupColor: 'black',
    knobStyle: 'dome',
    knobCount: 2,
    headLogoInk: '#101114',
    headLogoSub: 'Prestige',
    backSerial: { model: 'RG752M', serial: 'F1927408', sub: 'MADE IN JAPAN', teamJCraft: true }
  })
}

export function buildPGM301() {
  return buildIbanezModel({
    modelId: 'pgm301',
    strings: 6,
    bodyStyle: 'rg',
    color: 0xf4f5f2,
    reverse: true,
    paintedFHoles: true,
    boardWood: 'maple',
    inlayColor: 'black',
    neckLaminate: '5pc-walnut',
    neckJoint: 'aanj',
    bridgeType: 'gtc101',
    hardware: 'cosmo',
    coils: 'HSH',
    pickupColor: 'white',
    knobStyle: 'tophat',
    knobCount: 1,
    headLogoInk: '#19191a',
    headLogoSub: 'PGM Series',
    backSerial: { model: 'PGM301', serial: 'F0619301', sub: 'MADE IN JAPAN', teamJCraft: true }
  })
}

export function buildRG550Genesis() {
  return buildIbanezModel({
    modelId: 'rg550',
    strings: 6,
    bodyStyle: 'rg',
    color: 0xece200,
    pickguard: true,
    boardWood: 'maple',
    inlayColor: 'black',
    neckLaminate: '5pc-walnut',
    neckJoint: 'tilt-plate',
    bridgeType: 'edge',
    hardware: 'black',
    coils: 'HSH',
    pickupColor: 'black',
    knobStyle: 'strat',
    knobCount: 2,
    headLogoInk: '#101114',
    backSerial: { model: 'RG550', serial: 'F2418550', sub: 'MADE IN JAPAN', teamJCraft: false }
  })
}

export function buildS1XXV() {
  return buildIbanezModel({
    modelId: 's1xxv',
    strings: 6,
    bodyStyle: 'saber',
    color: 0xd6ef00,
    boardWood: 'rosewood',
    inlayColor: 'yellow',
    neckLaminate: '3pc-maple',
    neckJoint: 'aanj',
    bridgeType: 'zr',
    hardware: 'cosmo',
    coils: 'HSH',
    pickupColor: 'black',
    pickupRings: true,
    knobStyle: 'dome',
    knobCount: 2,
    headLogoInk: '#101114',
    backSerial: { model: 'S1XXV', serial: 'I12051825', sub: 'MADE IN INDONESIA', teamJCraft: false }
  })
}
