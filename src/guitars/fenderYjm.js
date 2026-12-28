import { partGroup, addSelector, tremoloParts } from '../lib/luthierParts.js'
import { stringAction } from '../lib/stringAction.js'
import { bobbinGeometry } from '../lib/pickups.js'
import { fenderDecal, inlineTuners } from '../lib/headstocks.js'
import { carvedBody, armPlane } from '../lib/carvedBody.js'
import { roundedRectShape } from '../lib/hardware.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  getLacquerMicroMaps,
  getWoodPBR,
  createBlackPlasticMaterial,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  mulberry32
} from '../lib/materials.js'

// ============================================================================
// ULTRA-DETAILED FENDER YNGWIE MALMSTEEN SIGNATURE STRATOCASTER (MIJ CAR & USA VW)
// Photo-traced directly from the user's Candy Apple Red YJM Stratocaster photo
// and shared identically with the Vintage White YJM Stratocaster:
// - Authentic photo-traced Fender Stratocaster silhouette with plush 8.5mm
//   rolled edges, real 3D forearm contour bevel & rear tummy/belly cut
// - Photo-traced 11-screw 3-ply White/Black/White Stratocaster pickguard
// - 3 Aged-Cream YJM stacked single-coils (slanted bridge pickup!), 3 aged-cream
//   skirted VOLUME/TONE/TONE knobs, aged-cream blade switch tip
// - Bright Studio-Chrome 6-saddle Vintage Synchronized Tremolo (6 pivot screws,
//   bent-steel saddles, intonation screws & arm collet) + true 3D recessed chrome
//   Stratocaster boat output jack plate on lower-right front face
// - 21-fret TRUE 3D SCALLOPED glossy amber-honey maple fretboard, crisp black
//   dots, walnut rear skunk stripe, and Yngwie's signature SOLID BRASS NUT
// - Photo-traced LARGE '70s CBS Stratocaster headstock with chrome Bullet truss
//   rod nut, one chrome butterfly string tree, 6 vintage chrome F-tuners,
//   bold black Fender STRATOCASTER CBS decal & Yngwie J. Malmsteen scroll autograph!
// ============================================================================

const SCALE = 0.6477         // Authentic 25.5" Fender Stratocaster scale
const BRIDGE_Y = -0.185      // Bridge saddle line relative to fretboard end (Y = 0)
const NUT_Y = BRIDGE_Y + SCALE // +0.4627
const BODY_THICK = 0.0445    // Authentic 1.75" (44.5mm) Stratocaster body thickness
const NUT_W = 0.0420         // 42mm brass nut width
const FB_END_W = 0.0560      // 56mm width at 21st fret
const FB_RADIUS = 0.2413     // Classic 9.5" vintage-modern YJM radius
const FB_BASE_Z = 0.0046
const FB_CROWN = 0.0022

function fretY(n) {
  return NUT_Y - SCALE * (1 - Math.pow(2, -n / 12))
}
const FB_END_Y = 0.000       // Fret 21 sits at +7.5mm, clean rounded tongue ends at Y = 0!

function neckWidthAtY(y) {
  const t = T.MathUtils.clamp((NUT_Y - y) / (NUT_Y - FB_END_Y), 0, 1)
  return T.MathUtils.lerp(NUT_W, FB_END_W, t)
}

function fbSurfaceZ(x) {
  const drop = FB_RADIUS - Math.sqrt(Math.max(0.0001, FB_RADIUS * FB_RADIUS - x * x))
  return FB_BASE_Z + FB_CROWN - drop
}

// ============================================================================
// 2. PHOTO-TRACED FENDER STRATOCASTER SILHOUETTES (BODY, PICKGUARD, '70s CBS HEAD)
// ============================================================================

// Flat face perimeter inside the 8.5 mm edge roll. The two waists
// sit at different heights and the bass horn reaches toward fret 12.
const STRAT_OUTLINE_MM = [
  [-25, 57], [23, 40], [27, 23], [40, 11], [60, 9],
  [79, 17], [93, 34], [104, 53], [114, 59], [122, 53],
  [126, 37], [124, 12], [116, -15], [106, -43], [104, -65],
  [110, -94], [127, -131], [145, -171], [153, -206],
  [152, -235], [142, -266], [122, -290], [91, -309],
  [48, -320], [0, -324], [-47, -320], [-90, -310],
  [-122, -292], [-145, -266], [-154, -235], [-153, -205],
  [-141, -167], [-119, -119], [-105, -80], [-104, -51],
  [-114, -13], [-130, 34], [-135, 69], [-130, 97],
  [-119, 116], [-108, 123], [-100, 119], [-97, 105],
  [-92, 82], [-82, 64], [-66, 53], [-47, 50]
]

// Exact photo-traced 11-screw Fender Stratocaster pickguard silhouette (mm rel to fret 21 end!)
const STRAT_GUARD_MM = [
  [-28,   38],
  [-28,    4],
  [ 28,    4],
  [ 28,   28],
  [ 40,    7], [ 61,  5], [ 83, 14], [ 99, 33], [113, 53],
  [120,   42], [120, 19], [111, -14], [101, -45], [100, -73],
  [109, -108], [125, -142], [140, -176], [146, -203],
  [140, -221], [123, -232], [98, -229], [69, -214],
  [ 48, -196],
  [ 44, -178], [ 41, -172], // Crisp Strat bridge cutout border (right edge of tremolo)
  [ 33, -172], [0, -172], [-35, -172], [-42, -172], // Crisp straight lip right in front of the 6 tremolo pivot screws!
  [-45, -192],
  [-62, -192],
  [-74, -176],
  [-80, -148], // Classic rounded Strat lower bass pickguard curve!
  [-74, -120],
  [-60,  -90],
  [-51,  -58],
  [-49,  -24],
  [-52,    8],
  [-50,   30],
  [-40,   40]
]

