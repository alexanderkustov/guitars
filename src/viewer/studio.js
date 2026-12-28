import * as T from 'three'
import { createGalleryWall, SWITCH_DURATION } from './galleryWall.js'
import { instruments as collection } from '../collection.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'

// ============================================================================
// ARCHITECTURAL STUDIO LIGHTING, PLANAR REFLECTOR & 16-BIT HDR OPTICS PIPELINE
// Brings Afterlight's core realism pillars to our guitar gallery:
// 1. Feathered photography softbox HDR PMREM environment (warm/cool contrast)
// 2. Real-time mirrored-camera planar floor reflection (Reflector.js) under
//    a honed dark slate floor + real soft cast shadows + cyclorama depth
// 3. 16-bit HalfFloat MSAA HDR pipeline + Neutral tone mapping
// 4. Thresholded HDR specular bloom + Contrast-Adaptive Sharpening (CAS)
//    + subtle optical lens vignette & luma-weighted photographic film grain
// ============================================================================

function createFeatheredSoftboxTexture(tint = '#ffffff', grid = true, graduated = false) {
  const w = 256, h = 256
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, w, h)

  // Soft elliptical studio diffuser falloff (hot core -> gentle feathered rim)
  const rad = ctx.createRadialGradient(w * 0.5, h * 0.5, graduated ? 0 : w * 0.06, w * 0.5, h * 0.5, w * 0.50)
  rad.addColorStop(0.00, tint)
  rad.addColorStop(0.45, graduated ? '#aaa' : tint)
  rad.addColorStop(0.76, graduated ? '#444' : 'rgba(255,255,255,0.45)')
  rad.addColorStop(0.92, 'rgba(255,255,255,0.08)')
  rad.addColorStop(1.00, 'rgba(0,0,0,0.0)')
  ctx.fillStyle = rad
  ctx.fillRect(0, 0, w, h)

  // Subtle diffuser fabric louver grid (gives real softbox reflection character on gloss lacquer!)
  if (grid) {
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'
    ctx.lineWidth = 3
    for (let x = 32; x < w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke()
    }
    for (let y = 32; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke()
    }
  }

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Off-axis diffusers give the flat faces of metal parts something to reflect
// between the existing side strips. Keep the centre dim on glossy lacquer.
const frontPanel = { graduated: true, w: 4.6, h: 6.4, color: 0xffffff, intensity: 0.56, pos: [-1.45, 0.4, 4] }
const leftPanel = { graduated: true, w: 3.8, h: 2.6, color: 0xffffff, intensity: 0.94, pos: [-1.95, 2.55, 3.3] }
const rightPanel = { graduated: true, w: 2.6, h: 5.2, color: 0xffffff, intensity: 1.65, pos: [2.6, 2.1, 3.2] }

