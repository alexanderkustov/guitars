import { ibanezDecal, ibanezHead, inlineTuners } from './headstocks.js'
import { rgBody, aanjHeelLift } from './rgBody.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  heightCanvasToNormalTexture,
  getLacquerMicroMaps,
  getKnurledMetalNormalMap,
  getPebbledPlasticMaps,
  applyFlamedChatoyanceShader,
  createMetalMaterial,
  createContactShadow
} from './materials.js'

// ============================================================================
// ULTRA-DETAILED IBANEZ LHM1 (LUKE HOSKIN SIGNATURE) 3D MODEL
// Built to exact real-world dimensions & reference photos (front + back):
// - 648mm scale, 43mm nut, 400mmR streaky ebony board, 24 curved frets
// - Watertight subdivided 2-layer RG body: 4.5mm Flamed Maple cap (TGG gloss)
//   over 39.5mm natural satin open-pore Nyatoh back with smooth 3D forearm
//   contour, sculpted belly cut, and AANJ heel
// - Direct-mounted brushed-gold Fishman Fluence Modern pickups with S-wave
// - Gold Gibraltar Standard II fixed bridge, 1 gold push/pull volume knob,
//   angled 3-way blade switch, 13°-angled matching reverse-fade headstock
//   with Ibanez Premium logo & gold Gotoh MG-T locking tuners
// - Full back hardware: 4-bolt AANJ heel, 6 gold string ferrules w/ colored
//   ball-ends, 9V battery box, gold-signed Luke Hoskin plate, CE jack cover
// ============================================================================

const SCALE = 0.648
const BRIDGE_Y = -0.155
const NUT_Y = BRIDGE_Y + SCALE // +0.493
const TOP_THICK = 0.0046       // 4.6mm Flamed Maple cap
const BACK_THICK = 0.0394      // 39.4mm Nyatoh body back (44mm total)
const BODY_THICK = TOP_THICK + BACK_THICK
const NUT_W = 0.043
const FB_END_W = 0.058
const FB_RADIUS = 0.400
const FB_BASE_Z = 0.0052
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

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function roundedRectShape(w, h, r) {
  const hw = w * 0.5
  const hh = h * 0.5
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
// 1. HIGH-RES PROCEDURAL PBR TEXTURES
// ============================================================================

// Bookmatched Flamed Maple + Rich Transparent Green Gradation (matches Photo 1!)
function createFlamedMapleTopTextures() {
  const w = 1024, h = 1024
  const diffCanvas = document.createElement('canvas')
  diffCanvas.width = w; diffCanvas.height = h
  const ctx = diffCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = w; bumpCanvas.height = h
  const bCtx = bumpCanvas.getContext('2d')

  const rand = mulberry32(104729)

  // Rich Transparent Green Gradation matching Photo 1:
  // Canvas y=0 (v=1, horns/neck end): luminous natural pale cream-maple with warm lime glow
  // Canvas y=0.35..0.55 (between neck & bridge pickups): vivid apple-lime -> pure emerald
  // Canvas y=0.60..1.00 (bridge -> bottom butt): deep, lush, saturated emerald-forest green
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0.00, '#dde0a4')
  grad.addColorStop(0.18, '#ccd97d')
  grad.addColorStop(0.32, '#99cd4b')
  grad.addColorStop(0.46, '#2ea438')
  grad.addColorStop(0.57, '#027a30')
  grad.addColorStop(0.74, '#015221')
  grad.addColorStop(1.00, '#012c12')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, w, h)

  // Tight, organic bookmatched flamed maple tiger-ripples (fine authentic chatoyance!)
  for (let y = 0; y < h; y += 2) {
    const tY = y / h
    // Keep highlights subtle in deep emerald lower bout so it stays rich & never milky
    const lightGain = T.MathUtils.lerp(0.14, 0.055, T.MathUtils.smoothstep(tY, 0.35, 0.72))
    const darkGain = T.MathUtils.lerp(0.16, 0.24, T.MathUtils.smoothstep(tY, 0.25, 0.75))

    const waveL =
      Math.sin(y * 0.115) * 0.50 +
      Math.sin(y * 0.245 + 1.1) * 0.30 +
      Math.cos(y * 0.055 + 0.5) * 0.20
    const waveR =
      Math.sin(y * 0.112 + 0.55) * 0.50 +
      Math.sin(y * 0.238 + 2.3) * 0.30 +
      Math.cos(y * 0.058 + 1.4) * 0.20

    for (let side = 0; side < 2; side++) {
      const val = side === 0 ? waveL : waveR
      const x0 = side === 0 ? 0 : w / 2
      const bw = w / 2
      const bend = Math.sin(y * 0.022 + side * 1.4) * 9
      ctx.strokeStyle = val > 0
        ? `rgba(255, 255, 215, ${val * lightGain})`
        : `rgba(2, 20, 8, ${-val * darkGain})`
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(x0, y)
      ctx.quadraticCurveTo(x0 + bw * 0.5, y + bend, x0 + bw, y + (side === 0 ? -3 : 3))
      ctx.stroke()

      const bShade = Math.round(128 + val * 28)
      bCtx.strokeStyle = `rgb(${bShade},${bShade},${bShade})`
      bCtx.lineWidth = 2.2
      bCtx.beginPath()
      bCtx.moveTo(x0, y)
      bCtx.quadraticCurveTo(x0 + bw * 0.5, y + bend, x0 + bw, y + (side === 0 ? -3 : 3))
      bCtx.stroke()
    }
  }

  // Fine vertical maple wood grain fibers running lengthwise
  for (let i = 0; i < 720; i++) {
    const x = rand() * w
    const alpha = 0.03 + rand() * 0.065
    ctx.strokeStyle = rand() > 0.4
      ? `rgba(4, 24, 10, ${alpha})`
      : `rgba(240, 248, 200, ${alpha * 0.45})`
    ctx.lineWidth = 0.6 + rand() * 1.3
    ctx.beginPath()
    ctx.moveTo(x, 0)
    const drift = (rand() - 0.5) * 12
    ctx.bezierCurveTo(x + drift * 0.4, h * 0.33, x - drift * 0.4, h * 0.66, x + drift * 0.2, h)
    ctx.stroke()
  }

  // Faint bookmatch centerline seam
  ctx.fillStyle = 'rgba(6, 26, 12, 0.12)'
  ctx.fillRect(w / 2 - 0.8, 0, 1.6, h)

  const map = new T.CanvasTexture(diffCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8

  const normalMap = heightCanvasToNormalTexture(bumpCanvas, 1.35, false)

  return { map, normalMap }
}