// Exact photo-traced LARGE '70s CBS Fender Stratocaster headstock silhouette (mm rel to nut!)
// CBS outline in mm at the flat headstock face. Leave the flat tuner
// edge tangent to the round end and ease the short waist into the belly.
const CBS_HEAD_MM = [
  [-20.2, 0], [-21, 11], [-24, 17], [-35, 26], [-38, 32],
  [-37.5, 40], [-31, 65], [-18, 112], [-4, 163], [1, 179],
  [7, 190], [17, 198], [29, 201], [41, 199], [51, 193],
  [58, 182], [60, 169], [58, 157], [52, 147], [42, 141],
  [34, 137], [31, 133], [31, 127], [35, 115], [42, 98],
  [48, 80], [51, 63], [50, 51], [48, 48], [39, 46],
  [30, 41], [24, 34], [21, 26], [20.2, 10], [20.2, 0]
]

function buildSmoothShape(pointsMm, mult = 5) {
  const pts = pointsMm.map(([x, y]) => new T.Vector3(x * 0.001, y * 0.001, 0))
  const curve = new T.CatmullRomCurve3(pts, true, 'centripetal', 0.5)
  return new T.Shape(curve.getPoints(pts.length * mult).map(p => new T.Vector2(p.x, p.y)))
}

// Classic Stratocaster Forearm Contour (lower-left bass bout, cleanly outside pickguard!)
function stratForearmDrop(x, y) {
  const d = -0.81 * x - 0.586 * y - 0.178
  return armPlane(d, 0.048, 0.265)
}

// The rear cut opens through the bass edge, clear of the spring cover.
function stratBellyLift(x, y) {
  const edge = -x - 0.023 - 3.7 * (y + 0.065) ** 2
  return 0.018 * T.MathUtils.smoothstep(edge, 0, 0.109)
}

// ============================================================================
// 3. PROCEDURAL TEXTURES (CAR METALLIC / VINTAGE WHITE, AMBER MAPLE, CBS DECAL)
// ============================================================================