export const STUDIO_PRESETS = {
  obsidian: {
    label: 'Obsidian',
    bgTop: new T.Color(0x06070a),
    bgCenter: new T.Color(0x161922),
    bgEdge: new T.Color(0x030406),
    envBg: 0x050608,
    envIntensity: 1.05,
    exposure: 0.98,
    keyColor: 0xfff6ea, keyIntensity: 2.35, keyPos: [1.5, 2.3, 2.5],
    fillColor: 0xcbe0ff, fillIntensity: 0.92, fillPos: [-2.4, 0.7, 1.7],
    rimColor: 0xffe9cf, rimIntensity: 1.55, rimPos: [0.3, 1.5, -2.7],
    bounceColor: 0x6c7fa3, bounceIntensity: 0.45,
    softboxes: [
      { w: 4.4, h: 1.4, color: 0xfffaf2, intensity: 2.5, pos: [0.3, 4.5, 0.6] },
      { w: 1.25, h: 5.4, color: 0xdceaff, intensity: 3.3, pos: [-3.9, 0.5, 1.5] },
      { w: 1.45, h: 4.8, color: 0xffebd4, intensity: 3.1, pos: [3.9, 0.4, 1.2] },
      { w: 3.6, h: 3.4, color: 0xfff2e0, intensity: 2.5, pos: [0.2, 1.7, -4.1] },
      { w: 2.4, h: 4.0, color: 0xd2e4ff, intensity: 1.8, pos: [-2.9, 0.5, -2.6] },
      { w: 6.4, h: 6.4, color: 0x161a24, intensity: 0.7, pos: [0, -4.2, 0] },
      frontPanel, leftPanel, rightPanel
    ]
  },
  eclipse: {
    label: 'Eclipse',
    bgTop: new T.Color(0), bgCenter: new T.Color(0), bgEdge: new T.Color(0),
    envBg: 0, envIntensity: 0.82, exposure: 1.12,
    keyColor: 0xf6f6ff, keyIntensity: 0.75, keyPos: [-1.6, 2.4, 1.65],
    fillColor: 0x9aaeff, fillIntensity: 0.23, fillPos: [2.5, 0.9, 1.8],
    rimColor: 0xffc490, rimIntensity: 2.8, rimPos: [-1.2, 1.8, -2.6],
    bounceColor: 0x9471ff, bounceIntensity: 0.09,
    softboxes: [
      // Narrow rear strips trace the rolled edges and the inside of the horns.
      { w: 0.86, h: 7, color: 0xffbe94, intensity: 12, pos: [-3.4, 0.5, -2.7] },
      { w: 1.1, h: 6, color: 0x899aff, intensity: 10, pos: [3.5, 0.6, -1.6] },
      { w: 3.8, h: 1, color: 0xffdfb4, intensity: 8, pos: [1, 3.8, -2.1] },
      // Smooth front diffusers catch the lacquer and polished metal.
      { graduated: true, w: 3.2, h: 2.7, color: 0xafc9ff, intensity: 2.6, pos: [-1.7, 0.68, 4] },
      { graduated: true, w: 2.1, h: 3.3, color: 0xffccab, intensity: 6.5, pos: [-2.75, -2.45, 2.4] },
      { w: 1.8, h: 5.4, color: 0xff997c, intensity: 6, pos: [2.7, -1.2, -3.5] }
    ]
  },
  showroom: {
    label: 'Luthier',
    bgTop: new T.Color(0x131519),
    bgCenter: new T.Color(0x252830),
    bgEdge: new T.Color(0x0a0b0e),
    envBg: 0x121419,
    envIntensity: 1.18,
    exposure: 0.96,
    keyColor: 0xffffff, keyIntensity: 2.25, keyPos: [1.6, 2.5, 2.7],
    fillColor: 0xe6eeff, fillIntensity: 1.20, fillPos: [-2.4, 0.9, 2.0],
    rimColor: 0xfff5e8, rimIntensity: 1.50, rimPos: [0.2, 1.6, -2.5],
    bounceColor: 0x8d96a8, bounceIntensity: 0.55,
    softboxes: [
      { w: 5.0, h: 1.6, color: 0xffffff, intensity: 2.5, pos: [0.2, 4.5, 0.6] },
      { w: 1.8, h: 5.4, color: 0xf0f5ff, intensity: 3.0, pos: [-3.8, 0.6, 1.6] },
      { w: 1.8, h: 5.0, color: 0xfff6ea, intensity: 2.8, pos: [3.8, 0.5, 1.5] },
      { w: 4.0, h: 3.8, color: 0xfffaf2, intensity: 2.6, pos: [0.0, 1.6, -4.0] },
      { w: 2.6, h: 4.2, color: 0xe2ecff, intensity: 2.0, pos: [-2.6, 0.5, -2.5] },
      { w: 6.4, h: 6.4, color: 0x262a34, intensity: 1.0, pos: [0, -4.2, 0] },
      frontPanel, leftPanel, rightPanel
    ]
  },
  inspection: {
    label: 'Inspection',
    bgEdge: new T.Color(0x515151), bgCenter: new T.Color(0x515151),
    envBg: 0x2e2e2e, envIntensity: 1, exposure: 0.96,
    keyColor: 0xffffff, keyIntensity: 1.82, keyPos: [1.1, 3.6, 2.5],
    fillColor: 0xffffff, fillIntensity: 1.18, fillPos: [-3.2, 1.2, 2.3],
    rimColor: 0xffffff, rimIntensity: 0.85, rimPos: [-1, 1.8, -2.8],
    bounceColor: 0xffffff, bounceIntensity: 0.58,
    softboxes: [
      { graduated: true, w: 4, h: 7, color: 0xffffff, intensity: 2, pos: [-3.9, 0.6, 1.4] },
      { graduated: true, w: 3, h: 6, color: 0xffffff, intensity: 1.7, pos: [3.9, 0.3, 1.1] },
      { graduated: true, w: 6, h: 4, color: 0xffffff, intensity: 1.6, pos: [0, 4, -1.5] },
      // Keep reflections off the centre of glossy tops and soften chrome in the bridge view.
      { ...frontPanel, intensity: 0.26, pos: [-1.8, 0.3, 4] },
      { ...leftPanel, intensity: 0.62 }, rightPanel
    ]
  }
}

