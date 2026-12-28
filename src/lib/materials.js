import * as T from 'three'
import { mulberry32, createNoise2D, heightCanvasToNormalCanvas } from './proceduralTextures.js'
import { consumeRecipeSources } from './textureForge.js'

export { mulberry32, createNoise2D }

export function wrapProceduralTexture(source, { srgb = false, repeat = false, repeatXY = null, anisotropy = 8 } = {}) {
  const tex = new T.Texture(source)
  if (srgb) tex.colorSpace = T.SRGBColorSpace
  if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping
  if (repeatXY) tex.repeat.set(repeatXY[0], repeatXY[1])
  if (anisotropy) tex.anisotropy = anisotropy
  tex.needsUpdate = true
  return tex
}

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

// Convert a grayscale height canvas (or Float32Array) into a true tangent-space RGB Normal Map via Sobel filter
export function heightCanvasToNormalTexture(heightCanvas, strength = 2.5, repeat = true) {
  const outCanvas = heightCanvasToNormalCanvas(heightCanvas, strength, repeat)
  return wrapProceduralTexture(outCanvas, { repeat, anisotropy: 8 })
}

// Cached shared micro-surface maps (built once lazily, shared across all 16 guitars!)
const cache = {}

// 1. Subtle automotive/luthier clearcoat micro-orange-peel normal & polish roughness map
export function getLacquerMicroMaps() {
  if (cache.lacquer) return cache.lacquer
  const src = consumeRecipeSources('lacquer')
  const normalMap = wrapProceduralTexture(src.normalMap, { repeat: true, repeatXY: [3, 3], anisotropy: 8 })
  const roughnessMap = wrapProceduralTexture(src.roughnessMap, { repeat: true, repeatXY: [3, 3], anisotropy: 4 })
  return (cache.lacquer = { normalMap, roughnessMap })
}

// 2. Anisotropic brushed metal micro-groove normal + roughness maps
export function getBrushedMetalMaps() {
  if (cache.brushedMetal) return cache.brushedMetal
  const src = consumeRecipeSources('brushedMetal')
  const normalMap = wrapProceduralTexture(src.normalMap, { repeat: true, anisotropy: 8 })
  const roughnessMap = wrapProceduralTexture(src.roughnessMap, { repeat: true, anisotropy: 8 })
  return (cache.brushedMetal = { normalMap, roughnessMap })
}

// 3. Knurled metal pattern (for dome volume/tone knobs!)
export function getKnurledMetalNormalMap() {
  if (cache.knurled) return cache.knurled
  const src = consumeRecipeSources('knurled')
  const normalMap = wrapProceduralTexture(src.normalMap, { repeat: true, repeatXY: [2, 1], anisotropy: 8 })
  return (cache.knurled = normalMap)
}

// 4. Fine pebbled ABS plastic / pickguard / cavity plate normal + roughness maps
export function getPebbledPlasticMaps() {
  if (cache.pebbled) return cache.pebbled
  const src = consumeRecipeSources('pebbled')
  const normalMap = wrapProceduralTexture(src.normalMap, { repeat: true, repeatXY: [5, 5], anisotropy: 8 })
  const roughnessMap = wrapProceduralTexture(src.roughnessMap, { repeat: true, repeatXY: [5, 5], anisotropy: 4 })
  return (cache.pebbled = { normalMap, roughnessMap })
}

// 5. Realistic Wood PBR Sets (Maple, Aged Vintage Maple, Rosewood, Ebony, Walnut)
export function getWoodPBR(kind) {
  const key = `wood_${kind}`
  if (cache[key]) return cache[key]
  const recipeKey = ['maple', 'vintageMaple', 'rosewood', 'ebony', 'walnut'].includes(kind)
    ? `wood:${kind}`
    : 'wood:maple'
  const src = consumeRecipeSources(recipeKey)
  const map = wrapProceduralTexture(src.map, { srgb: true, repeat: true, anisotropy: 8 })
  const normalMap = wrapProceduralTexture(src.normalMap, { repeat: true, anisotropy: 8 })
  const roughnessMap = wrapProceduralTexture(src.roughnessMap, { repeat: true, anisotropy: 8 })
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
