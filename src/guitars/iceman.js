import * as THREE from 'three';
import { armPlane } from '../lib/carvedBody.js';
import { bobbinGeometry } from '../lib/pickups.js';
import { partGroup } from '../lib/luthierParts.js';
import { createBlackPlasticMaterial, getLacquerMicroMaps, mulberry32 } from '../lib/materials.js';

export function buildIceman() {
  const rand = mulberry32(700);
  // =========================================================================
  // 3. PROCEDURAL TEXTURES (ROSEWOOD, MOTHER-OF-PEARL, HEADSTOCK DECALS)
  // =========================================================================
  function createRosewoodTextures() {
    const w = 1024, h = 1024;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = w; diffCanvas.height = h;
    const dCtx = diffCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w; bumpCanvas.height = h;
    const bCtx = bumpCanvas.getContext('2d');

    // Rich dark Indian rosewood base
    dCtx.fillStyle = '#332016';
    dCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);

    // Vertical wood grain streaks
    for (let i = 0; i < 420; i++) {
      const x = rand() * w;
      const width = 1 + rand() * 14;
      const shade = rand();
      if (shade < 0.45) {
        dCtx.fillStyle = `rgba(22, 11, 7, ${0.18 + rand() * 0.32})`;
      } else if (shade < 0.82) {
        dCtx.fillStyle = `rgba(76, 46, 28, ${0.16 + rand() * 0.28})`;
      } else {
        dCtx.fillStyle = `rgba(104, 66, 40, ${0.12 + rand() * 0.18})`;
      }
      dCtx.beginPath();
      dCtx.moveTo(x, 0);
      const drift1 = (rand() - 0.5) * 24;
      const drift2 = (rand() - 0.5) * 24;
      dCtx.bezierCurveTo(x + drift1, h * 0.33, x + drift2, h * 0.66, x + (rand() - 0.5) * 16, h);
      dCtx.lineWidth = width;
      dCtx.strokeStyle = dCtx.fillStyle;
      dCtx.stroke();
    }

    // Fine open rosewood pores
    for (let i = 0; i < 9000; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const len = 4 + rand() * 24;
      const pw = 0.6 + rand() * 1.1;
      dCtx.fillStyle = `rgba(15, 8, 5, ${0.25 + rand() * 0.35})`;
      dCtx.fillRect(px, py, pw, len);
      bCtx.fillStyle = `rgba(20, 20, 20, ${0.35 + rand() * 0.4})`;
      bCtx.fillRect(px, py, pw, len);
    }

    const map = new THREE.CanvasTexture(diffCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.anisotropy = 8;

    return { map, bumpMap };
  }

  function createPearloidTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e5e2d5';
    ctx.fillRect(0, 0, size, size);

    // Warm mother-of-pearl / abalone mottling
    const palette = [
      'rgba(255, 252, 240, 0.42)',
      'rgba(220, 214, 188, 0.35)',
      'rgba(196, 208, 198, 0.28)',
      'rgba(232, 218, 224, 0.26)',
      'rgba(168, 162, 140, 0.25)',
      'rgba(248, 245, 232, 0.45)'
    ];
    for (let i = 0; i < 240; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const r = 10 + rand() * 68;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      const col = palette[Math.floor(rand() * palette.length)];
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(225, 220, 205, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle mineral shimmer veins
    for (let i = 0; i < 65; i++) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.15 + rand() * 0.25})`;
      ctx.lineWidth = 1 + rand() * 3;
      ctx.beginPath();
      const x0 = rand() * size;
      const y0 = rand() * size;
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(
        x0 + (rand() - 0.5) * 140,
        y0 + (rand() - 0.5) * 140,
        x0 + (rand() - 0.5) * 200,
        y0 + (rand() - 0.5) * 200
      );
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createPearloidIbanezLogoTexture() {
    const w = 1024, h = 2048;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Build offscreen mother-of-pearl pattern
    const pearlCanvas = document.createElement('canvas');
    pearlCanvas.width = 512; pearlCanvas.height = 512;
    const pCtx = pearlCanvas.getContext('2d');
    const baseGrad = pCtx.createLinearGradient(0, 0, 512, 512);
    baseGrad.addColorStop(0, '#eef1f3');
    baseGrad.addColorStop(0.25, '#dcd9ce');
    baseGrad.addColorStop(0.5, '#f2f7f5');
    baseGrad.addColorStop(0.75, '#d5d9e0');
    baseGrad.addColorStop(1, '#ebe8dc');
    pCtx.fillStyle = baseGrad;
    pCtx.fillRect(0, 0, 512, 512);

    const pearlTints = [
      'rgba(255,255,255,0.55)',
      'rgba(210,224,230,0.42)',
      'rgba(235,222,208,0.38)',
      'rgba(182,190,196,0.35)',
      'rgba(225,212,232,0.32)'
    ];
    for (let i = 0; i < 180; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 12 + rand() * 56;
      const g = pCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, pearlTints[i % pearlTints.length]);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      pCtx.fillStyle = g;
      pCtx.beginPath();
      pCtx.arc(x, y, r, 0, Math.PI * 2);
      pCtx.fill();
    }
    const pearlPattern = ctx.createPattern(pearlCanvas, 'repeat');

    // Draw rotated vertical Ibanez logo (reads bottom -> top along left edge, matching reference)
    ctx.save();
    ctx.translate(w * 0.52, h * 0.54);
    ctx.rotate(-Math.PI / 2);

    // 1. Upper crescent swoosh (runs along left side of headstock toward the sharp tip)
    ctx.beginPath();
    ctx.moveTo(190, -142);
    ctx.quadraticCurveTo(540, -198, 860, -108);
    ctx.quadraticCurveTo(535, -162, 190, -114);
    ctx.closePath();
    ctx.fillStyle = pearlPattern;
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(42, 46, 52, 0.85)';
    ctx.stroke();

    // 2. Classic bold angular Ibanez underline / V-swoosh beneath the lettering
    ctx.beginPath();
    ctx.moveTo(-430, 145);
    ctx.quadraticCurveTo(-240, 82, 345, 76);
    ctx.lineTo(385, 114);
    ctx.quadraticCurveTo(-185, 118, -430, 145);
    ctx.closePath();
    ctx.fillStyle = pearlPattern;
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(42, 46, 52, 0.85)';
    ctx.stroke();

    // Trailing hook under the "I"
    ctx.beginPath();
    ctx.moveTo(-360, 118);
    ctx.lineTo(-270, 215);
    ctx.lineTo(-298, 224);
    ctx.lineTo(-395, 128);
    ctx.closePath();
    ctx.fillStyle = pearlPattern;
    ctx.fill();
    ctx.stroke();

    // 3. "Ibanez" bold condensed italic serif-hybrid logotype
    ctx.font = 'italic 900 228px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Slight horizontal compression for authentic Ibanez proportions
    ctx.save();
    ctx.scale(0.96, 1.08);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(38, 42, 48, 0.88)';
    ctx.strokeText('Ibanez', -28, -22);
    ctx.fillStyle = pearlPattern;
    ctx.fillText('Ibanez', -28, -22);

    // Subtle inner specular highlight stroke
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.strokeText('Ibanez', -30, -25);
    ctx.restore();

    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createBackHeadstockTexture() {
    const w = 512, h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(28, 30, 34, 0.72)';
    ctx.textAlign = 'center';
    ctx.font = '700 42px Arial, sans-serif';
    ctx.fillText('ICT700', w / 2, 165);
    ctx.font = '600 18px Arial, sans-serif';
    ctx.fillText('DESIGNED BY IBANEZ', w / 2, 220);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const rosewood = createRosewoodTextures();
  const pearloidMap = createPearloidTexture();
  const ibanezLogoTex = createPearloidIbanezLogoTexture();
  const backHeadstockTex = createBackHeadstockTexture();

  // =========================================================================
  // 4. SHARED MATERIALS
  // =========================================================================
  const ictLacquerMicro = getLacquerMicroMaps();
  const whiteGlossMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f5f7,
    roughness: 0.14,
    roughnessMap: ictLacquerMicro.roughnessMap,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.042,
    clearcoatNormalMap: ictLacquerMicro.normalMap,
    clearcoatNormalScale: new THREE.Vector2(0.14, 0.14),
    ior: 1.52,
    reflectivity: 0.92
  });

  const blackBindingMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0c0e,
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08
  });

  const rosewoodMat = new THREE.MeshStandardMaterial({
    map: rosewood.map,
    bumpMap: rosewood.bumpMap,
    bumpScale: 0.0008,
    roughness: 0.62,
    metalness: 0.02
  });

  const pearloidInlayMat = new THREE.MeshPhysicalMaterial({
    map: pearloidMap,
    color: 0xf6f2e2,
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    iridescence: 0.65,
    iridescenceIOR: 1.35
  });

  const cosmoBlackMat = new THREE.MeshStandardMaterial({
    color: 0x16171a,
    roughness: 0.24,
    metalness: 0.88
  });

  const matteBlackMetalMat = new THREE.MeshStandardMaterial({
    color: 0x121316,
    roughness: 0.42,
    metalness: 0.72
  });

  const blackPlasticMat = createBlackPlasticMaterial();

  const fretWireMat = new THREE.MeshStandardMaterial({
    color: 0xd9dde2,
    roughness: 0.16,
    metalness: 0.95
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe4e8ee,
    roughness: 0.12,
    metalness: 0.98
  });

  const woundStringMat = new THREE.MeshStandardMaterial({
    color: 0xc8cdd4,
    roughness: 0.32,
    metalness: 0.92
  });

  const plainStringMat = new THREE.MeshStandardMaterial({
    color: 0xe6eaef,
    roughness: 0.16,
    metalness: 0.97
  });

  // =========================================================================
  // 5. GUITAR DIMENSIONS & SCALE CONSTANTS (METERS)
  // =========================================================================
  const SCALE = 0.648;          // 25.5" scale length
  const BRIDGE_Y = -0.155;      // Saddle line
  const NUT_Y = BRIDGE_Y + SCALE; // +0.493
  const BODY_THICK = 0.044;     // 44mm body thickness
  const NUT_W = 0.043;          // 43mm nut width
  const FB_END_W = 0.058;       // 58mm at 24th fret
  const FB_RADIUS = 0.400;      // 400mm Ibanez Wizard fretboard radius
  const FB_BASE_Z = 0.0055;     // Fretboard top crown height at edges
  const FB_CROWN_EXTRA = 0.0022;

  function fretY(n) {
    return NUT_Y - SCALE * (1 - Math.pow(2, -n / 12));
  }

  const FB_END_Y = fretY(24) - 0.008; // ~ -0.001

  function neckWidthAtY(y) {
    const t = THREE.MathUtils.clamp((NUT_Y - y) / (NUT_Y - FB_END_Y), 0, 1);
    return THREE.MathUtils.lerp(NUT_W, FB_END_W, t);
  }

  function fbSurfaceZ(x) {
    const dx = x;
    const drop = FB_RADIUS - Math.sqrt(Math.max(0.0001, FB_RADIUS * FB_RADIUS - dx * dx));
    return FB_BASE_Z + FB_CROWN_EXTRA - drop;
  }

  const guitar = new THREE.Group();

  // =========================================================================
  // 6. SCULPTED IBANEZ ICEMAN BODY + FRONT-ONLY GLOSS BLACK BINDING
  // =========================================================================
  // Refined silhouette matching the ICT700 profile: smooth neck-through bass
  // fillet, steeper angled bass shoulder, fluid waist/lower-bout S-curves,
  // sleek horn barb, and clean treble cutaway rising directly into the neck.
  const bodyControlPts = [
    // Neck-through junction (flush with neck shaft width ±27.3mm once 1.8mm roll is added)
    [-0.0255,  0.114], // 0: bass neck junction (sharp)
    [ 0.0000,  0.114], // 1: centerline inside neck
    [ 0.0255,  0.114], // 2: treble neck junction (sharp)
    [ 0.0260,  0.088], // 3: treble neck edge
    [ 0.0264,  0.064], // 4: start of exposed front binding & treble cutaway
    // Treble cutaway U-pocket rising smoothly from neck side
    [ 0.030,  0.046],
    [ 0.038,  0.028],
    [ 0.052,  0.019],
    [ 0.070,  0.019],
    [ 0.090,  0.030],
    // Sweeping inner curve up the long Iceman horn
    [ 0.122,  0.072],
    [ 0.143,  0.106],
    // Sleek inward barb / hook notch under the horn tip (sharp corner)
    [ 0.125,  0.111], // 12
    // Outer arc over the rounded horn crest
    [ 0.144,  0.139],
    [ 0.176,  0.159],
    [ 0.196,  0.154],
    [ 0.194,  0.126],
    // Long sweeping outer edge down from horn into treble waist
    [ 0.165,  0.065],
    [ 0.133, -0.004],
    [ 0.116, -0.064],
    [ 0.116, -0.108],
    // Lower-treble flare (sweeps parallel to the main rear control cover)
    [ 0.143, -0.178],
    [ 0.173, -0.252],
    [ 0.182, -0.304],
    [ 0.165, -0.340],
    // Smooth sweep from lower treble bout into the bottom beak
    [ 0.116, -0.368],
    [ 0.054, -0.392],
    [ 0.020, -0.412],
    [ 0.002, -0.436], // 28: sharp bottom beak tip
    // Sweeping lower-bass bout
    [-0.044, -0.416],
    [-0.112, -0.394],
    [-0.164, -0.368],
    [-0.188, -0.330],
    [-0.186, -0.280],
    // Fluid S-curve rising through the bass waist
    [-0.156, -0.205],
    [-0.126, -0.130],
    [-0.116, -0.080],
    [-0.130, -0.026],
    // Angled bass-side upper shoulder (soft corner, authentic slope)
    [-0.155,  0.020],
    [-0.154,  0.031],
    [-0.138,  0.041],
    [-0.098,  0.059],
    [-0.056,  0.079],
    [-0.036,  0.094],
    [-0.028,  0.106]
  ];

  // Sample the closed outline smoothly with ~3.5mm spacing while keeping the
  // iconic sharp corners (neck junctions, horn barb, bottom beak) crisp.
  function buildIcemanOutline() {
    const poly = bodyControlPts.map(([x, y]) => new THREE.Vector2(x, y));
    const sharpIndices = new Set([0, 2, 12, 28]);
    const N = poly.length;
    const raw = [];
    const rawSharp = [];
    let exposedStartRaw = 0;

    for (let i = 0; i < N; i++) {
      if (i === 4) exposedStartRaw = raw.length;
      const p0 = poly[(i - 1 + N) % N];
      const p1 = poly[i];
      const p2 = poly[(i + 1) % N];
      const p3 = poly[(i + 2) % N];
      const linear = sharpIndices.has(i) || sharpIndices.has((i + 1) % N) || i < 4;
      const segLen = p1.distanceTo(p2);
      const steps = Math.max(2, Math.round(segLen / 0.0036));

      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        rawSharp.push(s === 0 && sharpIndices.has(i));
        if (linear) {
          raw.push(new THREE.Vector2().lerpVectors(p1, p2, t));
        } else {
          const t2 = t * t;
          const t3 = t2 * t;
          const x = 0.5 * (
            (2 * p1.x) +
            (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3
          );
          const y = 0.5 * (
            (2 * p1.y) +
            (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3
          );
          raw.push(new THREE.Vector2(x, y));
        }
      }
    }

    // Exposed perimeter (from treble cutaway neck junction around body to bass neck fillet)
    const exposedPts = [];
    for (let i = exposedStartRaw; i < raw.length; i++) exposedPts.push(raw[i]);
    exposedPts.push(raw[0]);

    return { cwPts: raw, cwSharp: rawSharp, exposedPts };
  }

  const { cwPts: bodyOutlinePts, cwSharp: bodySharpFlags, exposedPts: frontBindingPts } = buildIcemanOutline();

  // Neck shaft cross-section Z at (x, y) so the carved body heel meets the neck tangentially
  function neckProfileZ(x, y) {
    const ty = THREE.MathUtils.clamp((y - 0.114) / (NUT_Y - 0.114), 0, 1);
    const depth = THREE.MathUtils.lerp(0.0205, 0.0175, ty);
    const halfW = neckWidthAtY(y) * 0.5;
    const u = Math.min(0.96, Math.abs(x) / halfW);
    const sinA = Math.sqrt(Math.max(0.001, 1 - u * u));
    return -Math.pow(sinA, 0.68) * depth;
  }

  // Sculpted back-surface lift (metres toward front z = 0):
  // 1) Wide sweeping bass-side belly / rib contour from shoulder corner through waist to lower hip
  // 2) Seamless neck-through spoon heel blending from full 44mm body depth into the D-profile neck
  function bodyBackLift(x, y) {
    // Sweeping bass-side rib/belly cut with silky blended ridge
    const dy = y + 0.090;
    const ridge = -0.050 - (dy > 0 ? 7.0 : 3.0) * dy * dy;
    const belly = Math.min(0.0155, armPlane(ridge - x, 0.042, 0.235));

    // Smooth neck-through spoon heel: full 44mm below y = -0.015, rising smoothly to match
    // the rounded Wizard D-profile neck across the full neck width at y = +0.114.
    const heelY = THREE.MathUtils.smootherstep(y, -0.015, 0.114);
    // Broad, dimple-free lateral falloff (wider toward bass shoulder, stays 0 on treble horn)
    const heelX = x < 0
      ? 1 - THREE.MathUtils.smootherstep(-x, 0.026, 0.118)
      : 1 - THREE.MathUtils.smootherstep(x, 0.026, 0.072);
    // At the top of the heel, match the neck's rounded D-profile in X so there is zero corner step
    const archY = THREE.MathUtils.smootherstep(y, 0.042, 0.114);
    const neckDepth = -neckProfileZ(x, Math.max(0.114, y));
    const targetDepth = THREE.MathUtils.lerp(0.0205, neckDepth, archY);
    const heel = (BODY_THICK - targetDepth) * heelY * heelX;

    return Math.min(BODY_THICK - 0.009, belly + heel);
  }

  function bodyBackZ(x, y) {
    return -BODY_THICK + bodyBackLift(x, y);
  }

  // Watertight carved Iceman body with crisp bound front edge, soft rounded back edge,
  // smooth analytic normals, and zero self-intersection at sharp horn/beak corners.
  const FRONT_ROLL_R = 0.0018;
  const BACK_ROLL_R = 0.0056;

  function createCarvedIcemanBody() {
    // Reverse to CCW winding so outward normal is (ty, -tx)
    const path = bodyOutlinePts.slice().reverse();
    const sharp = bodySharpFlags.slice().reverse();
    const n = path.length;

    const outward = path.map((p, i) => {
      const prev = path[(i + n - 1) % n];
      const next = path[(i + 1) % n];
      const e1 = new THREE.Vector2().subVectors(p, prev).normalize();
      const e2 = new THREE.Vector2().subVectors(next, p).normalize();
      const n1 = new THREE.Vector2(e1.y, -e1.x);
      const n2 = new THREE.Vector2(e2.y, -e2.x);
      const avg = new THREE.Vector2().addVectors(n1, n2);
      if (avg.lengthSq() < 1e-6) avg.copy(n1);
      return avg.normalize();
    });

    // Taper the generous 5.6mm back roundover smoothly down to 1.8mm near sharp corners
    // (horn barb, bottom beak, and top neck junction) so tips stay crisp with no fold-over.
    const backR = new Float32Array(n).fill(BACK_ROLL_R);
    const taperSteps = 6;
    for (let i = 0; i < n; i++) {
      if (!sharp[i]) continue;
      for (let d = -taperSteps; d <= taperSteps; d++) {
        const idx = (i + d + n) % n;
        const t = THREE.MathUtils.smoothstep(Math.abs(d), 0, taperSteps);
        backR[idx] = Math.min(backR[idx], THREE.MathUtils.lerp(FRONT_ROLL_R, BACK_ROLL_R, t));
      }
    }
    // Keep the concealed top neck chord (y > 0.111) at minimal roll so it tucks cleanly inside the neck
    for (let i = 0; i < n; i++) {
      if (path[i].y > 0.111 && Math.abs(path[i].x) < 0.026) backR[i] = FRONT_ROLL_R;
    }

    // Back interior boundary inset from outer wall by (backR - FRONT_ROLL_R)
    const backPath = path.map((p, i) =>
      p.clone().addScaledVector(outward[i], -(backR[i] - FRONT_ROLL_R))
    );

    // Subdivide and refine a planar face into well-shaped ~11mm triangles
    function tessellateFace(boundary) {
      const pts = boundary.slice();
      const midpoints = new Map();
      const tris = [];
      function split(a, b, c) {
        const ab = pts[a].distanceToSquared(pts[b]);
        const bc = pts[b].distanceToSquared(pts[c]);
        const ca = pts[c].distanceToSquared(pts[a]);
        if (Math.max(ab, bc, ca) <= 0.011 ** 2) {
          tris.push([a, b, c]);
          return;
        }
        if (bc > ab && bc >= ca) [a, b, c] = [b, c, a];
        else if (ca > ab) [a, b, c] = [c, a, b];
        const key = Math.min(a, b) + ':' + Math.max(a, b);
        let m = midpoints.get(key);
        if (m === undefined) {
          m = pts.push(pts[a].clone().lerp(pts[b], 0.5)) - 1;
          midpoints.set(key, m);
        }
        split(a, m, c);
        split(m, b, c);
      }
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(boundary, [])) split(a, b, c);

      // Flip shared diagonals inside convex quads to avoid skinny specular streaks
      const mCount = pts.length;
      const edges = new Map();
      const register = f => {
        edges.set(f[0] * mCount + f[1], f);
        edges.set(f[1] * mCount + f[2], f);
        edges.set(f[2] * mCount + f[0], f);
      };
      for (const f of tris) register(f);
      const ccw = (a, b, c) =>
        (pts[b].x - pts[a].x) * (pts[c].y - pts[a].y) >
        (pts[b].y - pts[a].y) * (pts[c].x - pts[a].x) + 1e-9;
      for (let changed = true; changed;) {
        changed = false;
        for (const f of tris) {
          for (let i = 0; i < 3; i++) {
            const a = f[i], b = f[(i + 1) % 3], c = f[(i + 2) % 3];
            const other = edges.get(b * mCount + a);
            if (!other) continue;
            const d = other[(other.indexOf(a) + 1) % 3];
            if (pts[c].distanceToSquared(pts[d]) >= pts[a].distanceToSquared(pts[b])) continue;
            if (!ccw(a, d, c) || !ccw(b, c, d)) continue;
            edges.delete(a * mCount + b);
            edges.delete(b * mCount + a);
            f.splice(0, 3, a, d, c);
            other.splice(0, 3, b, c, d);
            register(f);
            register(other);
            changed = true;
            break;
          }
        }
      }
      return { pts, indices: tris.flat() };
    }

    const positions = [];
    const normals = [];
    const indices = [];
    const frontSurface = () => 0;

    function addVertex(x, y, zOff, surface, nx, ny, nz) {
      const h = 0.00025;
      const dx = (surface(x + h, y) - surface(x - h, y)) / (2 * h);
      const dy = (surface(x, y + h) - surface(x, y - h)) / (2 * h);
      nx -= nz * dx;
      ny -= nz * dy;
      const len = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / len, ny / len, nz / len);
      positions.push(x, y, surface(x, y) + zOff);
      return positions.length / 3 - 1;
    }

    function addFace(boundary, surface, sign) {
      const { pts, indices: triIdx } = tessellateFace(boundary);
      const start = positions.length / 3;
      for (const p of pts) addVertex(p.x, p.y, 0, surface, 0, 0, sign);
      for (let i = 0; i < triIdx.length; i++) {
        indices.push(start + triIdx[sign > 0 ? i : triIdx.length - 1 - i]);
      }
      return start;
    }

    function joinRings(upper, lower) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        indices.push(upper + i, lower + i, lower + j, upper + i, lower + j, upper + j);
      }
    }

    // 1. Flat front face + tight 1.8mm quarter-round (matches front black binding)
    let frontRim = addFace(path, frontSurface, 1);
    for (let j = 1; j <= 5; j++) {
      const angle = (j * Math.PI) / 10;
      const sin = Math.sin(angle), cos = Math.cos(angle);
      const next = positions.length / 3;
      for (let i = 0; i < n; i++) {
        const p = path[i], o = outward[i];
        addVertex(
          p.x + o.x * FRONT_ROLL_R * sin,
          p.y + o.y * FRONT_ROLL_R * sin,
          FRONT_ROLL_R * (cos - 1),
          frontSurface,
          sin * o.x, sin * o.y, cos
        );
      }
      joinRings(frontRim, next);
      frontRim = next;
    }

    // 2. Sculpted back face + generous 5.6mm soft quarter-round (tapered at sharp tips)
    let backRim = addFace(backPath, bodyBackZ, -1);
    for (let j = 1; j <= 8; j++) {
      const angle = (j * Math.PI) / 16;
      const sin = Math.sin(angle), cos = Math.cos(angle);
      const next = positions.length / 3;
      for (let i = 0; i < n; i++) {
        const bp = backPath[i], o = outward[i], r = backR[i];
        addVertex(
          bp.x + o.x * r * sin,
          bp.y + o.y * r * sin,
          r * (1 - cos),
          bodyBackZ,
          sin * o.x, sin * o.y, -cos
        );
      }
      joinRings(next, backRim);
      backRim = next;
    }

    // 3. Smooth vertical side wall joining frontRim to backRim (shared outer XY)
    joinRings(frontRim, backRim);

    const geo = new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox;
    const uvs = [];
    for (let i = 0; i < positions.length; i += 3) {
      uvs.push(
        (positions[i] - min.x) / (max.x - min.x),
        (positions[i + 1] - min.y) / (max.y - min.y)
      );
    }
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return { geo, outerPath: path.map((p, i) => p.clone().addScaledVector(outward[i], FRONT_ROLL_R)), outward };
  }

  const { geo: bodyGeo, outerPath: bodyOuterRim, outward: bodyOuterNormals } = createCarvedIcemanBody();
  const bodyMesh = new THREE.Mesh(bodyGeo, whiteGlossMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  guitar.add(bodyMesh);

  // Sample exact flush rim point, outward normal, and mid-thickness Z near (targetX, targetY)
  function sampleBodyRim(targetX, targetY) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < bodyOuterRim.length; i++) {
      const p = bodyOuterRim[i];
      const d = (p.x - targetX) ** 2 + (p.y - targetY) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
    const p = bodyOuterRim[best];
    const o = bodyOuterNormals[best];
    const zBack = bodyBackZ(p.x, p.y);
    return { x: p.x, y: p.y, nx: o.x, ny: o.y, zMid: zBack * 0.5, zBack };
  }

  // Crisp 3D Gloss-Black Perimeter Binding (front face edge only — back is unbound white)
  function createPerimeterBinding(points, zCenter, height, thickness, outwardOffset, closed = true) {
    const M = points.length;
    const positions = [];
    const indices = [];

    // Compute outward normal at each perimeter point
    const normals = [];
    for (let i = 0; i < M; i++) {
      const prev = closed ? points[(i - 1 + M) % M] : points[Math.max(0, i - 1)];
      const curr = points[i];
      const next = closed ? points[(i + 1) % M] : points[Math.min(M - 1, i + 1)];
      const e1 = i === 0 && !closed ? null : new THREE.Vector2().subVectors(curr, prev).normalize();
      const e2 = i === M - 1 && !closed ? null : new THREE.Vector2().subVectors(next, curr).normalize();
      const n1 = e1 ? new THREE.Vector2(-e1.y, e1.x) : new THREE.Vector2(-e2.y, e2.x);
      const n2 = e2 ? new THREE.Vector2(-e2.y, e2.x) : n1;
      const n = new THREE.Vector2().addVectors(n1, n2);
      if (n.lengthSq() < 1e-6) n.copy(n1);
      n.normalize();
      normals.push(n);
    }

    // Verify winding via signed area so outwardOffset truly points outward
    let area = 0;
    for (let i = 0; i < M; i++) {
      const a = points[i];
      const b = points[(i + 1) % M];
      area += a.x * b.y - b.x * a.y;
    }
    const sign = area < 0 ? 1 : -1;

    const hz = height * 0.5;
    for (let i = 0; i < M; i++) {
      const p = points[i];
      const n = normals[i];
      const ox = p.x + n.x * sign * outwardOffset;
      const oy = p.y + n.y * sign * outwardOffset;
      const ix = p.x + n.x * sign * (outwardOffset - thickness);
      const iy = p.y + n.y * sign * (outwardOffset - thickness);

      // 4 vertices per ring: outer-front, outer-back, inner-back, inner-front
      positions.push(
        ox, oy, zCenter + hz,
        ox, oy, zCenter - hz,
        ix, iy, zCenter - hz,
        ix, iy, zCenter + hz
      );
    }

    const segCount = closed ? M : M - 1;
    for (let i = 0; i < segCount; i++) {
      const next = (i + 1) % M;
      const a = i * 4;
      const b = next * 4;
      for (let f = 0; f < 4; f++) {
        const fNext = (f + 1) % 4;
        indices.push(a + f, b + f, b + fNext);
        indices.push(a + f, b + fNext, a + fNext);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Front-only black binding sitting flush with the front roll-over (invisible from the back)
  const frontBindingMesh = new THREE.Mesh(
    createPerimeterBinding(frontBindingPts, -0.0012, 0.0028, 0.0024, FRONT_ROLL_R + 0.0001, false),
    blackBindingMat
  );
  guitar.add(frontBindingMesh);

  // =========================================================================
  // 7. NECK-THRU GLOSS WHITE NECK (MEETS CARVED BODY HEEL TANGENTIALLY)
  // =========================================================================
  function createNeckMesh() {
    const lengthSegs = 56;
    const profileSegs = 28;
    const yStart = 0.106;
    const yEnd = NUT_Y;

    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= lengthSegs; i++) {
      const ty = i / lengthSegs;
      const y = THREE.MathUtils.lerp(yStart, yEnd, ty);
      const halfW = neckWidthAtY(y) * 0.5;
      const depth = THREE.MathUtils.lerp(0.0205, 0.0175, THREE.MathUtils.clamp((y - 0.114) / (NUT_Y - 0.114), 0, 1));
      // Overlap below y=0.114 and tuck gently inside the carved body heel strictly below the join
      const tuck = (1 - THREE.MathUtils.smootherstep(y, 0.106, 0.114)) * 0.0012;

      for (let j = 0; j <= profileSegs; j++) {
        const u = j / profileSegs; // 0 = bass edge, 0.5 = back apex, 1 = treble edge
        const angle = u * Math.PI;
        const x = -Math.cos(angle) * halfW;
        const sinA = Math.sin(angle);
        const z = j === 0 || j === profileSegs
          ? 0
          : -Math.pow(sinA, 0.68) * Math.max(0.002, depth - tuck);
        positions.push(x, y, z);
        // Match bodyGeo's world-scale UV density so lacquer micro-maps stay seamless across the heel
        uvs.push((x + 0.2) / 0.4, (y + 0.44) / 0.6);
      }
    }

    const stride = profileSegs + 1;
    for (let i = 0; i < lengthSegs; i++) {
      for (let j = 0; j < profileSegs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        indices.push(a, b, c, a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, whiteGlossMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  guitar.add(createNeckMesh());

  // =========================================================================
  // 8. BOUND ROSEWOOD FRETBOARD (400mm RADIUS) + BLACK BINDING + 24 FRETS
  // =========================================================================
  function createFretboard() {
    const group = new THREE.Group();
    const segY = 36;
    const segX = 16;
    const bindW = 0.0018;

    // Top radiused rosewood surface
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segY; i++) {
      const ty = i / segY;
      const y = THREE.MathUtils.lerp(FB_END_Y, NUT_Y, ty);
      const halfW = neckWidthAtY(y) * 0.5 - bindW;

      for (let j = 0; j <= segX; j++) {
        const tx = j / segX;
        const x = THREE.MathUtils.lerp(-halfW, halfW, tx);
        const z = fbSurfaceZ(x);
        positions.push(x, y, z);
        uvs.push(tx * 0.65, ty * 3.2);
      }
    }

    const stride = segX + 1;
    for (let i = 0; i < segY; i++) {
      for (let j = 0; j < segX; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = a + stride + 1;
        const d = a + stride;
        indices.push(a, b, c, a, c, d);
      }
    }

    const topGeo = new THREE.BufferGeometry();
    topGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    topGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    topGeo.setIndex(indices);
    topGeo.computeVertexNormals();

    const topMesh = new THREE.Mesh(topGeo, rosewoodMat);
    topMesh.receiveShadow = true;
    group.add(topMesh);

    // Black binding strips along both sides + end cap of the fretboard
    for (const side of [-1, 1]) {
      const bPos = [];
      const bIdx = [];
      for (let i = 0; i <= 1; i++) {
        const y = i === 0 ? FB_END_Y : NUT_Y;
        const outerX = side * (neckWidthAtY(y) * 0.5);
        const innerX = side * (neckWidthAtY(y) * 0.5 - bindW);
        const zTopOut = fbSurfaceZ(outerX);
        const zTopIn = fbSurfaceZ(innerX);
        const zBot = 0.0;

        bPos.push(
          innerX, y, zTopIn,
          outerX, y, zTopOut,
          outerX, y, zBot,
          innerX, y, zBot
        );
      }
      // Connect front & back quads
      const quads = side > 0
        ? [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6]]
        : [[1, 0, 4, 5], [2, 1, 5, 6], [3, 2, 6, 7]];
      for (const [a, b, c, d] of quads) {
        bIdx.push(a, b, c, a, c, d);
      }
      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
      bGeo.setIndex(bIdx);
      bGeo.computeVertexNormals();
      group.add(new THREE.Mesh(bGeo, blackBindingMat));
    }

    // Fretboard bottom end cap (near neck pickup)
    const endW = neckWidthAtY(FB_END_Y);
    const endCap = new THREE.Mesh(
      new THREE.BoxGeometry(endW, 0.002, FB_BASE_Z + 0.0018),
      blackBindingMat
    );
    endCap.position.set(0, FB_END_Y, (FB_BASE_Z + 0.0018) * 0.5);
    group.add(endCap);

    // White side dot markers on the bass-side black binding
    const dotFrets = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
    const dotGeo = new THREE.CylinderGeometry(0.0009, 0.0009, 0.0005, 12);
    dotGeo.rotateZ(Math.PI / 2);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xf2f2ec });

    for (const f of dotFrets) {
      const yMid = (fretY(f - 1) + fretY(f)) * 0.5;
      const xEdge = -neckWidthAtY(yMid) * 0.5 - 0.0001;
      if (f === 12 || f === 24) {
        for (const dy of [-0.0032, 0.0032]) {
          const dot = new THREE.Mesh(dotGeo, dotMat);
          dot.position.set(xEdge, yMid + dy, FB_BASE_Z * 0.55);
          group.add(dot);
        }
      } else {
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.position.set(xEdge, yMid, FB_BASE_Z * 0.55);
        group.add(dot);
      }
    }

    // 24 Jumbo Frets curved to the 400mm radius
    for (let n = 1; n <= 24; n++) {
      const fy = fretY(n);
      const halfW = neckWidthAtY(fy) * 0.5 - bindW * 0.65;
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const x = THREE.MathUtils.lerp(-halfW, halfW, k / 12);
        pts.push(new THREE.Vector3(x, fy, fbSurfaceZ(x) + 0.00055));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const fretGeo = new THREE.TubeGeometry(curve, 14, 0.00085, 8, false);
      const fretMesh = new THREE.Mesh(fretGeo, fretWireMat);
      group.add(fretMesh);
    }

    // Black Graphite Nut
    const nutGeo = new THREE.BoxGeometry(NUT_W + 0.0004, 0.0046, 0.0052);
    const nutMesh = new THREE.Mesh(nutGeo, blackPlasticMat);
    nutMesh.position.set(0, NUT_Y + 0.0022, FB_BASE_Z + 0.0024);
    group.add(nutMesh);

    return group;
  }

  guitar.add(createFretboard());

  // =========================================================================
  // 9. LEFT-POINTING NOTCHED SHARKTOOTH INLAYS
  // =========================================================================
  function createInlays() {
    const group = new THREE.Group();
    for (const fret of [1, 3, 5, 7, 9, 12, 15, 17, 19, 21, 24]) {
      const bottom = fretY(fret);
      const span = fretY(fret - 1) - bottom;
      const margin = Math.min(0.004, span * 0.22);
      const height = span - 2 * margin;
      const halfWidth = neckWidthAtY(bottom + span / 2) / 2 - 0.0035;
      const vertices = [], uv = [], indices = [];

      // Slice both prongs across the radius so the wood can't hide the tips.
      function strip(start, end, low, high) {
        const steps = Math.ceil((end - start) * 24);
        for (let i = 0; i <= steps; i++) {
          const u = THREE.MathUtils.lerp(start, end, i / steps);
          const x = (2 * u - 1) * halfWidth;
          const base = vertices.length / 3;
          for (const v of [low(u), high(u)]) {
            const y = bottom + margin + v * height;
            vertices.push(x, y, fbSurfaceZ(x) + 0.00006);
            uv.push(x * 16 + 0.5, y * 16 + 0.5);
          }
          if (i < steps) indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
        }
      }

      // Normalized outline: left tip (0,0), notch (.72,.56), barb (.55,.65).
      const diagonal = u => 0.56 * u / 0.72;
      strip(0, 0.72, () => 0, diagonal);
      const top = u => 0.65 + (u - 0.55) * 0.35 / 0.45;
      strip(0.55, 0.72, u => 0.65 - (u - 0.55) * 0.09 / 0.17, top);
      strip(0.72, 1, () => 0, top);

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      group.add(new THREE.Mesh(geometry, pearloidInlayMat));
    }
    return group;
  }

  guitar.add(createInlays());

  // =========================================================================
  // 10. REVERSE POINTY HEADSTOCK + CURVED TRUSS COVER + TUNERS
  // =========================================================================
  const HEAD_ANGLE = THREE.MathUtils.degToRad(13);
  const headstockGroup = new THREE.Group();
  headstockGroup.position.set(0, NUT_Y + 0.004, FB_BASE_Z + 0.0006);
  headstockGroup.rotation.x = -HEAD_ANGLE;
  guitar.add(headstockGroup);

  // Reverse pointy silhouette from the supplied headstock photo: a narrow
  // nut, a soft lower shoulder, a long straight bass edge, and one sharp
  // upper point before the tuner-side sweep.
  const headPts = [
    new THREE.Vector2(-0.0215, 0.000),  // Bass side at nut
    new THREE.Vector2(-0.0255, 0.012),  // Rounded flare above the nut
    new THREE.Vector2(-0.0415, 0.030),  // Lower-left angular shoulder
    new THREE.Vector2(-0.0380, 0.114),  // Long straight bass edge
    new THREE.Vector2(-0.0405, 0.194),  // Razor-sharp upper point
    new THREE.Vector2(-0.0360, 0.199),  // Small top bevel
    new THREE.Vector2(-0.0200, 0.184),  // Soft concave top sweep
    new THREE.Vector2(-0.0035, 0.178),  // Upper-right corner
    new THREE.Vector2( 0.0400, 0.025),  // Tuner-side sweep
    new THREE.Vector2( 0.0270, 0.012),  // Curved lower-right return
    new THREE.Vector2( 0.0215, 0.000)   // Treble side at nut
  ];

  const headShape = new THREE.Shape();
  headShape.moveTo(headPts[0].x, headPts[0].y);
  for (let i = 1; i < headPts.length; i++) {
    headShape.lineTo(headPts[i].x, headPts[i].y);
  }
  headShape.closePath();

  const HEAD_THICK = 0.015;
  const headGeo = new THREE.ExtrudeGeometry(headShape, {
    depth: HEAD_THICK - 0.0016,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.0008,
    bevelThickness: 0.0008
  });
  headGeo.translate(0, 0, -(HEAD_THICK - 0.0008));
  const headMesh = new THREE.Mesh(headGeo, whiteGlossMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headstockGroup.add(headMesh);

  // Gloss-black headstock front perimeter binding (flush with bevel so rear stays clean white)
  const headBinding = new THREE.Mesh(
    createPerimeterBinding(headPts, -0.0007, 0.0020, 0.0018, 0.00085),
    blackBindingMat
  );
  headstockGroup.add(headBinding);

  // Pearloid Ibanez Logo decal on headstock face
  const logoMat = new THREE.MeshPhysicalMaterial({
    map: ibanezLogoTex,
    transparent: true,
    alphaTest: 0.06,
    roughness: 0.2,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    iridescence: 0.72,
    iridescenceIOR: 1.38,
    depthWrite: false
  });
  const logoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.135), logoMat);
  logoPlane.position.set(-0.0185, 0.116, 0.00035);
  logoPlane.rotation.z = -0.02;
  headstockGroup.add(logoPlane);

  // Rear headstock model decal
  const backDecalMat = new THREE.MeshBasicMaterial({
    map: backHeadstockTex,
    transparent: true,
    depthWrite: false
  });
  const backDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.044), backDecalMat);
  backDecal.position.set(-0.005, 0.095, -HEAD_THICK - 0.0002);
  backDecal.rotation.y = Math.PI;
  headstockGroup.add(backDecal);

  // Gloss-black truss rod cover: rounded at the nut, tapering into a soft
  // point toward the headstock, as in the supplied close-up.
  const trcShape = new THREE.Shape();
  trcShape.moveTo(-0.0135, 0.003);
  trcShape.quadraticCurveTo(-0.0160, 0.006, -0.0140, 0.013);
  trcShape.lineTo(-0.0072, 0.048);
  trcShape.quadraticCurveTo(0.0, 0.055, 0.0072, 0.048);
  trcShape.lineTo(0.0140, 0.013);
  trcShape.quadraticCurveTo(0.0160, 0.006, 0.0135, 0.003);
  trcShape.closePath();

  const trcGeo = new THREE.ExtrudeGeometry(trcShape, {
    depth: 0.0018,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.0008,
    bevelThickness: 0.0006
  });
  const trcMesh = new THREE.Mesh(trcGeo, blackPlasticMat);
  trcMesh.position.set(0, 0.0005, 0.0002);
  headstockGroup.add(trcMesh);

  const screwGeo = new THREE.CylinderGeometry(0.0014, 0.0014, 0.0009, 10);
  screwGeo.rotateX(Math.PI / 2);
  for (const [sx, sy] of [[-0.0115, 0.009], [0.0115, 0.009], [0.0, 0.047]]) {
    const sc = new THREE.Mesh(screwGeo, cosmoBlackMat);
    sc.position.set(sx, sy, 0.0025);
    headstockGroup.add(sc);
  }

  // 6-in-Line Cosmo Black Tuners along the angled right (treble) edge
  const tunerPostPositionsWorld = [];
  const tunerEdgeStart = new THREE.Vector2( 0.022, 0.032); // Bottom tuner #1 (High e)
  const tunerEdgeEnd   = new THREE.Vector2(-0.012, 0.157); // Top tuner #6 (Low E)
  const edgeAngle = Math.atan2(
    tunerEdgeEnd.y - tunerEdgeStart.y,
    tunerEdgeEnd.x - tunerEdgeStart.x
  );
  // Outward normal pointing right-up perpendicular to the treble edge
  const buttonAngle = edgeAngle - Math.PI / 2;

  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const tx = THREE.MathUtils.lerp(tunerEdgeStart.x, tunerEdgeEnd.x, t);
    const ty = THREE.MathUtils.lerp(tunerEdgeStart.y, tunerEdgeEnd.y, t);

    const tunerGroup = new THREE.Group();
    tunerGroup.position.set(tx, ty, 0);
    headstockGroup.add(tunerGroup);

    // Front washer + hex bushing
    const washer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0068, 0.0068, 0.0012, 20),
      cosmoBlackMat
    );
    washer.rotation.x = Math.PI / 2;
    washer.position.z = 0.0007;
    tunerGroup.add(washer);

    const hexNut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0052, 0.0052, 0.0032, 6),
      cosmoBlackMat
    );
    hexNut.rotation.x = Math.PI / 2;
    hexNut.position.z = 0.0026;
    tunerGroup.add(hexNut);

    // Slotted tuning capstan post
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0030, 0.0032, 0.0135, 16),
      cosmoBlackMat
    );
    post.rotation.x = Math.PI / 2;
    post.position.z = 0.0072;
    tunerGroup.add(post);

    // Metallic string wrap coil around post
    const coil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0035, 0.0035, 0.0032, 16),
      i >= 3 ? woundStringMat : plainStringMat
    );
    coil.rotation.x = Math.PI / 2;
    coil.position.z = 0.0092;
    tunerGroup.add(coil);

    // Rear sealed tuner housing
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.015, 0.0155, 0.011),
      cosmoBlackMat
    );
    housing.position.set(0.002, 0, -HEAD_THICK - 0.0052);
    housing.rotation.z = edgeAngle - Math.PI / 2;
    tunerGroup.add(housing);

    // Tuner shaft + keystone button extending perpendicular to the treble edge
    const shaftGroup = new THREE.Group();
    shaftGroup.position.set(0, 0, -HEAD_THICK - 0.0055);
    shaftGroup.rotation.z = buttonAngle;
    tunerGroup.add(shaftGroup);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0020, 0.0020, 0.022, 12),
      cosmoBlackMat
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = 0.014;
    shaftGroup.add(shaft);

    // Sculpted keystone tuning key button
    const keyBtn = new THREE.Mesh(
      new THREE.BoxGeometry(0.013, 0.018, 0.0065),
      cosmoBlackMat
    );
    keyBtn.position.x = 0.027;
    shaftGroup.add(keyBtn);

    // Compute exact world-space string attachment point (inner/left side of post)
    const localAttach = new THREE.Vector3(tx - 0.0031, ty, 0.0094);
    headstockGroup.updateMatrixWorld(true);
    localAttach.applyMatrix4(headstockGroup.matrixWorld);
    tunerPostPositionsWorld.push(localAttach);
  }

  // =========================================================================
  // 11. DUAL HUMBUCKERS: ROUND MAGNETS + CONTINUOUS RAILS
  // =========================================================================
  function roundedRectShape(width, height, radius) {
    const hw = width * 0.5;
    const hh = height * 0.5;
    const r = Math.min(radius, hw, hh);
    const shape = new THREE.Shape();

    shape.moveTo(-hw + r, -hh);
    shape.lineTo(hw - r, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
    shape.lineTo(hw, hh - r);
    shape.quadraticCurveTo(hw, hh, hw - r, hh);
    shape.lineTo(-hw + r, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
    shape.lineTo(-hw, -hh + r);
    shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    shape.closePath();
    return shape;
  }

  function createRoundedPickupPart(width, height, depth, radius, material) {
    const geo = new THREE.ExtrudeGeometry(roundedRectShape(width, height, radius), {
      depth,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: Math.min(radius * 0.28, depth * 0.18),
      bevelThickness: Math.min(0.00035, depth * 0.16)
    });
    return new THREE.Mesh(geo, material);
  }

  const x2nBladeMat = new THREE.MeshStandardMaterial({
    color: 0x64666a, metalness: 0.68, roughness: 0.34
  });

  function createHumbucker(name, yPos, poleStyle) {
    const pu = partGroup(guitar, name);
    pu.position.set(0, yPos, 0);

    // Rounded outer matte-black mounting ring and rounded pickup opening.
    const ringW = 0.091, ringH = 0.045, ringT = 0.0052;
    const ringShape = roundedRectShape(ringW, ringH, 0.0052);
    const hw = 0.072 / 2, hh = 0.0385 / 2;
    ringShape.holes.push(roundedRectShape(hw * 2, hh * 2, 0.0040));

    const ringGeo = new THREE.ExtrudeGeometry(ringShape, {
      depth: ringT,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.0006,
      bevelThickness: 0.0006
    });
    const ringMesh = new THREE.Mesh(ringGeo, blackPlasticMat);
    pu.add(ringMesh);

    // 4 corner ring screws + 2 height adjustment screws
    for (const sx of [-0.041, 0.041]) {
      for (const sy of [-0.0185, 0.0185]) {
        const s = new THREE.Mesh(screwGeo, cosmoBlackMat);
        s.position.set(sx, sy, ringT + 0.0008);
        pu.add(s);
      }
    }
    for (const sx of [-0.0395, 0.0395]) {
      const hs = new THREE.Mesh(screwGeo, cosmoBlackMat);
      hs.scale.set(1.25, 1.25, 1.25);
      hs.position.set(sx, 0, ringT + 0.0010);
      pu.add(hs);
    }

    // Dual bobbins with visibly rounded corners.
    const bobbinW = 0.068, bobbinH = 0.0172, bobbinZ = 0.0102;

    const bobbinGeo = bobbinGeometry(bobbinW, bobbinH, bobbinZ);
    for (const by of [-0.0094, 0.0094]) {
      const bobbin = new THREE.Mesh(bobbinGeo, blackPlasticMat);
      bobbin.position.set(0, by, bobbinZ / 2);
      bobbin.castShadow = true;
      pu.add(bobbin);

      if (poleStyle === 'magnets') {
        // Neck pickup: six individual round pole magnets per bobbin.
        const magnetGeo = new THREE.CylinderGeometry(0.00235, 0.00235, 0.0017, 20);
        magnetGeo.rotateX(Math.PI / 2);
        const magnetMat = new THREE.MeshStandardMaterial({
          color: 0x4b4d52,
          roughness: 0.22,
          metalness: 0.86
        });
        for (let p = 0; p < 6; p++) {
          const px = THREE.MathUtils.lerp(-0.0255, 0.0255, p / 5);
          const magnet = new THREE.Mesh(magnetGeo, magnetMat);
          magnet.position.set(px, by, bobbinZ + 0.0008);
          pu.add(magnet);
        }
      } else if (poleStyle === 'x2n') {
        // Wide, nearly square-ended X2N blades with a small edge bevel.
        const rail = createRoundedPickupPart(
          0.060,
          0.008,
          0.0016,
          0.0008,
          x2nBladeMat
        );
        rail.position.set(0, by, bobbinZ);
        pu.add(rail);
      }
    }

  }

  createHumbucker('neckPickup', -0.036, 'magnets');
  createHumbucker('bridgePickup', -0.110, 'x2n');

  // =========================================================================
  // 12. GIBRALTAR CUSTOM FIXED BRIDGE + STRING-THROUGH FERRULES
  // =========================================================================
  const bridgeGroup = partGroup(guitar, 'bridge');
  bridgeGroup.position.set(0, BRIDGE_Y, 0);

  // Heavy machined baseplate
  const baseplate = new THREE.Mesh(
    new THREE.BoxGeometry(0.082, 0.034, 0.0055),
    matteBlackMetalMat
  );
  baseplate.position.set(0, -0.002, 0.0028);
  baseplate.castShadow = true;
  bridgeGroup.add(baseplate);

  // Side retaining walls
  for (const sx of [-0.039, 0.039]) {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(0.004, 0.034, 0.0105),
      cosmoBlackMat
    );
    wall.position.set(sx, -0.002, 0.0054);
    bridgeGroup.add(wall);
  }

  // Rear bridge lip
  const rearWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.082, 0.0045, 0.0115),
    cosmoBlackMat
  );
  rearWall.position.set(0, -0.0168, 0.0058);
  bridgeGroup.add(rearWall);

  // 6 Individual Bridge Saddles + Intonation Screws
  const bridgeStringSpacing = 0.0106;
  const saddleX = [];
  for (let i = 0; i < 6; i++) {
    const sx = (i - 2.5) * bridgeStringSpacing;
    saddleX.push(sx);

    // Slight realistic intonation stagger
    const stagger = [0.0032, 0.0016, 0.0002, 0.0022, 0.0006, -0.0010][i];

    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.0094, 0.016, 0.0085),
      cosmoBlackMat
    );
    saddle.position.set(sx, stagger, 0.0098);
    saddle.castShadow = true;
    bridgeGroup.add(saddle);

    // Height adjustment grub screws
    for (const gx of [-0.003, 0.003]) {
      const grub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0009, 0.0009, 0.002, 8),
        matteBlackMetalMat
      );
      grub.rotation.x = Math.PI / 2;
      grub.position.set(sx + gx, stagger + 0.004, 0.0142);
      bridgeGroup.add(grub);
    }

    // Rear intonation screw head
    const intScrew = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0019, 0.0019, 0.0024, 10),
      cosmoBlackMat
    );
    intScrew.position.set(sx, -0.0198, 0.0085);
    bridgeGroup.add(intScrew);
  }

  // 6 Front + 6 Back String-Through-Body Ferrules
  const ferruleY = BRIDGE_Y - 0.036;
  const ferruleGeo = new THREE.TorusGeometry(0.0033, 0.0011, 10, 18);
  const ferruleHoleGeo = new THREE.CylinderGeometry(0.0024, 0.0024, 0.001, 14);
  ferruleHoleGeo.rotateX(Math.PI / 2);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x020203 });

  for (let i = 0; i < 6; i++) {
    const fx = saddleX[i];
    // Front ferrule
    const fRing = new THREE.Mesh(ferruleGeo, cosmoBlackMat);
    fRing.position.set(fx, ferruleY, 0.0005);
    guitar.add(fRing);

    const fHole = new THREE.Mesh(ferruleHoleGeo, holeMat);
    fHole.position.set(fx, ferruleY, 0.0002);
    guitar.add(fHole);

    // Back ferrule (flush against carved body back)
    const backZ = bodyBackZ(fx, ferruleY);
    const bRing = new THREE.Mesh(ferruleGeo, cosmoBlackMat);
    bRing.position.set(fx, ferruleY, backZ - 0.0004);
    guitar.add(bRing);

    const bHole = new THREE.Mesh(ferruleHoleGeo, holeMat);
    bHole.position.set(fx, ferruleY, backZ - 0.0001);
    guitar.add(bHole);
  }

  // =========================================================================
  // 13. CONTROLS (2 BLACK DOME KNOBS, 3-WAY TOGGLE, JACK, STRAP BUTTONS, BACKPLATE)
  // =========================================================================
  function createDomeKnob(name, x, y) {
    const k = partGroup(guitar, name);
    k.position.set(x, y, 0);

    // Subtle chrome washer under knob
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0098, 0.0102, 0.0015, 24),
      cosmoBlackMat
    );
    base.rotation.x = Math.PI / 2;
    base.position.z = 0.0008;
    k.add(base);

    // Knurled cylinder body
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0092, 0.0095, 0.0155, 32),
      cosmoBlackMat
    );
    cyl.rotation.x = Math.PI / 2;
    cyl.position.z = 0.0092;
    cyl.castShadow = true;
    k.add(cyl);

    // Rounded dome top
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.0092, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      cosmoBlackMat
    );
    dome.rotation.x = Math.PI / 2;
    dome.scale.set(1, 0.35, 1);
    dome.position.z = 0.0168;
    k.add(dome);

  }

  // Matches photo layout: Volume, Tone, and 3-way toggle sweeping down lower-right
  createDomeKnob('volume', 0.072, -0.112);
  createDomeKnob('tone', 0.092, -0.168);

  // 3-Way Toggle Switch
  const toggleGroup = new THREE.Group();
  toggleGroup.position.set(0.112, -0.228, 0);
  guitar.add(toggleGroup);

  const toggleWasher = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0075, 0.0075, 0.0012, 20),
    chromeMat
  );
  toggleWasher.rotation.x = Math.PI / 2;
  toggleWasher.position.z = 0.0006;
  toggleGroup.add(toggleWasher);

  const toggleNut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0052, 0.0052, 0.0038, 16),
    cosmoBlackMat
  );
  toggleNut.rotation.x = Math.PI / 2;
  toggleNut.position.z = 0.0028;
  toggleGroup.add(toggleNut);

  const toggleShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0018, 0.0016, 0.016, 12),
    chromeMat
  );
  toggleShaft.rotation.x = Math.PI / 2 + 0.16;
  toggleShaft.position.set(0, -0.001, 0.011);
  toggleGroup.add(toggleShaft);

  const toggleTip = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0034, 0.006, 8, 14),
    blackPlasticMat
  );
  toggleTip.rotation.x = Math.PI / 2 + 0.16;
  toggleTip.position.set(0, -0.0024, 0.0195);
  toggleGroup.add(toggleTip);
  // The washer stays put while the lever pivots at the top of the nut.
  const lever = partGroup(toggleGroup, 'pickup', new THREE.Vector3(0, 0, 0.0045));
  lever.rotation.x = 0.16;
  lever.attach(toggleShaft);
  lever.attach(toggleTip);

  // Side Output Jack flush on the lower-treble rim beside the lower jack access plate
  const jackRim = sampleBodyRim(0.172, -0.312);
  const jackGroup = new THREE.Group();
  jackGroup.position.set(jackRim.x, jackRim.y, jackRim.zMid);
  jackGroup.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(jackRim.ny, -jackRim.nx, 0),
      new THREE.Vector3(jackRim.nx, jackRim.ny, 0)
    )
  );
  guitar.add(jackGroup);

  const jackPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.034, 0.002),
    cosmoBlackMat
  );
  jackGroup.add(jackPlate);

  const jackBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0055, 0.005, 16),
    cosmoBlackMat
  );
  jackBarrel.rotation.x = Math.PI / 2;
  jackBarrel.position.z = 0.002;
  jackGroup.add(jackBarrel);

  // Strap Buttons (black) mounted flush & perpendicular to the body rim
  function createStrapButton(targetX, targetY) {
    const rim = sampleBodyRim(targetX, targetY);
    const sb = new THREE.Group();
    sb.position.set(rim.x, rim.y, rim.zMid);
    sb.rotation.z = Math.atan2(-rim.nx, rim.ny);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.0032, 0.008, 16),
      cosmoBlackMat
    );
    stem.position.y = 0.004;
    sb.add(stem);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0065, 0.0058, 0.003, 18),
      cosmoBlackMat
    );
    cap.position.y = 0.0085;
    sb.add(cap);
    return sb;
  }
  guitar.add(createStrapButton(-0.082, 0.062));
  guitar.add(createStrapButton(-0.104, -0.397));

  // Dual Back Cavity Plates (5-screw pentagonal control cover + 2-screw tilted squircle cover)
  function roundedPolygonShape(vertices, cornerRadius) {
    const shape = new THREE.Shape();
    const count = vertices.length;
    for (let i = 0; i < count; i++) {
      const prev = vertices[(i - 1 + count) % count];
      const curr = vertices[i];
      const next = vertices[(i + 1) % count];
      const v1 = new THREE.Vector2(prev[0] - curr[0], prev[1] - curr[1]);
      const v2 = new THREE.Vector2(next[0] - curr[0], next[1] - curr[1]);
      const r = Math.min(cornerRadius, v1.length() * 0.4, v2.length() * 0.4);
      v1.normalize().multiplyScalar(r);
      v2.normalize().multiplyScalar(r);
      const start = [curr[0] + v1.x, curr[1] + v1.y];
      const end = [curr[0] + v2.x, curr[1] + v2.y];
      if (i === 0) shape.moveTo(start[0], start[1]);
      else shape.lineTo(start[0], start[1]);
      shape.quadraticCurveTo(curr[0], curr[1], end[0], end[1]);
    }
    shape.closePath();
    return shape;
  }

  const backPlateMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d0e11,
    roughness: 0.24,
    metalness: 0.04,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16
  });

  const backScrewMat = new THREE.MeshStandardMaterial({
    color: 0x626973,
    roughness: 0.26,
    metalness: 0.86
  });
  const backScrewGeo = new THREE.CylinderGeometry(0.0019, 0.0014, 0.0008, 12);
  backScrewGeo.rotateX(Math.PI / 2);

  const rear = partGroup(guitar, 'cover');
  const plateExtrude = {
    depth: 0.0014,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.00045,
    bevelThickness: 0.00035
  };

  // 1. Main pentagonal control cavity cover (parallel to lower-treble rim & ferrules)
  const mainCavityPts = [
    [0.097, -0.101], // top-outer
    [0.063, -0.113], // top-inner
    [0.061, -0.264], // bottom-inner
    [0.134, -0.304], // bottom apex
    [0.166, -0.289]  // bottom-outer
  ];
  const mainPlate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedPolygonShape(mainCavityPts, 0.006), plateExtrude),
    backPlateMat
  );
  mainPlate.position.z = -BODY_THICK - 0.00055;
  rear.add(mainPlate);

  for (const [cx, cy] of [
    [0.095, -0.109],
    [0.070, -0.118],
    [0.068, -0.258],
    [0.133, -0.295],
    [0.159, -0.284]
  ]) {
    const cs = new THREE.Mesh(backScrewGeo, backScrewMat);
    cs.position.set(cx, cy, -BODY_THICK - 0.0011);
    rear.add(cs);
  }

  // 2. Lower rounded-square jack access cover tucked beneath the main plate
  const jackCoverCenter = [0.088, -0.333];
  const jackCoverRot = 0.38;
  const jackCoverPlate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.060, 0.058, 0.017), plateExtrude),
    backPlateMat
  );
  jackCoverPlate.position.set(jackCoverCenter[0], jackCoverCenter[1], -BODY_THICK - 0.00055);
  jackCoverPlate.rotation.z = jackCoverRot;
  rear.add(jackCoverPlate);

  const cosJ = Math.cos(jackCoverRot);
  const sinJ = Math.sin(jackCoverRot);
  for (const ly of [0.022, -0.022]) {
    const cs = new THREE.Mesh(backScrewGeo, backScrewMat);
    cs.position.set(
      jackCoverCenter[0] - ly * sinJ,
      jackCoverCenter[1] + ly * cosJ,
      -BODY_THICK - 0.0011
    );
    rear.add(cs);
  }

  // =========================================================================
  // 14. 6 GRADUATED METALLIC STRINGS (REVERSE HEADSTOCK ROUTING)
  // =========================================================================
  // String index 0 = Low E (leftmost/bass) -> goes to TOPMOST tuner #6 (index 5)
  // String index 5 = High e (rightmost/treble) -> goes to BOTTOMMOST tuner #1 (index 0)
  const stringRadii = [0.00068, 0.00054, 0.00043, 0.00033, 0.00025, 0.00019];
  const nutSpacing = 0.0070;
  const strings = partGroup(guitar, 'strings');

  for (let i = 0; i < 6; i++) {
    const xNut = (i - 2.5) * nutSpacing;
    const xBridge = saddleX[i];
    const zNut = fbSurfaceZ(xNut) + 0.0024;
    const zBridge = 0.0145;
    const mat = i < 3 ? woundStringMat : plainStringMat;
    const r = stringRadii[i];

    // Segment 1: Ferrule -> Bridge Saddle
    const pFerrule = new THREE.Vector3(xBridge, ferruleY, 0.0004);
    const pSaddle = new THREE.Vector3(xBridge, BRIDGE_Y, zBridge);

    // Segment 2: Bridge Saddle -> Nut
    const pNut = new THREE.Vector3(xNut, NUT_Y + 0.0022, zNut);

    // Segment 3: Nut -> Reverse Headstock Tuner Post (Low E -> index 5, High e -> index 0)
    const pPost = tunerPostPositionsWorld[5 - i];

    const segments = [
      [pFerrule, pSaddle],
      [pSaddle, pNut],
      [pNut, pPost]
    ];

    for (const [a, b] of segments) {
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const sGeo = new THREE.CylinderGeometry(r, r, len, 8, 1);
      const sMesh = new THREE.Mesh(sGeo, mat);
      sMesh.position.copy(a).addScaledVector(dir, 0.5);
      sMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      strings.add(sMesh);
    }
  }

  // Subtle initial heroic presentation angle
  guitar.rotation.y = -0.18;
  guitar.rotation.x = 0.04;

  return guitar;
}