// Natural Satin Open-Pore Nyatoh Back & Sides (matching Photo 2!)
function createNyatohBackTextures() {
  const w = 1024, h = 1024
  const diffCanvas = document.createElement('canvas')
  diffCanvas.width = w; diffCanvas.height = h
  const ctx = diffCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = w; bumpCanvas.height = h
  const bCtx = bumpCanvas.getContext('2d')

  const rand = mulberry32(88317)

  // Warm honey-tan natural Nyatoh base (multi-piece matched planks)
  const baseGrad = ctx.createLinearGradient(0, 0, w, 0)
  baseGrad.addColorStop(0.00, '#b38961')
  baseGrad.addColorStop(0.30, '#c49b72')
  baseGrad.addColorStop(0.50, '#be956d')
  baseGrad.addColorStop(0.72, '#c79f78')
  baseGrad.addColorStop(1.00, '#b0865e')
  ctx.fillStyle = baseGrad
  ctx.fillRect(0, 0, w, h)

  bCtx.fillStyle = '#888888'
  bCtx.fillRect(0, 0, w, h)

  // Natural wood grain streaks running lengthwise along body
  for (let i = 0; i < 460; i++) {
    const x = rand() * w
    const width = 1.2 + rand() * 12
    const pick = rand()
    if (pick < 0.45) {
      ctx.strokeStyle = `rgba(112, 74, 42, ${0.08 + rand() * 0.15})`
    } else if (pick < 0.8) {
      ctx.strokeStyle = `rgba(162, 118, 78, ${0.07 + rand() * 0.13})`
    } else {
      ctx.strokeStyle = `rgba(226, 196, 162, ${0.07 + rand() * 0.11})`
    }
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, 0)
    const d1 = (rand() - 0.5) * 16
    const d2 = (rand() - 0.5) * 16
    ctx.bezierCurveTo(x + d1, h * 0.33, x + d2, h * 0.66, x + (rand() - 0.5) * 9, h)
    ctx.stroke()
  }

  // Characteristic open-pore dark mahogany/nyatoh flecks
  for (let i = 0; i < 15000; i++) {
    const px = rand() * w
    const py = rand() * h
    const len = 5 + rand() * 26
    const pw = 0.6 + rand() * 1.1
    const a = 0.16 + rand() * 0.32
    ctx.fillStyle = `rgba(78, 48, 26, ${a})`
    ctx.fillRect(px, py, pw, len)
    bCtx.fillStyle = `rgba(36, 36, 36, ${a * 0.9})`
    bCtx.fillRect(px, py, pw, len)
  }

  const map = new T.CanvasTexture(diffCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8

  const normalMap = heightCanvasToNormalTexture(bumpCanvas, 2.35, true)
  // Invert pore height into paired roughness: open pores are matte, smooth grain is silky satin
  const rCanvas = document.createElement('canvas')
  rCanvas.width = w; rCanvas.height = h
  const rCtx = rCanvas.getContext('2d')
  const bData = bCtx.getImageData(0, 0, w, h).data
  const rImg = rCtx.createImageData(w, h)
  for (let i = 0; i < bData.length; i += 4) {
    const pore = 1 - bData[i] / 255
    const rv = Math.round(92 + pore * 118)
    rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rv
    rImg.data[i + 3] = 255
  }
  rCtx.putImageData(rImg, 0, 0)
  const roughnessMap = new T.CanvasTexture(rCanvas)
  roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping
  roughnessMap.anisotropy = 8

  return { map, normalMap, roughnessMap }
}

// 3-piece Natural Satin Maple Wizard Neck
function createSatinMapleTexture() {
  const w = 512, h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const rand = mulberry32(41923)

  ctx.fillStyle = '#e7cfab'
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = 'rgba(195, 158, 112, 0.16)'
  ctx.fillRect(w * 0.34, 0, w * 0.32, h)
  ctx.fillStyle = 'rgba(130, 96, 62, 0.24)'
  ctx.fillRect(w * 0.34, 0, 2, h)
  ctx.fillRect(w * 0.66, 0, 2, h)

  for (let i = 0; i < 240; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.5
      ? `rgba(176, 140, 96, ${0.06 + rand() * 0.10})`
      : `rgba(255, 245, 224, ${0.07 + rand() * 0.10})`
    ctx.lineWidth = 0.8 + rand() * 2.0
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 12, h * 0.35, x + (rand() - 0.5) * 12, h * 0.7, x, h)
    ctx.stroke()
  }

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Streaky Dark Ebony Fretboard (matching Photo 1!)
function createEbonyTextures() {
  const w = 512, h = 1024
  const diffCanvas = document.createElement('canvas')
  diffCanvas.width = w; diffCanvas.height = h
  const ctx = diffCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = w; bumpCanvas.height = h
  const bCtx = bumpCanvas.getContext('2d')
  const rand = mulberry32(7731)

  ctx.fillStyle = '#181515'
  ctx.fillRect(0, 0, w, h)
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, w, h)

  for (let i = 0; i < 280; i++) {
    const x = rand() * w
    const width = 1 + rand() * 8
    const pick = rand()
    ctx.strokeStyle = pick < 0.60
      ? `rgba(10, 9, 10, ${0.35 + rand() * 0.35})`
      : pick < 0.88
        ? `rgba(54, 42, 36, ${0.22 + rand() * 0.25})`
        : `rgba(82, 62, 50, ${0.14 + rand() * 0.18})`
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 16, h * 0.33, x + (rand() - 0.5) * 16, h * 0.66, x, h)
    ctx.stroke()
  }

  for (let i = 0; i < 4500; i++) {
    const px = rand() * w
    const py = rand() * h
    const len = 3 + rand() * 16
    bCtx.fillStyle = `rgba(45, 45, 45, ${0.2 + rand() * 0.3})`
    bCtx.fillRect(px, py, 0.8, len)
  }

  const map = new T.CanvasTexture(diffCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8

  const normalMap = heightCanvasToNormalTexture(bumpCanvas, 1.45, true)

  return { map, normalMap }
}

