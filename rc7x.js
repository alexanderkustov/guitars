import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  heightCanvasToNormalTexture,
  getKnurledMetalNormalMap,
  getPebbledPlasticMaps,
  getWoodPBR,
  createMetalMaterial,
  createPlasticMaterial,
  createContactShadow,
  mulberry32
} from './materials.js'

// ============================================================================
// ULTRA-DETAILED DEAN CUSTOM RUN RUSTY COOLEY RC7X LAZER (XENOCIDE) 7-STRING
// Matched closely to reference photo:
// - Sharp blade superstrat body with needle-like treble horn & black sides/back
// - 1024x1024 procedural H.R. Giger / Xenocide biomechanical laser-etched top
//   with Sobel tangent-space 3D engraved normal map & paired roughness map
// - Custom Blonde Maple 7-string fretboard with Rusty Cooley's iconic black
//   celestial/eclipse inlays (giant 12th-fret spiked sun + crescent/vortex arcs)
// - Slanted direct-mount EMG 707 neck pickup + straight EMG 707 bridge pickup
//   (with EMG corner logos & screw ears)
// - Recessed 7-string Original Floyd Rose (with brass fine-tuner lip accent),
//   1 black dome volume knob, 1 angled 3-way blade switch
// - 7-in-line matching laser-etched Dean headstock, Grover tuners, 9V box back
// ============================================================================

const SCALE = 0.648
const BRIDGE_Y = -0.158
const NUT_Y = BRIDGE_Y + SCALE // +0.490
const BODY_THICK = 0.043
const NUT_W = 0.048
const FB_END_W = 0.068
const FB_RADIUS = 0.400
const FB_BASE_Z = 0.0052
const FB_CROWN = 0.0019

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
// 1. 1024x1024 XENOCIDE BIOMECHANICAL LASER-ETCHING PBR TEXTURES
//    (Raised brushed pewter-silver metal vs recessed matte dark laser burns!)
// ============================================================================