// Relative intensities retain each studio's character. Yaw (degrees) turns
// the shared environment around the instrument without baking another map.
// Eclipse has a blue front panel and local spots, so aim it independently.
const whiteGloss = { key: 0.94, fill: 1.12, yaw: 5, eclipseYaw: 11, spot: 0.52 }
// Raise the key so a close-up of a black tremolo reflects the broad panel
// instead of scattering a hard glint across every textured saddle.
const highKey = [0.55, 3.3, 1.9]
const darkHardware = { key: 1.1, keyPos: highKey, fill: 1.1, env: 1.22, yaw: -4, eclipseYaw: 6, spot: 0.55 }
const chrome = { key: 0.9, fill: 1.1, yaw: 7, eclipseYaw: 12, spot: 0.48 }
const lightingByModel = {
  ict700: whiteGloss,
  pgm301: { ...whiteGloss, env: 1.16, yaw: -3 },
  lhm1: { key: 1.05, fill: 1.18, yaw: -5, eclipseYaw: 16, spot: 0.4 },
  rg550: darkHardware,
  s1xxv: { ...darkHardware, env: 1.05, yaw: 6 },
  'yjm-white': chrome,
  'yjm-red': { ...chrome, key: 1.04, rim: 1.2 },
  'charvel-1989': chrome,
  'les-paul-bfg': { key: 1.14, fill: 0.91, env: 0.88, yaw: 8, eclipseYaw: 14, spot: 0.55 },
  'richardson-cutlass-6': { key: 1.12, fill: 1.22, yaw: 12, eclipseYaw: 15, spot: 0.38 },
  rg752m: darkHardware,
  rc7x: { key: 0.92, keyPos: highKey, env: 1.22, yaw: 43, eclipseYaw: -3, spot: 0.38 },
  'kiesel-zeus': { ...darkHardware, rim: 1.2 },
  jp7: { key: 1.08, fill: 1.36, rim: 1.42, yaw: 12, eclipseYaw: 16, spot: 0.45 },
  'cordoba-stage': { key: 1.14, fill: 1.32, env: 0.86, yaw: 18, eclipseYaw: 19, spot: 0.28 },
  'godin-acs': { key: 1.06, fill: 0.96, env: 0.88, yaw: 14, eclipseYaw: 16, spot: 0.38 }
}

export function lightingFor(name, id) {
  const base = STUDIO_PRESETS[name]
  const model = name === 'inspection' ? {} : lightingByModel[id] ?? {}
  const yaw = name === 'eclipse' ? model.eclipseYaw : model.yaw
  return {
    ...base,
    keyPos: name === 'eclipse' ? base.keyPos : model.keyPos ?? base.keyPos,
    keyIntensity: base.keyIntensity * (model.key ?? 1),
    fillIntensity: base.fillIntensity * (model.fill ?? 1),
    rimIntensity: base.rimIntensity * (model.rim ?? 1),
    envIntensity: base.envIntensity * (model.env ?? 1),
    envYaw: T.MathUtils.degToRad(yaw ?? 0),
    spot: name === 'eclipse' ? model.spot ?? 1 : 0
  }
}

