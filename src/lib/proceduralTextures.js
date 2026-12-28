// Pure procedural texture recipes with zero Three.js or DOM dependencies.
// Runs identically inside a Web Worker (via OffscreenCanvas) or synchronously
// on the main thread (via HTMLCanvasElement) as a graceful fallback.

export function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function lerp(a, b, t) {
  return a + (b - a) * t
}

export function smoothstep(x, min, max) {
  if (x <= min) return 0
  if (x >= max) return 1
  const t = (x - min) / (max - min)
  return t * t * (3 - 2 * t)
}

// Fast smooth 2D tileable value noise + FBM for organic micro-surface breakup
export function createNoise2D(seed, grid = 32) {
  const rand = mulberry32(seed)
  const vals = new Float32Array(grid * grid)
  for (let i = 0; i < vals.length; i++) vals[i] = rand()
  const sample = (x, y) => {
    // Wrap integer cell indices only. Fractional remainders in this loop
    // otherwise dominate the 27 noise samples per pixel of the burl.
    const ix = Math.floor(x), iy = Math.floor(y)
    const fx = x - ix, fy = y - iy
    const x0 = ix - Math.floor(ix / grid) * grid
    const y0 = iy - Math.floor(iy / grid) * grid
    const x1 = x0 + 1 === grid ? 0 : x0 + 1
    const y1 = y0 + 1 === grid ? 0 : y0 + 1
    const ux = fx * fx * (3 - 2 * fx)
    const uy = fy * fy * (3 - 2 * fy)
    const a = vals[y0 * grid + x0]
    const b = vals[y0 * grid + x1]
    const c = vals[y1 * grid + x0]
    const d = vals[y1 * grid + x1]
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy
  }
  return (u, v, octaves = 4) => {
    let sum = 0, amp = 0.5, freq = 1, norm = 0
    for (let o = 0; o < octaves; o++) {
      sum += sample(u * grid * freq, v * grid * freq) * amp
      norm += amp
      amp *= 0.5
      freq *= 2
    }
    return sum / norm
  }
}

export function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}

// Convert a grayscale height RGBA buffer into a tangent-space RGB normal map via Sobel filter.
export function heightDataToNormalRGBA(src, w, h, strength = 2.5, repeat = true, dst = new Uint8ClampedArray(w * h * 4)) {
  const stride = w * 4
  for (let y = 0; y < h; y++) {
    const row = y * stride
    const above = y ? row - stride : repeat ? (h - 1) * stride : row
    const below = y < h - 1 ? row + stride : repeat ? 0 : row
    for (let x = 0; x < stride; x += 4) {
      const left = x ? x - 4 : repeat ? stride - 4 : x
      const right = x < stride - 4 ? x + 4 : repeat ? 0 : x
      const tl = src[above + left] / 255, t = src[above + x] / 255, tr = src[above + right] / 255
      const l = src[row + left] / 255, r = src[row + right] / 255
      const bl = src[below + left] / 255, b = src[below + x] / 255, br = src[below + right] / 255

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl)
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr)

      let nx = -dx * strength
      let ny = dy * strength // Three.js OpenGL tangent-space Y+ up
      let nz = 1.0
      const invLen = 1 / Math.hypot(nx, ny, nz)
      nx *= invLen; ny *= invLen; nz *= invLen

      const idx = row + x
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255)
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255)
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255)
      dst[idx + 3] = 255
    }
  }
  return dst
}

export function heightCanvasToNormalCanvas(heightCanvas, strength = 2.5, repeat = true) {
  const w = heightCanvas.width
  const h = heightCanvas.height
  const hCtx = heightCanvas.getContext('2d')
  const src = hCtx.getImageData(0, 0, w, h).data
  const outCanvas = makeCanvas(w, h)
  const outCtx = outCanvas.getContext('2d')
  const outImg = outCtx.createImageData(w, h)
  heightDataToNormalRGBA(src, w, h, strength, repeat, outImg.data)
  outCtx.putImageData(outImg, 0, 0)
  return outCanvas
}

// ============================================================================
// SHARED PBR RECIPES (used by src/lib/materials.js across all instruments)
// ============================================================================

function generateLacquer() {
  const size = 256
  const hCanvas = makeCanvas(size, size)
  const hCtx = hCanvas.getContext('2d')
  const hImg = hCtx.createImageData(size, size)

  const rCanvas = makeCanvas(size, size)
  const rCtx = rCanvas.getContext('2d')
  const rImg = rCtx.createImageData(size, size)

  const fbm1 = createNoise2D(4011, 16)
  const fbm2 = createNoise2D(7093, 24)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size
      const n = fbm1(u, v, 3)
      const fine = fbm2(u * 2, v * 2, 2)
      const hVal = Math.round((n * 0.65 + fine * 0.35) * 255)
      const rVal = Math.round(14 + (n * 0.6 + fine * 0.4) * 22)
      const idx = (y * size + x) * 4
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hVal
      hImg.data[idx + 3] = 255
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rVal
      rImg.data[idx + 3] = 255
    }
  }
  rCtx.putImageData(rImg, 0, 0)

  const nCanvas = makeCanvas(size, size)
  const nCtx = nCanvas.getContext('2d')
  const nImg = nCtx.createImageData(size, size)
  heightDataToNormalRGBA(hImg.data, size, size, 0.45, true, nImg.data)
  nCtx.putImageData(nImg, 0, 0)

  return { normalMap: nCanvas, roughnessMap: rCanvas }
}

function generateBrushedMetal() {
  const w = 512, h = 512
  const hCanvas = makeCanvas(w, h)
  const hCtx = hCanvas.getContext('2d')
  const rCanvas = makeCanvas(w, h)
  const rCtx = rCanvas.getContext('2d')

  const rand = mulberry32(22901)
  hCtx.fillStyle = '#808080'
  hCtx.fillRect(0, 0, w, h)
  rCtx.fillStyle = '#404040'
  rCtx.fillRect(0, 0, w, h)

  for (let y = 0; y < h; y++) {
    const streak = 112 + Math.round(rand() * 32)
    hCtx.fillStyle = `rgb(${streak},${streak},${streak})`
    hCtx.fillRect(0, y, w, 1)
    const rStreak = 48 + Math.round(rand() * 34)
    rCtx.fillStyle = `rgb(${rStreak},${rStreak},${rStreak})`
    rCtx.fillRect(0, y, w, 1)
  }
  for (let i = 0; i < 1200; i++) {
    const x = rand() * w, y = rand() * h, len = 30 + rand() * 140
    const v = rand() > 0.5 ? 168 : 88
    hCtx.fillStyle = `rgba(${v},${v},${v},0.35)`
    hCtx.fillRect(x, y, len, 1)
  }

  return {
    normalMap: heightCanvasToNormalCanvas(hCanvas, 1.4, true),
    roughnessMap: rCanvas
  }
}

