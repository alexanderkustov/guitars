import * as T from 'three'

// ============================================================================
// PBR MATERIAL & PROCEDURAL TEXTURE FORGE
// Inspired by high-end studio rendering & Afterlight's surface pipeline:
// - Matte albedo separated cleanly from specular/roughness response
// - True tangent-space RGB normal maps computed via Sobel gradient filter
// - Paired micro-roughness maps so pores, brushed grooves, and polish break up
//   flat CG speculars into photographic reflections
// - View-dependent anisotropic Flamed Maple chatoyance shader (onBeforeCompile)
// - Grounded contact-shadow AO decals for bridges, pickups, knobs & guards
// ============================================================================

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

// Convert a grayscale height canvas (or Float32Array) into a true tangent-space RGB Normal Map via Sobel filter
export function heightCanvasToNormalTexture(heightCanvas, strength = 2.5, repeat = true) {
  const w = heightCanvas.width
  const h = heightCanvas.height
  const hCtx = heightCanvas.getContext('2d')
  const src = hCtx.getImageData(0, 0, w, h).data

  const outCanvas = document.createElement('canvas')
  outCanvas.width = w
  outCanvas.height = h
  const outCtx = outCanvas.getContext('2d')
  const outImg = outCtx.createImageData(w, h)
  const dst = outImg.data

  // Sobel needs only the adjacent rows and columns. Wrap or clamp once
  // at each edge instead of doing modulo operations for every tap.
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
  outCtx.putImageData(outImg, 0, 0)

  const tex = new T.CanvasTexture(outCanvas)
  if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 8
  return tex
}

// Cached shared micro-surface maps (built once lazily, shared across all 13 guitars!)
const cache = {}

// 1. Subtle automotive/luthier clearcoat micro-orange-peel normal & polish roughness map
export function getLacquerMicroMaps() {
  if (cache.lacquer) return cache.lacquer
  const size = 256
  const hCanvas = document.createElement('canvas')
  hCanvas.width = hCanvas.height = size
  const hCtx = hCanvas.getContext('2d')
  const hImg = hCtx.createImageData(size, size)

  const rCanvas = document.createElement('canvas')
  rCanvas.width = rCanvas.height = size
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
      // Micro-roughness variation between ~0.04 and ~0.12 (very subtle hand-buffed lacquer!)
      const rVal = Math.round(14 + (n * 0.6 + fine * 0.4) * 22)
      const idx = (y * size + x) * 4
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hVal
      hImg.data[idx + 3] = 255
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rVal
      rImg.data[idx + 3] = 255
    }
  }
  hCtx.putImageData(hImg, 0, 0)
  rCtx.putImageData(rImg, 0, 0)

  const normalMap = heightCanvasToNormalTexture(hCanvas, 0.45, true)
  normalMap.repeat.set(3, 3)

  const roughnessMap = new T.CanvasTexture(rCanvas)
  roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping
  roughnessMap.repeat.set(3, 3)
  roughnessMap.anisotropy = 4

  return (cache.lacquer = { normalMap, roughnessMap })
}

// 2. Anisotropic brushed metal micro-groove normal + roughness maps
export function getBrushedMetalMaps() {
  if (cache.brushedMetal) return cache.brushedMetal
  const w = 512, h = 512
  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rCanvas = document.createElement('canvas')
  rCanvas.width = w; rCanvas.height = h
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

  const normalMap = heightCanvasToNormalTexture(hCanvas, 1.4, true)
  const roughnessMap = new T.CanvasTexture(rCanvas)
  roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping
  roughnessMap.anisotropy = 8

  return (cache.brushedMetal = { normalMap, roughnessMap })
}

// 3. Knurled metal pattern (for dome volume/tone knobs!)
export function getKnurledMetalNormalMap() {
  if (cache.knurled) return cache.knurled
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(size, size)

  const freq = 24
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * freq * Math.PI * 2
      const v = (y / size) * freq * Math.PI * 2
      // Diamond pyramid knurling
      const d1 = Math.abs(Math.sin((u + v) * 0.5))
      const d2 = Math.abs(Math.sin((u - v) * 0.5))
      const hVal = Math.round(Math.min(d1, d2) * 255)
      const idx = (y * size + x) * 4
      img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = hVal
      img.data[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  const normalMap = heightCanvasToNormalTexture(canvas, 3.2, true)
  normalMap.repeat.set(2, 1)
  return (cache.knurled = normalMap)
}

// 4. Fine pebbled ABS plastic / pickguard / cavity plate normal + roughness maps
export function getPebbledPlasticMaps() {
  if (cache.pebbled) return cache.pebbled
  const size = 256
  const hCanvas = document.createElement('canvas')
  hCanvas.width = hCanvas.height = size
  const hCtx = hCanvas.getContext('2d')
  const hImg = hCtx.createImageData(size, size)

  const rCanvas = document.createElement('canvas')
  rCanvas.width = rCanvas.height = size
  const rCtx = rCanvas.getContext('2d')
  const rImg = rCtx.createImageData(size, size)

  const fbm = createNoise2D(5519, 48)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(x / size, y / size, 3)
      const hv = Math.round(n * 255)
      const rv = Math.round(88 + n * 62)
      const idx = (y * size + x) * 4
      hImg.data[idx] = hImg.data[idx + 1] = hImg.data[idx + 2] = hv
      hImg.data[idx + 3] = 255
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv
      rImg.data[idx + 3] = 255
    }
  }
  hCtx.putImageData(hImg, 0, 0)
  rCtx.putImageData(rImg, 0, 0)

  const normalMap = heightCanvasToNormalTexture(hCanvas, 1.3, true)
  normalMap.repeat.set(5, 5)
  const roughnessMap = new T.CanvasTexture(rCanvas)
  roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping
  roughnessMap.repeat.set(5, 5)
  roughnessMap.anisotropy = 4

  return (cache.pebbled = { normalMap, roughnessMap })
}

