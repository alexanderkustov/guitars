import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// ============================================================================
// ARCHITECTURAL 3D GUITAR GALLERY SHOWCASE WALL
// Staggered jet-black architectural wall with protruding smoked-bronze glass
// vitrines, analytical 14-LED warm cognac interiors, real 3D neck hangers,
// sculpted multi-LED cast shadows, view-dependent daylight glass reflections,
// and smooth carousel panning with an opening door on the active guitar's bay.
// ============================================================================

const COL_PITCH = 0.76
const CASE_W = 0.69
const CASE_H = 1.40
const CASE_D = 0.35
const WALL_T = 0.018
const IW = CASE_W - WALL_T * 2 // 0.654
const IH = CASE_H - WALL_T * 2 // 1.364
const ID = CASE_D - 0.018 // 0.332

const FLOOR_Y = -0.455
const EVEN_BASE_Y = -0.34
const ODD_STAGGER = 0.30
const TIER_GAP = 0.055
const WALL_BACK_Z = -3.14
const CASE_FRONT_Z = WALL_BACK_Z + CASE_D // -2.79
export const SWITCH_DURATION = 0.64

const VISIBLE_COLS = 15 // -7 .. +7 spans 11.4m wide
const HALF_COLS = (VISIBLE_COLS - 1) / 2
const TIERS = 2
const TOTAL_CASES = VISIBLE_COLS * TIERS // 30 vitrines
const LEDS_PER_SIDE = 7
const LEDS_PER_CASE = LEDS_PER_SIDE * 2

const DOOR_OPEN_ANGLE = T.MathUtils.degToRad(95)
const DOOR_LEFT_NEIGHBOR_ANGLE = T.MathUtils.degToRad(78)

const ATLAS_COLS = 8
const ATLAS_ROWS = 2
const CELL_W = 160
const CELL_H = 384
const CELL_PAD = 4

const PRESET_LOOK = {
  obsidian: {
    interiorGlow: 1.06,
    ledPower: 1.65,
    glassReflect: 0.92,
    guitarGain: 0.86,
    housingColor: 0x221d18,
    doorFrameColor: 0x241f1a,
    wallTint: new T.Color(0x060608),
    plinthTint: new T.Color(0x070709),
    daylightTint: new T.Color(0xcbd9ea),
    eclipseFade: 0
  },
  eclipse: {
    interiorGlow: 0.008,
    ledPower: 0.012,
    glassReflect: 0.015,
    guitarGain: 0.012,
    housingColor: 0x010101,
    doorFrameColor: 0x010101,
    wallTint: new T.Color(0x000000),
    plinthTint: new T.Color(0x000000),
    daylightTint: new T.Color(0x141822),
    eclipseFade: 1
  },
  showroom: {
    interiorGlow: 1.24,
    ledPower: 1.72,
    glassReflect: 1.15,
    guitarGain: 0.96,
    housingColor: 0x2c251f,
    doorFrameColor: 0x2e2822,
    wallTint: new T.Color(0x101115),
    plinthTint: new T.Color(0x14161b),
    daylightTint: new T.Color(0xe6effc),
    eclipseFade: 0
  }
}

function mod(n, m) {
  return ((n % m) + m) % m
}

function mergeParts(parts) {
  const merged = mergeGeometries(parts, false)
  for (const g of parts) g.dispose()
  merged.computeBoundingSphere()
  return merged
}

function makeBox(w, h, d, x, y, z) {
  const g = new T.BoxGeometry(w, h, d)
  g.translate(x, y, z)
  return g
}

// Outer protruding smoked-bronze architectural cabinet shell (front at z = 0)
function createHousingGeometry() {
  const zc = -CASE_D * 0.5
  const parts = [
    // Left & right full-height side cheeks
    makeBox(WALL_T, CASE_H, CASE_D, -(CASE_W - WALL_T) * 0.5, 0, zc),
    makeBox(WALL_T, CASE_H, CASE_D, (CASE_W - WALL_T) * 0.5, 0, zc),
    // Top & bottom cap rails
    makeBox(IW, WALL_T, CASE_D, 0, (CASE_H - WALL_T) * 0.5, zc),
    makeBox(IW, WALL_T, CASE_D, 0, -(CASE_H - WALL_T) * 0.5, zc),
    // Crisp stepped bronze front reveal bezel
    makeBox(0.006, IH, 0.010, -(IW * 0.5 - 0.003), 0, -0.005),
    makeBox(0.006, IH, 0.010, (IW * 0.5 - 0.003), 0, -0.005)
  ]
  return mergeParts(parts)
}

// 5-sided open-front vitrine interior cavity with inward-facing normals
function createInteriorGeometry() {
  const parts = []

  const back = new T.PlaneGeometry(IW, IH)
  back.translate(0, 0, -ID)
  parts.push(back)

  const left = new T.PlaneGeometry(ID, IH)
  left.rotateY(Math.PI / 2)
  left.translate(-IW * 0.5, 0, -ID * 0.5)
  parts.push(left)

  const right = new T.PlaneGeometry(ID, IH)
  right.rotateY(-Math.PI / 2)
  right.translate(IW * 0.5, 0, -ID * 0.5)
  parts.push(right)

  const floor = new T.PlaneGeometry(IW, ID)
  floor.rotateX(-Math.PI / 2)
  floor.translate(0, -IH * 0.5, -ID * 0.5)
  parts.push(floor)

  const ceil = new T.PlaneGeometry(IW, ID)
  ceil.rotateX(Math.PI / 2)
  ceil.translate(0, IH * 0.5, -ID * 0.5)
  parts.push(ceil)

  return mergeParts(parts)
}

// Internal matte-black hardware: twin vertical LED channels + 3D guitar neck hanger
function createHardwareGeometry() {
  const parts = []
  const railX = IW * 0.5 - 0.008
  const railZ = -0.032
  // Ultra-slim left & right dark aluminum LED strips
  parts.push(makeBox(0.010, IH - 0.02, 0.014, -railX, 0, railZ))
  parts.push(makeBox(0.010, IH - 0.02, 0.014, railX, 0, railZ))

  // Top recessed downlight trim baffles
  parts.push(makeBox(0.042, 0.007, 0.042, -0.15, IH * 0.5 - 0.004, -0.11))
  parts.push(makeBox(0.042, 0.007, 0.042, 0.15, IH * 0.5 - 0.004, -0.11))

  // Wall-mounted 3D guitar neck hanger (mounted to upper back panel at nut height)
  const hy = 0.358
  const armLen = 0.165
  parts.push(makeBox(0.052, 0.084, 0.012, 0, hy, -ID + 0.006))
  parts.push(makeBox(0.013, 0.013, armLen, 0, hy, -ID + armLen * 0.5))
  const yokeZ = -ID + armLen
  parts.push(makeBox(0.066, 0.013, 0.013, 0, hy, yokeZ))
  for (const s of [-1, 1]) {
    const prong = new T.BoxGeometry(0.011, 0.013, 0.054)
    prong.rotateY(s * 0.08)
    prong.translate(s * 0.029, hy, yokeZ + 0.025)
    parts.push(prong)
    parts.push(makeBox(0.011, 0.021, 0.011, s * 0.031, hy + 0.008, yokeZ + 0.050))
  }

  return mergeParts(parts)
}