// A fine, mipmapped normal field scatters the metallic base reflections.
// Its grain disappears with distance, leaving the clear lacquer smooth.
function metallicFlakes() {
  const size = 128
  const pixels = new Uint8Array(size * size * 4)
  const rand = mulberry32(197101)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = rand() * 256
    pixels[i + 1] = rand() * 256
    pixels[i + 2] = pixels[i + 3] = 255
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(10, 14)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

function candyAppleRed(lacquer) {
  const paint = new T.MeshPhysicalMaterial({
    color: 0xfff5e6, metalness: 0.62, roughness: 0.405,
    normalMap: metallicFlakes(), normalScale: new T.Vector2(0.09, 0.09),
    clearcoat: 1, clearcoatRoughness: 0.085,
    clearcoatNormalMap: lacquer.normalMap, clearcoatNormalScale: new T.Vector2(0.07, 0.07)
  })
  // Tint light returning from the metal before adding neutral clearcoat glints.
  // At grazing angles the longer path through the dye deepens the red.
  paint.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <transmission_fragment>', `
      #include <transmission_fragment>
      float grazing = 1.0 - saturate(dot(nonPerturbedNormal, geometryViewDir));
      vec3 dye = vec3(0.75, 0.009, 0.016) * exp(-vec3(1.7, 3.7, 2.6) * grazing);
      totalDiffuse *= dye;
      totalSpecular *= dye;
    `)
  }
  return paint
}

function vintageWhiteTexture() {
  const w = 1024, h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(w * 0.50, h * 0.48, w * 0.06, w * 0.50, h * 0.50, w * 0.65)
  grad.addColorStop(0.0, '#f5e5be')
  grad.addColorStop(0.58, '#f1e1b2')
  grad.addColorStop(1.0, '#ebd7a6')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Rich Gloss Maple Fretboard Texture:
// - USA Vintage White: warmer lighter honey-blonde maple with subtle tiger-stripe flame grain!
// - MIJ Candy Apple Red: deeper golden-amber straight-grain vintage tinted maple!
function createAmberMapleTexture(withSkunkStripe = false, variant = 'red', flame = true) {
  const w = 512, h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const isRed = variant === 'red'
  const rand = mulberry32((withSkunkStripe ? 70712 : 70711) + (isRed ? 0 : 99))

  const g = ctx.createLinearGradient(0, 0, w, 0)
  if (isRed) {
    g.addColorStop(0.0, '#c68934')
    g.addColorStop(0.5, '#dc9f48')
    g.addColorStop(1.0, '#c2832e')
  } else {
    // USA YJM lighter honey-blonde maple with warm amber figuring
    g.addColorStop(0.0, '#d2a25c')
    g.addColorStop(0.5, '#e4ba78')
    g.addColorStop(1.0, '#ce9d56')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  // Subtle vertical quartersawn maple grain lines
  for (let i = 0; i < 240; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() < 0.55
      ? `rgba(148, 86, 22, ${0.07 + rand() * 0.14})`
      : `rgba(255, 232, 180, ${0.06 + rand() * 0.12})`
    ctx.lineWidth = 1 + rand() * 7
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 16, h * 0.33, x + (rand() - 0.5) * 16, h * 0.66, x, h)
    ctx.stroke()
  }

  // Distinct subtle tiger-flame figuring on the USA Vintage White neck (clearly visible in side-by-side photo!)
  if (!isRed && flame) {
    for (let y = 0; y < h; y += 16) {
      const wave = Math.sin(y * 0.085) * 0.5 + 0.5
      ctx.fillStyle = `rgba(150, 88, 22, ${0.05 + wave * 0.11})`
      ctx.fillRect(0, y, w, 7)
    }
  } else {
    for (let y = 0; y < h; y += 22) {
      ctx.fillStyle = `rgba(175, 108, 30, ${0.03 + Math.sin(y * 0.05) * 0.025})`
      ctx.fillRect(0, y, w, 9)
    }
  }

  // Authentic Fender Dark Walnut Skunk Stripe down the center back of the maple neck!
  if (withSkunkStripe) {
    const sw = w * 0.095
    const sg = ctx.createLinearGradient(w * 0.5 - sw * 0.5, 0, w * 0.5 + sw * 0.5, 0)
    sg.addColorStop(0.0, '#361f12')
    sg.addColorStop(0.5, '#4b2d1c')
    sg.addColorStop(1.0, '#301a0e')
    ctx.fillStyle = sg
    ctx.fillRect(w * 0.5 - sw * 0.5, h * 0.03, sw, h * 0.94)
  }

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// White DiMarzio Pickup Cover Top Texture with crisp black "DiMarzio" logo (signature USA YJM detail!)
function createDiMarzioPickupTopTexture() {
  const w = 512, h = 148
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#f2f3ef'
  ctx.fillRect(0, 0, w, h)

  // Crisp black "DiMarzio" wordmark on lower-right edge of the white cover (exact photo placement!)
  ctx.fillStyle = '#18181a'
  ctx.font = 'italic 800 32px Georgia, "Times New Roman", serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'bottom'
  ctx.fillText('DiMarzio', w - 42, h - 10)

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}


// Strat Skirted Knob Top Texture ("VOLUME" / "TONE" — aged cream on MIJ Red, clean off-white on USA White!)
function createStratKnobTexture(label, bgHex = '#e8e0b2') {
  const s = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = s
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = bgHex
  ctx.fillRect(0, 0, s, s)
  ctx.fillStyle = '#4c493b'
  ctx.font = '700 34px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, s / 2, s / 2)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Stamped Chrome Fender Neck Plate Texture
function createFenderNeckPlateTexture(variant) {
  const w = 512, h = 512
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0.0, '#dce2ea')
  g.addColorStop(0.5, '#f2f5f8')
  g.addColorStop(1.0, '#c2cad4')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = 'rgba(26, 28, 34, 0.80)'
  ctx.textAlign = 'center'
  ctx.font = 'italic 900 118px "Brush Script MT", Georgia, serif'
  ctx.fillText('Fender', w / 2, 238)
  ctx.font = '700 28px Arial, sans-serif'
  ctx.fillText(variant === 'red' ? 'CRAFTED IN JAPAN · ST71-YJM' : 'CORONA, CALIFORNIA · YJM USA', w / 2, 330)

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// ============================================================================
// 4. SHARED PARAMETRIC BUILDER FOR BOTH YJM STRATS (CAR RED & VINTAGE WHITE!)
// ============================================================================

function buildFenderYjmStrat(variant = 'red') {
  const isRed = variant === 'red'
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const mapleFrontTex = createAmberMapleTexture(false, variant)
  const mapleBackTex = createAmberMapleTexture(true, variant)
  const cbsDecalTex = fenderDecal()
  const knobBgHex = isRed ? '#e8e0b2' : '#f1ede1'
  const volTex = createStratKnobTexture('VOLUME', knobBgHex)
  const toneTex = createStratKnobTexture('TONE', knobBgHex)
  const dimarzioTopTex = !isRed ? createDiMarzioPickupTopTexture() : null
  const plateTex = createFenderNeckPlateTexture(variant)
  const lacquerMicro = getLacquerMicroMaps()
  const maplePBR = getWoodPBR('vintageMaple')

  // Bright studio-calibrated chrome (gleams crisp silver-chrome on front-facing tremolo, boat jack & tuners!)
  const brightChromeMat = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.88,
    roughness: 0.20,
    clearcoat: 0.72,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.75
  })
  const chromeMat = createMetalMaterial('chrome')
  // Signature YJM Solid Machined Brass Nut material!
  const brassMat = new T.MeshPhysicalMaterial({
    color: 0xebc254,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.45,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.55
  })
  const darkCavity = new T.MeshStandardMaterial({ color: 0x050608, roughness: 0.92 })
  const blackDotMat = new T.MeshStandardMaterial({ color: 0x101012, roughness: 0.24 })

  // Crisp cool-white 3-ply pickguard top + contrasting black mid-ply bevel!
  const guardWhiteMat = createPlasticMaterial(0xf0f3f5, false)
  // Polished sheet plastic has a much finer surface than the pickup covers.
  guardWhiteMat.normalScale.setScalar(0.012)
  guardWhiteMat.roughnessMap = null
  guardWhiteMat.roughness = 0.29
  const guardBlackMat = createBlackPlasticMaterial()
  // MIJ Candy Apple Red: aged yellow-cream pickups & knobs; USA Vintage White: crisp white DiMarzio pickups & light-parchment knobs!
  const pickupCoverMat = createPlasticMaterial(isRed ? 0xe8e0ad : 0xf2f3ef, false)
  const knobPlasticMat = createPlasticMaterial(isRed ? 0xe8e0b2 : 0xf1ede1, false)
  const dimarzioLogoFaceMat = dimarzioTopTex
    ? new T.MeshStandardMaterial({ map: dimarzioTopTex, roughness: 0.28 })
    : null

  const bodyMat = isRed ? candyAppleRed(lacquerMicro) : new T.MeshPhysicalMaterial({
    map: vintageWhiteTexture(),
    roughness: 0.32,
    clearcoat: 1.0,
    clearcoatRoughness: 0.095,
    clearcoatNormalMap: lacquerMicro.normalMap,
    clearcoatNormalScale: new T.Vector2(0.07, 0.07),
    ior: 1.5
  })

  // Gloss Amber-Honey Vintage Maple Fretboard & Headstock
  const glossMapleFrontMat = new T.MeshPhysicalMaterial({
    map: mapleFrontTex,
    normalMap: maplePBR.normalMap,
    normalScale: new T.Vector2(0.28, 0.28),
    roughness: 0.24,
    clearcoat: 0.92,
    clearcoatRoughness: 0.07,
    ior: 1.52
  })
  const glossMapleBackMat = new T.MeshPhysicalMaterial({
    map: mapleBackTex,
    normalMap: maplePBR.normalMap,
    normalScale: new T.Vector2(0.28, 0.28),
    roughness: 0.26,
    clearcoat: 0.86,
    clearcoatRoughness: 0.09
  })

  const woundStringMat = new T.MeshStandardMaterial({ color: 0xc8ced7, metalness: 0.92, roughness: 0.30 })
  const plainStringMat = new T.MeshStandardMaterial({ color: 0xedf2f8, metalness: 0.98, roughness: 0.14 })
  const tinyScrewGeo = new T.CylinderGeometry(0.0014, 0.0014, 0.0009, 10)
  tinyScrewGeo.rotateX(Math.PI / 2)

  // --------------------------------------------------------------------------
  // A. PHOTO-TRACED FENDER STRATOCASTER BODY WITH 3D FOREARM & BELLY CONTOURS!
  // --------------------------------------------------------------------------
  const bodyGeo = carvedBody(STRAT_OUTLINE_MM, {
    thickness: BODY_THICK, radius: 0.0085, drop: stratForearmDrop, lift: stratBellyLift
  })
  const bodyMesh = new T.Mesh(bodyGeo, bodyMat)
  bodyMesh.castShadow = true
  bodyMesh.receiveShadow = true
  group.add(bodyMesh)

  // --------------------------------------------------------------------------
  // B. PHOTO-TRACED 11-SCREW 3-PLY WHITE/BLACK/WHITE STRATOCASTER PICKGUARD!
  // --------------------------------------------------------------------------
  const guardShape = buildSmoothShape(STRAT_GUARD_MM, 4)
  // Crisp thin black middle-ply bevel reveal beneath crisp white top ply!
  const guardBlackMesh = new T.Mesh(
    new T.ExtrudeGeometry(guardShape, {
      depth: 0.0012, bevelEnabled: true, bevelSize: 0.0010, bevelThickness: 0.0005, bevelSegments: 2, curveSegments: 1
    }),
    guardBlackMat
  )
  guardBlackMesh.position.z = 0.0003
  group.add(guardBlackMesh)

  const guardWhiteMesh = new T.Mesh(
    new T.ExtrudeGeometry(guardShape, {
      depth: 0.0015, bevelEnabled: true, bevelSize: 0.0004, bevelThickness: 0.0004, bevelSegments: 2, curveSegments: 1
    }),
    guardWhiteMat
  )
  guardWhiteMesh.position.z = 0.0013
  guardWhiteMesh.receiveShadow = true
  group.add(guardWhiteMesh)

  const GUARD_Z = 0.0032 // Top surface of the 3-ply pickguard

  // All 11 tiny chrome pickguard mounting screws in exact '70s Fender positions!
  const guardScrews = [
    [-0.044,  0.032],
    [-0.046, -0.042],
    [-0.068, -0.130],
    [-0.066, -0.184],
    [ 0.060, -0.200],
    [ 0.122, -0.228],
    [ 0.140, -0.194],
    [ 0.118, -0.128],
    [ 0.102, -0.066],
    [ 0.113,  0.045],
    [ 0.044,  0.003]
  ]
  for (const [sx, sy] of guardScrews) {
    const sc = new T.Mesh(tinyScrewGeo, brightChromeMat)
    sc.position.set(sx, sy, GUARD_Z + 0.0003)
    group.add(sc)
  }

  // --------------------------------------------------------------------------
  // C. 21-FRET TRUE 3D SCALLOPED AMBER MAPLE NECK + WALNUT SKUNK STRIPE + BRASS NUT!
  // --------------------------------------------------------------------------
  // Maple neck shaft with classic Fender dark walnut skunk stripe down the back!
  {
    const segY = 30, segU = 18
    const positions = [], uvs = [], indices = []
    for (let j = 0; j <= segY; j++) {
      const ty = j / segY
      const y = T.MathUtils.lerp(FB_END_Y + 0.012, NUT_Y + 0.006, ty)
      const halfW = neckWidthAtY(y) * 0.5
      const heelBlend = Math.pow(1 - T.MathUtils.clamp(ty * 4.5, 0, 1), 2)
      const neckDepth = T.MathUtils.lerp(0.0172, 0.0148, ty) + heelBlend * 0.014
      for (let i = 0; i <= segU; i++) {
        const u = i / segU, theta = Math.PI * u
        positions.push(-Math.cos(theta) * halfW, y, -Math.pow(Math.sin(theta), 0.72) * neckDepth)
        uvs.push(u, ty)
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
    const neckMesh = new T.Mesh(neckGeo, glossMapleBackMat)
    neckMesh.castShadow = true
    group.add(neckMesh)
  }

  // TRUE 3D SCALLOPED 21-FRET GLOSS AMBER MAPLE FRETBOARD!
  const fbGroup = new T.Group()
  group.add(fbGroup)

  const fbYs = []
  const fbScallopDepths = []
  const subsPerFret = 6
  fbYs.push(FB_END_Y); fbScallopDepths.push(0)
  for (let n = 21; n >= 1; n--) {
    const yLo = fretY(n)
    const yHi = fretY(n - 1)
    for (let s = 0; s < subsPerFret; s++) {
      const t = s / subsPerFret
      const y = T.MathUtils.lerp(yLo, yHi, t)
      // Deep signature Yngwie Malmsteen concave U-scallop (~1.75mm scoop catching bright maple bands!)
      const depth = Math.sin(t * Math.PI) * 0.00175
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
      const edgeKeep = 0.78 + 0.22 * Math.sin(u * Math.PI)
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
  const fbMesh = new T.Mesh(fbGeo, glossMapleFrontMat)
  fbMesh.receiveShadow = true
  fbGroup.add(fbMesh)

  // Scalloped maple side skirts
  for (const s of [-1, 1]) {
    const sPos = [], sIdx = []
    for (let j = 0; j < fbYs.length; j++) {
      const y = fbYs[j]
      const x = s * neckWidthAtY(y) * 0.5
      const zTop = fbSurfaceZ(x) - fbScallopDepths[j] * 0.78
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
    fbGroup.add(new T.Mesh(sGeo, glossMapleFrontMat))
  }
  const fbEndCap = new T.Mesh(new T.BoxGeometry(FB_END_W, 0.0024, FB_BASE_Z + 0.0018), glossMapleFrontMat)
  fbEndCap.position.set(0, FB_END_Y, (FB_BASE_Z + 0.0018) * 0.5)
  fbGroup.add(fbEndCap)

  // 21 Super Jumbo Curved Frets standing tall above the scalloped amber maple troughs!
  for (let n = 1; n <= 21; n++) {
    const fy = fretY(n)
    const halfW = neckWidthAtY(fy) * 0.5 - 0.0004
    const pts = []
    for (let k = 0; k <= 10; k++) {
      const x = T.MathUtils.lerp(-halfW, halfW, k / 10)
      pts.push(new T.Vector3(x, fy, fbSurfaceZ(x) + 0.00072))
    }
    fbGroup.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.0010, 8, false), brightChromeMat))
  }

  // Classic Black Fender Dot Inlays recessed smoothly into the scalloped centers!
  // Exact side-by-side difference: MIJ Red has wider 12th-fret double dots (±13.2mm); USA White has closer 12th-fret double dots (±9.4mm)!
  const dotGeo = new T.CylinderGeometry(0.0031, 0.0031, 0.0005, 18)
  dotGeo.rotateX(Math.PI / 2)
  const twelfthSpread = isRed ? 0.0132 : 0.0094
  for (const f of [3, 5, 7, 9, 12, 15, 17, 19, 21]) {
    const yMid = (fretY(f - 1) + fretY(f)) * 0.5
    const xs = f === 12 ? [-twelfthSpread, twelfthSpread] : [0]
    for (const dx of xs) {
      const dot = new T.Mesh(dotGeo, blackDotMat)
      dot.position.set(dx, yMid, fbSurfaceZ(dx) - 0.00168)
      fbGroup.add(dot)
    }
  }

  // Black side dots along bass fretboard edge
  const sdGeo = new T.CylinderGeometry(0.0010, 0.0010, 0.0006, 10)
  sdGeo.rotateZ(Math.PI / 2)
  for (const f of [3, 5, 7, 9, 12, 15, 17, 19, 21]) {
    const yMid = (fretY(f - 1) + fretY(f)) * 0.5
    const xEdge = -neckWidthAtY(yMid) * 0.5 - 0.0002
    for (const dy of f === 12 ? [-0.0030, 0.0030] : [0]) {
      const sd = new T.Mesh(sdGeo, blackDotMat)
      sd.position.set(xEdge, yMid + dy, FB_BASE_Z * 0.52)
      fbGroup.add(sd)
    }
  }

  // Signature Yngwie Malmsteen SOLID BRASS NUT (42mm gleaming gold-brass block!)
  const brassNut = new T.Mesh(new RoundedBoxGeometry(NUT_W + 0.0008, 0.0044, 0.0056, 2, 0.0008), brassMat)
  brassNut.position.set(0, NUT_Y + 0.0016, FB_BASE_Z + 0.0016)
  brassNut.castShadow = true
  fbGroup.add(brassNut)

  // --------------------------------------------------------------------------
  // D. PHOTO-TRACED LARGE '70s CBS HEADSTOCK + BULLET TRUSS + STRING TREE + F-TUNERS!
  // --------------------------------------------------------------------------
  const headGroup = new T.Group()
  // Classic flat Fender step-down headstock recessed ~9mm behind the fretboard plane!
  headGroup.position.set(0, NUT_Y + 0.002, -0.0035)
  group.add(headGroup)

  const HEAD_THICK = 0.0155
  const cbsShape = buildSmoothShape(CBS_HEAD_MM, 5)
  const headGeo = new T.ExtrudeGeometry(cbsShape, {
    depth: HEAD_THICK - 0.0024,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.0012,
    bevelThickness: 0.0012,
    curveSegments: 1
  })
  headGeo.translate(0, 0, -(HEAD_THICK - 0.0012))
  headGeo.computeBoundingBox()
  {
    const { min, max } = headGeo.boundingBox
    const sx = max.x - min.x, sy = max.y - min.y
    const p = headGeo.attributes.position, u = headGeo.attributes.uv
    for (let i = 0; i < p.count; i++) {
      u.setXY(i, (p.getX(i) - min.x) / sx, (p.getY(i) - min.y) / sy)
    }
  }
  const headMaple = glossMapleFrontMat.clone()
  headMaple.map = createAmberMapleTexture(false, variant, false)
  headMaple.color.set(isRed ? 0xffefdc : 0xfff8ee)
  const headMesh = new T.Mesh(headGeo, headMaple)
  headMesh.castShadow = true
  headGroup.add(headMesh)

  // Smooth Fender transition scoop from nut step down to headstock face
  const ramp = new T.Shape()
  ramp.moveTo(0, -0.001)
  ramp.lineTo(0, 0.010)
  ramp.bezierCurveTo(0.007, 0.010, 0.008, 0, 0.023, 0)
  ramp.lineTo(0.023, -0.001)
  ramp.closePath()
  const scoopGeo = new T.ExtrudeGeometry(ramp, { depth: NUT_W, bevelEnabled: false })
  scoopGeo.translate(0, 0, -NUT_W / 2)
  scoopGeo.applyMatrix4(new T.Matrix4().makeBasis(
    new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0)
  ))
  const rampPos = scoopGeo.attributes.position
  const rampUV = scoopGeo.attributes.uv
  for (let i = 0; i < rampPos.count; i++) {
    rampUV.setXY(i, (rampPos.getX(i) + 0.039) / 0.100, rampPos.getY(i) / 0.203)
  }
  headGroup.add(new T.Mesh(scoopGeo, headMaple))

  // Iconic '70s Chrome "Bullet" Truss Rod Nut protruding cleanly right above the brass nut!
  const bulletPlug = new T.Mesh(new RoundedBoxGeometry(0.0085, 0.015, 0.0032, 2, 0.0014), darkCavity)
  bulletPlug.position.set(0, 0.010, 0.0046)
  headGroup.add(bulletPlug)

  const bulletBase = new T.Mesh(new T.CylinderGeometry(0.0034, 0.0036, 0.009, 16), brightChromeMat)
  bulletBase.position.set(0, 0.012, 0.0062)
  headGroup.add(bulletBase)

  const bulletTip = new T.Mesh(new T.SphereGeometry(0.0034, 16, 12), brightChromeMat)
  bulletTip.position.set(0, 0.0165, 0.0062)
  headGroup.add(bulletTip)

  // Large '70s CBS Fender STRATOCASTER + Yngwie J. Malmsteen Scroll Decal!
  const decalPlane = new T.Mesh(
    new T.PlaneGeometry(0.100, 0.205),
    new T.MeshPhysicalMaterial({
      map: cbsDecalTex,
      transparent: true,
      alphaTest: 0.04,
      roughness: 0.20,
      clearcoat: 0.92,
      depthWrite: false
    })
  )
  decalPlane.position.set(0.010, 0.1025, 0.00016)
  headGroup.add(decalPlane)

  // Single Chrome Butterfly/Wing String Tree on B & high-E strings (verified on BOTH guitars in side-by-side photo!)
  {
    const stG = new T.Group()
    stG.position.set(0.0138, 0.068, 0)
    const spacer = new T.Mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.0045, 12), brightChromeMat)
    spacer.rotation.x = Math.PI / 2; spacer.position.z = 0.0024
    stG.add(spacer)
    const wing = new T.Mesh(new RoundedBoxGeometry(0.0105, 0.0062, 0.0016, 2, 0.0006), brightChromeMat)
    wing.position.z = 0.0050
    stG.add(wing)
    const sc = new T.Mesh(tinyScrewGeo, brightChromeMat)
    sc.position.z = 0.0062
    stG.add(sc)
    headGroup.add(stG)
  }

  // 6-in-Line Vintage Bright Chrome Fender "F-Style" Tuners along bass edge!
  const tunerPostPositions = inlineTuners(headGroup, {
    start: [-20.25, 40], step: [6.9, 24.5], vintage: true, metal: brightChromeMat,
    wound: woundStringMat, plain: plainStringMat, thickness: HEAD_THICK
  })

  // --------------------------------------------------------------------------
  // E. 3 AGED-CREAM YJM SINGLE-COILS (SLANTED BRIDGE!) + 3 KNOBS + 3-WAY SWITCH!
  // --------------------------------------------------------------------------
  const saddleSpacing = 0.0108 // Classic 2-3/16" (54mm) vintage Strat string spacing!

  const setup = stringAction({
    count: 6, nutSpacing: 0.0069, saddleSpacing,
    nutY: () => NUT_Y + 0.0016, bridgeY: () => BRIDGE_Y,
    surface: fbSurfaceZ, fretHeight: 0.00172, bass: 0.00215, treble: 0.0018
  })

  function addStratSingleCoil(key, yCenter, rotZ, gap) {
    const lift = setup.pickupTop(yCenter, 0.0091, rotZ, gap) - GUARD_Z - 0.0102
    const scG = new T.Group()
    scG.userData.luthierPart = key
    scG.position.set(0, yCenter, GUARD_Z)
    scG.rotation.z = rotZ
    group.add(scG)

    const scAO = createContactShadow(0.088, 0.028, 0.36)
    scAO.position.z = 0.0002
    scG.add(scAO)

    // MIJ Red: aged yellow-cream blank cover; USA White: crisp white cover with printed black "DiMarzio" logo!
    const cover = new T.Mesh(bobbinGeometry(0.071, 0.0182, 0.0096), pickupCoverMat)
    cover.position.z = 0.0046 + lift
    cover.castShadow = true
    cover.receiveShadow = true
    scG.add(cover)

    if (dimarzioLogoFaceMat) {
      const logoCap = new T.Mesh(new T.PlaneGeometry(0.064, 0.0145), dimarzioLogoFaceMat)
      logoCap.position.z = 0.00945 + lift
      scG.add(logoCap)
    }

    // Flanking chrome height-adjustment screws on the white pickguard
    for (const side of [-1, 1]) {
      const hs = new T.Mesh(tinyScrewGeo, brightChromeMat)
      hs.scale.set(1.25, 1.25, 1.25)
      hs.position.set(side * 0.0395, 0, 0.0005)
      scG.add(hs)
    }

    // 6 flush staggered satin-chrome pole pieces
    for (let i = 0; i < 6; i++) {
      const px = (i - 2.5) * 0.0104
      const pole = new T.Mesh(new T.CylinderGeometry(0.0024, 0.0024, 0.0012, 14), brightChromeMat)
      pole.rotation.x = Math.PI / 2
      pole.position.set(px, 0, 0.0096 + lift)
      scG.add(pole)
    }
  }

  // Classic Stratocaster SSS spacing with iconic downward-right slanted bridge pickup!
  addStratSingleCoil('neckPickup', -0.026, 0, 0.0028)     // Neck pickup (straight)
  addStratSingleCoil('middlePickup', -0.088, 0, 0.0025)     // Middle pickup (straight)
  addStratSingleCoil('bridgePickup', -0.145, -0.175, 0.0022)  // Bridge pickup (classic Strat -10° slant: bass higher, treble lower!)

  // 3 Skirted Stratocaster Knobs (VOLUME, TONE, TONE!)
  function addStratKnob(key, x, y, tex) {
    const kg = new T.Group()
    kg.userData.luthierPart = key
    kg.position.set(x, y, GUARD_Z)
    const kAO = createContactShadow(0.030, 0.030, 0.36)
    kAO.position.z = 0.0002
    kg.add(kAO)

    const skirt = new T.Mesh(new T.CylinderGeometry(0.0114, 0.0130, 0.0040, 28), knobPlasticMat)
    skirt.rotation.x = Math.PI / 2; skirt.position.z = 0.0020
    kg.add(skirt)

    const body = new T.Mesh(new T.CylinderGeometry(0.0088, 0.0098, 0.0098, 28), knobPlasticMat)
    body.rotation.x = Math.PI / 2; body.position.z = 0.0086; body.castShadow = true
    kg.add(body)

    const top = new T.Mesh(
      new T.CircleGeometry(0.0084, 24),
      new T.MeshStandardMaterial({ map: tex, roughness: 0.30 })
    )
    top.position.z = 0.0136
    kg.add(top)
    group.add(kg)
  }

  addStratKnob('volume', 0.056, -0.156, volTex)   // VOLUME right beside bridge pickup
  addStratKnob('tone', 0.092, -0.186, toneTex)  // TONE 1
  addStratKnob('tone2', 0.124, -0.214, toneTex)  // TONE 2

  // Classic Angled Stratocaster 3-Way Blade Switch!
  const swG = new T.Group()
  swG.position.set(0.104, -0.130, GUARD_Z)
  swG.rotation.z = 0.68 // Parallel to treble pickguard curve!
  group.add(swG)

  const swSlot = new T.Mesh(new T.BoxGeometry(0.0028, 0.036, 0.0010), darkCavity)
  swSlot.position.z = 0.0004
  swG.add(swSlot)
  for (const sy of [-0.021, 0.021]) {
    const sc = new T.Mesh(tinyScrewGeo, brightChromeMat)
    sc.position.set(0, sy, 0.0005)
    swG.add(sc)
  }
  const swBlade = new T.Mesh(new T.BoxGeometry(0.0016, 0.0046, 0.014), brightChromeMat)
  swBlade.position.set(0, 0.004, 0.0075); swBlade.rotation.x = -0.22
  swG.add(swBlade)
  const swTip = new T.Mesh(new RoundedBoxGeometry(0.0056, 0.0088, 0.0125, 2, 0.0024), knobPlasticMat)
  swTip.position.set(0, 0.0068, 0.0158); swTip.rotation.x = -0.22; swTip.castShadow = true
  swG.add(swTip)
  addSelector(swG, swBlade, swTip, -0.39)

  // --------------------------------------------------------------------------
  // F. BRIGHT CHROME 6-SADDLE VINTAGE SYNCHRONIZED TREMOLO + RECESSED CHROME BOAT JACK!
  // --------------------------------------------------------------------------
  const bridgeGroup = new T.Group()
  bridgeGroup.position.set(0, BRIDGE_Y, 0)
  group.add(bridgeGroup)
  const trem = tremoloParts(group, bridgeGroup, 0.0128, 0.0046)

  const bridgeW = 6 * saddleSpacing + 0.020

  const bAO = createContactShadow(bridgeW + 0.016, 0.056, 0.45)
  bAO.position.set(0, -0.006, 0.0003)
  trem.mounts.add(bAO)

  // Gleaming Bright Chrome Vintage Synchronized Tremolo Baseplate
  const tremBase = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(bridgeW, 0.042, 0.0032), {
      depth: 0.0032, bevelEnabled: true, bevelSize: 0.0006, bevelThickness: 0.0006, bevelSegments: 2
    }),
    brightChromeMat
  )
  tremBase.position.set(0, -0.005, 0.0008)
  tremBase.castShadow = true
  bridgeGroup.add(tremBase)

  // Iconic Bent-Up Chrome Rear Bridge Lip (holding the 6 intonation adjustment screws!)
  const rearLip = new T.Mesh(new RoundedBoxGeometry(bridgeW - 0.002, 0.0036, 0.0102, 2, 0.0008), brightChromeMat)
  rearLip.position.set(0, -0.0245, 0.0062)
  bridgeGroup.add(rearLip)

  // 6 Vintage Front Pivot Screws along leading edge of tremolo plate!
  for (let i = 0; i < 6; i++) {
    const px = (i - 2.5) * 0.0112
    const pv = new T.Mesh(new T.CylinderGeometry(0.0024, 0.0024, 0.0026, 12), brightChromeMat)
    pv.rotation.x = Math.PI / 2; pv.position.set(px, 0.0128, 0.0046)
    trem.mounts.add(pv)
  }

  // 6 Individual Bent-Steel Vintage Chrome Block Saddles + Height Grub Screws + Intonation Springs!
  for (let i = 0; i < 6; i++) {
    const sx = setup.strings[i].xBridge
    const saddle = new T.Mesh(new RoundedBoxGeometry(0.0098, 0.0195, 0.0072, 2, 0.0014), brightChromeMat)
    saddle.position.set(sx, -0.002, setup.strings[i].saddleTop - 0.0036)
    saddle.castShadow = true
    bridgeGroup.add(saddle)

    for (const dx of [-0.0030, 0.0030]) {
      const grub = new T.Mesh(new T.CylinderGeometry(0.0009, 0.0009, 0.0020, 6), chromeMat)
      grub.rotation.x = Math.PI / 2; grub.position.set(sx + dx, 0.004, setup.strings[i].saddleTop + 0.0004)
      bridgeGroup.add(grub)
    }

    const intScrew = new T.Mesh(new T.CylinderGeometry(0.0016, 0.0016, 0.014, 10), brightChromeMat)
    intScrew.position.set(sx, -0.019, 0.0072)
    bridgeGroup.add(intScrew)
  }

  // Threaded Tremolo Arm Collet Hole on treble side of bridge plate
  const armHole = new T.Mesh(new T.CylinderGeometry(0.0030, 0.0030, 0.0015, 14), darkCavity)
  armHole.rotation.x = Math.PI / 2; armHole.position.set(bridgeW * 0.42, -0.010, 0.0044)
  bridgeGroup.add(armHole)

  // ICONIC RECESSED CHROME STRATOCASTER BOAT OUTPUT JACK PLATE (LOWER-RIGHT FACE!)
  const boatG = new T.Group()
  boatG.position.set(0.096, -0.252, 0.0004)
  boatG.rotation.z = -0.72 // Angled cleanly along the lower-right bout curve (exact photo placement!)
  group.add(boatG)

  const boatAO = createContactShadow(0.088, 0.036, 0.42)
  boatAO.position.z = 0.0001
  boatG.add(boatAO)

  // Gleaming Chrome Oval Boat Plate with Recessed Angled Dish Cavity!
  const boatOuter = new T.Shape()
  boatOuter.absellipse(0, 0, 0.039, 0.0155, 0, Math.PI * 2, false, 0)
  const boatHole = new T.Path()
  boatHole.absellipse(0, 0, 0.023, 0.0095, 0, Math.PI * 2, true, 0)
  boatOuter.holes.push(boatHole)

  const boatFlange = new T.Mesh(
    new T.ExtrudeGeometry(boatOuter, {
      depth: 0.0020, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 2
    }),
    brightChromeMat
  )
  boatFlange.castShadow = true
  boatG.add(boatFlange)

  // Recessed interior chrome scoop floor + dark socket shadow
  const boatRecess = new T.Mesh(new T.CylinderGeometry(0.022, 0.018, 0.0020, 20), darkCavity)
  boatRecess.rotation.x = Math.PI / 2; boatRecess.scale.set(1.0, 0.42, 1.0); boatRecess.position.z = 0.0003
  boatG.add(boatRecess)

  // Angled chrome 1/4" jack nut & washer peeking cleanly from the upper recess of the boat dish!
  const jackHex = new T.Mesh(new T.CylinderGeometry(0.0062, 0.0062, 0.0042, 6), brightChromeMat)
  jackHex.rotation.z = Math.PI / 2; jackHex.rotation.y = 0.36
  jackHex.position.set(-0.008, 0, 0.0020)
  boatG.add(jackHex)
  const jackHole = new T.Mesh(new T.CylinderGeometry(0.0032, 0.0032, 0.0046, 12), darkCavity)
  jackHole.rotation.z = Math.PI / 2; jackHole.rotation.y = 0.36
  jackHole.position.set(-0.007, 0, 0.0022)
  boatG.add(jackHole)

  for (const sx of [-0.032, 0.032]) {
    const bs = new T.Mesh(tinyScrewGeo, brightChromeMat)
    bs.position.set(sx, 0, 0.0030)
    boatG.add(bs)
  }

  // Chrome Strap Pins (tip of upper bass horn + bottom center!)
  function addStrapPin(pos, rotZ) {
    const sp = new T.Group()
    sp.position.set(...pos); sp.rotation.z = rotZ
    const stem = new T.Mesh(new T.CylinderGeometry(0.0038, 0.003, 0.0075, 14), brightChromeMat)
    stem.position.y = 0.004; sp.add(stem)
    const cap = new T.Mesh(new T.CylinderGeometry(0.0066, 0.0058, 0.0032, 16), brightChromeMat)
    cap.position.y = 0.0086; sp.add(cap)
    group.add(sp)
  }
  addStrapPin([-0.110,  0.132, -BODY_THICK * 0.5], 0.24)
  addStrapPin([ 0.000, -0.332, -BODY_THICK * 0.5], Math.PI)

  // --------------------------------------------------------------------------
  // G. BACK DETAILS: STAMPED CHROME FENDER NECK PLATE + WHITE TREMOLO BACKPLATE!
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK - 0.0002

  const npGeo = new T.ExtrudeGeometry(roundedRectShape(0.052, 0.064, 0.004), {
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
  const npMat = new T.MeshPhysicalMaterial({ map: plateTex, metalness: 0.90, roughness: 0.20, clearcoat: 0.35 })
  const npMesh = new T.Mesh(npGeo, [npMat, brightChromeMat])
  npMesh.position.set(0, 0.018, backZ - 0.0026)
  group.add(npMesh)

  for (const [sx, sy] of [[-0.0185, 0.042], [0.0185, 0.042], [-0.0185, -0.006], [0.0185, -0.006]]) {
    const sc = new T.Mesh(tinyScrewGeo, brightChromeMat)
    sc.scale.set(1.8, 1.8, 1.5)
    sc.position.set(sx, sy, backZ - 0.0033)
    group.add(sc)
  }

  const cover = partGroup(group, 'cover')
  // Classic White 6-Screw Stratocaster Rear Tremolo Spring Cover Plate
  const tremBack = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(0.090, 0.142, 0.007), {
      depth: 0.0022, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005
    }),
    guardWhiteMat
  )
  tremBack.position.set(0, -0.185, backZ - 0.0020)
  cover.add(tremBack)

  const stringSlot = new T.Mesh(new RoundedBoxGeometry(0.056, 0.012, 0.0014, 1, 0.003), darkCavity)
  stringSlot.position.set(0, -0.192, backZ - 0.0025)
  cover.add(stringSlot)

  for (const [sx, sy] of [[-0.039, -0.122], [0.039, -0.122], [-0.039, -0.185], [0.039, -0.185], [-0.039, -0.248], [0.039, -0.248]]) {
    const sc = new T.Mesh(tinyScrewGeo, brightChromeMat)
    sc.position.set(sx, sy, backZ - 0.0026)
    cover.add(sc)
  }

  // --------------------------------------------------------------------------
  // H. 6 GRADUATED METALLIC STRINGS
  // --------------------------------------------------------------------------
  for (let i = 0; i < 6; i++) {
    const { xNut, xBridge, yNut, zNut, zBridge, radius: r } = setup.strings[i]
    const sMat = i < 3 ? woundStringMat : plainStringMat

    const pTail = new T.Vector3(xBridge, BRIDGE_Y - 0.010, 0.0062)
    const pSaddle = new T.Vector3(xBridge, BRIDGE_Y, zBridge)
    const pNut = new T.Vector3(xNut, yNut, zNut)
    const pPost = tunerPostPositions[i]

    const path = [pTail, pSaddle, pNut]
    // Only the B and high E pass beneath the butterfly retainer.
    if (i >= 4) path.push(new T.Vector3(xNut, 0.068, 0.0042 - r).applyMatrix4(headGroup.matrix))
    path.push(pPost)
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1], b = path[j]
      const dir = new T.Vector3().subVectors(b, a)
      const len = dir.length()
      const sMesh = new T.Mesh(new T.CylinderGeometry(r, r, len, 8, 1), sMat)
      sMesh.position.copy(a).addScaledVector(dir, 0.5)
      sMesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
      trem.segment(sMesh, a, b, pSaddle)
    }
  }

  return group
}

export function buildFenderYjmRed() {
  return buildFenderYjmStrat('red')
}

export function buildFenderYjmWhite() {
  return buildFenderYjmStrat('white')
}