// Custom Optical Film & Lens Finishing Pass (CAS sharpening + subtle grain + vignette + edge micro-CA)
const FilmOpticsShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new T.Vector2(1280, 800) },
    uSharpness: { value: 0.44 },
    uGrain: { value: 0.015 },
    uVignette: { value: 0.24 },
    uChromatic: { value: 0.00055 },
    uTime: { value: 0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uSharpness;
    uniform float uGrain;
    uniform float uVignette;
    uniform float uChromatic;
    uniform float uTime;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 texel = 1.0 / uResolution;
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);

      // Whisper-subtle corner lens chromatic micro-dispersion (only away from center)
      vec2 caOff = centered * (r2 * uChromatic * 4.0);
      vec3 c;
      c.r = texture2D(tDiffuse, vUv + caOff).r;
      c.g = texture2D(tDiffuse, vUv).g;
      c.b = texture2D(tDiffuse, vUv - caOff).b;

      // Contrast-Adaptive Sharpening (CAS) — crisp wood pores, fret wires & brushed metal!
      if (uSharpness > 0.001) {
        vec3 n = texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb;
        vec3 s = texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb;
        vec3 e = texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb;
        vec3 w = texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb;

        vec3 mn = min(c, min(min(n, s), min(e, w)));
        vec3 mx = max(c, max(max(n, s), max(e, w)));
        vec3 amp = clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)), 0.0, 1.0);
        vec3 weight = sqrt(amp) * (-0.165 * uSharpness);
        c = clamp((c + (n + s + e + w) * weight) / (1.0 + 4.0 * weight), 0.0, 1.0);
      }

      // Soft optical camera vignette
      float vig = 1.0 - smoothstep(0.18, 0.92, r2 * 2.15) * uVignette;
      c *= vig;

      // Luma-weighted subtle photographic film grain (eliminates flat digital gradients)
      float luma = dot(c, vec3(0.299, 0.587, 0.114));
      float noise = (hash12(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 2.0;
      float grainWeight = mix(0.65, 0.25, luma);
      c = clamp(c + noise * uGrain * grainWeight, 0.0, 1.0);

      gl_FragColor = vec4(c, 1.0);
    }
  `
}

export function setupStudio(renderer, scene, camera, { onBackdropUpdate } = {}) {
  // Refresh only when the light or stage changes.
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  const pmrem = new T.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()
  const softboxTex = createFeatheredSoftboxTexture('#ffffff', true)
  const softboxPlainTex = createFeatheredSoftboxTexture('#ffffff', false)

  // A graduated diffuser avoids a solid patch across broad, flat carves.
  const gradientTex = createFeatheredSoftboxTexture('#ffffff', false, true)
  const envCache = {}
  function getPresetEnv(name) {
    if (envCache[name]) return envCache[name]
    const p = STUDIO_PRESETS[name]
    const envScene = new T.Scene()
    envScene.background = new T.Color(p.envBg)

    for (let i = 0; i < p.softboxes.length; i++) {
      const sb = p.softboxes[i]
      const mat = new T.MeshBasicMaterial({
        map: sb.graduated ? gradientTex : i < 3 ? softboxTex : softboxPlainTex,
        color: new T.Color(sb.color).multiplyScalar(sb.intensity),
        side: T.DoubleSide,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false
      })
      const mesh = new T.Mesh(new T.PlaneGeometry(sb.w, sb.h), mat)
      mesh.position.set(...sb.pos)
      mesh.lookAt(0, 0, 0)
      envScene.add(mesh)
    }

    const envRT = pmrem.fromScene(envScene, 0.025)
    for (const mesh of envScene.children) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    envCache[name] = envRT.texture
    return envRT.texture
  }

  // Direct Studio Lights
  const keyLight = new T.DirectionalLight(0xfff6ea, 2.35)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(2048, 2048)
  keyLight.shadow.camera.near = 0.4
  keyLight.shadow.camera.far = 9
  keyLight.shadow.camera.left = -1.6
  keyLight.shadow.camera.right = 1.6
  keyLight.shadow.camera.top = 1.3
  keyLight.shadow.camera.bottom = -1.1
  keyLight.shadow.bias = -0.00035
  keyLight.shadow.normalBias = 0.006
  scene.add(keyLight)

  const fillLight = new T.DirectionalLight(0xcbe0ff, 0.92)
  scene.add(fillLight)

  const rimLight = new T.DirectionalLight(0xffe9cf, 1.55)
  scene.add(rimLight)

  const bounceLight = new T.DirectionalLight(0x6c7fa3, 0.45)
  bounceLight.position.set(0.2, -2.2, 1.1)
  scene.add(bounceLight)

  // Staggered 3D illuminated architectural guitar gallery showcase wall.
  const galleryWall = createGalleryWall(collection, { onUpdate: onBackdropUpdate })
  scene.add(galleryWall.group)

  // Grounded Infinite Studio Floor with Subtle Mirrored-Camera Planar Reflection (Afterlight technique!)
  const floorGroup = new T.Group()
  const floorY = -0.455
  floorGroup.position.y = floorY
  scene.add(floorGroup)

  const reflector = new Reflector(new T.CircleGeometry(3.8, 64), {
    clipBias: 0.002,
    multisample: 0,
    textureWidth: 512,
    textureHeight: 512,
    color: 0x242833
  })
  // Reuse the last projected reflection between refreshes during motion.
  let refreshMirror = true
  const reflect = reflector.onBeforeRender
  reflector.onBeforeRender = function (...args) {
    if (refreshMirror) reflect.apply(this, args)
  }
  reflector.rotation.x = -Math.PI / 2
  reflector.position.y = -0.001
  floorGroup.add(reflector)

  // Seamless obsidian studio floor mask: keeps the hero reflection subtle,
  // catches a soft warm gallery-wall reflection toward the back, and blends
  // smoothly into the obsidian edge without a hard horizon seam.
  const floorMaskUniforms = {
    uEdgeColor: { value: STUDIO_PRESETS.obsidian.bgEdge.clone() },
    uCenterColor: { value: STUDIO_PRESETS.obsidian.bgCenter.clone() }
  }
  const floorMaskMat = new T.ShaderMaterial({
    uniforms: floorMaskUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uEdgeColor;
      uniform vec3 uCenterColor;
      varying vec3 vWorld;
      void main() {
        float dist = length(vWorld.xz) / 2.65;
        // Center: ~0.78 dark obsidian glaze (22% crisp planar reflection visible!)
        // Smoothly deepens to ~95% matte obsidian toward the gallery wall plinths so
        // the floor catches only a soft warm ambient sheen with zero harsh edge streaks.
        float alpha = mix(0.78, 0.96, smoothstep(0.26, 0.96, dist));
        alpha = mix(alpha, 1.0, smoothstep(0.95, 1.38, dist));
        vec3 floorCol = mix(uCenterColor * 0.42, uEdgeColor, smoothstep(0.15, 0.96, dist));
        floorCol += vec3(0.048, 0.046, 0.044) * (1.0 - smoothstep(0.04, 0.95, dist));
        // Architectural shadow crease where the gallery wall plinth meets the floor
        float wallCrease = smoothstep(-2.55, -2.95, vWorld.z);
        floorCol *= 1.0 - 0.62 * wallCrease;
        gl_FragColor = vec4(floorCol, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  const floorOverlay = new T.Mesh(new T.CircleGeometry(3.85, 64), floorMaskMat)
  floorOverlay.rotation.x = -Math.PI / 2
  floorOverlay.position.y = 0.0005
  floorGroup.add(floorOverlay)

  // Soft shadow receiver right on the studio floor
  const shadowPlane = new T.Mesh(
    new T.CircleGeometry(2.5, 48),
    new T.ShadowMaterial({ opacity: 0.29 })
  )
  shadowPlane.rotation.x = -Math.PI / 2
  shadowPlane.position.y = 0.0012
  shadowPlane.receiveShadow = true
  floorGroup.add(shadowPlane)

  // Soft ambient contact-occlusion spot directly beneath the hero guitar
  const poolShadowCanvas = document.createElement('canvas')
  poolShadowCanvas.width = poolShadowCanvas.height = 256
  const psCtx = poolShadowCanvas.getContext('2d')
  const psGrad = psCtx.createRadialGradient(128, 128, 12, 128, 128, 122)
  psGrad.addColorStop(0.0, 'rgba(0,0,0,0.72)')
  psGrad.addColorStop(0.5, 'rgba(0,0,0,0.30)')
  psGrad.addColorStop(1.0, 'rgba(0,0,0,0.0)')
  psCtx.fillStyle = psGrad
  psCtx.fillRect(0, 0, 256, 256)
  const poolShadow = new T.Mesh(
    new T.PlaneGeometry(0.92, 0.62),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(poolShadowCanvas), transparent: true, depthWrite: false })
  )
  poolShadow.rotation.x = -Math.PI / 2
  poolShadow.position.set(0, 0.0015, 0)
  floorGroup.add(poolShadow)

  // 16-bit HalfFloat MSAA EffectComposer Pipeline
  // RenderPass and bloom write to readBuffer. Output and optics swap as
  // a pair, so the scene always lands in the target with depth and MSAA.
  const rt = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
  const composer = new EffectComposer(renderer, rt)
  composer.writeBuffer.depthBuffer = false
  const sceneTarget = composer.readBuffer

  const renderPass = new RenderPass(scene, camera)
  composer.addPass(renderPass)

  const bloomPass = new UnrealBloomPass(
    new T.Vector2(window.innerWidth, window.innerHeight),
    0.16, // subtle photographic specular halation only
    0.42,
    1.08  // strict HDR threshold (>1.0) so flat colors never bloom!
  )
  composer.addPass(bloomPass)

  const outputPass = new OutputPass()
  composer.addPass(outputPass)

  const opticsPass = new ShaderPass(FilmOpticsShader)
  composer.addPass(opticsPass)

  let opticsEnabled = true
  let stride = 1
  let motionFrame = 0
  let shadowsDirty = true
  let forceShadow = false
  let lightTransition = null
  for (const target of [bloomPass.renderTargetBright,
    ...bloomPass.renderTargetsHorizontal, ...bloomPass.renderTargetsVertical]) {
    target.depthBuffer = false
  }
  // Local bounce falls off across the instrument, leaving the tail in shadow.
  const accents = new T.Group()
  scene.add(accents)
  for (const [color, power, x, y, z] of [
    [0xffbb94, 0.046, -0.28, -0.285, 0.025],
    [0x907aff, 0.032, 0.25, -0.13, -0.015],
    [0xe5eeff, 0.115, -0.17, 0.07, 0.25]
  ]) {
    const light = new T.PointLight(color, power, 0.78, 2)
    light.userData.baseIntensity = power
    light.position.set(x, y, z)
    accents.add(light)
  }

  let floorVisible = true
  let backdropVisible = true
  let currentPreset = 'obsidian'
  let instrumentId

  function applyLightingValues(values) {
    scene.environmentIntensity = values.envIntensity
    scene.environmentRotation.y = values.envYaw
    renderer.toneMappingExposure = values.exposure

    keyLight.color.setHex(values.keyColor)
    keyLight.intensity = values.keyIntensity
    keyLight.position.set(...values.keyPos)

    fillLight.color.setHex(values.fillColor)
    fillLight.intensity = values.fillIntensity
    fillLight.position.set(...values.fillPos)

    rimLight.color.setHex(values.rimColor)
    rimLight.intensity = values.rimIntensity
    rimLight.position.set(...values.rimPos)

    bounceLight.color.setHex(values.bounceColor)
    bounceLight.intensity = values.bounceIntensity

    for (const light of accents.children) light.intensity = light.userData.baseIntensity * values.spot
  }

  function setInstrument(id, immediate = true) {
    const first = instrumentId === undefined
    instrumentId = id
    const p = lightingFor(currentPreset, id)
    if (immediate || first) {
      lightTransition = null
      applyLightingValues(p)
      shadowsDirty = true
      forceShadow = true
      return
    }
    const fromSpot = accents.children[0]?.userData.baseIntensity
      ? accents.children[0].intensity / accents.children[0].userData.baseIntensity
      : p.spot
    const from = {
      envIntensity: scene.environmentIntensity,
      envYaw: scene.environmentRotation.y,
      exposure: renderer.toneMappingExposure,
      keyIntensity: keyLight.intensity,
      keyPos: [keyLight.position.x, keyLight.position.y, keyLight.position.z],
      fillIntensity: fillLight.intensity,
      rimIntensity: rimLight.intensity,
      bounceIntensity: bounceLight.intensity,
      spot: fromSpot
    }
    // Apply discrete colors & static positions immediately; smoothly blend intensities, yaw & key position.
    keyLight.color.setHex(p.keyColor)
    fillLight.color.setHex(p.fillColor)
    fillLight.position.set(...p.fillPos)
    rimLight.color.setHex(p.rimColor)
    rimLight.position.set(...p.rimPos)
    bounceLight.color.setHex(p.bounceColor)
    lightTransition = { from, to: p, elapsed: 0, duration: SWITCH_DURATION }
    shadowsDirty = true
    forceShadow = true
  }

  function updateLighting(dt, immediate = false) {
    if (!lightTransition) return false
    const { from, to } = lightTransition
    lightTransition.elapsed += dt
    const t = immediate ? 1 : Math.min(1, lightTransition.elapsed / lightTransition.duration)
    const e = T.MathUtils.smoothstep(t, 0, 1)
    scene.environmentIntensity = T.MathUtils.lerp(from.envIntensity, to.envIntensity, e)
    scene.environmentRotation.y = T.MathUtils.lerp(from.envYaw, to.envYaw, e)
    renderer.toneMappingExposure = T.MathUtils.lerp(from.exposure, to.exposure, e)
    keyLight.intensity = T.MathUtils.lerp(from.keyIntensity, to.keyIntensity, e)
    const prevX = keyLight.position.x, prevY = keyLight.position.y, prevZ = keyLight.position.z
    keyLight.position.set(
      T.MathUtils.lerp(from.keyPos[0], to.keyPos[0], e),
      T.MathUtils.lerp(from.keyPos[1], to.keyPos[1], e),
      T.MathUtils.lerp(from.keyPos[2], to.keyPos[2], e)
    )
    if (keyLight.position.x !== prevX || keyLight.position.y !== prevY || keyLight.position.z !== prevZ) {
      shadowsDirty = true
    }
    fillLight.intensity = T.MathUtils.lerp(from.fillIntensity, to.fillIntensity, e)
    rimLight.intensity = T.MathUtils.lerp(from.rimIntensity, to.rimIntensity, e)
    bounceLight.intensity = T.MathUtils.lerp(from.bounceIntensity, to.bounceIntensity, e)
    const spot = T.MathUtils.lerp(from.spot, to.spot, e)
    for (const light of accents.children) light.intensity = light.userData.baseIntensity * spot
    if (t === 1) {
      lightTransition = null
      return false
    }
    return true
  }

  function updateFloor() {
    floorGroup.visible = floorVisible && currentPreset !== 'eclipse' && currentPreset !== 'inspection'
  }

  function updateBackdrop() {
    galleryWall.setVisible(backdropVisible && currentPreset !== 'inspection')
  }

  function applyPreset(name) {
    currentPreset = Object.hasOwn(STUDIO_PRESETS, name) ? name : 'obsidian'
    const p = STUDIO_PRESETS[currentPreset]
    const inspection = currentPreset === 'inspection'
    // Preserve shadow detail on dark metal in Inspection. The studio presets
    // use Neutral's highlight roll-off for the brighter specular reflections.
    renderer.toneMapping = inspection ? T.LinearToneMapping : T.NeutralToneMapping
    accents.visible = currentPreset === 'eclipse'
    galleryWall.setPreset(currentPreset)
    updateBackdrop()
    scene.background = p.bgEdge.clone()
    scene.environment = getPresetEnv(currentPreset)
    updateFloor()
    floorMaskUniforms.uEdgeColor.value.copy(p.bgEdge)
    floorMaskUniforms.uCenterColor.value.copy(p.bgCenter)
    // Inspection sends the tone-mapped image straight to screen. Keep
    // the depth-tested MSAA target even when the film effects are bypassed.
    bloomPass.enabled = opticsPass.enabled = outputPass.needsSwap = !inspection
    setInstrument(instrumentId)
    renderer.shadowMap.needsUpdate = true
  }

  applyPreset('obsidian')

  return {
    applyPreset,
    setInstrument,
    getPreset: () => currentPreset,
    markShadowsDirty(force = false) {
      shadowsDirty = true
      if (force) forceShadow = true
    },
    updateLighting,
    setOpticsEnabled(enabled) {
      opticsEnabled = enabled
    },
    getOpticsEnabled: () => opticsEnabled && opticsPass.enabled,
    setFloorVisible(visible) {
      floorVisible = visible
      updateFloor()
    },
    setBackdropVisible(visible) {
      backdropVisible = visible
      updateBackdrop()
    },
    selectBackdrop: galleryWall.select,
    hitBackdropNeighbor: galleryWall.hitNeighbor,
    setNeighborsBackdrop(show, immediate) {
      galleryWall.setNeighborsOpen(show, immediate)
    },
    updateBackdrop(dt, immediate) {
      // Keep the hidden wall in sync without rendering a door animation in Inspection.
      return galleryWall.update(dt, immediate || !galleryWall.group.visible)
    },
    dispose() {
      galleryWall.dispose()
    },
    resize(tier) {
      const { x, y } = renderer.getDrawingBufferSize(new T.Vector2())
      const samples = Math.min(tier.samples, renderer.capabilities.maxSamples)
      if (sceneTarget.samples !== samples) {
        sceneTarget.dispose()
        sceneTarget.samples = samples
      }
      // Composer was created at ratio 1. Use integer backing pixels throughout.
      composer.setSize(x, y)
      bloomPass.setSize(Math.ceil(x / 2), Math.ceil(y / 2))
      opticsPass.uniforms.uResolution.value.set(x, y)
      reflector.getRenderTarget().setSize(tier.mirror, tier.mirror)
      const shadow = keyLight.shadow
      if (shadow.mapSize.x !== tier.shadow) {
        shadow.mapSize.set(tier.shadow, tier.shadow)
        shadow.map?.setSize(tier.shadow, tier.shadow)
        shadowsDirty = true
      }
      stride = tier.stride
      motionFrame = 0
    },
    render(moving) {
      // Stagger the two extra scene passes. Always finish with fresh maps,
      // and flush immediately on instrument switches so stale shadows never flash.
      refreshMirror = !moving || motionFrame % stride === 0
      if (shadowsDirty && (forceShadow || !moving || motionFrame % stride === 1 || !keyLight.shadow.map)) {
        renderer.shadowMap.needsUpdate = true
        shadowsDirty = false
        forceShadow = false
      }
      motionFrame = moving ? motionFrame + 1 : 0
      if (opticsEnabled) composer.render()
      else renderer.render(scene, camera)
    }
  }
}