// Slim anodized glass door perimeter frame + bottom-corner lock escutcheons
// Origin is on the RIGHT vertical hinge edge (x = 0, door spans x in [-DW, 0])
function createDoorFrameGeometry() {
  const dw = CASE_W - 0.014 // 0.676
  const dh = CASE_H - 0.014 // 1.386
  const bw = 0.012 // sleek razor-thin museum bezel
  const bd = 0.012
  const cx = -dw * 0.5
  const zc = bd * 0.5

  const parts = [
    // Right hinge rail & left latch rail
    makeBox(bw, dh, bd, -bw * 0.5, 0, zc),
    makeBox(bw, dh, bd, -(dw - bw * 0.5), 0, zc),
    // Top & bottom horizontal rails
    makeBox(dw - bw * 2, bw, bd, cx, (dh - bw) * 0.5, zc),
    makeBox(dw - bw * 2, bw, bd, cx, -(dh - bw) * 0.5, zc),
    // Characteristic dark square corner lock & hinge escutcheons at bottom corners
    makeBox(0.042, 0.036, 0.016, -(dw - 0.032), -(dh * 0.5 - 0.028), zc + 0.002),
    makeBox(0.042, 0.036, 0.016, -0.032, -(dh * 0.5 - 0.028), zc + 0.002)
  ]
  return mergeParts(parts)
}

function createDoorGlassGeometry() {
  const dw = CASE_W - 0.038
  const dh = CASE_H - 0.038
  const g = new T.PlaneGeometry(dw, dh)
  g.translate(-(CASE_W - 0.014) * 0.5, 0, 0.007)
  return g
}