function generateKnurled() {
  const size = 256
  const hData = new Uint8ClampedArray(size * size * 4)
  const freq = 24
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * freq * Math.PI * 2
      const v = (y / size) * freq * Math.PI * 2
      const d1 = Math.abs(Math.sin((u + v) * 0.5))
      const d2 = Math.abs(Math.sin((u - v) * 0.5))
      const hVal = Math.round(Math.min(d1, d2) * 255)
      const idx = (y * size + x) * 4
      hData[idx] = hData[idx + 1] = hData[idx + 2] = hVal
      hData[idx + 3] = 255
    }
  }
  const nCanvas = makeCanvas(size, size)
  const nCtx = nCanvas.getContext('2d')
  const nImg = nCtx.createImageData(size, size)
  heightDataToNormalRGBA(hData, size, size, 3.2, true, nImg.data)
  nCtx.putImageData(nImg, 0, 0)
  return { normalMap: nCanvas }
}

function generatePebbled() {
  const size = 256
  const hData = new Uint8ClampedArray(size * size * 4)
  const rCanvas = makeCanvas(size, size)
  const rCtx = rCanvas.getContext('2d')
  const rImg = rCtx.createImageData(size, size)

  const fbm = createNoise2D(5519, 48)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(x / size, y / size, 3)
      const hv = Math.round(n * 255)
      const rv = Math.round(88 + n * 62)
      const idx = (y * size + x) * 4
      hData[idx] = hData[idx + 1] = hData[idx + 2] = hv
      hData[idx + 3] = 255
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv
      rImg.data[idx + 3] = 255
    }
  }
  rCtx.putImageData(rImg, 0, 0)

  const nCanvas = makeCanvas(size, size)
  const nCtx = nCanvas.getContext('2d')
  const nImg = nCtx.createImageData(size, size)
  heightDataToNormalRGBA(hData, size, size, 1.3, true, nImg.data)
  nCtx.putImageData(nImg, 0, 0)

  return { normalMap: nCanvas, roughnessMap: rCanvas }
}

const WOOD_PRESETS = {
  maple: {
    seed: 12301, base: '#e5ca9f', grainDark: [176, 134, 84], grainLight: [252, 238, 212],
    pores: 1800, poreAlpha: 0.12, baseRough: 96, poreRough: 145, normalStrength: 0.9
  },
  vintageMaple: {
    seed: 12309, base: '#d9a45c', grainDark: [152, 98, 42], grainLight: [242, 204, 132],
    pores: 2000, poreAlpha: 0.14, baseRough: 52, poreRough: 90, normalStrength: 0.7
  },
  rosewood: {
    seed: 44102, base: '#382117', grainDark: [20, 10, 6], grainLight: [96, 56, 34],
    pores: 9500, poreAlpha: 0.34, baseRough: 118, poreRough: 198, normalStrength: 2.2
  },
  ebony: {
    seed: 77319, base: '#191616', grainDark: [9, 8, 9], grainLight: [68, 52, 42],
    pores: 5200, poreAlpha: 0.24, baseRough: 102, poreRough: 174, normalStrength: 1.4
  },
  walnut: {
    seed: 90821, base: '#4c2c1e', grainDark: [26, 14, 9], grainLight: [110, 72, 46],
    pores: 8000, poreAlpha: 0.30, baseRough: 116, poreRough: 190, normalStrength: 2.0
  }
}