function createXenocideLaserTextures() {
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

  const rand = mulberry32(707150)

  // Base dark satin anodized graphite/charcoal metallic surface (matches official RC7X Xenocide photo!)
  const bgGrad = ctx.createLinearGradient(0, 0, w, h)
  bgGrad.addColorStop(0.0, '#494e58')
  bgGrad.addColorStop(0.38, '#5a606b')
  bgGrad.addColorStop(0.68, '#444953')
  bgGrad.addColorStop(1.0, '#343841')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, w, h)

  // Uncut metal = high height (#e0e0e0), low satin-metal roughness (#444444)
  hCtx.fillStyle = '#dcdcdc'
  hCtx.fillRect(0, 0, w, h)
  rCtx.fillStyle = '#484848'
  rCtx.fillRect(0, 0, w, h)

  // Subtle brushed aluminum grain across the whole top
  for (let y = 0; y < h; y += 2) {
    const delta = Math.round((rand() - 0.5) * 14)
    ctx.fillStyle = delta > 0 ? `rgba(255,255,255,${delta * 0.005})` : `rgba(0,0,0,${-delta * 0.006})`
    ctx.fillRect(0, y, w, 1.5)
  }

  // Helper to etch onto ALL 3 maps simultaneously (dark laser burn + recessed height + matte roughness!)
  function etchStroke(drawFn, lineW = 3, darkness = 0.82) {
    ctx.save()
    ctx.strokeStyle = `rgba(24, 27, 32, ${darkness})`
    ctx.lineWidth = lineW
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    drawFn(ctx)
    ctx.stroke()
    ctx.restore()

    hCtx.save()
    const hv = Math.round(220 - darkness * 175)
    hCtx.strokeStyle = `rgb(${hv},${hv},${hv})`
    hCtx.lineWidth = lineW + 0.8
    hCtx.lineCap = 'round'
    hCtx.lineJoin = 'round'
    drawFn(hCtx)
    hCtx.stroke()
    hCtx.restore()

    rCtx.save()
    const rv = Math.round(72 + darkness * 145)
    rCtx.strokeStyle = `rgb(${rv},${rv},${rv})`
    rCtx.lineWidth = lineW + 0.8
    rCtx.stroke()
    rCtx.restore()
  }

  function etchFill(drawFn, darkness = 0.55) {
    ctx.save()
    ctx.fillStyle = `rgba(28, 31, 37, ${darkness})`
    drawFn(ctx)
    ctx.fill()
    ctx.restore()

    hCtx.save()
    const hv = Math.round(220 - darkness * 150)
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`
    drawFn(hCtx)
    hCtx.fill()
    hCtx.restore()

    rCtx.save()
    const rv = Math.round(72 + darkness * 135)
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`
    drawFn(rCtx)
    rCtx.fill()
    rCtx.restore()
  }

  // 1. Background diagonal biomechanical piping & structural conduits radiating across body
  const conduits = [
    [[140, 120], [340, 420], [520, 720], [720, 990]],
    [[880, 180], [680, 460], [490, 740], [260, 980]],
    [[220, 260], [390, 520], [310, 820], [180, 960]],
    [[820, 300], [640, 560], [740, 820], [880, 970]],
    [[120, 540], [360, 620], [620, 760], [900, 920]],
    [[900, 540], [650, 640], [380, 770], [120, 930]]
  ]
  for (const pts of conduits) {
    // Wide shaded conduit channel + parallel double walls + transverse ribbed rings!
    for (const off of [-14, -6, 6, 14]) {
      etchStroke(c => {
        c.beginPath()
        c.moveTo(pts[0][0] + off, pts[0][1])
        c.bezierCurveTo(pts[1][0] + off, pts[1][1], pts[2][0] + off, pts[2][1], pts[3][0] + off, pts[3][1])
      }, Math.abs(off) === 14 ? 2.6 : 1.4, 0.62)
    }
    // Segmented corrugated tubing ticks along each conduit
    for (let s = 0; s <= 32; s++) {
      const t = s / 32
      const u = 1 - t
      const px = u*u*u*pts[0][0] + 3*u*u*t*pts[1][0] + 3*u*t*t*pts[2][0] + t*t*t*pts[3][0]
      const py = u*u*u*pts[0][1] + 3*u*u*t*pts[1][1] + 3*u*t*t*pts[2][1] + t*t*t*pts[3][1]
      const t2 = Math.min(1, t + 0.01)
      const u2 = 1 - t2
      const px2 = u2*u2*u2*pts[0][0] + 3*u2*u2*t2*pts[1][0] + 3*u2*t2*t2*pts[2][0] + t2*t2*t2*pts[3][0]
      const py2 = u2*u2*u2*pts[0][1] + 3*u2*u2*t2*pts[1][1] + 3*u2*t2*t2*pts[2][1] + t2*t2*t2*pts[3][1]
      const ang = Math.atan2(py2 - py, px2 - px) + Math.PI / 2
      const nx = Math.cos(ang) * 14, ny = Math.sin(ang) * 14
      etchStroke(c => {
        c.beginPath()
        c.moveTo(px - nx, py - ny)
        c.lineTo(px + nx, py + ny)
      }, 2.2, 0.55)
    }
  }

  // 2. ICONIC ARTICULATED BIOMECHANICAL SPINES & RIBCAGES ON BOTH FLANKS (exact signature motif in photo!)
  function drawSpineColumn(controlPts, sideSign, segCount) {
    // Dark recessed groove backing the spine
    etchStroke(c => {
      c.beginPath()
      c.moveTo(controlPts[0][0], controlPts[0][1])
      c.bezierCurveTo(controlPts[1][0], controlPts[1][1], controlPts[2][0], controlPts[2][1], controlPts[3][0], controlPts[3][1])
    }, 34, 0.28)

    for (let i = 0; i < segCount; i++) {
      const t = i / (segCount - 1)
      const u = 1 - t
      const px = u*u*u*controlPts[0][0] + 3*u*u*t*controlPts[1][0] + 3*u*t*t*controlPts[2][0] + t*t*t*controlPts[3][0]
      const py = u*u*u*controlPts[0][1] + 3*u*u*t*controlPts[1][1] + 3*u*t*t*controlPts[2][1] + t*t*t*controlPts[3][1]
      const t2 = Math.min(1, t + 0.015), u2 = 1 - t2
      const dx = (u2*u2*u2*controlPts[0][0] + 3*u2*u2*t2*controlPts[1][0] + 3*u2*t2*t2*controlPts[2][0] + t2*t2*t2*controlPts[3][0]) - px
      const dy = (u2*u2*u2*controlPts[0][1] + 3*u2*u2*t2*controlPts[1][1] + 3*u2*t2*t2*controlPts[2][1] + t2*t2*t2*controlPts[3][1]) - py
      const ang = Math.atan2(dy, dx)

      // Vertebral armor plate (outlined bright raised plate with dark etched cleft!)
      const ribLen = 42 + Math.sin(t * Math.PI) * 38
      const segW = 14 + Math.sin(t * Math.PI) * 6

      const drawVertebra = c => {
        c.save()
        c.translate(px, py)
        c.rotate(ang)
        c.beginPath()
        c.moveTo(-segW * 0.45, -ribLen * 0.55)
        c.quadraticCurveTo(segW * 0.6, -ribLen * 0.35, segW * 0.55, 0)
        c.quadraticCurveTo(segW * 0.6, ribLen * 0.35, -segW * 0.45, ribLen * 0.55)
        c.lineTo(-segW * 0.85, ribLen * 0.32)
        c.quadraticCurveTo(-segW * 0.25, 0, -segW * 0.85, -ribLen * 0.32)
        c.closePath()
        c.restore()
      }
      etchStroke(drawVertebra, 3.2, 0.85)
      etchFill(drawVertebra, 0.16)

      // Curved mechanical rib sweeping outward & inward from each vertebra
      const sweepDir = sideSign
      etchStroke(c => {
        c.save()
        c.translate(px, py)
        c.rotate(ang)
        c.beginPath()
        c.moveTo(0, sweepDir * 12)
        c.quadraticCurveTo(18, sweepDir * (ribLen * 0.72), -14, sweepDir * (ribLen * 1.15))
        c.moveTo(6, sweepDir * 14)
        c.quadraticCurveTo(24, sweepDir * (ribLen * 0.68), -6, sweepDir * (ribLen * 1.05))
        c.restore()
      }, 2.4, 0.78)
    }
  }

  // Left bass-horn-to-lower-hip biomechanical spine (matches left flank in photo!)
  drawSpineColumn([[145, 70], [215, 310], [255, 520], [115, 780]], -1, 24)
  // Inner secondary bass-side tendon ribcage curving alongside pickups
  drawSpineColumn([[235, 195], [320, 390], [335, 590], [240, 880]], 1, 20)
  // Right treble-horn-to-lower-right-hip biomechanical spine (matches right flank in photo!)
  drawSpineColumn([[895, 130], [785, 395], [765, 620], [895, 860]], 1, 23)
  // Secondary treble inner armored rib arc sweeping around volume/switch
  drawSpineColumn([[775, 290], [670, 480], [715, 720], [790, 960]], -1, 18)

  // 3. Lower-Left Concentric Astronomical / Cybernetic Medallion & Crossed Blades (exact detail in photo!)
  function drawCyberMedallion(mx, my, rad) {
    etchFill(c => { c.beginPath(); c.arc(mx, my, rad, 0, Math.PI * 2) }, 0.32)
    for (const r of [rad, rad * 0.84, rad * 0.66, rad * 0.42, rad * 0.18]) {
      etchStroke(c => { c.beginPath(); c.arc(mx, my, r, 0, Math.PI * 2) }, r === rad ? 4 : 2.4, 0.86)
    }
    // Radiating gear teeth & compass spokes
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2
      const r0 = k % 3 === 0 ? rad * 0.18 : rad * 0.66
      const r1 = k % 2 === 0 ? rad * 1.08 : rad * 0.84
      etchStroke(c => {
        c.beginPath()
        c.moveTo(mx + Math.cos(a) * r0, my + Math.sin(a) * r0)
        c.lineTo(mx + Math.cos(a) * r1, my + Math.sin(a) * r1)
      }, k % 6 === 0 ? 3.2 : 1.8, 0.84)
    }
    // Crossed biomechanical blades piercing the medallion
    for (const a of [0.55, -0.78]) {
      etchStroke(c => {
        c.beginPath()
        c.moveTo(mx - Math.cos(a) * rad * 1.9, my - Math.sin(a) * rad * 1.9)
        c.lineTo(mx + Math.cos(a) * rad * 1.9, my + Math.sin(a) * rad * 1.9)
      }, 4.5, 0.82)
    }
  }
  drawCyberMedallion(215, 765, 72)
  drawCyberMedallion(805, 755, 58)
  drawCyberMedallion(295, 295, 42)

  // 4. Bottom-Center Cybernetic Temple / Figure Machinery Relief (below Floyd Rose in photo!)
  {
    const bx = 512, by = 885
    etchFill(c => { c.fillRect(bx - 165, by - 78, 330, 155) }, 0.24)
    // Vertical gothic-cybernetic columns & arched buttresses
    for (let gx = -150; gx <= 150; gx += 25) {
      etchStroke(c => {
        c.beginPath()
        c.moveTo(bx + gx, by - 82)
        c.lineTo(bx + gx, by + 95)
      }, Math.abs(gx) % 50 === 0 ? 3.5 : 1.8, 0.82)
    }
    // Central skull/mechanical core & arched temple dome
    drawCyberMedallion(bx, by + 10, 56)
    for (let i = 0; i < 6; i++) {
      const r = 68 + i * 16
      etchStroke(c => {
        c.beginPath()
        c.arc(bx, by + 40, r, Math.PI * 1.08, Math.PI * 1.92)
      }, 2.4, 0.76)
    }
  }

  // 5. Dense Micro-Engraving Cross-Hatching, Circuit Filigree & Laser Stipple (fills every gap organically!)
  for (let i = 0; i < 950; i++) {
    const x = rand() * w
    const y = rand() * h
    const len = 10 + rand() * 34
    const ang = (rand() > 0.5 ? 0.65 : -0.65) + (rand() - 0.5) * 0.25
    etchStroke(c => {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len)
    }, 1.0 + rand() * 1.4, 0.35 + rand() * 0.40)
  }

  // Small mechanical rivets & micro-rings scattered along joints
  for (let i = 0; i < 160; i++) {
    const x = rand() * w, y = rand() * h, r = 3 + rand() * 8
    etchStroke(c => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2) }, 1.6, 0.72)
  }

  // Subtle dark perimeter edge vignette so top blends dramatically into black body sides
  const edgeGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.34, w * 0.5, h * 0.5, w * 0.58)
  edgeGrad.addColorStop(0.0, 'rgba(0,0,0,0)')
  edgeGrad.addColorStop(1.0, 'rgba(10,12,16,0.34)')
  ctx.fillStyle = edgeGrad
  ctx.fillRect(0, 0, w, h)

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8

  const normalMap = heightCanvasToNormalTexture(hCanvas, 3.2, false)

  const roughnessMap = new T.CanvasTexture(rCanvas)
  roughnessMap.anisotropy = 8

  return { map, normalMap, roughnessMap }
}