// Brushed Gold Fishman Fluence Modern Cover with crisp etched S-wave (matches Photo 1!)
function createFluenceGoldTextures() {
  const w = 1024, h = 512
  const diffCanvas = document.createElement('canvas')
  diffCanvas.width = w; diffCanvas.height = h
  const ctx = diffCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = w; bumpCanvas.height = h
  const bCtx = bumpCanvas.getContext('2d')

  const rand = mulberry32(9911)

  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0.0, '#dec58a')
  g.addColorStop(0.45, '#ead5a2')
  g.addColorStop(1.0, '#cbb070')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, w, h)

  // Fine horizontal brushed-metal micro-grain
  for (let y = 0; y < h; y += 1.5) {
    const a = 0.03 + rand() * 0.07
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,250,235,${a})` : `rgba(105,80,32,${a})`
    ctx.fillRect(0, y, w, 1)
    const v = 120 + Math.round(rand() * 16)
    bCtx.fillStyle = `rgb(${v},${v},${v})`
    bCtx.fillRect(0, y, w, 1)
  }

  // Subtle recessed border frame
  ctx.strokeStyle = 'rgba(115, 88, 36, 0.45)'
  ctx.lineWidth = 7
  ctx.strokeRect(18, 18, w - 36, h - 36)

  // Iconic Fishman Fluence Modern S-curve graphic (sweeps left-lower -> right-upper, matching Photo 1!)
  function traceFluenceWave(c) {
    c.beginPath()
    c.moveTo(36, h * 0.67)
    c.lineTo(w * 0.32, h * 0.67)
    c.bezierCurveTo(w * 0.46, h * 0.67, w * 0.54, h * 0.33, w * 0.68, h * 0.33)
    c.lineTo(w - 36, h * 0.33)
  }

  traceFluenceWave(ctx)
  ctx.strokeStyle = 'rgba(84, 62, 22, 0.88)'
  ctx.lineWidth = 12
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.save()
  ctx.translate(0, -4)
  traceFluenceWave(ctx)
  ctx.strokeStyle = 'rgba(255, 250, 228, 0.72)'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.restore()

  traceFluenceWave(bCtx)
  bCtx.strokeStyle = '#181818'
  bCtx.lineWidth = 13
  bCtx.lineCap = 'round'
  bCtx.stroke()

  const map = new T.CanvasTexture(diffCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8

  const normalMap = heightCanvasToNormalTexture(bumpCanvas, 2.2, false)

  return { map, normalMap }
}

// Matching LHM1 Headstock Texture (Deep Emerald at Nut -> Pale Cream-Lime at Tip!)
function createLHM1HeadstockTexture() {
  const w = 512, h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const rand = mulberry32(5512)

  // UV.y = 0 at nut (canvas y=h), UV.y = 1 at tip (canvas y=0)
  const grad = ctx.createLinearGradient(0, h, 0, 0)
  grad.addColorStop(0.00, '#012a14')
  grad.addColorStop(0.32, '#025728')
  grad.addColorStop(0.58, '#209238')
  grad.addColorStop(0.80, '#a0d05d')
  grad.addColorStop(1.00, '#dfe3a6')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  for (let y = 0; y < h; y += 3) {
    const v = Math.sin(y * 0.09) * 0.6 + Math.sin(y * 0.21) * 0.4
    ctx.fillStyle = v > 0
      ? `rgba(255, 255, 220, ${v * 0.09})`
      : `rgba(3, 20, 8, ${-v * 0.16})`
    ctx.fillRect(0, y, w, 3)
  }
  for (let i = 0; i < 160; i++) {
    const x = rand() * w
    ctx.strokeStyle = `rgba(6, 26, 12, ${0.04 + rand() * 0.06})`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x + (rand() - 0.5) * 10, h)
    ctx.stroke()
  }

  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

// Matte-black Control Cavity Backplate with Bold Gold "Luke Hoskin" Signature (Photo 2!)
function createLukeHoskinPlateTexture() {
  const w = 1024, h = 1024
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#151619'
  ctx.fillRect(0, 0, w, h)

  const rand = mulberry32(31415)
  for (let i = 0; i < 6000; i++) {
    const v = 16 + Math.round(rand() * 14)
    ctx.fillStyle = `rgba(${v},${v},${v + 2},0.35)`
    ctx.fillRect(rand() * w, rand() * h, 2, 2)
  }

  ctx.save()
  ctx.translate(w * 0.50, h * 0.51)
  ctx.rotate(-0.68)

  const sigGrad = ctx.createLinearGradient(-300, -80, 300, 80)
  sigGrad.addColorStop(0.0, '#cca856')
  sigGrad.addColorStop(0.5, '#f4da92')
  sigGrad.addColorStop(1.0, '#be994a')

  ctx.font = 'italic 700 132px "Snell Roundhand", "Brush Script MT", "Apple Chancery", Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = sigGrad
  ctx.fillText('Luke Hoskin', 0, -4)

  ctx.strokeStyle = sigGrad
  ctx.lineWidth = 8
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-240, 62)
  ctx.quadraticCurveTo(-15, 36, 225, 52)
  ctx.stroke()

  ctx.restore()

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Output Jack Cover Plate with crisp white CE / WEEE / "Made in Indonesia" print (Photo 2!)
function createJackPlateTexture() {
  const w = 512, h = 512
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#151619'
  ctx.fillRect(0, 0, w, h)

  ctx.save()
  ctx.translate(w * 0.5, h * 0.5)
  ctx.rotate(-0.78)
  ctx.fillStyle = 'rgba(235, 238, 242, 0.86)'
  ctx.strokeStyle = 'rgba(235, 238, 242, 0.86)'
  ctx.textAlign = 'center'

  ctx.font = '700 46px Arial, sans-serif'
  ctx.fillText('CE', 0, -24)

  ctx.lineWidth = 4
  ctx.strokeRect(-96, -54, 28, 34)
  ctx.beginPath()
  ctx.moveTo(-104, -60); ctx.lineTo(-60, -14)
  ctx.moveTo(-60, -60); ctx.lineTo(-104, -14)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(78, -56); ctx.lineTo(100, -18); ctx.lineTo(56, -18); ctx.closePath()
  ctx.stroke()

  ctx.font = '600 23px Arial, sans-serif'
  ctx.fillText('Made in Indonesia', 0, 40)
  ctx.restore()

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// ============================================================================
// LHM1 assembly with the shared RG outline and drop top
// ============================================================================

export function buildLHM1() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const topTex = createFlamedMapleTopTextures()
  const backTex = createNyatohBackTextures()
  const mapleTex = createSatinMapleTexture()
  const ebonyTex = createEbonyTextures()
  const fluenceTex = createFluenceGoldTextures()
  const headTex = createLHM1HeadstockTexture()
  const logoTex = ibanezDecal({ ink: '#ffffff', subText: 'Premium' })
  const lukePlateTex = createLukeHoskinPlateTexture()
  const jackPlateTex = createJackPlateTexture()

  // Front 4.6mm Flamed Maple Top — Deep Gloss Transparent Green Gradation + Real Chatoyance Shader!
  const lacquerMicro = getLacquerMicroMaps()
  const pebbled = getPebbledPlasticMaps()
  const mapleTopFaceMat = applyFlamedChatoyanceShader(
    new T.MeshPhysicalMaterial({
      map: topTex.map,
      normalMap: topTex.normalMap,
      normalScale: new T.Vector2(0.32, 0.32),
      roughness: 0.3,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.085,
      clearcoatNormalMap: lacquerMicro.normalMap,
      clearcoatNormalScale: new T.Vector2(0.14, 0.14),
      ior: 1.5
    }),
    0.26
  )

  // Natural Flamed Maple Cap Side Rim (iconic cream natural binding edge around the body!)
  const mapleEdgeMat = new T.MeshPhysicalMaterial({
    color: 0xe6d49e,
    roughness: 0.22,
    metalness: 0.0,
    clearcoat: 0.92,
    clearcoatRoughness: 0.07
  })

  // Satin Natural Open-Pore Nyatoh Back & Sides (true tangent-space pore normal + roughness maps!)
  const nyatohMat = new T.MeshPhysicalMaterial({
    map: backTex.map,
    normalMap: backTex.normalMap,
    normalScale: new T.Vector2(0.75, 0.75),
    roughnessMap: backTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.38
  })

  // 3-piece Natural Satin Maple Wizard Neck
  const satinMapleMat = new T.MeshPhysicalMaterial({
    map: mapleTex,
    roughness: 0.44,
    metalness: 0.0,
    clearcoat: 0.14,
    clearcoatRoughness: 0.45
  })

  // Streaky Dark Ebony Fretboard (true tangent-space normal map!)
  const ebonyMat = new T.MeshPhysicalMaterial({
    map: ebonyTex.map,
    normalMap: ebonyTex.normalMap,
    normalScale: new T.Vector2(0.45, 0.45),
    roughness: 0.52,
    metalness: 0.02,
    clearcoat: 0.12,
    clearcoatRoughness: 0.42
  })

  // Polished 24K Hardware Gold & Knurled Gold
  const polishedGoldMat = createMetalMaterial('gold')
  const satinGoldMat = createMetalMaterial('satinGold')
  const knurledGoldMat = polishedGoldMat.clone()
  knurledGoldMat.normalMap = getKnurledMetalNormalMap()
  knurledGoldMat.normalScale = new T.Vector2(0.85, 0.85)
  knurledGoldMat.roughness = 0.22

  // Brushed Gold Fishman Fluence Modern Cover (true tangent-space brushed & S-wave normal map!)
  const fluenceCoverMat = new T.MeshPhysicalMaterial({
    map: fluenceTex.map,
    normalMap: fluenceTex.normalMap,
    normalScale: new T.Vector2(0.85, 0.85),
    color: 0xffefc6,
    metalness: 0.90,
    roughness: 0.24,
    clearcoat: 0.18,
    clearcoatRoughness: 0.22
  })

  const fluenceSideMat = satinGoldMat

  const matteBlackPlasticMat = new T.MeshPhysicalMaterial({
    color: 0x131418,
    roughness: 0.62,
    roughnessMap: pebbled.roughnessMap,
    normalMap: pebbled.normalMap,
    normalScale: new T.Vector2(0.08, 0.08),
    metalness: 0.02,
    clearcoat: 0.05,
    clearcoatRoughness: 0.55
  })

  const darkCavityMat = new T.MeshStandardMaterial({
    color: 0x07080a,
    roughness: 0.80,
    metalness: 0.04
  })

  const blackMetalMat = createMetalMaterial('black')
  const fretWireMat = createMetalMaterial('chrome')

  const woundStringMat = new T.MeshStandardMaterial({
    color: 0xc9ced6,
    roughness: 0.30,
    metalness: 0.92
  })

  const plainStringMat = new T.MeshStandardMaterial({
    color: 0xedf1f6,
    roughness: 0.14,
    metalness: 0.98
  })

  // --------------------------------------------------------------------------
  // A. WATERTIGHT SUBDIVIDED TWO-LAYER BODY (4.6MM MAPLE CAP + 39.4MM NYATOH)
  // --------------------------------------------------------------------------
  const bodyGeo = rgBody(BODY_THICK, true, TOP_THICK)
  const body = new T.Mesh(bodyGeo, [mapleTopFaceMat, mapleEdgeMat, nyatohMat])
  body.castShadow = true
  body.receiveShadow = true
  group.add(body)

  // --------------------------------------------------------------------------
  // B. 3-PIECE SATIN MAPLE WIZARD NECK + SCULPTED AANJ HEEL
  // --------------------------------------------------------------------------
  function buildNeckBack() {
    const segY = 32
    const segU = 18
    const positions = []
    const uvs = []
    const indices = []

    const neckStartY = FB_END_Y + 0.008
    const neckEndY = NUT_Y + 0.006

    for (let j = 0; j <= segY; j++) {
      const ty = j / segY
      const y = T.MathUtils.lerp(neckStartY, neckEndY, ty)
      const halfW = neckWidthAtY(y) * 0.5
      const heelBlend = Math.pow(1 - T.MathUtils.clamp(ty * 4.4, 0, 1), 2)
      const neckDepth = T.MathUtils.lerp(0.0155, 0.0128, ty) + heelBlend * 0.012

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
        const a = j * stride + i
        const b = a + 1
        const c = a + stride
        const d = c + 1
        indices.push(a, c, b, b, c, d)
      }
    }

    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, satinMapleMat)
    mesh.castShadow = true
    mesh.receiveShadow = true
    return mesh
  }
  group.add(buildNeckBack())

  // --------------------------------------------------------------------------
  // C. CURVED 400MM-RADIUS STREAKY EBONY FRETBOARD + 24 FRETS + GOLD OFFSET DOTS
  // --------------------------------------------------------------------------
  const fbGroup = new T.Group()
  group.add(fbGroup)

  const fbSegX = 16
  const fbSegY = 24
  const fbPos = []
  const fbUV = []
  const fbIdx = []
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
      const a = j * fbStride + i
      const b = a + 1
      const c = a + fbStride
      const d = c + 1
      fbIdx.push(a, b, c, b, d, c)
    }
  }
  const fbGeo = new T.BufferGeometry()
  fbGeo.setAttribute('position', new T.Float32BufferAttribute(fbPos, 3))
  fbGeo.setAttribute('uv', new T.Float32BufferAttribute(fbUV, 2))
  fbGeo.setIndex(fbIdx)
  fbGeo.computeVertexNormals()
  const fbMesh = new T.Mesh(fbGeo, ebonyMat)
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
    fbGroup.add(new T.Mesh(sGeo, ebonyMat))
  }
  const fbCap = new T.Mesh(new T.BoxGeometry(FB_END_W, 0.002, FB_BASE_Z + 0.0014), ebonyMat)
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
    fbGroup.add(new T.Mesh(fGeo, fretWireMat))
  }

  // Exact Gold Step-Offset Dot Inlays (matching Photo 1!)
  const inlayGeo = new T.CylinderGeometry(0.0020, 0.0020, 0.0005, 18)
  inlayGeo.rotateX(Math.PI / 2)

  for (const f of [3, 5, 7, 9, 12, 15, 17, 19, 21, 24]) {
    const yMid = (fretY(f - 1) + fretY(f)) * 0.5
    const halfW = neckWidthAtY(yMid) * 0.5
    if (f < 12) {
      const x = -halfW + 0.0072
      const dot = new T.Mesh(inlayGeo, polishedGoldMat)
      dot.position.set(x, yMid, fbSurfaceZ(x) + 0.0001)
      fbGroup.add(dot)
    } else if (f === 12) {
      for (const xOff of [0.0068, 0.0145]) {
        const x = -halfW + xOff
        const dot = new T.Mesh(inlayGeo, polishedGoldMat)
        dot.position.set(x, yMid, fbSurfaceZ(x) + 0.0001)
        fbGroup.add(dot)
      }
    } else if (f < 24) {
      const x = halfW - 0.0072
      const dot = new T.Mesh(inlayGeo, polishedGoldMat)
      dot.position.set(x, yMid, fbSurfaceZ(x) + 0.0001)
      fbGroup.add(dot)
    } else {
      for (const xOff of [0.0068, 0.0145]) {
        const x = halfW - xOff
        const dot = new T.Mesh(inlayGeo, polishedGoldMat)
        dot.position.set(x, yMid, fbSurfaceZ(x) + 0.0001)
        fbGroup.add(dot)
      }
    }
  }

  // Luminescent glow-in-the-dark side dots on bass fretboard edge
  const sideDotGeo = new T.CylinderGeometry(0.0010, 0.0010, 0.0006, 12)
  sideDotGeo.rotateZ(Math.PI / 2)
  const luminlayMat = new T.MeshStandardMaterial({
    color: 0xe6ffe8,
    emissive: 0x5eff88,
    emissiveIntensity: 0.45,
    roughness: 0.3
  })
  for (const f of [3, 5, 7, 9, 12, 15, 17, 19, 21, 24]) {
    const yMid = (fretY(f - 1) + fretY(f)) * 0.5
    const xEdge = -neckWidthAtY(yMid) * 0.5 - 0.0002
    const offsets = (f === 12 || f === 24) ? [-0.0028, 0.0028] : [0]
    for (const dy of offsets) {
      const sd = new T.Mesh(sideDotGeo, luminlayMat)
      sd.position.set(xEdge, yMid + dy, FB_BASE_Z * 0.58)
      fbGroup.add(sd)
    }
  }

  // Black Plastic Nut
  const nutMesh = new T.Mesh(new T.BoxGeometry(NUT_W + 0.0004, 0.0044, 0.0054), matteBlackPlasticMat)
  nutMesh.position.set(0, NUT_Y + 0.0022, FB_BASE_Z + 0.0022)
  fbGroup.add(nutMesh)

  // --------------------------------------------------------------------------
  // D. 13°-ANGLED MATCHING IBANEZ HEADSTOCK (GREEN FRONT + NATURAL MAPLE BACK!)
  // --------------------------------------------------------------------------
  const HEAD_ANGLE = T.MathUtils.degToRad(13)
  const headGroup = new T.Group()
  headGroup.position.set(0, NUT_Y + 0.004, FB_BASE_Z + 0.0005)
  headGroup.rotation.x = -HEAD_ANGLE
  group.add(headGroup)

  const headShape = ibanezHead(6)
  const HEAD_THICK = 0.015

  // 2-layer headstock: 2.2mm matching green flamed maple face cap + 12.8mm natural satin maple back!
  // Zero mirroring mismatch, 100% authentic natural maple back and sides!
  const headCapGeo = new T.ExtrudeGeometry(headShape, {
    depth: 0.0020,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.0005,
    bevelThickness: 0.0005
  })
  headCapGeo.translate(0, 0, -0.0025)
  headCapGeo.computeBoundingBox()
  {
    const { min, max } = headCapGeo.boundingBox
    const pos = headCapGeo.attributes.position
    const uv = headCapGeo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), (pos.getY(i) - min.y) / (max.y - min.y))
    }
  }
  const headFaceMat = new T.MeshPhysicalMaterial({
    map: headTex,
    roughness: 0.24,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    ior: 1.5
  })
  const headCapMesh = new T.Mesh(headCapGeo, [headFaceMat, mapleEdgeMat])
  headCapMesh.castShadow = true
  headGroup.add(headCapMesh)

  const headBackGeo = new T.ExtrudeGeometry(headShape, {
    depth: HEAD_THICK - 0.0026,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.0006,
    bevelThickness: 0.0006
  })
  headBackGeo.translate(0, 0, -HEAD_THICK + 0.0004)
  headBackGeo.computeBoundingBox()
  {
    const { min, max } = headBackGeo.boundingBox
    const pos = headBackGeo.attributes.position
    const uv = headBackGeo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), (pos.getY(i) - min.y) / (max.y - min.y))
    }
  }
  const headBackMesh = new T.Mesh(headBackGeo, satinMapleMat)
  headBackMesh.castShadow = true
  headGroup.add(headBackMesh)

  // Crisp White "Ibanez" + "Premium" Logo Decal
  const logoMat = new T.MeshPhysicalMaterial({
    map: logoTex,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.18,
    clearcoat: 1.0,
    depthWrite: false
  })
  const logoPlane = new T.Mesh(new T.PlaneGeometry(0.080, 0.200), logoMat)
  logoPlane.position.set(0, 0.100, 0.00018)
  headGroup.add(logoPlane)

  // Matte-Black Teardrop Truss Rod Cover
  const trcShape = new T.Shape()
  trcShape.moveTo(-0.0132, 0.002)
  trcShape.quadraticCurveTo(-0.0155, 0.006, -0.0132, 0.014)
  trcShape.lineTo(-0.0065, 0.048)
  trcShape.quadraticCurveTo(0.0, 0.054, 0.0065, 0.048)
  trcShape.lineTo(0.0132, 0.014)
  trcShape.quadraticCurveTo(0.0155, 0.006, 0.0132, 0.002)
  trcShape.closePath()
  const trcMesh = new T.Mesh(
    new T.ExtrudeGeometry(trcShape, { depth: 0.0016, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005, bevelSegments: 2 }),
    matteBlackPlasticMat
  )
  trcMesh.position.set(0, 0.0005, 0.0002)
  headGroup.add(trcMesh)

  const tinyScrewGeo = new T.CylinderGeometry(0.0013, 0.0013, 0.0009, 10)
  tinyScrewGeo.rotateX(Math.PI / 2)
  for (const [sx, sy] of [[-0.011, 0.009], [0.011, 0.009], [0, 0.046]]) {
    const sc = new T.Mesh(tinyScrewGeo, blackMetalMat)
    sc.position.set(sx, sy, 0.0021)
    headGroup.add(sc)
  }

  // 6-in-Line Gold Gotoh SG381 MG-T Locking Tuners
  const tunerPostPositions = inlineTuners(headGroup, {
    start: [-21, 42], step: [6, 20.8], metal: polishedGoldMat, locking: true,
    wound: woundStringMat, plain: plainStringMat, thickness: HEAD_THICK
  })

  // --------------------------------------------------------------------------
  // E. DIRECT-MOUNTED BRUSHED GOLD FISHMAN FLUENCE MODERN PICKUPS (WITH S-WAVE!)
  // --------------------------------------------------------------------------
  function buildFishmanFluencePickup(yPos) {
    const pu = new T.Group()
    pu.position.set(0, yPos, 0)

    const cavW = 0.0725, cavH = 0.0415
    const cavBase = new T.Mesh(
      new T.ExtrudeGeometry(roundedRectShape(cavW, cavH, 0.0045), { depth: 0.0012, bevelEnabled: false }),
      darkCavityMat
    )
    cavBase.position.z = -0.0004
    pu.add(cavBase)

    for (const sx of [-1, 1]) {
      const earCav = new T.Mesh(new RoundedBoxGeometry(0.012, 0.0155, 0.0014, 2, 0.003), darkCavityMat)
      earCav.position.set(sx * (cavW * 0.5 + 0.002), 0, -0.0003)
      pu.add(earCav)

      const screw = new T.Mesh(tinyScrewGeo, blackMetalMat)
      screw.scale.set(1.15, 1.15, 1.15)
      screw.position.set(sx * (cavW * 0.5 + 0.003), 0, 0.0012)
      pu.add(screw)
    }

    const coverW = 0.0685
    const coverH = 0.0372
    const coverD = 0.0112
    const coverMesh = new T.Mesh(new RoundedBoxGeometry(coverW, coverH, coverD, 3, 0.0024), fluenceSideMat)
    coverMesh.position.z = coverD * 0.5
    coverMesh.castShadow = true
    coverMesh.receiveShadow = true
    pu.add(coverMesh)

    const faceShape = roundedRectShape(coverW - 0.0028, coverH - 0.0028, 0.0022)
    const faceGeo = new T.ShapeGeometry(faceShape)
    faceGeo.computeBoundingBox()
    const { min, max } = faceGeo.boundingBox
    const uv = faceGeo.attributes.uv
    const pos = faceGeo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), (pos.getY(i) - min.y) / (max.y - min.y))
    }
    const faceMesh = new T.Mesh(faceGeo, fluenceCoverMat)
    faceMesh.position.z = coverD + 0.00018
    pu.add(faceMesh)

    return pu
  }

  group.add(buildFishmanFluencePickup(-0.025))
  group.add(buildFishmanFluencePickup(-0.109))

  // --------------------------------------------------------------------------
  // F. GOLD GIBRALTAR STANDARD II FIXED BRIDGE
  // --------------------------------------------------------------------------
  const bridgeGroup = new T.Group()
  bridgeGroup.position.set(0, BRIDGE_Y, 0)
  group.add(bridgeGroup)

  const saddleSpacing = 0.0108
  const bridgeW = 0.079
  const bridgeH = 0.042

  const bridgeAO = createContactShadow(bridgeW + 0.018, bridgeH + 0.018, 0.48)
  bridgeAO.position.set(0, -0.005, 0.0003)
  bridgeGroup.add(bridgeAO)

  const bpGeo = new T.ExtrudeGeometry(roundedRectShape(bridgeW, bridgeH, 0.0045), {
    depth: 0.0046,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.0008,
    bevelThickness: 0.0008
  })
  const bpMesh = new T.Mesh(bpGeo, polishedGoldMat)
  bpMesh.position.set(0, -0.005, 0)
  bpMesh.castShadow = true
  bpMesh.receiveShadow = true
  bridgeGroup.add(bpMesh)

  for (const sx of [-1, 1]) {
    const sideWall = new T.Mesh(new RoundedBoxGeometry(0.0055, bridgeH - 0.004, 0.0095, 2, 0.0012), polishedGoldMat)
    sideWall.position.set(sx * (bridgeW * 0.5 - 0.0032), -0.005, 0.0055)
    bridgeGroup.add(sideWall)
  }
  const rearWall = new T.Mesh(new RoundedBoxGeometry(bridgeW - 0.004, 0.006, 0.010, 2, 0.0014), polishedGoldMat)
  rearWall.position.set(0, -bridgeH * 0.5 - 0.002, 0.0058)
  bridgeGroup.add(rearWall)

  for (const sx of [-0.032, 0.032]) {
    for (const sy of [-0.020, 0.010]) {
      const bs = new T.Mesh(tinyScrewGeo, satinGoldMat)
      bs.scale.set(1.4, 1.4, 1.4)
      bs.position.set(sx, sy, 0.0058)
      bridgeGroup.add(bs)
    }
  }

  const saddleX = []
  for (let i = 0; i < 6; i++) {
    const sx = (i - 2.5) * saddleSpacing
    saddleX.push(sx)
    const staggerY = [0.000, -0.0015, -0.003, 0.001, -0.001, -0.0025][i]

    const saddle = new T.Mesh(new RoundedBoxGeometry(0.0096, 0.0185, 0.0082, 2, 0.0012), satinGoldMat)
    saddle.position.set(sx, staggerY + 0.001, 0.0085)
    saddle.castShadow = true
    bridgeGroup.add(saddle)

    const slot = new T.Mesh(new T.BoxGeometry(0.0014, 0.017, 0.0014), darkCavityMat)
    slot.position.set(sx, staggerY + 0.001, 0.0124)
    bridgeGroup.add(slot)

    for (const gx of [-0.0028, 0.0028]) {
      const grub = new T.Mesh(tinyScrewGeo, blackMetalMat)
      grub.scale.set(0.82, 0.82, 1.2)
      grub.position.set(sx + gx, staggerY + 0.0055, 0.0128)
      bridgeGroup.add(grub)
    }

    const intScrew = new T.Mesh(new T.CylinderGeometry(0.0014, 0.0014, 0.014, 10), satinGoldMat)
    intScrew.position.set(sx, -0.013, 0.008)
    bridgeGroup.add(intScrew)
  }

  // --------------------------------------------------------------------------
  // G. FRONT CONTROLS: 1 GOLD KNURLED VOLUME KNOB + ANGLED 3-WAY BLADE SWITCH
  // --------------------------------------------------------------------------
  const knobG = new T.Group()
  knobG.position.set(0.068, -0.122, 0)
  group.add(knobG)

  const knobAO = createContactShadow(0.032, 0.032, 0.52)
  knobAO.position.z = 0.0003
  knobG.add(knobAO)

  const knobWasher = new T.Mesh(new T.CylinderGeometry(0.0102, 0.0105, 0.0014, 24), polishedGoldMat)
  knobWasher.rotation.x = Math.PI / 2
  knobWasher.position.z = 0.0007
  knobG.add(knobWasher)

  const knobCyl = new T.Mesh(new T.CylinderGeometry(0.0094, 0.0096, 0.0152, 36), knurledGoldMat)
  knobCyl.rotation.x = Math.PI / 2
  knobCyl.position.z = 0.0090
  knobCyl.castShadow = true
  knobG.add(knobCyl)

  const knobDome = new T.Mesh(new T.SphereGeometry(0.0094, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), polishedGoldMat)
  knobDome.rotation.x = Math.PI / 2
  knobDome.scale.set(1, 0.32, 1)
  knobDome.position.z = 0.0166
  knobG.add(knobDome)

  const bladeG = new T.Group()
  bladeG.position.set(0.104, -0.102, 0)
  bladeG.rotation.z = 0.68
  group.add(bladeG)

  const switchSlot = new T.Mesh(new T.BoxGeometry(0.0024, 0.032, 0.0014), darkCavityMat)
  switchSlot.position.z = 0.0005
  bladeG.add(switchSlot)

  for (const sy of [-0.020, 0.020]) {
    const sw = new T.Mesh(tinyScrewGeo, blackMetalMat)
    sw.position.set(0, sy, 0.0010)
    bladeG.add(sw)
  }

  const bladeLever = new T.Mesh(new T.BoxGeometry(0.0016, 0.0055, 0.014), satinGoldMat)
  bladeLever.position.set(0, -0.004, 0.0075)
  bladeLever.rotation.x = -0.22
  bladeG.add(bladeLever)

  const bladeTip = new T.Mesh(new RoundedBoxGeometry(0.0056, 0.0125, 0.0105, 2, 0.002), matteBlackPlasticMat)
  bladeTip.position.set(0, -0.006, 0.0165)
  bladeTip.rotation.x = -0.22
  bladeTip.castShadow = true
  bladeG.add(bladeTip)

  // --------------------------------------------------------------------------
  // H. BACK HARDWARE (EXACTLY MATCHING PHOTO 2!)
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK - 0.0002

  // 1. All Access Neck Joint (AANJ): 4 recessed black ferrules + bolts following heel contour cleanly
  const aanjBolts = [
    [-0.016, 0.044],
    [ 0.016, 0.032],
    [-0.016, 0.002],
    [ 0.016, 0.002]
  ]
  for (const [bx, by] of aanjBolts) {
    const bz = backZ + aanjHeelLift(bx, by)
    const ferrule = new T.Mesh(new T.CylinderGeometry(0.0072, 0.0072, 0.0020, 22), blackMetalMat)
    ferrule.rotation.x = Math.PI / 2
    ferrule.position.set(bx, by, bz - 0.0004)
    group.add(ferrule)

    const boltHead = new T.Mesh(new T.CylinderGeometry(0.0048, 0.0048, 0.0022, 18), darkCavityMat)
    boltHead.rotation.x = Math.PI / 2
    boltHead.position.set(bx, by, bz - 0.0008)
    group.add(boltHead)
  }

  // 2. 6 Recessed Gold String-Through Ferrules (with colored D'Addario string ball-ends!)
  const ballColors = [0xd4a93a, 0xc92c2c, 0x26282c, 0x248b3b, 0x6f39a8, 0xcfd4dc]
  for (let i = 0; i < 6; i++) {
    const fx = saddleX[i]
    const fy = BRIDGE_Y - 0.012
    const ferrule = new T.Mesh(new T.TorusGeometry(0.0034, 0.0011, 10, 18), polishedGoldMat)
    ferrule.position.set(fx, fy, backZ - 0.0002)
    group.add(ferrule)

    const hole = new T.Mesh(new T.CylinderGeometry(0.0026, 0.0026, 0.0018, 14), darkCavityMat)
    hole.rotation.x = Math.PI / 2
    hole.position.set(fx, fy, backZ + 0.0005)
    group.add(hole)

    const ball = new T.Mesh(
      new T.TorusGeometry(0.0016, 0.00065, 8, 12),
      new T.MeshStandardMaterial({ color: ballColors[i], metalness: 0.72, roughness: 0.3 })
    )
    ball.position.set(fx, fy, backZ + 0.0002)
    group.add(ball)
  }

  // 3. Recessed Matte-Black 9V Battery Box (Photo 2!)
  const battG = new T.Group()
  battG.position.set(0.004, -0.232, backZ - 0.0008)
  group.add(battG)

  const battFrame = new T.Mesh(new RoundedBoxGeometry(0.074, 0.036, 0.0032, 2, 0.0025), matteBlackPlasticMat)
  battG.add(battFrame)

  const battDoor = new T.Mesh(new RoundedBoxGeometry(0.062, 0.028, 0.0038, 2, 0.0018), new T.MeshStandardMaterial({ color: 0x1a1b1f, roughness: 0.42 }))
  battDoor.position.set(0.002, 0, -0.0005)
  battG.add(battDoor)

  const battLatch = new T.Mesh(new RoundedBoxGeometry(0.007, 0.024, 0.0044, 2, 0.001), matteBlackPlasticMat)
  battLatch.position.set(-0.027, 0, -0.0008)
  battG.add(battLatch)

  // 4. Swept Control Cavity Cover Plate with Bold Gold "Luke Hoskin" Signature (Photo 2!)
  const ctrlShape = new T.Shape()
  ctrlShape.moveTo(0.042, -0.082)
  ctrlShape.quadraticCurveTo(0.056, -0.066, 0.080, -0.078)
  ctrlShape.lineTo(0.130, -0.162)
  ctrlShape.quadraticCurveTo(0.144, -0.194, 0.122, -0.210)
  ctrlShape.lineTo(0.074, -0.186)
  ctrlShape.quadraticCurveTo(0.036, -0.160, 0.030, -0.116)
  ctrlShape.quadraticCurveTo(0.029, -0.096, 0.042, -0.082)
  ctrlShape.closePath()

  const ctrlGeo = new T.ExtrudeGeometry(ctrlShape, {
    depth: 0.0024,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.0006,
    bevelThickness: 0.0006
  })
  ctrlGeo.computeBoundingBox()
  {
    const { min, max } = ctrlGeo.boundingBox
    const pos = ctrlGeo.attributes.position
    const uv = ctrlGeo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      const u = 1 - (pos.getX(i) - min.x) / (max.x - min.x)
      const v = (pos.getY(i) - min.y) / (max.y - min.y)
      uv.setXY(i, u, v)
    }
    uv.needsUpdate = true
  }
  const lukePlateMat = new T.MeshPhysicalMaterial({
    map: lukePlateTex,
    normalMap: pebbled.normalMap,
    normalScale: new T.Vector2(0.22, 0.22),
    roughnessMap: pebbled.roughnessMap,
    roughness: 0.48,
    metalness: 0.16,
    clearcoat: 0.14,
    clearcoatRoughness: 0.36
  })
  const ctrlPlate = new T.Mesh(ctrlGeo, [lukePlateMat, matteBlackPlasticMat])
  ctrlPlate.position.z = backZ - 0.0022
  group.add(ctrlPlate)

  for (const [cx, cy] of [[0.052, -0.086], [0.123, -0.188], [0.062, -0.168], [0.084, -0.106]]) {
    const s = new T.Mesh(tinyScrewGeo, blackMetalMat)
    s.position.set(cx, cy, backZ - 0.0028)
    group.add(s)
  }

  // 5. Rounded-Square Output Jack Cover Plate (CE / Made in Indonesia — Photo 2!)
  const jackBackGeo = new T.ExtrudeGeometry(roundedRectShape(0.042, 0.042, 0.010), {
    depth: 0.0022,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.0006,
    bevelThickness: 0.0006
  })
  jackBackGeo.computeBoundingBox()
  {
    const { min, max } = jackBackGeo.boundingBox
    const pos = jackBackGeo.attributes.position
    const uv = jackBackGeo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      const u = 1 - (pos.getX(i) - min.x) / (max.x - min.x)
      const v = (pos.getY(i) - min.y) / (max.y - min.y)
      uv.setXY(i, u, v)
    }
  }
  const jackPlateMat = new T.MeshPhysicalMaterial({
    map: jackPlateTex,
    normalMap: pebbled.normalMap,
    normalScale: new T.Vector2(0.22, 0.22),
    roughnessMap: pebbled.roughnessMap,
    roughness: 0.50,
    metalness: 0.04,
    clearcoat: 0.12,
    clearcoatRoughness: 0.38
  })
  const jackCover = new T.Mesh(jackBackGeo, [jackPlateMat, matteBlackPlasticMat])
  jackCover.position.set(0.094, -0.236, backZ - 0.0022)
  jackCover.rotation.z = 0.78
  group.add(jackCover)

  for (const [jx, jy] of [[0.094, -0.217], [0.094, -0.255]]) {
    const s = new T.Mesh(tinyScrewGeo, blackMetalMat)
    s.position.set(jx, jy, backZ - 0.0028)
    group.add(s)
  }

  // 6. Angled Recessed Side Output Jack (Gold Barrel on lower-treble rim)
  const rimJackG = new T.Group()
  rimJackG.position.set(0.1408, -0.242, -BODY_THICK * 0.52)
  rimJackG.rotation.set(0, Math.PI / 2, -0.56, 'ZYX')
  group.add(rimJackG)

  const jackRecess = new T.Mesh(new T.CylinderGeometry(0.0072, 0.0072, 0.005, 18), polishedGoldMat)
  jackRecess.rotation.x = Math.PI / 2
  rimJackG.add(jackRecess)

  const jackHole = new T.Mesh(new T.CylinderGeometry(0.0036, 0.0036, 0.006, 14), darkCavityMat)
  jackHole.rotation.x = Math.PI / 2
  jackHole.position.z = 0.0005
  rimJackG.add(jackHole)

  // 7. Gold Strap Buttons
  function addStrapPin(pos, rotZ) {
    const sp = new T.Group()
    sp.position.set(...pos)
    sp.rotation.z = rotZ
    const felt = new T.Mesh(new T.CylinderGeometry(0.0068, 0.0068, 0.0014, 16), matteBlackPlasticMat)
    felt.position.y = 0.0007
    sp.add(felt)
    const stem = new T.Mesh(new T.CylinderGeometry(0.0038, 0.0030, 0.0075, 16), polishedGoldMat)
    stem.position.y = 0.0046
    sp.add(stem)
    const cap = new T.Mesh(new T.CylinderGeometry(0.0066, 0.0058, 0.0030, 18), polishedGoldMat)
    cap.position.y = 0.0090
    sp.add(cap)
    group.add(sp)
  }
  addStrapPin([-0.105, 0.163, -BODY_THICK * 0.5], 0.18)
  addStrapPin([0.000, -0.284, -BODY_THICK * 0.5], Math.PI)

  // --------------------------------------------------------------------------
  // I. 6 GRADUATED METALLIC STRINGS (D'ADDARIO EXL140 .010–.052)
  // --------------------------------------------------------------------------
  const stringRadii = [0.00066, 0.00053, 0.00042, 0.00031, 0.00024, 0.00018]
  const nutSpacing = 0.0070

  for (let i = 0; i < 6; i++) {
    const xNut = (i - 2.5) * nutSpacing
    const xBridge = saddleX[i]
    const zNut = fbSurfaceZ(xNut) + 0.0022
    const zBridge = 0.0132
    const mat = i < 3 ? woundStringMat : plainStringMat
    const r = stringRadii[i]

    const pTail = new T.Vector3(xBridge, BRIDGE_Y - 0.012, 0.0055)
    const pSaddle = new T.Vector3(xBridge, BRIDGE_Y, zBridge)
    const pNut = new T.Vector3(xNut, NUT_Y + 0.0022, zNut)
    const pPost = tunerPostPositions[i]

    for (const [a, b] of [[pTail, pSaddle], [pSaddle, pNut], [pNut, pPost]]) {
      const dir = new T.Vector3().subVectors(b, a)
      const len = dir.length()
      const sGeo = new T.CylinderGeometry(r, r, len, 8, 1)
      const sMesh = new T.Mesh(sGeo, mat)
      sMesh.position.copy(a).addScaledVector(dir, 0.5)
      sMesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
      group.add(sMesh)
    }
  }

  return group
}