function generateWood(kind) {
  const w = 512, h = 1024
  const dCanvas = makeCanvas(w, h)
  const dCtx = dCanvas.getContext('2d')
  const hCanvas = makeCanvas(w, h)
  const hCtx = hCanvas.getContext('2d')
  const rCanvas = makeCanvas(w, h)
  const rCtx = rCanvas.getContext('2d')

  const p = WOOD_PRESETS[kind] || WOOD_PRESETS.maple
  const rand = mulberry32(p.seed)

  dCtx.fillStyle = p.base
  dCtx.fillRect(0, 0, w, h)
  hCtx.fillStyle = '#888888'
  hCtx.fillRect(0, 0, w, h)
  rCtx.fillStyle = `rgb(${p.baseRough},${p.baseRough},${p.baseRough})`
  rCtx.fillRect(0, 0, w, h)

  for (let i = 0; i < 280; i++) {
    const x = rand() * w
    const width = 1 + rand() * 10
    const isDark = rand() < 0.62
    const c = isDark ? p.grainDark : p.grainLight
    const a = isDark ? (0.10 + rand() * 0.22) : (0.08 + rand() * 0.16)
    dCtx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`
    dCtx.lineWidth = width
    dCtx.beginPath()
    dCtx.moveTo(x, 0)
    const d1 = (rand() - 0.5) * 20
    const d2 = (rand() - 0.5) * 20
    dCtx.bezierCurveTo(x + d1, h * 0.33, x + d2, h * 0.66, x + (rand() - 0.5) * 10, h)
    dCtx.stroke()

    const hv = isDark ? 118 : 146
    hCtx.strokeStyle = `rgba(${hv},${hv},${hv},0.22)`
    hCtx.lineWidth = width * 0.8
    hCtx.stroke()
  }

  for (let i = 0; i < p.pores; i++) {
    const px = rand() * w
    const py = rand() * h
    const len = 4 + rand() * 22
    const pw = 0.6 + rand() * 1.1
    const a = p.poreAlpha * (0.5 + rand() * 0.8)
    dCtx.fillStyle = `rgba(${p.grainDark[0]},${p.grainDark[1]},${p.grainDark[2]},${a})`
    dCtx.fillRect(px, py, pw, len)

    hCtx.fillStyle = `rgba(30,30,30,${Math.min(1, a * 1.4)})`
    hCtx.fillRect(px, py, pw, len)

    rCtx.fillStyle = `rgba(${p.poreRough},${p.poreRough},${p.poreRough},${Math.min(1, a * 1.4)})`
    rCtx.fillRect(px, py, pw, len)
  }

  return {
    map: dCanvas,
    normalMap: heightCanvasToNormalCanvas(hCanvas, p.normalStrength, true),
    roughnessMap: rCanvas
  }
}

// ============================================================================
// MODEL-SPECIFIC HEAVY PROCEDURAL RECIPES
// ============================================================================

// --- Richardson Cutlass 6 (Buckeye Burl Top, Alder Back, Roasted Flamed Maple) ---
const CUTLASS_OUTLINE_MM = [
  [-26, 72], [4, 75], [20, 68], [23, 52], [25, 28], [28, 15],
  [38, 2], [52, -3], [68, -2], [84, 5], [96, 17], [105, 32],
  [113, 48], [119, 53], [125, 49], [127, 36], [125, 18], [120, 0],
  [113, -20], [108, -42], [108, -58], [114, -84],
  [128, -116], [143, -152], [151.5, -186], [152.5, -214], [147, -242],
  [133, -266], [111, -283], [81, -295], [43, -300],
  [4, -298], [-36, -291], [-74, -278], [-106, -258], [-130, -234],
  [-145, -206], [-149, -178], [-142, -144], [-127, -104], [-109, -66],
  [-100.5, -36], [-104, -6], [-114, 28],
  [-124, 64], [-127.5, 92], [-124, 118], [-115, 136], [-106, 140],
  [-98, 133], [-96, 112], [-92, 86], [-82, 68], [-66, 56],
  [-48, 53], [-35, 60]
]
const CUTLASS_BODY_ROLL = 0.0095
const CUTLASS_BODY_MIN = { x: -0.15853627026081085, y: -0.3096298575401306 }
const CUTLASS_BODY_MAX = { x: 0.16237175464630127, y: 0.14932289719581604 }

function cutlassArmPlane(d, depth, span) {
  if (d <= 0) return 0
  const t = Math.min(1, d / span)
  return depth * t * t * (3 - 2 * t)
}

function cutlassForearmDrop(x, y) {
  const d = 0.166 - Math.hypot((x + 0.222) * 1.04, (y + 0.274) * 0.92)
  return cutlassArmPlane(d, 0.011, 0.19)
}

function cutlassRearContourLift(x, y) {
  const dBelly = 1 - Math.hypot((x + 0.192) / 0.142, (y + 0.072) / 0.172)
  const belly = 0.0165 * smoothstep(dBelly, 0.0, 0.52)
  const dHorn = 1 - Math.hypot((x - 0.058) / 0.036, (y - 0.016) / 0.034)
  const hornRelief = 0.0032 * smoothstep(dHorn, 0.0, 0.85)
  return belly + hornRelief
}

// Pure 2D closed centripetal Catmull-Rom sampler (matches THREE.CatmullRomCurve3 defaults).
function sampleClosedCatmullRom2D(outlineMm, count) {
  const m = outlineMm.length
  const pts = outlineMm.map(([x, y]) => [x * 0.001, y * 0.001])

  function evalCentripetal(p0, p1, p2, p3, t) {
    const dt0 = Math.pow(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), 0.5) || 1e-4
    const dt1 = Math.pow(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), 0.5) || 1e-4
    const dt2 = Math.pow(Math.hypot(p3[0] - p2[0], p3[1] - p2[1]), 0.5) || 1e-4
    const c = (a, b, c2, d) => {
      let t1 = (b - a) / dt0 - (c2 - a) / (dt0 + dt1) + (c2 - b) / dt1
      let t2 = (c2 - b) / dt1 - (d - b) / (dt1 + dt2) + (d - c2) / dt2
      t1 *= dt1
      t2 *= dt1
      const c0 = b
      const c1 = t1
      const c2k = -3 * b + 3 * c2 - t2 - 2 * t1
      const c3 = 2 * b - 2 * c2 + t2 + t1
      const tSq = t * t
      return c0 + c1 * t + c2k * tSq + c3 * tSq * t
    }
    return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]
  }

  function pointAt(u) {
    const p = m * u
    let i = Math.floor(p)
    let weight = p - i
    if (weight === 0 && i === m) { i = m - 1; weight = 1 }
    const p0 = pts[(i - 1 + m) % m]
    const p1 = pts[i % m]
    const p2 = pts[(i + 1) % m]
    const p3 = pts[(i + 2) % m]
    return evalCentripetal(p0, p1, p2, p3, weight)
  }

  // Arc-length table for evenly spaced points (matches getSpacedPoints(240))
  const divisions = 200
  const arc = new Float64Array(divisions + 1)
  let last = pointAt(0)
  for (let i = 1; i <= divisions; i++) {
    const cur = pointAt(i / divisions)
    arc[i] = arc[i - 1] + Math.hypot(cur[0] - last[0], cur[1] - last[1])
    last = cur
  }
  const total = arc[divisions]
  const out = []
  for (let k = 0; k < count; k++) {
    const target = (k / count) * total
    let lo = 0, hi = divisions
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (arc[mid] < target) lo = mid + 1
      else hi = mid
    }
    const i = Math.max(0, lo - 1)
    const seg = arc[i + 1] - arc[i]
    const frac = seg > 0 ? (target - arc[i]) / seg : 0
    out.push(pointAt((i + frac) / divisions))
  }
  return out
}

function buildCutlassEdgeDistanceSampler(bodyMin, bodyMax) {
  const pts = sampleClosedCatmullRom2D(CUTLASS_OUTLINE_MM, 240)
  const n = pts.length
  const poly = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    const prev = pts[(i + n - 1) % n]
    const next = pts[(i + 1) % n]
    let nx = next[1] - prev[1]
    let ny = -(next[0] - prev[0])
    const len = Math.hypot(nx, ny) || 1
    nx /= len; ny /= len
    poly[i * 2] = pts[i][0] - nx * CUTLASS_BODY_ROLL
    poly[i * 2 + 1] = pts[i][1] - ny * CUTLASS_BODY_ROLL
  }
  let maxX = -Infinity
  for (let i = 0; i < n; i++) if (poly[i * 2] > maxX) maxX = poly[i * 2]
  if (maxX < 0.155) {
    for (let i = 0; i < n; i++) {
      const prev = pts[(i + n - 1) % n]
      const next = pts[(i + 1) % n]
      let nx = next[1] - prev[1]
      let ny = -(next[0] - prev[0])
      const len = Math.hypot(nx, ny) || 1
      nx /= len; ny /= len
      poly[i * 2] = pts[i][0] + nx * CUTLASS_BODY_ROLL
      poly[i * 2 + 1] = pts[i][1] + ny * CUTLASS_BODY_ROLL
    }
  }

  const distToPoly = (px, py) => {
    let minD2 = Infinity
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const ax = poly[i * 2], ay = poly[i * 2 + 1]
      const bx = poly[j * 2], by = poly[j * 2 + 1]
      const vx = bx - ax, vy = by - ay
      const l2 = vx * vx + vy * vy
      let t = l2 > 0 ? ((px - ax) * vx + (py - ay) * vy) / l2 : 0
      if (t < 0) t = 0
      else if (t > 1) t = 1
      const dx = px - (ax + t * vx)
      const dy = py - (ay + t * vy)
      const d2 = dx * dx + dy * dy
      if (d2 < minD2) minD2 = d2
    }
    return Math.sqrt(minD2)
  }

  const gN = 256
  const grid = new Float32Array(gN * gN)
  const spanX = bodyMax.x - bodyMin.x
  const spanY = bodyMax.y - bodyMin.y
  for (let gy = 0; gy < gN; gy++) {
    const wy = bodyMin.y + (1 - gy / (gN - 1)) * spanY
    for (let gx = 0; gx < gN; gx++) {
      const wx = bodyMin.x + (gx / (gN - 1)) * spanX
      grid[gy * gN + gx] = distToPoly(wx, wy)
    }
  }

  return (u, vImg) => {
    const fx = Math.max(0, Math.min(gN - 1.001, u * (gN - 1)))
    const fy = Math.max(0, Math.min(gN - 1.001, vImg * (gN - 1)))
    const x0 = Math.floor(fx), y0 = Math.floor(fy)
    const tx = fx - x0, ty = fy - y0
    const i00 = y0 * gN + x0
    const a = grid[i00] * (1 - tx) + grid[i00 + 1] * tx
    const b = grid[i00 + gN] * (1 - tx) + grid[i00 + gN + 1] * tx
    return a * (1 - ty) + b * ty
  }
}

function generateRichardsonBody() {
  const bodyMin = CUTLASS_BODY_MIN
  const bodyMax = CUTLASS_BODY_MAX
  const sampleEdge = buildCutlassEdgeDistanceSampler(bodyMin, bodyMax)
  const spanX = bodyMax.x - bodyMin.x
  const spanY = bodyMax.y - bodyMin.y

  // 1. Majora Purple Buckeye Burl Top
  const w = 1024, h = 1024
  const dCanvas = makeCanvas(w, h)
  const ctx = dCanvas.getContext('2d')
  const hCanvas = makeCanvas(w, h)
  const hCtx = hCanvas.getContext('2d')

  const fbmA = createNoise2D(51011, 10)
  const fbmB = createNoise2D(88241, 16)
  const fbmC = createNoise2D(33907, 28)
  const fbmD = createNoise2D(19477, 8)
  const rand = mulberry32(6162022)

  const img = ctx.createImageData(w, h)
  const hImg = hCtx.createImageData(w, h)
  const dst = img.data, hDst = hImg.data
  const islandMask = new Uint8Array(w * h)

  for (let y = 0; y < h; y++) {
    const vImg = y / h
    const vUv = 1 - vImg
    const wy = bodyMin.y + vUv * spanY
    for (let x = 0; x < w; x++) {
      const u = x / w
      const wx = bodyMin.x + u * spanX

      const wx1 = fbmA(u * 1.45, vUv * 1.45, 4) - 0.5
      const wy1 = fbmB(u * 1.45 + 0.37, vUv * 1.45 + 0.19, 4) - 0.5
      const wu = u + wx1 * 0.28
      const wv = vUv + wy1 * 0.28

      const wx2 = fbmB(wu * 2.5, wv * 2.5, 4) - 0.5
      const wy2 = fbmC(wu * 2.5 + 0.23, wv * 2.5 + 0.41, 4) - 0.5
      const swirl = fbmA(wu * 3.0 + wx2 * 0.25, wv * 3.0 + wy2 * 0.25, 5)
      const fine = fbmC(wu * 7.4 + wy2 * 0.15, wv * 7.4 - wx2 * 0.15, 3)

      const voidField = fbmD(u * 1.25 + wx1 * 0.24, vUv * 1.45 + wy1 * 0.24, 4)
      const voidDetail = fbmB(u * 2.9 + wx2 * 0.18, vUv * 2.9 + wy2 * 0.18, 3)
      const centerVoidBias = 0.08 * Math.exp(-(((wx - 0.015) / 0.075) ** 2 + ((wy + 0.068) / 0.070) ** 2))
      const voidRaw = voidField * 0.72 + voidDetail * 0.28 - centerVoidBias
      const woodIsland = smoothstep(voidRaw, 0.40, 0.50)

      const ridge = Math.sin(swirl * 19.5 + fine * 5.0) * 0.5 + 0.5
      const crinkle = Math.pow(ridge * 0.60 + fine * 0.40, 1.05)
      const fissure = smoothstep(Math.abs(swirl - 0.48), 0.0, 0.045)

      const mauveMix = smoothstep(fbmB(u * 1.5 + 0.4, vUv * 1.6, 3), 0.30, 0.68)
      const violetZone = smoothstep(wy, -0.04, 0.085) * 0.65

      let r = lerp(48, 152, crinkle)
      let g = lerp(20, 82, crinkle)
      let b = lerp(62, 138, crinkle)

      const mr = lerp(72, 194, crinkle)
      const mg = lerp(36, 128, crinkle)
      const mb = lerp(52, 144, crinkle)
      r = lerp(r, mr, mauveMix * 0.76)
      g = lerp(g, mg, mauveMix * 0.76)
      b = lerp(b, mb, mauveMix * 0.76)

      r = lerp(r, r * 0.86 + 18, violetZone)
      g = lerp(g, g * 0.68, violetZone)
      b = lerp(b, Math.min(255, b * 1.28 + 26), violetZone)

      const darkFloor = 0.11 + 0.89 * (woodIsland * (0.26 + 0.74 * fissure))
      r = lerp(13, r, darkFloor)
      g = lerp(7, g, darkFloor)
      b = lerp(15, b, darkFloor)

      const edgeDist = sampleEdge(u, vImg)
      const outerViolet = 1 - smoothstep(edgeDist, 0.011, 0.034)
      const outerBlack = 1 - smoothstep(edgeDist, 0.002, 0.017)
      r = lerp(r, r * 0.64 + 14, outerViolet * 0.56)
      g = lerp(g, g * 0.40, outerViolet * 0.66)
      b = lerp(b, Math.min(255, b * 1.08 + 18), outerViolet * 0.56)

      r = lerp(r, 18, outerBlack * 0.88)
      g = lerp(g, 8, outerBlack * 0.90)
      b = lerp(b, 26, outerBlack * 0.86)

      const dropVal = cutlassForearmDrop(wx, wy)
      if (dropVal > 0.0014 && wx < -0.045 && wy < -0.085) {
        const armStrength = smoothstep(dropVal, 0.0018, 0.0056)
        const stripe = 1 - smoothstep(Math.abs(edgeDist - 0.0046), 0.00055, 0.00165)
        const reveal = armStrength * stripe
        if (reveal > 0.001) {
          const grainMod = 0.93 + fine * 0.14
          r = lerp(r, 212 * grainMod, reveal)
          g = lerp(g, 150 * grainMod, reveal)
          b = lerp(b, 94 * grainMod, reveal)
        }
      }

      const idx = (y * w + x) * 4
      dst[idx] = Math.max(0, Math.min(255, Math.round(r)))
      dst[idx + 1] = Math.max(0, Math.min(255, Math.round(g)))
      dst[idx + 2] = Math.max(0, Math.min(255, Math.round(b)))
      dst[idx + 3] = 255

      islandMask[y * w + x] = woodIsland > 0.45 && edgeDist > 0.015 ? 1 : 0

      const hv = Math.round(128 + (crinkle - 0.5) * 20 * woodIsland * fissure)
      hDst[idx] = hDst[idx + 1] = hDst[idx + 2] = hv
      hDst[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  hCtx.putImageData(hImg, 0, 0)

  for (let cl = 0; cl < 52; cl++) {
    const cu = 0.08 + rand() * 0.84
    const cv = 0.08 + rand() * 0.84
    const px0 = Math.floor(cu * w), py0 = Math.floor(cv * h)
    if (!islandMask[py0 * w + px0]) continue
    const clusterR = 0.032 + rand() * 0.068
    const eyes = 6 + Math.floor(rand() * 9)
    const warmCluster = rand() < 0.65
    for (let e = 0; e < eyes; e++) {
      const a = rand() * Math.PI * 2
      const dist = Math.sqrt(rand()) * clusterR
      const cx = (cu + Math.cos(a) * dist) * w
      const cy = (cv + Math.sin(a) * dist) * h
      const ix = Math.max(0, Math.min(w - 1, Math.floor(cx)))
      const iy = Math.max(0, Math.min(h - 1, Math.floor(cy)))
      if (!islandMask[iy * w + ix]) continue
      const er = 2.6 + rand() * 7.2

      const grad = ctx.createRadialGradient(cx, cy, 0.4, cx, cy, er)
      grad.addColorStop(0.00, 'rgba(11, 5, 14, 0.90)')
      grad.addColorStop(0.35, warmCluster ? 'rgba(196, 134, 152, 0.52)' : 'rgba(168, 114, 174, 0.46)')
      grad.addColorStop(0.72, 'rgba(34, 14, 38, 0.28)')
      grad.addColorStop(1.00, 'rgba(34, 14, 38, 0.0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.ellipse(cx, cy, er, er * (0.62 + rand() * 0.52), rand() * Math.PI, 0, Math.PI * 2)
      ctx.fill()

      hCtx.fillStyle = 'rgba(84, 84, 84, 0.22)'
      hCtx.beginPath()
      hCtx.arc(cx, cy, er * 0.40, 0, Math.PI * 2)
      hCtx.fill()
    }
  }
  const burlNormal = heightCanvasToNormalCanvas(hCanvas, 0.45, false)

  // 2. Translucent Majora Purple Alder Back & Sides
  const bCanvas = makeCanvas(w, h)
  const bCtx = bCanvas.getContext('2d')
  const bhCanvas = makeCanvas(w, h)
  const bhCtx = bhCanvas.getContext('2d')

  const fbmGrain = createNoise2D(71429, 10)
  const fbmFine = createNoise2D(91253, 28)
  const bRand = mulberry32(8092024)

  const bImg = bCtx.createImageData(w, h)
  const bhImg = bhCtx.createImageData(w, h)
  const bDst = bImg.data, bhDst = bhImg.data

  for (let y = 0; y < h; y++) {
    const vImg = y / h
    const vUv = 1 - vImg
    const wy = bodyMin.y + vUv * spanY
    for (let x = 0; x < w; x++) {
      const u = x / w
      const wx = bodyMin.x + u * spanX

      const liftVal = cutlassRearContourLift(wx, wy)
      const warp = (fbmGrain(u * 1.2, vUv * 0.55, 3) - 0.5) * 0.055
      const broadRibbon = Math.sin((u * 9.5 + warp * 4.5) * Math.PI) * 0.5 + 0.5
      const midFiber = fbmGrain(u * 3.0 + warp, vUv * 0.25, 3)
      const fineFiber = fbmFine(u * 8.5 + warp * 1.5, vUv * 0.35, 2)

      const bellyCoord = Math.hypot((wx + 0.205) / 0.145, (wy + 0.068) / 0.175)
      const ringWave = Math.sin(bellyCoord * 15.0 + liftVal * 150.0 + warp * 5.0) * 0.5 + 0.5
      const ringArch = Math.pow(ringWave, 1.35)

      const contourMask = smoothstep(liftVal, 0.0004, 0.0055)
      const flatGrain = 0.72 + broadRibbon * 0.12 + midFiber * 0.18 + fineFiber * 0.08
      const contourGrain = 0.50 + ringArch * 0.50 + fineFiber * 0.08
      const grainShade = lerp(flatGrain, contourGrain, contourMask * 0.90)

      let r = 152 * grainShade
      let g = 20 * grainShade
      let b = 96 * grainShade

      const bevelTone = contourMask * (0.48 + 0.44 * ringArch)
      r = lerp(r, 162 * grainShade, bevelTone)
      g = lerp(g, 66 * grainShade, bevelTone)
      b = lerp(b, 86 * grainShade, bevelTone)

      const plankShift = u > 0.505 ? 0.95 : 1.03
      r *= plankShift; g *= plankShift; b *= plankShift

      const edgeDist = sampleEdge(u, vImg)
      const outerBurst = 1 - smoothstep(edgeDist, 0.015, 0.044)
      const deepRim = 1 - smoothstep(edgeDist, 0.004, 0.022)

      r = lerp(r, r * 0.44, outerBurst * 0.76)
      g = lerp(g, g * 0.22, outerBurst * 0.82)
      b = lerp(b, b * 0.54, outerBurst * 0.70)

      r = lerp(r, 14, deepRim * 0.92)
      g = lerp(g, 3, deepRim * 0.94)
      b = lerp(b, 19, deepRim * 0.90)

      const idx = (y * w + x) * 4
      bDst[idx] = Math.max(0, Math.min(255, Math.round(r)))
      bDst[idx + 1] = Math.max(0, Math.min(255, Math.round(g)))
      bDst[idx + 2] = Math.max(0, Math.min(255, Math.round(b)))
      bDst[idx + 3] = 255

      const hv = Math.round(128 + (grainShade - 0.86) * 14)
      bhDst[idx] = bhDst[idx + 1] = bhDst[idx + 2] = hv
      bhDst[idx + 3] = 255
    }
  }
  bCtx.putImageData(bImg, 0, 0)

  for (let i = 0; i < 3600; i++) {
    const px = bRand() * w
    const py = bRand() * h
    const len = 8 + bRand() * 28
    bCtx.fillStyle = `rgba(26, 3, 20, ${0.05 + bRand() * 0.10})`
    bCtx.fillRect(px, py, 0.85, len)
  }

  const backNormalCanvas = makeCanvas(w, h)
  const bnCtx = backNormalCanvas.getContext('2d')
  const bnImg = bnCtx.createImageData(w, h)
  heightDataToNormalRGBA(bhImg.data, w, h, 0.25, false, bnImg.data)
  bnCtx.putImageData(bnImg, 0, 0)

  return {
    burlMap: dCanvas,
    burlNormal: burlNormal,
    backMap: bCanvas,
    backNormal: backNormalCanvas
  }
}

function generateRoastedFlamedMaple({ base, lightRgb, darkRgb, seed }) {
  const w = 512, h = 1024
  const dCanvas = makeCanvas(w, h)
  const ctx = dCanvas.getContext('2d')
  const hCanvas = makeCanvas(w, h)
  const hCtx = hCanvas.getContext('2d')
  const rand = mulberry32(seed)

  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  hCtx.fillStyle = '#808080'
  hCtx.fillRect(0, 0, w, h)

  for (let y = 0; y < h; y += 2) {
    const wave =
      Math.sin(y * 0.165) * 0.56 +
      Math.sin(y * 0.34 + 1.1) * 0.28 +
      Math.cos(y * 0.075 + 0.4) * 0.16
    const bend = Math.sin(y * 0.028) * 10
    ctx.strokeStyle = wave > 0
      ? `rgba(${lightRgb[0]}, ${lightRgb[1]}, ${lightRgb[2]}, ${wave * 0.48})`
      : `rgba(${darkRgb[0]}, ${darkRgb[1]}, ${darkRgb[2]}, ${-wave * 0.52})`
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.quadraticCurveTo(w * 0.5, y + bend, w, y + 4)
    ctx.stroke()

    const hv = Math.round(128 + wave * 24)
    hCtx.strokeStyle = `rgb(${hv},${hv},${hv})`
    hCtx.lineWidth = 2.4
    hCtx.stroke()
  }

  for (let i = 0; i < 340; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.45
      ? `rgba(${darkRgb[0]}, ${darkRgb[1]}, ${darkRgb[2]}, ${0.07 + rand() * 0.13})`
      : `rgba(${lightRgb[0]}, ${lightRgb[1]}, ${lightRgb[2]}, ${0.06 + rand() * 0.11})`
    ctx.lineWidth = 0.65 + rand() * 1.5
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 10, h * 0.35, x + (rand() - 0.5) * 10, h * 0.7, x, h)
    ctx.stroke()
  }

  return {
    map: dCanvas,
    normalMap: heightCanvasToNormalCanvas(hCanvas, 0.75, true)
  }
}

// --- Godin Multiac ACS (Cedar Top + Chambered Mahogany) ---
function generateGodinCedarTop() {
  const w = 1024, h = 1024
  const dCanvas = makeCanvas(w, h)
  const ctx = dCanvas.getContext('2d')
  const hCanvas = makeCanvas(w, h)
  const hCtx = hCanvas.getContext('2d')
  const rand = mulberry32(8073226)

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

  const img = ctx.getImageData(0, 0, w, h)
  const hImg = hCtx.getImageData(0, 0, w, h)
  const d = img.data, hd = hImg.data

  for (let y = 0; y < h; y++) {
    const v = y / h
    for (let x = 0; x < w; x++) {
      const u = x / w
      const distCenter = Math.abs(u - 0.49)
      const sideSign = u < 0.49 ? -1 : 1
      const archCenter = sideSign < 0 ? 0.19 : 0.80
      const dx = (u - archCenter) * 6.4
      const dy = (v - (sideSign < 0 ? 0.62 : 0.44)) * 2.2
      const radial = Math.sqrt(dx * dx + dy * dy * 0.42)
      const wobble = Math.sin(v * 9.5 + u * 5.0) * 0.08 + Math.cos(v * 21.0 - u * 7.0) * 0.03

      const straightPhase = u * 115 + Math.sin(v * 5.2 + u * 4) * 1.2
      const cathedralPhase = (radial + wobble) * 16.5
      const blend = smoothstep(distCenter, 0.08, 0.24)

      const straightRing = Math.pow(0.5 + 0.5 * Math.sin(straightPhase), 3.0)
      const catRing = Math.pow(0.5 + 0.5 * Math.sin(cathedralPhase), 4.5)
      const grain = straightRing * (1 - blend * 0.55) * 0.52 + catRing * blend * 0.92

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

  ctx.fillStyle = 'rgba(130, 82, 34, 0.14)'
  ctx.fillRect(w * 0.49 - 0.8, 0, 1.6, h)

  const nCanvas = makeCanvas(w, h)
  const nCtx = nCanvas.getContext('2d')
  const nImg = nCtx.createImageData(w, h)
  heightDataToNormalRGBA(hd, w, h, 0.9, false, nImg.data)
  nCtx.putImageData(nImg, 0, 0)

  return { map: dCanvas, normalMap: nCanvas }
}

function generateGodinMahogany() {
  const w = 1024, h = 1024
  const dCanvas = makeCanvas(w, h)
  const ctx = dCanvas.getContext('2d')
  const hCanvas = makeCanvas(w, h)
  const hCtx = hCanvas.getContext('2d')
  const rand = mulberry32(200845)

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

  return {
    map: dCanvas,
    normalMap: heightCanvasToNormalCanvas(hCanvas, 1.4, true)
  }
}

// --- Ibanez LHM1 (Flamed Emerald Top + Open-Pore Nyatoh Back) ---
function generateLhm1FlamedTop() {
  const w = 1024, h = 1024
  const diffCanvas = makeCanvas(w, h)
  const ctx = diffCanvas.getContext('2d')
  const bumpCanvas = makeCanvas(w, h)
  const bCtx = bumpCanvas.getContext('2d')
  const rand = mulberry32(104729)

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

  for (let y = 0; y < h; y += 2) {
    const tY = y / h
    const lightGain = lerp(0.14, 0.055, smoothstep(tY, 0.35, 0.72))
    const darkGain = lerp(0.16, 0.24, smoothstep(tY, 0.25, 0.75))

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

  ctx.fillStyle = 'rgba(6, 26, 12, 0.12)'
  ctx.fillRect(w / 2 - 0.8, 0, 1.6, h)

  return {
    map: diffCanvas,
    normalMap: heightCanvasToNormalCanvas(bumpCanvas, 1.35, false)
  }
}

function generateLhm1NyatohBack() {
  const w = 1024, h = 1024
  const diffCanvas = makeCanvas(w, h)
  const ctx = diffCanvas.getContext('2d')
  const bumpCanvas = makeCanvas(w, h)
  const bCtx = bumpCanvas.getContext('2d')
  const rand = mulberry32(88317)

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

  const bData = bCtx.getImageData(0, 0, w, h).data
  const nCanvas = makeCanvas(w, h)
  const nCtx = nCanvas.getContext('2d')
  const nImg = nCtx.createImageData(w, h)
  heightDataToNormalRGBA(bData, w, h, 2.35, true, nImg.data)
  nCtx.putImageData(nImg, 0, 0)

  const rCanvas = makeCanvas(w, h)
  const rCtx = rCanvas.getContext('2d')
  const rImg = rCtx.createImageData(w, h)
  for (let i = 0; i < bData.length; i += 4) {
    const pore = 1 - bData[i] / 255
    const rv = Math.round(92 + pore * 118)
    rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rv
    rImg.data[i + 3] = 255
  }
  rCtx.putImageData(rImg, 0, 0)

  return { map: diffCanvas, normalMap: nCanvas, roughnessMap: rCanvas }
}

// --- Gibson Les Paul BFG (Cherry Flamed Top + Mahogany Back) ---
function generateBfgCherryTop() {
  const w = 1024, h = 1024
  const dCanvas = makeCanvas(w, h)
  const ctx = dCanvas.getContext('2d')
  const hCanvas = makeCanvas(w, h)
  const hCtx = hCanvas.getContext('2d')
  const rand = mulberry32(200708)

  const rad = ctx.createRadialGradient(w * 0.50, h * 0.54, w * 0.08, w * 0.50, h * 0.54, w * 0.52)
  rad.addColorStop(0.00, '#c9383c')
  rad.addColorStop(0.55, '#be3338')
  rad.addColorStop(0.78, '#c65054')
  rad.addColorStop(0.92, '#c87774')
  rad.addColorStop(1.00, '#d29e8c')
  ctx.fillStyle = rad
  ctx.fillRect(0, 0, w, h)

  hCtx.fillStyle = '#808080'
  hCtx.fillRect(0, 0, w, h)

  for (let y = 0; y < h; y += 2) {
    const tY = y / h
    const waveL =
      Math.sin(y * 0.135) * 0.50 +
      Math.sin(y * 0.275 + 1.4) * 0.30 +
      Math.cos(y * 0.068 + 0.3) * 0.20
    const waveR =
      Math.sin(y * 0.132 + 0.7) * 0.50 +
      Math.sin(y * 0.268 + 2.6) * 0.30 +
      Math.cos(y * 0.071 + 1.9) * 0.20

    for (let side = 0; side < 2; side++) {
      const val = side === 0 ? waveL : waveR
      const x0 = side === 0 ? 0 : w / 2
      const bw = w / 2
      const bend = Math.sin(y * 0.025 + side * 1.9) * 14
      const slant = side === 0 ? -10 : 10

      if (val > 0) {
        const a = Math.pow(val, 1.15) * (0.34 + 0.08 * Math.sin(tY * Math.PI))
        ctx.strokeStyle = `rgba(255, 224, 198, ${a})`
      } else {
        ctx.strokeStyle = `rgba(116, 16, 22, ${-val * 0.38})`
      }
      ctx.lineWidth = 2.8
      ctx.beginPath()
      ctx.moveTo(x0, y)
      ctx.quadraticCurveTo(x0 + bw * 0.5, y + bend, x0 + bw, y + slant)
      ctx.stroke()

      const hv = Math.round(128 + val * 36)
      hCtx.strokeStyle = `rgb(${hv},${hv},${hv})`
      hCtx.lineWidth = 2.6
      hCtx.stroke()
    }
  }

  for (let r = 80; r < 560; r += 11) {
    ctx.strokeStyle = 'rgba(255, 232, 214, 0.075)'
    ctx.lineWidth = 2.0
    ctx.beginPath()
    ctx.ellipse(w * 0.50, h * 0.62, r * 0.92, r * 1.05, 0, 0, Math.PI * 2)
    ctx.stroke()

    hCtx.strokeStyle = 'rgba(182, 182, 182, 0.34)'
    hCtx.lineWidth = 2.2
    hCtx.beginPath()
    hCtx.ellipse(w * 0.50, h * 0.62, r * 0.92, r * 1.05, 0, 0, Math.PI * 2)
    hCtx.stroke()
  }

  for (let i = 0; i < 650; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.45
      ? `rgba(128, 28, 28, ${0.05 + rand() * 0.08})`
      : `rgba(255, 232, 206, ${0.04 + rand() * 0.07})`
    ctx.lineWidth = 0.7 + rand() * 1.4
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 14, h * 0.33, x + (rand() - 0.5) * 14, h * 0.66, x, h)
    ctx.stroke()
  }

  const wear = ctx.createRadialGradient(w * 0.14, h * 0.68, 10, w * 0.18, h * 0.68, w * 0.24)
  wear.addColorStop(0.0, 'rgba(226, 204, 186, 0.32)')
  wear.addColorStop(0.55, 'rgba(220, 186, 174, 0.12)')
  wear.addColorStop(1.0, 'rgba(220, 186, 174, 0.0)')
  ctx.fillStyle = wear
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = 'rgba(105, 26, 24, 0.28)'
  ctx.fillRect(w * 0.5 - 0.9, 0, 1.8, h)

  return {
    map: dCanvas,
    normalMap: heightCanvasToNormalCanvas(hCanvas, 1.55, false)
  }
}

function generateBfgMahogany() {
  const w = 1024, h = 1024
  const dCanvas = makeCanvas(w, h)
  const ctx = dCanvas.getContext('2d')
  const hCanvas = makeCanvas(w, h)
  const hCtx = hCanvas.getContext('2d')
  const rand = mulberry32(990708)

  ctx.fillStyle = '#3c251c'
  ctx.fillRect(0, 0, w, h)
  hCtx.fillStyle = '#848484'
  hCtx.fillRect(0, 0, w, h)

  for (let i = 0; i < 380; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.45
      ? `rgba(22, 12, 8, ${0.14 + rand() * 0.22})`
      : `rgba(88, 52, 36, ${0.10 + rand() * 0.16})`
    ctx.lineWidth = 1.5 + rand() * 11
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 18, h * 0.33, x + (rand() - 0.5) * 18, h * 0.66, x, h)
    ctx.stroke()
  }
  for (let i = 0; i < 12000; i++) {
    const px = rand() * w, py = rand() * h, len = 4 + rand() * 22
    const a = 0.16 + rand() * 0.30
    ctx.fillStyle = `rgba(18, 9, 6, ${a})`
    ctx.fillRect(px, py, 0.85, len)
    hCtx.fillStyle = `rgba(38, 38, 38, ${a})`
    hCtx.fillRect(px, py, 0.85, len)
  }

  return {
    map: dCanvas,
    normalMap: heightCanvasToNormalCanvas(hCanvas, 1.9, true)
  }
}

// --- Córdoba Stage (Wine Burst Flamed Top + Chambered Mahogany) ---
function generateCordobaWineBurst() {
  const w = 1024, h = 1024
  const dCanvas = makeCanvas(w, h)
  const ctx = dCanvas.getContext('2d')
  const hCanvas = makeCanvas(w, h)
  const hCtx = hCanvas.getContext('2d')
  const rand = mulberry32(65022)

  const rad = ctx.createRadialGradient(w * 0.50, h * 0.56, w * 0.05, w * 0.50, h * 0.54, w * 0.54)
  rad.addColorStop(0.00, '#a62632')
  rad.addColorStop(0.32, '#861b26')
  rad.addColorStop(0.62, '#500d17')
  rad.addColorStop(0.84, '#21060b')
  rad.addColorStop(1.00, '#0c0305')
  ctx.fillStyle = rad
  ctx.fillRect(0, 0, w, h)

  hCtx.fillStyle = '#808080'
  hCtx.fillRect(0, 0, w, h)

  for (let y = 0; y < h; y += 2) {
    const waveL = Math.sin(y * 0.11) * 0.52 + Math.sin(y * 0.24 + 1.1) * 0.30 + Math.cos(y * 0.05) * 0.18
    const waveR = Math.sin(y * 0.108 + 0.5) * 0.52 + Math.sin(y * 0.235 + 2.2) * 0.30 + Math.cos(y * 0.052 + 1.2) * 0.18
    for (let side = 0; side < 2; side++) {
      const val = side === 0 ? waveL : waveR
      const x0 = side === 0 ? 0 : w / 2
      const bw = w / 2
      const bend = Math.sin(y * 0.02 + side * 1.4) * 8
      ctx.strokeStyle = val > 0
        ? `rgba(255, 182, 162, ${val * 0.14})`
        : `rgba(12, 2, 4, ${-val * 0.28})`
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(x0, y)
      ctx.quadraticCurveTo(x0 + bw * 0.5, y + bend, x0 + bw, y + (side === 0 ? -3 : 3))
      ctx.stroke()

      const hv = Math.round(128 + val * 26)
      hCtx.strokeStyle = `rgb(${hv},${hv},${hv})`
      hCtx.lineWidth = 2.2
      hCtx.stroke()
    }
  }

  for (let i = 0; i < 600; i++) {
    const x = rand() * w
    ctx.strokeStyle = rand() > 0.4 ? `rgba(14, 2, 4, ${0.04 + rand() * 0.08})` : `rgba(255, 200, 180, ${0.02 + rand() * 0.04})`
    ctx.lineWidth = 0.7 + rand() * 1.3
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 12, h * 0.33, x + (rand() - 0.5) * 12, h * 0.66, x, h)
    ctx.stroke()
  }

  ctx.fillStyle = 'rgba(15, 2, 4, 0.18)'
  ctx.fillRect(w / 2 - 0.8, 0, 1.6, h)

  return {
    map: dCanvas,
    normalMap: heightCanvasToNormalCanvas(hCanvas, 1.15, false)
  }
}

function generateCordobaMahogany() {
  const w = 1024, h = 1024
  const dCanvas = makeCanvas(w, h)
  const ctx = dCanvas.getContext('2d')
  const hCanvas = makeCanvas(w, h)
  const hCtx = hCanvas.getContext('2d')
  const rCanvas = makeCanvas(w, h)
  const rCtx = rCanvas.getContext('2d')
  const rand = mulberry32(44812)

  ctx.fillStyle = '#471e16'
  ctx.fillRect(0, 0, w, h)
  hCtx.fillStyle = '#888888'
  hCtx.fillRect(0, 0, w, h)
  rCtx.fillStyle = '#525252'
  rCtx.fillRect(0, 0, w, h)

  for (let i = 0; i < 420; i++) {
    const x = rand() * w
    const width = 1.5 + rand() * 12
    const pick = rand()
    ctx.strokeStyle = pick < 0.5
      ? `rgba(38, 13, 9, ${0.14 + rand() * 0.22})`
      : pick < 0.82
        ? `rgba(104, 46, 30, ${0.10 + rand() * 0.18})`
        : `rgba(148, 74, 46, ${0.07 + rand() * 0.12})`
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.bezierCurveTo(x + (rand() - 0.5) * 18, h * 0.33, x + (rand() - 0.5) * 18, h * 0.66, x, h)
    ctx.stroke()
  }

  for (let i = 0; i < 12000; i++) {
    const px = rand() * w, py = rand() * h, len = 4 + rand() * 24, pw = 0.6 + rand() * 1.1
    const a = 0.18 + rand() * 0.34
    ctx.fillStyle = `rgba(22, 7, 5, ${a})`
    ctx.fillRect(px, py, pw, len)
    hCtx.fillStyle = `rgba(34, 34, 34, ${a})`
    hCtx.fillRect(px, py, pw, len)
    rCtx.fillStyle = `rgba(170, 170, 170, ${a})`
    rCtx.fillRect(px, py, pw, len)
  }

  return {
    map: dCanvas,
    normalMap: heightCanvasToNormalCanvas(hCanvas, 2.0, true),
    roughnessMap: rCanvas
  }
}

// --- Ibanez Iceman ICT700 Rosewood ---
function generateIcemanRosewood() {
  const rand = mulberry32(700)
  const w = 1024, h = 1024
  const diffCanvas = makeCanvas(w, h)
  const dCtx = diffCanvas.getContext('2d')
  const bumpCanvas = makeCanvas(w, h)
  const bCtx = bumpCanvas.getContext('2d')

  dCtx.fillStyle = '#332016'
  dCtx.fillRect(0, 0, w, h)
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, w, h)

  for (let i = 0; i < 420; i++) {
    const x = rand() * w
    const width = 1 + rand() * 14
    const shade = rand()
    if (shade < 0.45) {
      dCtx.fillStyle = `rgba(22, 11, 7, ${0.18 + rand() * 0.32})`
    } else if (shade < 0.82) {
      dCtx.fillStyle = `rgba(76, 46, 28, ${0.16 + rand() * 0.28})`
    } else {
      dCtx.fillStyle = `rgba(104, 66, 40, ${0.12 + rand() * 0.18})`
    }
    dCtx.beginPath()
    dCtx.moveTo(x, 0)
    const drift1 = (rand() - 0.5) * 24
    const drift2 = (rand() - 0.5) * 24
    dCtx.bezierCurveTo(x + drift1, h * 0.33, x + drift2, h * 0.66, x + (rand() - 0.5) * 16, h)
    dCtx.lineWidth = width
    dCtx.strokeStyle = dCtx.fillStyle
    dCtx.stroke()
  }

  for (let i = 0; i < 9000; i++) {
    const px = rand() * w
    const py = rand() * h
    const len = 4 + rand() * 24
    const pw = 0.6 + rand() * 1.1
    dCtx.fillStyle = `rgba(15, 8, 5, ${0.25 + rand() * 0.35})`
    dCtx.fillRect(px, py, pw, len)
    bCtx.fillStyle = `rgba(20, 20, 20, ${0.35 + rand() * 0.4})`
    bCtx.fillRect(px, py, pw, len)
  }

  return { map: diffCanvas, bumpMap: bumpCanvas }
}

// ============================================================================
// RECIPE REGISTRY & INSTRUMENT MAPPINGS
// ============================================================================

export const SHARED_RECIPE_KEYS = new Set([
  'lacquer',
  'brushedMetal',
  'knurled',
  'pebbled',
  'wood:maple',
  'wood:vintageMaple',
  'wood:rosewood',
  'wood:ebony',
  'wood:walnut'
])

export const RECIPES = {
  lacquer: generateLacquer,
  brushedMetal: generateBrushedMetal,
  knurled: generateKnurled,
  pebbled: generatePebbled,
  'wood:maple': () => generateWood('maple'),
  'wood:vintageMaple': () => generateWood('vintageMaple'),
  'wood:rosewood': () => generateWood('rosewood'),
  'wood:ebony': () => generateWood('ebony'),
  'wood:walnut': () => generateWood('walnut'),
  'richardson:body': generateRichardsonBody,
  'richardson:roastedBoard': () => generateRoastedFlamedMaple({
    base: '#b37141', lightRgb: [240, 178, 114], darkRgb: [78, 38, 18], seed: 42117
  }),
  'richardson:roastedNeck': () => generateRoastedFlamedMaple({
    base: '#c98956', lightRgb: [248, 198, 140], darkRgb: [108, 56, 26], seed: 42199
  }),
  'godin:cedarTop': generateGodinCedarTop,
  'godin:mahogany': generateGodinMahogany,
  'lhm1:flamedTop': generateLhm1FlamedTop,
  'lhm1:nyatohBack': generateLhm1NyatohBack,
  'bfg:cherryTop': generateBfgCherryTop,
  'bfg:mahogany': generateBfgMahogany,
  'cordoba:wineBurst': generateCordobaWineBurst,
  'cordoba:mahogany': generateCordobaMahogany,
  'iceman:rosewood': generateIcemanRosewood
}

// Ordered recipe dependencies per instrument id (shared + model-specific).
export const INSTRUMENT_RECIPES = {
  jp7: ['lacquer', 'wood:maple', 'wood:rosewood'],
  'kiesel-zeus': ['lacquer', 'brushedMetal', 'knurled', 'pebbled', 'wood:ebony', 'wood:maple'],
  rc7x: ['knurled', 'pebbled', 'wood:maple', 'brushedMetal'],
  rg752m: ['lacquer', 'knurled', 'brushedMetal', 'pebbled', 'wood:maple'],
  ict700: ['lacquer', 'iceman:rosewood'],
  pgm301: ['lacquer', 'knurled', 'brushedMetal', 'pebbled', 'wood:maple'],
  lhm1: ['lacquer', 'knurled', 'brushedMetal', 'pebbled', 'lhm1:flamedTop', 'lhm1:nyatohBack'],
  rg550: ['lacquer', 'knurled', 'brushedMetal', 'pebbled', 'wood:maple'],
  s1xxv: ['lacquer', 'knurled', 'brushedMetal', 'pebbled', 'wood:rosewood'],
  'yjm-white': ['lacquer', 'brushedMetal', 'pebbled', 'wood:vintageMaple'],
  'yjm-red': ['lacquer', 'brushedMetal', 'pebbled', 'wood:vintageMaple'],
  'charvel-1989': ['lacquer', 'knurled', 'brushedMetal', 'pebbled', 'wood:rosewood', 'wood:vintageMaple'],
  'les-paul-bfg': ['brushedMetal', 'pebbled', 'wood:rosewood', 'wood:walnut', 'bfg:cherryTop', 'bfg:mahogany'],
  'richardson-cutlass-6': [
    'lacquer', 'knurled', 'brushedMetal', 'pebbled',
    'richardson:body', 'richardson:roastedBoard', 'richardson:roastedNeck'
  ],
  'cordoba-stage': ['lacquer', 'brushedMetal', 'wood:rosewood', 'wood:walnut', 'cordoba:wineBurst', 'cordoba:mahogany'],
  'godin-acs': ['brushedMetal', 'wood:rosewood', 'wood:ebony', 'godin:cedarTop', 'godin:mahogany']
}

export function runRecipe(key) {
  const fn = RECIPES[key]
  if (!fn) throw new Error(`Unknown procedural texture recipe "${key}"`)
  return fn()
}