// Clean swatch-colored fallback guitar silhouette if a WebP fails to load
function drawFallbackGuitar(ctx, x, y, w, h, swatch) {
  ctx.save()
  ctx.translate(x + w * 0.5, y + h * 0.5)
  const colorMatch = swatch?.match(/#[0-9a-f]{3,8}/i)
  const fill = colorMatch ? colorMatch[0] : '#9b8d7a'
  ctx.fillStyle = '#2c221b'
  ctx.fillRect(-w * 0.065, -h * 0.45, w * 0.13, h * 0.52)
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.ellipse(0, h * 0.23, w * 0.34, h * 0.21, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function createGuitarAtlas(instruments, onUpdate) {
  const canvas = document.createElement('canvas')
  canvas.width = ATLAS_COLS * CELL_W
  canvas.height = ATLAS_ROWS * CELL_H
  const ctx = canvas.getContext('2d')

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.flipY = true
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter

  let started = false
  let pendingNotify = false
  let disposed = false

  function notify() {
    if (disposed || pendingNotify) return
    pendingNotify = true
    requestAnimationFrame(() => {
      pendingNotify = false
      if (!disposed) onUpdate?.()
    })
  }

  function startLoading() {
    if (started || disposed) return
    started = true
    const count = Math.min(instruments.length, ATLAS_COLS * ATLAS_ROWS)
    for (let i = 0; i < count; i++) {
      const entry = instruments[i]
      const col = i % ATLAS_COLS
      const row = Math.floor(i / ATLAS_COLS)
      const ox = col * CELL_W
      const oy = row * CELL_H
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        if (disposed) return
        ctx.clearRect(ox, oy, CELL_W, CELL_H)
        ctx.drawImage(
          img,
          ox + CELL_PAD,
          oy + CELL_PAD,
          CELL_W - CELL_PAD * 2,
          CELL_H - CELL_PAD * 2
        )
        tex.needsUpdate = true
        notify()
      }
      img.onerror = () => {
        if (disposed) return
        ctx.clearRect(ox, oy, CELL_W, CELL_H)
        drawFallbackGuitar(ctx, ox + CELL_PAD, oy + CELL_PAD, CELL_W - CELL_PAD * 2, CELL_H - CELL_PAD * 2, entry.swatch)
        tex.needsUpdate = true
        notify()
      }
      img.src = new URL(`./thumbnails/${entry.id}.webp`, document.baseURI).href
    }
  }

  return {
    texture: tex,
    startLoading,
    dispose() {
      disposed = true
      tex.dispose()
    }
  }
}

export function createGalleryWall(instruments, { onUpdate } = {}) {
  const count = instruments.length
  const group = new T.Group()
  group.name = 'gallery-wall'

  const atlas = createGuitarAtlas(instruments, onUpdate)
  const disposables = []
  const track = obj => { disposables.push(obj); return obj }

  const sharedUniforms = {
    uInteriorGlow: { value: PRESET_LOOK.obsidian.interiorGlow },
    uLedPower: { value: PRESET_LOOK.obsidian.ledPower },
    uGlassReflect: { value: PRESET_LOOK.obsidian.glassReflect },
    uGuitarGain: { value: PRESET_LOOK.obsidian.guitarGain },
    uWallTint: { value: PRESET_LOOK.obsidian.wallTint.clone() },
    uPlinthTint: { value: PRESET_LOOK.obsidian.plinthTint.clone() },
    uDaylightTint: { value: PRESET_LOOK.obsidian.daylightTint.clone() },
    uEclipseFade: { value: 0 },
    uScrollX: { value: 0 },
    uAtlas: { value: atlas.texture }
  }

  // --------------------------------------------------------------------------
  // 1. MONOLITHIC JET-BLACK ARCHITECTURAL BACK WALL + CEILING SOFFIT
  // --------------------------------------------------------------------------
  const backWallGeo = track(new T.PlaneGeometry(18, 6.4))
  const backWallMat = track(new T.ShaderMaterial({
    uniforms: {
      uWallTint: sharedUniforms.uWallTint,
      uDaylightTint: sharedUniforms.uDaylightTint,
      uGlassReflect: sharedUniforms.uGlassReflect,
      uEclipseFade: sharedUniforms.uEclipseFade,
      uScrollX: sharedUniforms.uScrollX
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uWallTint;
      uniform vec3 uDaylightTint;
      uniform float uGlassReflect;
      uniform float uEclipseFade;
      uniform float uScrollX;
      varying vec3 vWorld;

      void main() {
        vec3 col = uWallTint;
        // Subtle architectural satin black panel sheen + whisper cool daylight toward outer edges
        float sideWindow = smoothstep(2.0, 5.4, abs(vWorld.x)) * smoothstep(-0.2, 2.0, vWorld.y);
        col += uDaylightTint * (0.005 + 0.018 * sideWindow) * uGlassReflect;
        // Subtle vertical stone/lacquer architectural joint seams panning with columns
        float seam = smoothstep(0.008, 0.0, abs(fract((vWorld.x + uScrollX) / 0.76 + 0.5) - 0.5) * 0.76);
        col *= 1.0 - 0.50 * seam;
        // Soft warm ambient glow leaking around the vitrine bay zone
        float centerBounce = exp(-dot(vec2(vWorld.x * 0.22, (vWorld.y - 0.55) * 0.60), vec2(vWorld.x * 0.22, (vWorld.y - 0.55) * 0.60)));
        col += vec3(0.018, 0.009, 0.003) * centerBounce * (1.0 - 0.95 * uEclipseFade);
        // Smooth obsidian fade below floor level (especially clean in Eclipse)
        float floorFade = mix(smoothstep(-0.56, -0.34, vWorld.y), smoothstep(-0.42, -0.05, vWorld.y), uEclipseFade);
        col *= floorFade;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }))
  const backWall = new T.Mesh(backWallGeo, backWallMat)
  backWall.position.set(0, 1.25, WALL_BACK_Z - 0.02)
  group.add(backWall)

  // Matte architectural ceiling soffit overhang framing the top of the gallery
  const soffitGeo = track(new T.BoxGeometry(18, 0.14, 1.15))
  const soffitMat = track(new T.MeshPhysicalMaterial({
    color: 0x0c0d10,
    roughness: 0.76,
    metalness: 0.10
  }))
  const soffit = new T.Mesh(soffitGeo, soffitMat)
  soffit.position.set(0, 2.86, WALL_BACK_Z + 0.54)
  group.add(soffit)

  // --------------------------------------------------------------------------
  // 2. GLOSSY JET-BLACK OBSIDIAN PLINTH MONOLITHS (1 InstancedMesh)
  // --------------------------------------------------------------------------
  const plinthGeo = track(new T.BoxGeometry(CASE_W, 1.0, CASE_D))
  const plinthMat = track(new T.ShaderMaterial({
    uniforms: {
      uPlinthTint: sharedUniforms.uPlinthTint,
      uDaylightTint: sharedUniforms.uDaylightTint,
      uGlassReflect: sharedUniforms.uGlassReflect,
      uInteriorGlow: sharedUniforms.uInteriorGlow,
      uEclipseFade: sharedUniforms.uEclipseFade
    },
    vertexShader: `
      varying vec3 vWorld;
      varying vec3 vNormalW;
      void main() {
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uPlinthTint;
      uniform vec3 uDaylightTint;
      uniform float uGlassReflect;
      uniform float uInteriorGlow;
      uniform float uEclipseFade;
      varying vec3 vWorld;
      varying vec3 vNormalW;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorld);
        float ndv = max(dot(N, V), 0.0);
        float fresnel = 0.015 + 0.095 * pow(1.0 - ndv, 4.2);

        // Deep obsidian lacquer cabinet monolith — subtle neutral sheen, no harsh blue band
        vec3 R = reflect(-V, N);
        float verticalSheen = smoothstep(0.28, 0.68, abs(R.x)) * smoothstep(-0.1, 0.45, R.y);
        vec3 col = uPlinthTint * (0.42 + 0.58 * max(N.z, 0.22));
        col += mix(vec3(0.55, 0.52, 0.48), uDaylightTint, 0.35) * fresnel * (0.18 + 0.48 * verticalSheen) * uGlassReflect;
        // Soft warm amber light spill falling down from the vitrine edge immediately above
        float topSpill = smoothstep(-0.24, -0.02, vWorld.y) * max(N.z, 0.0);
        col += vec3(0.048, 0.024, 0.008) * topSpill * uInteriorGlow;
        // Crisp dark contact grounding at the studio floor
        col *= smoothstep(-0.46, -0.36, vWorld.y);
        // Fade gracefully into pure black in Eclipse mode where the floor is hidden
        col *= mix(1.0, smoothstep(-0.34, 0.0, vWorld.y), uEclipseFade);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }))
  const plinthMesh = new T.InstancedMesh(plinthGeo, plinthMat, VISIBLE_COLS)
  plinthMesh.frustumCulled = false
  group.add(plinthMesh)

  // --------------------------------------------------------------------------
  // 3. OUTER SMOKED-BRONZE ARCHITECTURAL VITRINE HOUSINGS (1 InstancedMesh)
  // --------------------------------------------------------------------------
  const housingGeo = track(createHousingGeometry())
  const housingMat = track(new T.MeshPhysicalMaterial({
    color: 0x241e19,
    roughness: 0.36,
    metalness: 0.62
  }))
  const housingMesh = new T.InstancedMesh(housingGeo, housingMat, TOTAL_CASES)
  housingMesh.frustumCulled = false
  group.add(housingMesh)

  // --------------------------------------------------------------------------
  // 4. 5-SIDED ILLUMINATED AMBER VITRINE INTERIORS (Analytical 14-LED Shader!)
  // --------------------------------------------------------------------------
  const interiorGeo = track(createInteriorGeometry())
  const activeAttr = new Float32Array(TOTAL_CASES)
  const seedAttr = new Float32Array(TOTAL_CASES)
  interiorGeo.setAttribute('aActive', new T.InstancedBufferAttribute(activeAttr, 1))
  interiorGeo.setAttribute('aSeed', new T.InstancedBufferAttribute(seedAttr, 1))

  const interiorMat = track(new T.ShaderMaterial({
    uniforms: {
      uInteriorGlow: sharedUniforms.uInteriorGlow,
      uEclipseFade: sharedUniforms.uEclipseFade
    },
    vertexShader: `
      attribute float aActive;
      attribute float aSeed;
      varying vec3 vLocal;
      varying vec3 vNorm;
      varying vec3 vWorld;
      varying float vActive;
      varying float vSeed;
      void main() {
        vLocal = position;
        vNorm = normal;
        vActive = aActive;
        vSeed = aSeed;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uInteriorGlow;
      uniform float uEclipseFade;
      varying vec3 vLocal;
      varying vec3 vNorm;
      varying vec3 vWorld;
      varying float vActive;
      varying float vSeed;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 N = normalize(vNorm);
        float halfW = ${(IW * 0.5).toFixed(4)};
        float halfH = ${(IH * 0.5).toFixed(4)};
        float depth = ${ID.toFixed(4)};

        float isFloor = smoothstep(0.6, 0.9, N.y);
        float isCeil = smoothstep(0.6, 0.9, -N.y);
        float isBack = smoothstep(0.6, 0.9, N.z);
        float isSide = 1.0 - max(max(isFloor, isCeil), isBack);

        // Warm velvety cognac suede/walnut walls + pale champagne-camel pedestal floor
        vec2 grainUv = isBack > 0.5 ? vLocal.xy : (isSide > 0.5 ? vLocal.zy : vLocal.xz);
        float grainFine = hash21(floor(grainUv * vec2(260.0, 90.0)) + vSeed * 13.0) - 0.5;
        float grainBroad = sin(grainUv.x * 54.0 + vSeed * 6.28) * 0.020;
        vec3 wallAlbedo = vec3(0.46, 0.235, 0.102) * (1.0 + grainFine * 0.042 + grainBroad);
        vec3 floorAlbedo = vec3(0.68, 0.49, 0.30) * (1.0 + grainFine * 0.032);
        vec3 ceilAlbedo = vec3(0.26, 0.14, 0.068);
        vec3 albedo = mix(wallAlbedo, floorAlbedo, isFloor);
        albedo = mix(albedo, ceilAlbedo, isCeil);

        // Analytical lighting from 7 warm pinpoint LEDs down each inner front jamb
        float ledX = halfW - 0.020;
        float ledZ = -0.036;
        vec3 accum = vec3(0.0);

        for (int i = 0; i < ${LEDS_PER_SIDE}; i++) {
          float fi = float(i) / ${Number(LEDS_PER_SIDE - 1).toFixed(1)};
          float ly = mix(-halfH + 0.11, halfH - 0.11, fi);

          // Left rail LED
          vec3 dL = vec3(-ledX, ly, ledZ) - vLocal;
          float dist2L = dot(dL, dL);
          float ndlL = max(dot(N, normalize(dL)), 0.0);
          float attenL = 1.0 / (dist2L * 10.5 + 0.048);
          // Vivid scalloped fan pool on the adjacent inner side wall right beside each LED!
          float fanL = isSide * smoothstep(0.28, 0.0, length(vec2(dL.y * 1.15, dL.z * 0.72))) * smoothstep(0.09, 0.0, abs(vLocal.x + halfW));
          float hotL = fanL * fanL;
          accum += vec3(1.00, 0.68, 0.34) * (ndlL * attenL * 0.118 + fanL * 0.75) + vec3(1.0, 0.88, 0.64) * hotL * 0.95;

          // Right rail LED
          vec3 dR = vec3(ledX, ly, ledZ) - vLocal;
          float dist2R = dot(dR, dR);
          float ndlR = max(dot(N, normalize(dR)), 0.0);
          float attenR = 1.0 / (dist2R * 10.5 + 0.048);
          float fanR = isSide * smoothstep(0.28, 0.0, length(vec2(dR.y * 1.15, dR.z * 0.72))) * smoothstep(0.09, 0.0, abs(vLocal.x - halfW));
          float hotR = fanR * fanR;
          accum += vec3(1.00, 0.68, 0.34) * (ndlR * attenR * 0.118 + fanR * 0.75) + vec3(1.0, 0.88, 0.64) * hotR * 0.95;
        }

        // Two recessed warm museum top downlights casting a golden hero pool on the upper/mid back panel
        for (int t = 0; t < 2; t++) {
          float tx = t == 0 ? -0.14 : 0.14;
          vec3 dT = vec3(tx, halfH - 0.015, -0.11) - vLocal;
          float dist2T = dot(dT, dT);
          vec3 dirT = normalize(dT);
          float spot = smoothstep(0.18, 0.85, -dirT.y);
          float ndlT = max(dot(N, dirT), 0.0);
          accum += vec3(1.0, 0.77, 0.45) * ndlT * spot / (dist2T * 2.1 + 0.16) * 0.46;
        }

        // Subtle warm bounce inside the cavity (stronger on pedestal floor, deeper in wall recesses)
        accum += vec3(0.18, 0.095, 0.038) * (0.60 + 0.45 * isFloor);

        // Rich architectural corner ambient occlusion for high tonal depth
        float edgeX = smoothstep(0.0, 0.13, halfW - abs(vLocal.x));
        float edgeY = smoothstep(0.0, 0.14, halfH - abs(vLocal.y));
        float edgeZ = smoothstep(0.0, 0.11, vLocal.z + depth);
        float ao = mix(0.36, 1.0, edgeX * 0.42 + edgeY * 0.34 + edgeZ * 0.24);
        float backCrease = 1.0 - (1.0 - edgeX) * (1.0 - edgeZ) * 0.44 - (1.0 - edgeY) * (1.0 - edgeZ) * 0.36;
        ao *= backCrease;

        // Modulate active empty case behind the hero guitar: slightly deeper warm velvet center
        // so both white and black hero guitars read with razor-sharp contrast, framed by bright amber sides
        float centerDist = length(vec2(vLocal.x / halfW, (vLocal.y + 0.04) / halfH));
        float heroContrast = mix(1.0, mix(0.74, 1.14, smoothstep(0.24, 0.92, centerDist)), vActive);

        vec3 col = albedo * accum * ao * uInteriorGlow * heroContrast;
        // Keep velvet interiors silkily below bloom threshold (1.08)
        col = min(col, vec3(1.02, 0.88, 0.68));
        col *= mix(vec3(1.02, 0.98, 0.94), vec3(0.97, 1.01, 1.04), vSeed);
        // Soften interior luminance inside the planar floor Reflector (mirrored camera y < -0.45),
        // especially grazing side walls, so the dark obsidian floor catches a smooth warm bounce
        // without thin vertical edge reflections.
        float inMirror = step(cameraPosition.y, -0.45);
        col *= mix(1.0, 0.22 * (1.0 - isSide * 0.82), inMirror);
        // Graceful bottom fade in Eclipse mode where the floor is hidden
        col *= mix(1.0, smoothstep(-0.40, -0.10, vWorld.y), uEclipseFade);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }))
  const interiorMesh = new T.InstancedMesh(interiorGeo, interiorMat, TOTAL_CASES)
  interiorMesh.frustumCulled = false
  group.add(interiorMesh)

  // --------------------------------------------------------------------------
  // 5. INTERNAL BLACK HARDWARE (LED CHANNELS + 3D NECK HANGERS, 1 InstancedMesh)
  // --------------------------------------------------------------------------
  const hardwareGeo = track(createHardwareGeometry())
  const hardwareMat = track(new T.MeshPhysicalMaterial({
    color: 0x121110,
    roughness: 0.44,
    metalness: 0.52
  }))
  const hardwareMesh = new T.InstancedMesh(hardwareGeo, hardwareMat, TOTAL_CASES)
  hardwareMesh.frustumCulled = false
  group.add(hardwareMesh)

  // --------------------------------------------------------------------------
  // 6. PINPOINT HDR GLOWING LED PEARLS (1 InstancedMesh, 420 bulbs)
  // --------------------------------------------------------------------------
  const ledGeo = track(new T.PlaneGeometry(0.056, 0.056))
  const ledMat = track(new T.ShaderMaterial({
    uniforms: {
      uLedPower: sharedUniforms.uLedPower,
      uEclipseFade: sharedUniforms.uEclipseFade
    },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uLedPower;
      uniform float uEclipseFade;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        // Soften pinpoint sparks inside the planar floor Reflector (mirrored camera has y < -0.45)
        // so the honed dark obsidian floor catches a silky warm sheen instead of aliased pixel dots!
        float inMirror = step(cameraPosition.y, -0.45);
        float core = exp(-r * r * 12.0);
        float halo = exp(-r * r * 2.8) * 0.55;
        vec3 col = mix(vec3(1.0, 0.58, 0.16), vec3(1.0, 0.96, 0.84), core);
        float power = uLedPower * mix(1.0, 0.18, inMirror);
        float fade = mix(1.0, smoothstep(-0.36, -0.08, vWorld.y), uEclipseFade);
        vec3 radiance = col * (core * mix(2.55, 0.45, inMirror) + halo) * power * fade;
        float alpha = clamp((core + halo) * fade, 0.0, 1.0);
        gl_FragColor = vec4(radiance, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }))
  const ledMesh = new T.InstancedMesh(ledGeo, ledMat, TOTAL_CASES * LEDS_PER_CASE)
  ledMesh.frustumCulled = false
  ledMesh.renderOrder = -2
  group.add(ledMesh)

  // --------------------------------------------------------------------------
  // 7. SCULPTED MULTI-LED CAST GUITAR SHADOWS ON BACK WALLS (1 InstancedMesh)
  // --------------------------------------------------------------------------
  const GUITAR_H = 1.08
  const GUITAR_W = GUITAR_H * (CELL_W / CELL_H)
  const GUITAR_Y = -0.02
  const GUITAR_Z = -0.145

  const shadowGeo = track(new T.PlaneGeometry(GUITAR_W * 1.24, GUITAR_H * 1.10))
  shadowGeo.translate(0, GUITAR_Y + 0.015, -ID + 0.005)
  const shadowCellAttr = new Float32Array(TOTAL_CASES * 2)
  const shadowPresentAttr = new Float32Array(TOTAL_CASES)
  shadowGeo.setAttribute('aCell', new T.InstancedBufferAttribute(shadowCellAttr, 2))
  shadowGeo.setAttribute('aPresent', new T.InstancedBufferAttribute(shadowPresentAttr, 1))

  const shadowMat = track(new T.ShaderMaterial({
    uniforms: {
      uAtlas: sharedUniforms.uAtlas,
      uInteriorGlow: sharedUniforms.uInteriorGlow
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec2 aCell;
      attribute float aPresent;
      varying vec2 vUv;
      varying vec2 vCell;
      varying float vPresent;
      void main() {
        vUv = uv;
        vCell = aCell;
        vPresent = aPresent;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uAtlas;
      uniform float uInteriorGlow;
      varying vec2 vUv;
      varying vec2 vCell;
      varying float vPresent;

      float sampleMask(vec2 localUv) {
        if (localUv.x < 0.01 || localUv.x > 0.99 || localUv.y < 0.01 || localUv.y > 0.99) return 0.0;
        vec2 cellSize = vec2(1.0 / ${ATLAS_COLS.toFixed(1)}, 1.0 / ${ATLAS_ROWS.toFixed(1)});
        float rowBottom = (${(ATLAS_ROWS - 1).toFixed(1)} - vCell.y);
        vec2 atlasUv = (vec2(vCell.x, rowBottom) + localUv) * cellSize;
        return texture2D(uAtlas, atlasUv).a;
      }

      void main() {
        if (vPresent <= 0.005) discard;
        // Distinct fanned multi-source shadow lobes from left & right LED strips + top downlights
        vec2 leftLobe = vUv + vec2(0.082, -0.022);
        vec2 rightLobe = vUv + vec2(-0.082, -0.022);
        vec2 coreLobe = vUv + vec2(0.0, 0.014);

        float s = 0.0;
        s += sampleMask(coreLobe) * 0.28;
        s += sampleMask(leftLobe) * 0.24;
        s += sampleMask(leftLobe + vec2(0.036, 0.014)) * 0.14;
        s += sampleMask(rightLobe) * 0.24;
        s += sampleMask(rightLobe + vec2(-0.036, 0.014)) * 0.14;
        s += sampleMask(vUv + vec2(0.0, -0.032)) * 0.12;

        float alpha = clamp(s * 0.78, 0.0, 0.74) * vPresent * smoothstep(0.0, 0.30, uInteriorGlow);
        if (alpha <= 0.004) discard;
        gl_FragColor = vec4(0.038, 0.012, 0.003, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }))
  const shadowMesh = new T.InstancedMesh(shadowGeo, shadowMat, TOTAL_CASES)
  shadowMesh.frustumCulled = false
  shadowMesh.renderOrder = -3
  group.add(shadowMesh)

  // --------------------------------------------------------------------------
  // 8. HANGING COLLECTION GUITARS INSIDE VITRINES (1 InstancedMesh, 30 cases)
  // --------------------------------------------------------------------------
  const guitarGeo = track(new T.PlaneGeometry(GUITAR_W, GUITAR_H))
  guitarGeo.translate(0, GUITAR_Y, GUITAR_Z)
  const guitarCellAttr = new Float32Array(TOTAL_CASES * 2)
  const guitarPresentAttr = new Float32Array(TOTAL_CASES)
  guitarGeo.setAttribute('aCell', new T.InstancedBufferAttribute(guitarCellAttr, 2))
  guitarGeo.setAttribute('aPresent', new T.InstancedBufferAttribute(guitarPresentAttr, 1))

  const guitarMat = track(new T.ShaderMaterial({
    uniforms: {
      uAtlas: sharedUniforms.uAtlas,
      uGuitarGain: sharedUniforms.uGuitarGain,
      uInteriorGlow: sharedUniforms.uInteriorGlow
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec2 aCell;
      attribute float aPresent;
      varying vec2 vUv;
      varying vec2 vCell;
      varying float vPresent;
      void main() {
        vUv = uv;
        vCell = aCell;
        vPresent = aPresent;
        vec3 pos = position;
        pos.z += (1.0 - aPresent) * 0.06;
        vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uAtlas;
      uniform float uGuitarGain;
      uniform float uInteriorGlow;
      varying vec2 vUv;
      varying vec2 vCell;
      varying float vPresent;

      vec4 sampleCell(vec2 localUv) {
        vec2 cellSize = vec2(1.0 / ${ATLAS_COLS.toFixed(1)}, 1.0 / ${ATLAS_ROWS.toFixed(1)});
        float rowBottom = (${(ATLAS_ROWS - 1).toFixed(1)} - vCell.y);
        vec2 atlasUv = (vec2(vCell.x, rowBottom) + clamp(localUv, 0.005, 0.995)) * cellSize;
        return texture2D(uAtlas, atlasUv);
      }

      void main() {
        if (vPresent <= 0.005) discard;
        vec4 texel = sampleCell(vUv);
        float alpha = texel.a * vPresent;
        if (alpha <= 0.015) discard;

        // Silhouette edge normal estimate to catch warm golden rim light from side LED strips
        float aL = sampleCell(vUv - vec2(0.016, 0.0)).a;
        float aR = sampleCell(vUv + vec2(0.016, 0.0)).a;
        float edgeRim = clamp(abs(aL - aR) * 1.45, 0.0, 1.0);

        // Warm 2900K museum gallery key wash + soft top-to-bottom illumination gradient
        float verticalLight = mix(0.84, 1.12, smoothstep(0.05, 0.88, vUv.y));
        vec3 warmGallery = vec3(1.06, 0.93, 0.78) * verticalLight;
        vec3 col = texel.rgb * warmGallery * uGuitarGain;
        // Golden LED rim catchlight along guitar body & neck edges
        col += vec3(0.46, 0.26, 0.10) * edgeRim * uInteriorGlow * 0.46;

        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }))
  const guitarMesh = new T.InstancedMesh(guitarGeo, guitarMat, TOTAL_CASES)
  guitarMesh.frustumCulled = false
  guitarMesh.renderOrder = -2
  group.add(guitarMesh)

  // --------------------------------------------------------------------------
  // 9. HINGED GLASS DOOR FRAMES + HARDWARE (1 InstancedMesh, 30 doors)
  // --------------------------------------------------------------------------
  const doorFrameGeo = track(createDoorFrameGeometry())
  const doorFrameMat = track(new T.MeshPhysicalMaterial({
    color: 0x26201b,
    roughness: 0.28,
    metalness: 0.74
  }))
  const doorFrameMesh = new T.InstancedMesh(doorFrameGeo, doorFrameMat, TOTAL_CASES)
  doorFrameMesh.frustumCulled = false
  group.add(doorFrameMesh)

  // --------------------------------------------------------------------------
  // 10. ULTRA-CLEAR MUSEUM GLASS PANES WITH VIEW-DEPENDENT DAYLIGHT REFLECTIONS
  // --------------------------------------------------------------------------
  const doorGlassGeo = track(createDoorGlassGeometry())
  doorGlassGeo.computeBoundingBox()
  const doorGlassMat = track(new T.ShaderMaterial({
    uniforms: {
      uGlassReflect: sharedUniforms.uGlassReflect,
      uDaylightTint: sharedUniforms.uDaylightTint,
      uInteriorGlow: sharedUniforms.uInteriorGlow
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 vWorld;
      varying vec3 vNormalW;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uGlassReflect;
      uniform vec3 uDaylightTint;
      uniform float uInteriorGlow;
      varying vec3 vWorld;
      varying vec3 vNormalW;
      varying vec2 vUv;

      void main() {
        vec3 N = normalize(vNormalW);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(cameraPosition - vWorld);
        float ndv = max(dot(N, V), 0.0);
        // Ultra-clear low-iron museum glass: crystal clear straight-on, crisp specular at oblique angles
        float fresnel = 0.018 + 0.30 * pow(1.0 - ndv, 3.8);

        // World-space reflection of flanking architectural daylight windows & ceiling track spots
        vec3 R = reflect(-V, N);
        float winMaskX = smoothstep(0.10, 0.34, abs(R.x)) * (1.0 - smoothstep(0.76, 0.96, abs(R.x)));
        float winMaskY = smoothstep(-0.12, 0.16, R.y) * (1.0 - smoothstep(0.60, 0.84, R.y));
        float hBar = smoothstep(0.022, 0.055, abs(fract(R.y * 3.4 + 0.18) - 0.5));
        float vBar = smoothstep(0.022, 0.052, abs(fract(R.x * 3.8 + 0.22) - 0.5));
        float windowPane = winMaskX * winMaskY * hBar * vBar;

        // Crisp slanted showroom daylight reflection panes gliding across upper glass as wall pans
        float tiltCoord = vUv.y * 1.18 - vUv.x * 0.42 + R.x * 0.65;
        float paneA = smoothstep(0.42, 0.46, tiltCoord) * (1.0 - smoothstep(0.78, 0.83, tiltCoord));
        float paneB = smoothstep(0.86, 0.90, tiltCoord) * (1.0 - smoothstep(1.06, 1.12, tiltCoord));
        float mullionV = smoothstep(0.025, 0.06, abs(fract(vUv.x * 1.4 + R.x * 1.2 + 0.2) - 0.5));
        float showroomGlint = (paneA * 0.62 + paneB * 0.38) * (0.45 + 0.55 * mullionV);
        float ceilingTrack = smoothstep(0.40, 0.58, R.y) * smoothstep(0.78, 0.96, sin(R.x * 16.0));

        vec3 reflCol = uDaylightTint * (0.14 + windowPane * 0.65 + showroomGlint * 0.85 + ceilingTrack * 0.35);
        // Fine warm-gold bevel highlight tracing the tempered glass edge
        float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float edgeBevel = 1.0 - smoothstep(0.0, 0.016, edgeDist);
        reflCol += vec3(0.75, 0.52, 0.28) * edgeBevel * 0.48 * uInteriorGlow;

        float inMirror = step(cameraPosition.y, -0.45);
        float alpha = clamp((fresnel * (0.24 + windowPane * 0.42) + showroomGlint * 0.095 + edgeBevel * 0.16) * uGlassReflect, 0.0, 0.28) * mix(1.0, 0.15, inMirror);
        gl_FragColor = vec4(reflCol * uGlassReflect, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  }))
  const doorGlassMesh = new T.InstancedMesh(doorGlassGeo, doorGlassMat, TOTAL_CASES)
  doorGlassMesh.frustumCulled = false
  doorGlassMesh.renderOrder = -1
  group.add(doorGlassMesh)

  // --------------------------------------------------------------------------
  // DYNAMIC CAROUSEL STATE (Panning + Per-Column Open Door / Guitar Presence)
  // --------------------------------------------------------------------------
  let scrollPos = 0
  let pan = null
  let activeCol = 0
  let neighborsOpen = false
  let initialized = false
  let visible = true

  // Smooth per-column open factor (0 = closed with guitar inside, 1 = open & empty)
  const openAmounts = new Map()

  const tmpMat = new T.Matrix4()
  const localRay = new T.Ray()
  const tmpPos = new T.Vector3()
  const tmpQuat = new T.Quaternion()
  const tmpScale = new T.Vector3(1, 1, 1)
  const tmpEuler = new T.Euler()
  const ledQuatL = new T.Quaternion().setFromEuler(new T.Euler(0, 0.78, 0))
  const ledQuatR = new T.Quaternion().setFromEuler(new T.Euler(0, -0.78, 0))

  function goalOpenFor(col) {
    if (col === activeCol) return 1
    if (neighborsOpen && Math.abs(col - activeCol) === 1) return 1
    return 0
  }

  function columnBase(col) {
    return EVEN_BASE_Y + (mod(col, 2) ? ODD_STAGGER : 0)
  }

  function hangingPose(col, offset) {
    return {
      x: offset * COL_PITCH,
      y: columnBase(col) + CASE_H / 2 + GUITAR_Y,
      z: CASE_FRONT_Z + (mod(col, 2) ? 0.032 : 0) + GUITAR_Z,
      // Match the framing margin used by scripts/capture.js and the atlas padding.
      height: GUITAR_H * (1 - 2 * CELL_PAD / CELL_H) / 1.04
    }
  }

  // Only the two neighboring lower cases double as navigation controls.
  // Use their rendered glass panes so the hit areas follow the stagger and camera.
  function hitNeighbor(ray) {
    if (!visible || neighborsOpen || pan) return 0
    for (let step = -1; step <= 1; step += 2) {
      const instance = (HALF_COLS + step) * TIERS
      if (guitarPresentAttr[instance] < 0.99) continue
      doorGlassMesh.getMatrixAt(instance, tmpMat)
      tmpMat.premultiply(doorGlassMesh.matrixWorld).invert()
      localRay.copy(ray).applyMatrix4(tmpMat)
      if (localRay.intersectsBox(doorGlassGeo.boundingBox)) return step
    }
    return 0
  }

  function syncInstances() {
    sharedUniforms.uScrollX.value = scrollPos * COL_PITCH
    const baseCol = Math.round(scrollPos)
    const activeAttrBuf = interiorGeo.getAttribute('aActive')
    const seedAttrBuf = interiorGeo.getAttribute('aSeed')
    const sCellBuf = shadowGeo.getAttribute('aCell')
    const sPresBuf = shadowGeo.getAttribute('aPresent')
    const gCellBuf = guitarGeo.getAttribute('aCell')
    const gPresBuf = guitarGeo.getAttribute('aPresent')

    let caseIdx = 0
    let ledIdx = 0

    for (let slot = 0; slot < VISIBLE_COLS; slot++) {
      const col = baseCol + slot - HALF_COLS
      const x = (col - scrollPos) * COL_PITCH
      const isOdd = mod(col, 2) === 1
      const reliefZ = isOdd ? 0.032 : 0.0
      const frontZ = CASE_FRONT_Z + reliefZ

      // Monolithic glossy obsidian plinth underneath this column
      const plinthTopY = columnBase(col)
      const plinthH = Math.max(0.08, plinthTopY - FLOOR_Y)
      tmpPos.set(x, FLOOR_Y + plinthH * 0.5, frontZ - CASE_D * 0.5)
      tmpQuat.identity()
      tmpScale.set(1, plinthH, 1)
      tmpMat.compose(tmpPos, tmpQuat, tmpScale)
      plinthMesh.setMatrixAt(slot, tmpMat)

      const primaryGuitarIdx = mod(col, count)

      for (let tier = 0; tier < TIERS; tier++) {
        const yBottom = plinthTopY + tier * (CASE_H + TIER_GAP)
        const yCenter = yBottom + CASE_H * 0.5

        const guitarIdx = tier === 0 ? primaryGuitarIdx : mod(primaryGuitarIdx + 7, count)
        const openVal = tier === 0 ? (openAmounts.get(col) ?? 0) : 0
        const doorEase = openVal * openVal * (3 - 2 * openVal)
        // The moving 3D models take the place of the two flat wall images.
        const inFlight = tier === 0 && pan?.transfer && (col === activeCol || col === pan.previous)
        const present = 1.0 - Math.min(1.0, openVal * 1.35)

        tmpPos.set(x, yCenter, frontZ)
        tmpQuat.identity()
        tmpScale.set(1, 1, 1)
        tmpMat.compose(tmpPos, tmpQuat, tmpScale)

        housingMesh.setMatrixAt(caseIdx, tmpMat)
        interiorMesh.setMatrixAt(caseIdx, tmpMat)
        hardwareMesh.setMatrixAt(caseIdx, tmpMat)
        shadowMesh.setMatrixAt(caseIdx, tmpMat)
        guitarMesh.setMatrixAt(caseIdx, tmpMat)

        // Hinged door pivoted on its right vertical edge; keep left neighbor ajar inside its own bay
        const hingeX = x + CASE_W * 0.5 - 0.007
        const openAngle = (neighborsOpen && col === activeCol - 1) ? DOOR_LEFT_NEIGHBOR_ANGLE : DOOR_OPEN_ANGLE
        tmpPos.set(hingeX, yCenter, frontZ)
        tmpEuler.set(0, doorEase * openAngle, 0)
        tmpQuat.setFromEuler(tmpEuler)
        tmpMat.compose(tmpPos, tmpQuat, tmpScale)
        doorFrameMesh.setMatrixAt(caseIdx, tmpMat)
        doorGlassMesh.setMatrixAt(caseIdx, tmpMat)

        activeAttr[caseIdx] = openVal
        seedAttr[caseIdx] = mod(guitarIdx * 17 + tier * 53, 19) / 18

        const atlasCol = guitarIdx % ATLAS_COLS
        const atlasRow = Math.floor(guitarIdx / ATLAS_COLS)
        const ci2 = caseIdx * 2
        shadowCellAttr[ci2] = guitarCellAttr[ci2] = atlasCol
        shadowCellAttr[ci2 + 1] = guitarCellAttr[ci2 + 1] = atlasRow
        shadowPresentAttr[caseIdx] = present
        guitarPresentAttr[caseIdx] = inFlight ? 0 : present

        // 14 physical pinpoint LED pearls along left & right inner rails
        const railOffset = IW * 0.5 - 0.020
        const ledZ = frontZ - 0.036
        for (let i = 0; i < LEDS_PER_SIDE; i++) {
          const t = i / (LEDS_PER_SIDE - 1)
          const ly = yCenter + T.MathUtils.lerp(-IH * 0.5 + 0.11, IH * 0.5 - 0.11, t)

          tmpPos.set(x - railOffset, ly, ledZ)
          tmpMat.compose(tmpPos, ledQuatL, tmpScale)
          ledMesh.setMatrixAt(ledIdx++, tmpMat)

          tmpPos.set(x + railOffset, ly, ledZ)
          tmpMat.compose(tmpPos, ledQuatR, tmpScale)
          ledMesh.setMatrixAt(ledIdx++, tmpMat)
        }

        caseIdx++
      }
    }

    plinthMesh.instanceMatrix.needsUpdate = true
    housingMesh.instanceMatrix.needsUpdate = true
    interiorMesh.instanceMatrix.needsUpdate = true
    hardwareMesh.instanceMatrix.needsUpdate = true
    shadowMesh.instanceMatrix.needsUpdate = true
    guitarMesh.instanceMatrix.needsUpdate = true
    doorFrameMesh.instanceMatrix.needsUpdate = true
    doorGlassMesh.instanceMatrix.needsUpdate = true
    ledMesh.instanceMatrix.needsUpdate = true

    activeAttrBuf.needsUpdate = true
    seedAttrBuf.needsUpdate = true
    sCellBuf.needsUpdate = true
    sPresBuf.needsUpdate = true
    gCellBuf.needsUpdate = true
    gPresBuf.needsUpdate = true
  }

  function ensureOpenKeys() {
    if (!openAmounts.has(activeCol)) openAmounts.set(activeCol, 0)
    if (neighborsOpen) {
      if (!openAmounts.has(activeCol - 1)) openAmounts.set(activeCol - 1, 0)
      if (!openAmounts.has(activeCol + 1)) openAmounts.set(activeCol + 1, 0)
    }
  }

  function snapOpenState() {
    openAmounts.clear()
    openAmounts.set(activeCol, 1)
    if (neighborsOpen) {
      openAmounts.set(activeCol - 1, 1)
      openAmounts.set(activeCol + 1, 1)
    }
  }

  function select(index, step = 0, immediate = false, glide = false) {
    const previous = activeCol
    let delta = mod(index - mod(previous, count), count)
    if (delta && (step < 0 || (!step && delta > count / 2))) delta -= count
    activeCol = initialized ? previous + delta : index
    if (!initialized || immediate) {
      initialized = true
      pan = null
      scrollPos = activeCol
      snapOpenState()
      syncInstances()
      return
    }

    const transfer = glide && visible && !neighborsOpen && Math.abs(delta) === 1
    pan = { from: scrollPos, previous, elapsed: 0, transfer }
    ensureOpenKeys()
    if (transfer) {
      pan.opening = openAmounts.get(activeCol)
      pan.closing = openAmounts.get(previous) ?? 0
      return {
        incoming: hangingPose(activeCol, activeCol - scrollPos),
        outgoing: hangingPose(previous, -delta)
      }
    }
  }

  function setNeighborsOpen(show, immediate = false) {
    if (neighborsOpen === show) return
    neighborsOpen = show
    if (pan) pan.transfer = false
    if (immediate) {
      snapOpenState()
      syncInstances()
    } else {
      ensureOpenKeys()
    }
  }

  function update(dt, immediate = false) {
    let moving = false
    let changed = false

    const transfer = pan?.transfer && !immediate
    if (pan) {
      changed = true
      pan.elapsed += dt
      const progress = immediate ? 1 : Math.min(1, pan.elapsed / SWITCH_DURATION)
      scrollPos = T.MathUtils.lerp(pan.from, activeCol, T.MathUtils.smoothstep(progress, 0, 1))
      if (transfer) {
        // Swing clear before lifting out, then close behind the returning model.
        const opening = T.MathUtils.smoothstep(progress, 0, 0.25)
        const closing = T.MathUtils.smoothstep(progress, 0.75, 1)
        openAmounts.set(activeCol, T.MathUtils.lerp(pan.opening, 1, opening))
        openAmounts.set(pan.previous, pan.closing * (1 - closing))
      }
      if (progress === 1) pan = null
      else moving = true
    }

    const doorAlpha = immediate ? 1 : 1 - Math.exp(-12.0 * dt)
    ensureOpenKeys()

    for (const [col, val] of openAmounts.entries()) {
      if (pan?.transfer && (col === activeCol || col === pan.previous)) continue
      const goal = goalOpenFor(col)
      const diff = goal - val
      if (Math.abs(diff) > 1.5e-3) {
        changed = true
        if (immediate) {
          if (goal === 0) openAmounts.delete(col)
          else openAmounts.set(col, goal)
        } else {
          const proximity = goal === 1 ? T.MathUtils.clamp(1.25 - Math.abs(activeCol - scrollPos) * 0.45, 0.25, 1.0) : 1.0
          openAmounts.set(col, val + diff * doorAlpha * proximity)
          moving = true
        }
      } else if (diff !== 0) {
        if (goal === 0) openAmounts.delete(col)
        else openAmounts.set(col, goal)
        changed = true
      } else if (goal === 0) {
        openAmounts.delete(col)
      }
    }

    if (changed) syncInstances()
    return moving
  }

  function setPreset(name) {
    const look = PRESET_LOOK[name] ?? PRESET_LOOK.obsidian
    sharedUniforms.uInteriorGlow.value = look.interiorGlow
    sharedUniforms.uLedPower.value = look.ledPower
    sharedUniforms.uGlassReflect.value = look.glassReflect
    sharedUniforms.uGuitarGain.value = look.guitarGain
    sharedUniforms.uWallTint.value.copy(look.wallTint)
    sharedUniforms.uPlinthTint.value.copy(look.plinthTint)
    sharedUniforms.uDaylightTint.value.copy(look.daylightTint)
    sharedUniforms.uEclipseFade.value = look.eclipseFade
    housingMat.color.setHex(look.housingColor)
    doorFrameMat.color.setHex(look.doorFrameColor)
    soffitMat.color.copy(look.plinthTint)
    const dimmed = look.eclipseFade > 0
    const envScale = dimmed ? 0.01 : 1
    const specScale = dimmed ? 0.03 : 1
    housingMat.envMapIntensity = envScale
    doorFrameMat.envMapIntensity = envScale
    hardwareMat.envMapIntensity = envScale
    soffitMat.envMapIntensity = envScale
    housingMat.specularIntensity = specScale
    doorFrameMat.specularIntensity = specScale
    hardwareMat.specularIntensity = specScale
    soffitMat.specularIntensity = specScale
    housingMat.roughness = dimmed ? 0.96 : 0.36
    housingMat.metalness = dimmed ? 0.0 : 0.62
    doorFrameMat.roughness = dimmed ? 0.96 : 0.28
    doorFrameMat.metalness = dimmed ? 0.0 : 0.74
    hardwareMat.roughness = dimmed ? 0.96 : 0.44
    hardwareMat.metalness = dimmed ? 0.0 : 0.52
  }

  function setVisible(val) {
    visible = val
    group.visible = val
    if (val) atlas.startLoading()
  }

  // Defer thumbnail loading one microtask so offline capture can hide the backdrop first.
  queueMicrotask(() => {
    if (visible) atlas.startLoading()
  })

  select(0, 0, true)

  return {
    group,
    hitNeighbor,
    select,
    setNeighborsOpen,
    update,
    setPreset,
    setVisible,
    dispose() {
      atlas.dispose()
      for (const item of disposables) item.dispose()
    }
  }
}