// ============================================================================
// 2. RUSTY COOLEY CUSTOM BLONDE MAPLE FRETBOARD WITH BLACK CELESTIAL ECLIPSE INLAYS
// ============================================================================

function createCooleyFretboardTexture() {
  const w = 1024, h = 2048
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  const rand = mulberry32(70724)

  // Warm blonde satin-gloss quartersawn maple base
  const grad = ctx.createLinearGradient(0, 0, w, 0)
  grad.addColorStop(0.0, '#e3c48e')
  grad.addColorStop(0.5, '#edd19f')
  grad.addColorStop(1.0, '#dfc088')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // Fine natural maple wood grain streaks
  for (let i = 0; i < 360; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.45
      ? `rgba(176, 134, 78, ${0.06 + rand() * 0.12})`
      : `rgba(255, 245, 220, ${0.07 + rand() * 0.10})`
    ctx.lineWidth = 1 + rand() * 3.5
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 24, h * 0.33, x + (rand() - 0.5) * 24, h * 0.66, x, h)
    ctx.stroke()
  }

  // Convert fret world Y -> canvas Y (UV.y = 0 at FB_END_Y -> canvas bottom h; UV.y = 1 at NUT_Y -> canvas top 0)
  const yToCanvas = wy => (1 - (wy - FB_END_Y) / (NUT_Y - FB_END_Y)) * h
  const fretMidCanvas = n => yToCanvas((fretY(n - 1) + fretY(n)) * 0.5)
  const fretSpanPx = n => Math.abs(yToCanvas(fretY(n)) - yToCanvas(fretY(n - 1)))

  ctx.fillStyle = '#111216'
  ctx.strokeStyle = '#111216'
  ctx.lineCap = 'round'

  const cx = w * 0.5
  // Physical aspect ratio correction: fretboard is ~58mm wide x ~498mm long,
  // while texture is 1024 x 2048 -> scale Y by (h / 498) / (w / 58) so circles are TRUE circles in 3D!
  const drawInlay = (fretNum, fn) => {
    const cy = fretMidCanvas(fretNum)
    const widthMm = neckWidthAtY((fretY(fretNum - 1) + fretY(fretNum)) * 0.5) * 1000
    const pxPerMmX = w / widthMm
    const pxPerMmY = h / ((NUT_Y - FB_END_Y) * 1000)
    const sy = pxPerMmY / pxPerMmX
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(1, sy)
    fn(ctx)
    ctx.restore()
  }

  // FRET 12: ICONIC GIANT BLACK SPIKED SUN / ECLIPSE WHEEL (perfect true circle in 3D!)
  // NOTE: On the real Dean RC7X, frets 1–11 and 24 are completely clean blonde maple —
  // inlays appear ONLY on frets 12, 15, 17, 19, and 21!
  drawInlay(12, c => {
    const R = w * 0.255
    c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.lineWidth = 24; c.stroke()
    c.beginPath(); c.arc(0, 0, R * 0.56, 0, Math.PI * 2); c.lineWidth = 15; c.stroke()
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2
      const a1 = a - 0.16, a2 = a + 0.16
      c.beginPath()
      c.moveTo(Math.cos(a1) * (R - 2), Math.sin(a1) * (R - 2))
      c.lineTo(Math.cos(a) * (R + 62), Math.sin(a) * (R + 62))
      c.lineTo(Math.cos(a2) * (R - 2), Math.sin(a2) * (R - 2))
      c.closePath()
      c.fill()
    }
    // Bold black inner eclipse crescent curving toward the body (matches photo!)
    c.beginPath()
    c.arc(0, 22, R * 0.42, Math.PI * 0.10, Math.PI * 0.90)
    c.arc(0, -10, R * 0.36, Math.PI * 0.85, Math.PI * 0.15, true)
    c.closePath()
    c.fill()
  })

  // FRET 15: Wide arc curving down toward body + small ringed orb at its top apex (toward fret 12)
  drawInlay(15, c => {
    c.beginPath(); c.arc(0, 220, 340, Math.PI * 1.15, Math.PI * 1.85); c.lineWidth = 20; c.stroke()
    c.beginPath(); c.arc(0, -118, 52, 0, Math.PI * 2); c.lineWidth = 18; c.stroke()
    c.beginPath(); c.arc(0, -118, 20, 0, Math.PI * 2); c.fill()
  })

  // FRET 17: Wide concentric arc + centered bold black eclipse orb
  drawInlay(17, c => {
    c.beginPath(); c.arc(0, 185, 310, Math.PI * 1.14, Math.PI * 1.86); c.lineWidth = 20; c.stroke()
    c.beginPath(); c.arc(0, 8, 58, 0, Math.PI * 2); c.lineWidth = 14; c.stroke()
    c.beginPath(); c.arc(0, 8, 30, 0, Math.PI * 2); c.fill()
  })

  // FRET 19: Swirling black S-vortex / eclipse orb with center dot
  drawInlay(19, c => {
    c.beginPath(); c.arc(0, 0, 58, 0, Math.PI * 2); c.lineWidth = 16; c.stroke()
    c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill()
    for (const s of [-1, 1]) {
      c.beginPath()
      c.moveTo(s * 50, -s * 18)
      c.quadraticCurveTo(s * 140, -s * 34, s * 205, s * 34)
      c.lineWidth = 20; c.stroke()
    }
  })

  // FRET 21: Bold black crescent moon arching across the fret (horns pointing toward pickups)
  drawInlay(21, c => {
    c.beginPath()
    c.arc(0, 125, 228, Math.PI * 1.16, Math.PI * 1.84)
    c.arc(0, 168, 222, Math.PI * 1.82, Math.PI * 1.18, true)
    c.closePath()
    c.fill()
  })

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Direct-Mount Matte Charcoal EMG 707 Pickup Cover with crisp corner "EMG" badge!
function createEMG707CoverTexture() {
  const w = 512, h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#2b2d33'
  ctx.fillRect(0, 0, w, h)

  const rand = mulberry32(7077)
  for (let i = 0; i < 4000; i++) {
    const v = 38 + Math.round(rand() * 14)
    ctx.fillStyle = `rgba(${v},${v},${v + 4},0.35)`
    ctx.fillRect(rand() * w, rand() * h, 2, 2)
  }

  // Crisp subtle metallic champagne-silver "EMG" logo in lower-right corner (matches photo!)
  ctx.fillStyle = 'rgba(218, 212, 194, 0.85)'
  ctx.font = 'italic 900 32px Arial, Helvetica, sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText('EMG', w - 24, h - 22)

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// Dean Winged Logo + "Rusty Cooley" Headstock Decal
function createDeanCooleyLogoTexture() {
  const w = 1024, h = 2048
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, w, h)

  ctx.save()
  ctx.translate(w * 0.52, h * 0.52)
  ctx.rotate(-Math.PI / 2)

  // Stylized Dean wings
  ctx.fillStyle = '#0e1014'
  ctx.strokeStyle = '#e2e6ee'
  ctx.lineWidth = 10
  for (const s of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(s * 120, 10)
    ctx.lineTo(s * 420, -110)
    ctx.lineTo(s * 365, -30)
    ctx.lineTo(s * 395, 10)
    ctx.lineTo(s * 320, 48)
    ctx.lineTo(s * 120, 62)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }

  ctx.font = 'italic 900 180px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.strokeText('DEAN', 0, 10)
  ctx.fillText('DEAN', 0, 10)

  ctx.font = '700 72px Arial, Helvetica, sans-serif'
  ctx.fillStyle = '#d4dae4'
  ctx.fillText('RC7', 420, 82)

  ctx.restore()
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// ============================================================================
// 3. EXACT DEAN RC7X BLADE SUPERSTRAT BODY SILHOUETTE (LONG NEEDLE HORNS!)
// ============================================================================

const RC7X_OUTLINE_MM = [
  [-33,  78],
  [ 33,  44],
  [ 38,  20],
  [ 50,   4],
  [ 68,   2],
  [ 88,  14],
  [108,  46],
  [126,  92],
  [140, 136], // Razor-sharp forged dagger treble horn tip!
  [135,  82],
  [124,  28],
  [112, -24],
  [110, -56], // Sleek treble waist
  [126, -108],
  [152, -172],
  [158, -216],
  [145, -256],
  [112, -280],
  [ 60, -292],
  [  0, -295], // Rounded lower bout
  [-66, -291],
  [-118, -276],
  [-148, -248],
  [-160, -206],
  [-152, -148],
  [-120,  -72],
  [-112,  -30], // Bass waist
  [-128,   32],
  [-140,   98],
  [-136,  142],
  [-120,  166], // Sharp upper bass horn
  [-108,  156],
  [-104,  112],
  [ -88,   74],
  [ -62,   58]
]

function buildRC7XShape() {
  const pts = RC7X_OUTLINE_MM.map(([x, y]) => new T.Vector3(x * 0.001, y * 0.001, 0))
  const curve = new T.CatmullRomCurve3(pts, true, 'centripetal', 0.45)
  return new T.Shape(curve.getPoints(pts.length * 6).map(p => new T.Vector2(p.x, p.y)))
}

// ============================================================================
// 4. BUILD THE DEAN RUSTY COOLEY RC7X LAZER MASTERPIECE
// ============================================================================

export function buildRC7X() {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055

  const laserTex = createXenocideLaserTextures()
  const fbTex = createCooleyFretboardTexture()
  const emgTex = createEMG707CoverTexture()
  const deanLogoTex = createDeanCooleyLogoTexture()
  const maplePBR = getWoodPBR('maple')
  const pebbled = getPebbledPlasticMaps()

  const blackMetal = createMetalMaterial('black')
  const cosmoMetal = createMetalMaterial('cosmo')
  const chromeMat = createMetalMaterial('chrome')
  const knurledBlack = blackMetal.clone()
  knurledBlack.normalMap = getKnurledMetalNormalMap()
  knurledBlack.normalScale = new T.Vector2(0.8, 0.8)

  const blackPlastic = createPlasticMaterial(0x141519, true)
  const darkCavity = new T.MeshStandardMaterial({ color: 0x060709, roughness: 0.88 })

  // Laser-engraved raw metallic silver-pewter top face (true Sobel 3D normal + paired matte-groove roughness!)
  const laserTopMat = new T.MeshPhysicalMaterial({
    map: laserTex.map,
    normalMap: laserTex.normalMap,
    normalScale: new T.Vector2(1.05, 1.05),
    roughnessMap: laserTex.roughnessMap,
    roughness: 0.82,
    metalness: 0.64,
    clearcoat: 0.16,
    clearcoatRoughness: 0.34
  })

  // Matte-satin charcoal-black body sides & back (framing the laser-etched metal top just like the photo!)
  const blackBodyMat = new T.MeshPhysicalMaterial({
    color: 0x13151a,
    roughness: 0.38,
    roughnessMap: pebbled.roughnessMap,
    normalMap: pebbled.normalMap,
    normalScale: new T.Vector2(0.08, 0.08),
    metalness: 0.06,
    clearcoat: 0.25,
    clearcoatRoughness: 0.32
  })

  const satinMapleMat = new T.MeshPhysicalMaterial({
    map: maplePBR.map,
    normalMap: maplePBR.normalMap,
    normalScale: new T.Vector2(0.35, 0.35),
    roughness: 0.42,
    clearcoat: 0.18,
    clearcoatRoughness: 0.42
  })

  const cooleyBoardMat = new T.MeshPhysicalMaterial({
    map: fbTex,
    normalMap: maplePBR.normalMap,
    normalScale: new T.Vector2(0.30, 0.30),
    roughness: 0.32,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18
  })

  const emgMat = new T.MeshPhysicalMaterial({
    map: emgTex,
    normalMap: pebbled.normalMap,
    normalScale: new T.Vector2(0.16, 0.16),
    roughness: 0.46,
    metalness: 0.08,
    clearcoat: 0.14,
    clearcoatRoughness: 0.36
  })

  const woundStringMat = new T.MeshStandardMaterial({ color: 0xc8ced7, metalness: 0.92, roughness: 0.30 })
  const plainStringMat = new T.MeshStandardMaterial({ color: 0xedf2f8, metalness: 0.98, roughness: 0.14 })
  const tinyScrewGeo = new T.CylinderGeometry(0.0014, 0.0014, 0.0009, 10)
  tinyScrewGeo.rotateX(Math.PI / 2)

  // --------------------------------------------------------------------------
  // A. TWO-LAYER BODY: LASER-ETCHED SILVER-PEWTER TOP CAP + CHARCOAL-BLACK SIDES & BACK
  // --------------------------------------------------------------------------
  const bodyShape = buildRC7XShape()
  const topDepth = 0.0032
  const topBevel = 0.0012
  const topGeo = new T.ExtrudeGeometry(bodyShape, {
    depth: topDepth - topBevel,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: topBevel,
    bevelThickness: topBevel,
    curveSegments: 1
  })
  topGeo.translate(0, 0, -topDepth)
  topGeo.computeBoundingBox()
  {
    const { min, max } = topGeo.boundingBox
    const sx = max.x - min.x, sy = max.y - min.y
    const pos = topGeo.attributes.position, uv = topGeo.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - min.x) / sx, (pos.getY(i) - min.y) / sy)
    }
  }
  const topMesh = new T.Mesh(topGeo, [laserTopMat, blackBodyMat])
  topMesh.castShadow = true
  topMesh.receiveShadow = true
  group.add(topMesh)

  const backDepth = BODY_THICK - topDepth
  const backBevel = 0.0028
  const backGeo = new T.ExtrudeGeometry(bodyShape, {
    depth: backDepth - backBevel,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: backBevel * 0.6,
    bevelThickness: backBevel,
    curveSegments: 1
  })
  backGeo.translate(0, 0, -BODY_THICK + backBevel - 0.0002)
  const backMesh = new T.Mesh(backGeo, blackBodyMat)
  backMesh.castShadow = true
  backMesh.receiveShadow = true
  group.add(backMesh)

  // --------------------------------------------------------------------------
  // B. COOLEY-SPEC THIN 7-STRING MAPLE NECK + CUSTOM ECLIPSE-INLAY FRETBOARD
  // --------------------------------------------------------------------------
  {
    const segY = 30, segU = 18
    const positions = [], uvs = [], indices = []
    for (let j = 0; j <= segY; j++) {
      const ty = j / segY
      const y = T.MathUtils.lerp(FB_END_Y + 0.008, NUT_Y + 0.006, ty)
      const halfW = neckWidthAtY(y) * 0.5
      const heelBlend = Math.pow(1 - T.MathUtils.clamp(ty * 4.4, 0, 1), 2)
      const neckDepth = T.MathUtils.lerp(0.015, 0.0125, ty) + heelBlend * 0.012
      for (let i = 0; i <= segU; i++) {
        const u = i / segU, theta = Math.PI * u
        positions.push(-Math.cos(theta) * halfW, y, -Math.pow(Math.sin(theta), 0.72) * neckDepth)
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
    const neckMesh = new T.Mesh(neckGeo, satinMapleMat)
    neckMesh.castShadow = true
    group.add(neckMesh)
  }

  // Curved 7-string Maple Fretboard with Custom Celestial Inlays!
  const fbGroup = new T.Group()
  group.add(fbGroup)

  const fbSegX = 16, fbSegY = 28
  const fbPos = [], fbUV = [], fbIdx = []
  for (let j = 0; j <= fbSegY; j++) {
    const ty = j / fbSegY
    const y = T.MathUtils.lerp(FB_END_Y, NUT_Y, ty)
    const halfW = neckWidthAtY(y) * 0.5
    for (let i = 0; i <= fbSegX; i++) {
      const u = i / fbSegX
      const x = T.MathUtils.lerp(-halfW, halfW, u)
      fbPos.push(x, y, fbSurfaceZ(x))
      fbUV.push(u, ty) // exact 0..1 mapping matching createCooleyFretboardTexture!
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
  const fbMesh = new T.Mesh(fbGeo, cooleyBoardMat)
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
    fbGroup.add(new T.Mesh(sGeo, satinMapleMat))
  }
  const fbCap = new T.Mesh(new T.BoxGeometry(FB_END_W, 0.002, FB_BASE_Z + 0.0014), satinMapleMat)
  fbCap.position.set(0, FB_END_Y, (FB_BASE_Z + 0.0014) * 0.5)
  fbGroup.add(fbCap)

  // 24 Jumbo Curved Frets
  for (let n = 1; n <= 24; n++) {
    const fy = fretY(n)
    const halfW = neckWidthAtY(fy) * 0.5 - 0.0005
    const pts = []
    for (let k = 0; k <= 10; k++) {
      const x = T.MathUtils.lerp(-halfW, halfW, k / 10)
      pts.push(new T.Vector3(x, fy, fbSurfaceZ(x) + 0.0006))
    }
    fbGroup.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.0009, 8, false), chromeMat))
  }

  // 7-String Black Floyd Rose Locking Nut
  const lockBase = new T.Mesh(new RoundedBoxGeometry(NUT_W + 0.001, 0.0135, 0.0068, 2, 0.0008), blackMetal)
  lockBase.position.set(0, NUT_Y + 0.003, FB_BASE_Z + 0.0022)
  fbGroup.add(lockBase)
  for (const cx of [-NUT_W * 0.30, 0, NUT_W * 0.30]) {
    const clamp = new T.Mesh(new RoundedBoxGeometry(0.010, 0.0095, 0.0024, 2, 0.0006), chromeMat)
    clamp.position.set(cx, NUT_Y + 0.003, FB_BASE_Z + 0.0062)
    fbGroup.add(clamp)
  }

  // --------------------------------------------------------------------------
  // C. 13°-ANGLED 7-IN-LINE LASER-ETCHED DEAN HEADSTOCK + GROVER TUNERS
  // --------------------------------------------------------------------------
  const HEAD_ANGLE = T.MathUtils.degToRad(13)
  const headGroup = new T.Group()
  headGroup.position.set(0, NUT_Y + 0.004, FB_BASE_Z + 0.0005)
  headGroup.rotation.x = -HEAD_ANGLE
  group.add(headGroup)

  // Authentic Dean RC7X 7-in-line headstock with concave sculpted treble under-sweep & sharp beak
  const headPts = [
    new T.Vector2(-0.024, 0.000),
    new T.Vector2(-0.035, 0.018),
    new T.Vector2(-0.044, 0.036),
    new T.Vector2(-0.006, 0.184),
    new T.Vector2( 0.014, 0.208),
    new T.Vector2( 0.022, 0.220), // Razor-sharp Dean RC7 beak tip!
    new T.Vector2( 0.036, 0.168),
    new T.Vector2( 0.032, 0.112), // Sleek concave treble edge sweep
    new T.Vector2( 0.042, 0.056),
    new T.Vector2( 0.030, 0.022),
    new T.Vector2( 0.024, 0.000)
  ]
  const headShape = new T.Shape(headPts)
  const HEAD_THICK = 0.0155

  const headCapGeo = new T.ExtrudeGeometry(headShape, {
    depth: 0.0022, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0005, bevelThickness: 0.0005
  })
  headCapGeo.translate(0, 0, -0.0027)
  headCapGeo.computeBoundingBox()
  {
    const { min, max } = headCapGeo.boundingBox
    const p = headCapGeo.attributes.position, u = headCapGeo.attributes.uv
    for (let i = 0; i < p.count; i++) {
      u.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y))
    }
  }
  const headCapMesh = new T.Mesh(headCapGeo, [laserTopMat, satinMapleMat])
  headCapMesh.castShadow = true
  headGroup.add(headCapMesh)

  const headBackGeo = new T.ExtrudeGeometry(headShape, {
    depth: HEAD_THICK - 0.0028, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.0006, bevelThickness: 0.0006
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
  headGroup.add(new T.Mesh(headBackGeo, satinMapleMat))

  // Dean Winged Logo + Rusty Cooley Script
  const deanLogo = new T.Mesh(
    new T.PlaneGeometry(0.058, 0.135),
    new T.MeshBasicMaterial({ map: deanLogoTex, transparent: true, depthWrite: false })
  )
  deanLogo.position.set(0.017, 0.122, 0.0004)
  deanLogo.rotation.z = 0.04
  headGroup.add(deanLogo)

  // String retainer bar & black truss rod cover
  const retainer = new T.Mesh(new RoundedBoxGeometry(NUT_W * 0.78, 0.0034, 0.004, 2, 0.0006), blackMetal)
  retainer.position.set(0, 0.022, 0.0022)
  headGroup.add(retainer)

  const trc = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(0.018, 0.036, 0.007), { depth: 0.0014, bevelEnabled: true, bevelSize: 0.0004, bevelThickness: 0.0004 }),
    blackPlastic
  )
  trc.position.set(0, 0.042, 0.0003)
  headGroup.add(trc)

  // 7-in-line Black Grover Die-Cast Tuners
  const tunerPostPositions = []
  const tStart = new T.Vector2(-0.028, 0.038)
  const tEnd = new T.Vector2(0.002, 0.178)
  const tEdgeAngle = Math.atan2(tEnd.y - tStart.y, tEnd.x - tStart.x)
  const tOutAngle = tEdgeAngle + Math.PI / 2
  const mHead = new T.Matrix4().compose(headGroup.position, headGroup.quaternion, headGroup.scale)

  for (let i = 0; i < 7; i++) {
    const t = i / 6
    const tx = T.MathUtils.lerp(tStart.x, tEnd.x, t)
    const ty = T.MathUtils.lerp(tStart.y, tEnd.y, t)

    const tg = new T.Group()
    tg.position.set(tx, ty, 0)
    headGroup.add(tg)

    const washer = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.0012, 16), blackMetal)
    washer.rotation.x = Math.PI / 2; washer.position.z = 0.0007
    tg.add(washer)

    const post = new T.Mesh(new T.CylinderGeometry(0.0028, 0.003, 0.012, 14), blackMetal)
    post.rotation.x = Math.PI / 2; post.position.z = 0.0065
    tg.add(post)

    const housing = new T.Mesh(new RoundedBoxGeometry(0.0145, 0.015, 0.0105, 2, 0.0014), blackMetal)
    housing.position.set(-0.002, 0, -HEAD_THICK - 0.0052)
    housing.rotation.z = tEdgeAngle - Math.PI / 2
    tg.add(housing)

    const shaftG = new T.Group()
    shaftG.position.set(0, 0, -HEAD_THICK - 0.0054)
    shaftG.rotation.z = tOutAngle
    tg.add(shaftG)

    const shaft = new T.Mesh(new T.CylinderGeometry(0.0019, 0.0019, 0.020, 12), blackMetal)
    shaft.rotation.z = Math.PI / 2; shaft.position.x = 0.013
    shaftG.add(shaft)

    const btn = new T.Mesh(new RoundedBoxGeometry(0.0115, 0.016, 0.006, 2, 0.0024), blackMetal)
    btn.position.x = 0.024
    shaftG.add(btn)

    tunerPostPositions.push(new T.Vector3(tx + 0.0028, ty, 0.0088).applyMatrix4(mHead))
  }

  // --------------------------------------------------------------------------
  // D. SLANTED NECK EMG 707 + STRAIGHT BRIDGE EMG 707 (EXACT PHOTO LAYOUT!)
  // --------------------------------------------------------------------------
  const saddleSpacing = 0.0104
  const emgW = 0.0885, emgH = 0.0378, emgD = 0.0118

  function addEMG707(yPos, rotZ = 0) {
    const pu = new T.Group()
    pu.position.set(0, yPos, 0)
    pu.rotation.z = rotZ
    group.add(pu)

    const ao = createContactShadow(emgW + 0.018, emgH + 0.016, 0.45)
    ao.position.z = 0.0003
    pu.add(ao)

    // Dark routed direct-mount cavity + side mounting screw ears (matches photo!)
    const cav = new T.Mesh(
      new T.ExtrudeGeometry(roundedRectShape(emgW + 0.003, emgH + 0.003, 0.0035), { depth: 0.001, bevelEnabled: false }),
      darkCavity
    )
    cav.position.z = -0.0003
    pu.add(cav)

    // Main EMG 707 Matte Charcoal Soapbar Housing
    const cover = new T.Mesh(new RoundedBoxGeometry(emgW, emgH, emgD, 3, 0.0022), blackPlastic)
    cover.position.z = emgD * 0.5
    cover.castShadow = true
    cover.receiveShadow = true
    pu.add(cover)

    // Front textured face carrying crisp corner "EMG" logo
    const faceGeo = new T.ShapeGeometry(roundedRectShape(emgW - 0.002, emgH - 0.002, 0.002))
    faceGeo.computeBoundingBox()
    const { min, max } = faceGeo.boundingBox
    const p = faceGeo.attributes.position, u = faceGeo.attributes.uv
    for (let i = 0; i < p.count; i++) {
      u.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y))
    }
    const face = new T.Mesh(faceGeo, emgMat)
    face.position.z = emgD + 0.0002
    pu.add(face)

    // Side direct-mount screws (2 on each flank like EMG 707s in the photo!)
    for (const sx of [-emgW * 0.5 - 0.002, emgW * 0.5 + 0.002]) {
      for (const sy of [-0.0085, 0.0085]) {
        const ear = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, 0.0016, 12), darkCavity)
        ear.rotation.x = Math.PI / 2; ear.position.set(sx, sy, 0.0006)
        pu.add(ear)
        const sc = new T.Mesh(tinyScrewGeo, blackMetal)
        sc.position.set(sx, sy, 0.0016)
        pu.add(sc)
      }
    }
  }

  // Exact match to user photo: SLANTED neck EMG 707 + STRAIGHT bridge EMG 707!
  addEMG707(-0.032, -0.155)
  addEMG707(-0.106, 0.0)

  // --------------------------------------------------------------------------
  // E. RECESSED ORIGINAL FLOYD ROSE 7-STRING (WITH BRASS FINE-TUNER LIP!)
  // --------------------------------------------------------------------------
  const bridgeGroup = new T.Group()
  bridgeGroup.position.set(0, BRIDGE_Y, 0)
  group.add(bridgeGroup)

  const bridgeW = 7 * saddleSpacing + 0.020
  const saddleX = []
  for (let i = 0; i < 7; i++) saddleX.push((i - 3) * saddleSpacing)

  const bridgeAO = createContactShadow(bridgeW + 0.024, 0.092, 0.55)
  bridgeAO.position.set(0, -0.018, 0.0003)
  bridgeGroup.add(bridgeAO)

  const rout = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(bridgeW + 0.014, 0.080, 0.005), { depth: 0.0012, bevelEnabled: false }),
    darkCavity
  )
  rout.position.set(0, -0.019, -0.0003)
  bridgeGroup.add(rout)

  const bp = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(bridgeW + 0.006, 0.058, 0.004), { depth: 0.0052, bevelEnabled: true, bevelSize: 0.0008, bevelThickness: 0.0008, bevelSegments: 2 }),
    blackMetal
  )
  bp.position.set(0, -0.016, 0.0012)
  bp.castShadow = true
  bridgeGroup.add(bp)

  // Stealth All-Black Original Floyd Rose 7-String fine-tuner lip & stepped tailpiece!
  const fineLip = new T.Mesh(new RoundedBoxGeometry(bridgeW - 0.002, 0.009, 0.006, 2, 0.0012), cosmoMetal)
  fineLip.position.set(0, -0.029, 0.0082)
  bridgeGroup.add(fineLip)

  for (const sx of [-bridgeW * 0.48, bridgeW * 0.48]) {
    const stud = new T.Mesh(new T.CylinderGeometry(0.0048, 0.0048, 0.006, 16), blackMetal)
    stud.rotation.x = Math.PI / 2; stud.position.set(sx, 0.012, 0.0044)
    bridgeGroup.add(stud)
  }

  for (let i = 0; i < 7; i++) {
    const sx = saddleX[i]
    const saddle = new T.Mesh(new RoundedBoxGeometry(0.0088, 0.025, 0.0076, 2, 0.0012), blackMetal)
    saddle.position.set(sx, -0.002, 0.0094)
    saddle.castShadow = true
    bridgeGroup.add(saddle)

    // Iconic Floyd Rose rear string-lock clamp screws (chrome/steel accents!)
    const lockBolt = new T.Mesh(new T.CylinderGeometry(0.0023, 0.0023, 0.016, 10), chromeMat)
    lockBolt.position.set(sx, -0.021, 0.0094)
    bridgeGroup.add(lockBolt)

    const ft = new T.Mesh(new T.CylinderGeometry(0.0038, 0.0038, 0.0062, 16), knurledBlack)
    ft.rotation.x = Math.PI / 2
    ft.position.set(sx, -0.036, 0.0106)
    bridgeGroup.add(ft)
  }

  // Curved Floyd Rose Whammy Bar sweeping cleanly forward toward the pickups (matches official RC7X photo!)
  const armCurve = new T.CatmullRomCurve3([
    new T.Vector3(bridgeW * 0.5 - 0.003, -0.010, 0.011),
    new T.Vector3(bridgeW * 0.5 + 0.010,  0.026, 0.028),
    new T.Vector3(bridgeW * 0.5 + 0.004,  0.098, 0.034)
  ])
  const armMesh = new T.Mesh(new T.TubeGeometry(armCurve, 18, 0.0025, 10), cosmoMetal)
  armMesh.castShadow = true
  bridgeGroup.add(armMesh)

  // --------------------------------------------------------------------------
  // F. FRONT CONTROLS: 1 SHINY BLACK DOME VOLUME KNOB + 1 ANGLED 3-WAY BLADE SWITCH!
  // --------------------------------------------------------------------------
  const knobG = new T.Group()
  knobG.position.set(0.074, -0.152, 0)
  group.add(knobG)

  const kAO = createContactShadow(0.030, 0.030, 0.50)
  kAO.position.z = 0.0003
  knobG.add(kAO)

  const kCyl = new T.Mesh(new T.CylinderGeometry(0.0094, 0.0096, 0.0145, 32), knurledBlack)
  kCyl.rotation.x = Math.PI / 2; kCyl.position.z = 0.008; kCyl.castShadow = true
  knobG.add(kCyl)
  const kDome = new T.Mesh(new T.SphereGeometry(0.0094, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), cosmoMetal)
  kDome.rotation.x = Math.PI / 2; kDome.scale.set(1, 0.34, 1); kDome.position.z = 0.0152
  knobG.add(kDome)

  // 3-Way Blade Switch cleanly right of the Volume knob (exact match to photo!)
  const bladeG = new T.Group()
  bladeG.position.set(0.112, -0.158, 0)
  bladeG.rotation.z = 0.36
  group.add(bladeG)

  const swSlot = new T.Mesh(new T.BoxGeometry(0.0024, 0.032, 0.0014), darkCavity)
  swSlot.position.z = 0.0004
  bladeG.add(swSlot)
  for (const sy of [-0.019, 0.019]) {
    const sc = new T.Mesh(tinyScrewGeo, chromeMat)
    sc.position.set(0, sy, 0.0009)
    bladeG.add(sc)
  }
  const swLever = new T.Mesh(new T.BoxGeometry(0.0016, 0.0055, 0.014), chromeMat)
  swLever.position.set(0, -0.004, 0.0075); swLever.rotation.x = -0.2
  bladeG.add(swLever)
  const swTip = new T.Mesh(new RoundedBoxGeometry(0.0056, 0.012, 0.010, 2, 0.002), cosmoMetal)
  swTip.position.set(0, -0.006, 0.0165); swTip.rotation.x = -0.2; swTip.castShadow = true
  bladeG.add(swTip)

  // Side Output Jack & Black Strap Pins
  const rimJackG = new T.Group()
  rimJackG.position.set(0.145, -0.240, -BODY_THICK * 0.5)
  rimJackG.rotation.z = -0.52; rimJackG.rotation.y = Math.PI / 2
  group.add(rimJackG)
  const jBarrel = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, 0.005, 16), blackMetal)
  jBarrel.rotation.x = Math.PI / 2; rimJackG.add(jBarrel)

  function addStrapPin(pos, rotZ) {
    const sp = new T.Group()
    sp.position.set(...pos); sp.rotation.z = rotZ
    const stem = new T.Mesh(new T.CylinderGeometry(0.0038, 0.003, 0.0075, 14), blackMetal)
    stem.position.y = 0.004; sp.add(stem)
    const cap = new T.Mesh(new T.CylinderGeometry(0.0065, 0.0058, 0.003, 16), blackMetal)
    cap.position.y = 0.0085; sp.add(cap)
    group.add(sp)
  }
  addStrapPin([-0.120, 0.165, -BODY_THICK * 0.5], 0.25)
  addStrapPin([0.000, -0.295, -BODY_THICK * 0.5], Math.PI)

  // --------------------------------------------------------------------------
  // G. BACK HARDWARE (CHARCOAL-BLACK BACK: 4-BOLT HEEL, TREM COVER, 9V BOX, CONTROL PLATE)
  // --------------------------------------------------------------------------
  const backZ = -BODY_THICK - 0.0002

  for (const [bx, by] of [[-0.017, 0.044], [0.017, 0.036], [-0.017, 0.002], [0.017, 0.002]]) {
    const fer = new T.Mesh(new T.CylinderGeometry(0.0072, 0.0072, 0.002, 20), blackMetal)
    fer.rotation.x = Math.PI / 2; fer.position.set(bx, by, backZ - 0.0004)
    group.add(fer)
    const bh = new T.Mesh(new T.CylinderGeometry(0.0046, 0.0046, 0.0022, 16), darkCavity)
    bh.rotation.x = Math.PI / 2; bh.position.set(bx, by, backZ - 0.0008)
    group.add(bh)
  }

  // Floyd Rose 7-string tremolo spring cavity plate
  const tremPlate = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(0.098, 0.144, 0.008), { depth: 0.0022, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005 }),
    blackPlastic
  )
  tremPlate.position.set(0, -0.156, backZ - 0.0020)
  group.add(tremPlate)
  for (const sy of [-0.118, -0.188]) {
    const slot = new T.Mesh(new RoundedBoxGeometry(0.060, 0.0085, 0.0014, 1, 0.002), darkCavity)
    slot.position.set(0, sy, backZ - 0.0025)
    group.add(slot)
  }

  // 9V Active EMG Battery Box
  const batt = new T.Mesh(new RoundedBoxGeometry(0.066, 0.034, 0.0032, 2, 0.0022), blackPlastic)
  batt.position.set(0.004, -0.252, backZ - 0.0008)
  group.add(batt)

  // Control cavity cover plate
  const ctrlPlate = new T.Mesh(
    new T.ExtrudeGeometry(roundedRectShape(0.068, 0.104, 0.016), { depth: 0.0022, bevelEnabled: true, bevelSize: 0.0005, bevelThickness: 0.0005 }),
    blackPlastic
  )
  ctrlPlate.position.set(0.092, -0.168, backZ - 0.0020)
  ctrlPlate.rotation.z = 0.25
  group.add(ctrlPlate)

  // --------------------------------------------------------------------------
  // H. 7 GRADUATED METALLIC STRINGS
  // --------------------------------------------------------------------------
  const nutSpacing = 0.0068
  for (let i = 0; i < 7; i++) {
    const xNut = (i - 3) * nutSpacing
    const xBridge = saddleX[i]
    const zNut = fbSurfaceZ(xNut) + 0.0024
    const zBridge = 0.0132
    const r = 0.00072 - i * 0.000075
    const sMat = i < 4 ? woundStringMat : plainStringMat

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