// 5. Realistic Wood PBR Sets (Maple, Aged Vintage Maple, Rosewood, Ebony, Walnut)
export function getWoodPBR(kind) {
  const key = `wood_${kind}`
  if (cache[key]) return cache[key]

  const w = 512, h = 1024
  const dCanvas = document.createElement('canvas')
  dCanvas.width = w; dCanvas.height = h
  const dCtx = dCanvas.getContext('2d')

  const hCanvas = document.createElement('canvas')
  hCanvas.width = w; hCanvas.height = h
  const hCtx = hCanvas.getContext('2d')

  const rCanvas = document.createElement('canvas')
  rCanvas.width = w; rCanvas.height = h
  const rCtx = rCanvas.getContext('2d')

  const presets = {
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
  const p = presets[kind] || presets.maple
  const rand = mulberry32(p.seed)

  dCtx.fillStyle = p.base
  dCtx.fillRect(0, 0, w, h)
  hCtx.fillStyle = '#888888'
  hCtx.fillRect(0, 0, w, h)
  rCtx.fillStyle = `rgb(${p.baseRough},${p.baseRough},${p.baseRough})`
  rCtx.fillRect(0, 0, w, h)

  // Wood fiber ribbons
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

  // Open pores (lower height + rougher inside each pore -> authentic wood micro-specularity!)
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

  const map = new T.CanvasTexture(dCanvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8

  const normalMap = heightCanvasToNormalTexture(hCanvas, p.normalStrength, true)
  const roughnessMap = new T.CanvasTexture(rCanvas)
  roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping
  roughnessMap.anisotropy = 8

  return (cache[key] = { map, normalMap, roughnessMap })
}

// 6. Real-Time View-Dependent Anisotropic Flamed Maple Chatoyance Shader!
// Makes flamed maple tiger-stripes physically shimmer & invert luminance as you rotate the guitar!
export function applyFlamedChatoyanceShader(material, intensity = 0.22) {
  material.onBeforeCompile = shader => {
    shader.uniforms.uChatoyanceIntensity = { value: intensity }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec2 vChatUv;
         varying vec3 vChatNormal;
         varying vec3 vChatViewDir;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vChatUv = uv;
         vec4 chatMv = modelViewMatrix * vec4(transformed, 1.0);
         vChatViewDir = normalize(-chatMv.xyz);
         vChatNormal = normalize(normalMatrix * objectNormal);`
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uChatoyanceIntensity;
         varying vec2 vChatUv;
         varying vec3 vChatNormal;
         varying vec3 vChatViewDir;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         // Bookmatched undulating grain tilt along guitar length
         float chatSide = step(0.5, vChatUv.x);
         float chatY = vChatUv.y * 92.0 + sin(vChatUv.x * 11.0 + chatSide * 2.1) * 1.4;
         float fiberWave = sin(chatY) * 0.55 + sin(chatY * 2.15 + 1.3 + chatSide * 0.7) * 0.3 + cos(chatY * 0.48) * 0.15;
         // View-angle-dependent reflection along the wood fibers (true chatoyance!)
         float viewAngle = clamp(vChatViewDir.y * 1.35 + vChatViewDir.x * (chatSide > 0.5 ? 0.35 : -0.35), -1.0, 1.0);
         float chatShift = fiberWave * viewAngle * uChatoyanceIntensity;
         // Deeper emerald lower bout gets subtler highlight lift so it stays rich & glossy
         float lumaScale = mix(0.62, 1.0, smoothstep(0.15, 0.72, vChatUv.y));
         diffuseColor.rgb *= (1.0 + chatShift * lumaScale);`
      )
  }
  material.customProgramCacheKey = () => `flamed_chatoyance_${intensity}`
  return material
}

// 7. Calibrated PBR Paint / Lacquer / Metal Material Constructors
export function createLacquerMaterial(color, { metallic = 0, iridescence = 0, roughness = 0.14 } = {}) {
  const micro = getLacquerMicroMaps()
  return new T.MeshPhysicalMaterial({
    color,
    metalness: metallic,
    roughness,
    roughnessMap: micro.roughnessMap,
    clearcoat: 1.0,
    clearcoatRoughness: 0.042,
    clearcoatNormalMap: micro.normalMap,
    clearcoatNormalScale: new T.Vector2(0.18, 0.18),
    ior: 1.52,
    reflectivity: 0.9,
    iridescence,
    iridescenceIOR: 1.42
  })
}

export function createMetalMaterial(kind = 'chrome') {
  const key = `metal_${kind}`
  if (cache[key]) return cache[key]
  const brushed = getBrushedMetalMaps()
  let mat
  if (kind === 'gold') {
    mat = new T.MeshPhysicalMaterial({
      color: 0xf4c75e,
      metalness: 0.97,
      roughness: 0.12,
      roughnessMap: brushed.roughnessMap,
      normalMap: brushed.normalMap,
      normalScale: new T.Vector2(0.08, 0.08),
      clearcoat: 0.25,
      clearcoatRoughness: 0.08
    })
  } else if (kind === 'satinGold') {
    mat = new T.MeshStandardMaterial({
      color: 0xdfb454,
      metalness: 0.92,
      roughness: 0.28,
      roughnessMap: brushed.roughnessMap,
      normalMap: brushed.normalMap,
      normalScale: new T.Vector2(0.18, 0.18)
    })
  } else if (kind === 'cosmo') {
    mat = new T.MeshPhysicalMaterial({
      color: 0x343844,
      metalness: 0.93,
      roughness: 0.17,
      roughnessMap: brushed.roughnessMap,
      normalMap: brushed.normalMap,
      normalScale: new T.Vector2(0.10, 0.10),
      clearcoat: 0.35,
      clearcoatRoughness: 0.10
    })
  } else if (kind === 'black') {
    const pebbled = getPebbledPlasticMaps()
    mat = new T.MeshStandardMaterial({
      color: 0x1e2026,
      metalness: 0.80,
      roughness: 0.34,
      roughnessMap: pebbled.roughnessMap,
      normalMap: pebbled.normalMap,
      normalScale: new T.Vector2(0.18, 0.18)
    })
  } else {
    // Mirror chrome / polished steel
    mat = new T.MeshPhysicalMaterial({
      color: 0xe6ebf2,
      metalness: 0.98,
      roughness: 0.11,
      roughnessMap: brushed.roughnessMap,
      normalMap: brushed.normalMap,
      normalScale: new T.Vector2(0.06, 0.06),
      clearcoat: 0.15,
      clearcoatRoughness: 0.06
    })
  }
  return (cache[key] = mat)
}

export function createBlackPlasticMaterial(options = {}) {
  return new T.MeshStandardMaterial({
    color: options.map ? 0xffffff : 0x14141a,
    roughness: 0.43,
    ...options
  })
}

export function createPlasticMaterial(color = 0x16171b, matte = true) {
  const pebbled = getPebbledPlasticMaps()
  return new T.MeshPhysicalMaterial({
    color,
    roughness: matte ? 0.44 : 0.18,
    roughnessMap: pebbled.roughnessMap,
    normalMap: pebbled.normalMap,
    normalScale: new T.Vector2(matte ? 0.25 : 0.08, matte ? 0.25 : 0.08),
    metalness: 0.02,
    clearcoat: matte ? 0.12 : 0.85,
    clearcoatRoughness: matte ? 0.35 : 0.08
  })
}

export function createWoodMaterial(kind, satin = true) {
  const pbr = getWoodPBR(kind)
  return new T.MeshPhysicalMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new T.Vector2(0.65, 0.65),
    roughnessMap: pbr.roughnessMap,
    roughness: satin ? 0.62 : 0.28,
    metalness: 0.0,
    clearcoat: satin ? 0.16 : 0.88,
    clearcoatRoughness: satin ? 0.42 : 0.08
  })
}

// 8. Soft Feathered Contact-Shadow AO Decal (grounds bridges, pickups, knobs on body surface!)
function getContactShadowTexture() {
  if (cache.contactShadow) return cache.contactShadow
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.16, size / 2, size / 2, size * 0.5)
  grad.addColorStop(0.0, 'rgba(0, 0, 0, 0.72)')
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)')
  grad.addColorStop(0.82, 'rgba(0, 0, 0, 0.12)')
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new T.CanvasTexture(canvas)
  return (cache.contactShadow = tex)
}

export function createContactShadow(w, h, opacity = 0.55) {
  const mat = new T.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), mat)
}
