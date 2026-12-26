import * as THREE from 'three';
import { bobbinGeometry } from '../lib/pickups.js';
import { getLacquerMicroMaps } from '../lib/materials.js';

export function buildIceman() {
  // =========================================================================
  // 3. PROCEDURAL TEXTURES (ROSEWOOD, MOTHER-OF-PEARL, HEADSTOCK LOGO, SERIAL)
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
      const x = Math.random() * w;
      const width = 1 + Math.random() * 14;
      const shade = Math.random();
      if (shade < 0.45) {
        dCtx.fillStyle = `rgba(22, 11, 7, ${0.18 + Math.random() * 0.32})`;
      } else if (shade < 0.82) {
        dCtx.fillStyle = `rgba(76, 46, 28, ${0.16 + Math.random() * 0.28})`;
      } else {
        dCtx.fillStyle = `rgba(104, 66, 40, ${0.12 + Math.random() * 0.18})`;
      }
      dCtx.beginPath();
      dCtx.moveTo(x, 0);
      const drift1 = (Math.random() - 0.5) * 24;
      const drift2 = (Math.random() - 0.5) * 24;
      dCtx.bezierCurveTo(x + drift1, h * 0.33, x + drift2, h * 0.66, x + (Math.random() - 0.5) * 16, h);
      dCtx.lineWidth = width;
      dCtx.strokeStyle = dCtx.fillStyle;
      dCtx.stroke();
    }

    // Fine open rosewood pores
    for (let i = 0; i < 9000; i++) {
      const px = Math.random() * w;
      const py = Math.random() * h;
      const len = 4 + Math.random() * 24;
      const pw = 0.6 + Math.random() * 1.1;
      dCtx.fillStyle = `rgba(15, 8, 5, ${0.25 + Math.random() * 0.35})`;
      dCtx.fillRect(px, py, pw, len);
      bCtx.fillStyle = `rgba(20, 20, 20, ${0.35 + Math.random() * 0.4})`;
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
      const cx = Math.random() * size;
      const cy = Math.random() * size;
      const r = 10 + Math.random() * 68;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      const col = palette[Math.floor(Math.random() * palette.length)];
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(225, 220, 205, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle mineral shimmer veins
    for (let i = 0; i < 65; i++) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.15 + Math.random() * 0.25})`;
      ctx.lineWidth = 1 + Math.random() * 3;
      ctx.beginPath();
      const x0 = Math.random() * size;
      const y0 = Math.random() * size;
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(
        x0 + (Math.random() - 0.5) * 140,
        y0 + (Math.random() - 0.5) * 140,
        x0 + (Math.random() - 0.5) * 200,
        y0 + (Math.random() - 0.5) * 200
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
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 12 + Math.random() * 56;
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

  function createBackSerialTexture() {
    const w = 512, h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(28, 30, 34, 0.72)';
    ctx.textAlign = 'center';
    ctx.font = '700 42px Arial, sans-serif';
    ctx.fillText('ICT700', w / 2, 165);
    ctx.font = '500 22px "Courier New", monospace';
    ctx.fillText('I 090418274', w / 2, 220);
    ctx.font = '600 18px Arial, sans-serif';
    ctx.fillText('DESIGNED BY IBANEZ', w / 2, 260);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const rosewood = createRosewoodTextures();
  const pearloidMap = createPearloidTexture();
  const ibanezLogoTex = createPearloidIbanezLogoTexture();
  const backSerialTex = createBackSerialTexture();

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

  const blackPlasticMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f1012,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22
  });

  const glossBlackPlasticMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c0d0f,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.95,
    clearcoatRoughness: 0.07
  });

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
  // 6. EXACT IBANEZ ICEMAN BODY SILHOUETTE + 3D GLOSS BLACK BINDING
  // =========================================================================
  function createIcemanBodyShape(inset = 0) {
    // High-precision silhouette traced from the exact Iceman reference profile:
    const pts = [
      // Neck pocket top-left to top-right
      [-0.023,  0.096],
      [ 0.023,  0.096],
      // Treble cutaway descent into deep U-pocket
      [ 0.025,  0.055],
      [ 0.026,  0.034],
      [ 0.030,  0.019],
      [ 0.040,  0.009],
      [ 0.055,  0.006],
      [ 0.074,  0.010],
      [ 0.095,  0.022],
      // Sweeping inner curve up the long Iceman horn
      [ 0.132,  0.072],
      [ 0.146,  0.100],
      // Distinct inward barb / hook notch under the horn tip
      [ 0.128,  0.106],
      // Outer arc over the rounded-pointed horn crest
      [ 0.156,  0.140],
      [ 0.194,  0.160],
      [ 0.214,  0.154],
      [ 0.210,  0.120],
      // Long sweeping outer edge down from horn into treble waist
      [ 0.172,  0.046],
      [ 0.134, -0.028],
      [ 0.118, -0.078],
      [ 0.124, -0.128],
      // Lower-right flare
      [ 0.158, -0.205],
      [ 0.194, -0.278],
      [ 0.198, -0.326],
      [ 0.168, -0.358],
      // Concave lower-right sweep into the sharp bottom beak
      [ 0.098, -0.382],
      [ 0.040, -0.398],
      [ 0.015, -0.416],
      [ 0.005, -0.436],
      // Sharp bottom beak tip -> broad sweeping lower-left bout
      [-0.038, -0.418],
      [-0.112, -0.396],
      [-0.176, -0.366],
      [-0.206, -0.324],
      [-0.204, -0.268],
      // Rising up into the bass-side waist
      [-0.166, -0.184],
      [-0.132, -0.112],
      [-0.128, -0.064],
      [-0.146, -0.016],
      // Angled bass-side upper shoulder
      [-0.174,  0.036],
      [-0.168,  0.047],
      [-0.146,  0.055],
      [-0.104,  0.064],
      [-0.066,  0.072],
      [-0.043,  0.079],
      [-0.031,  0.086],
      [-0.026,  0.092]
    ];

    // Build smooth closed spline while preserving sharp corners at neck pocket, hook barb, and bottom beak
    const shape = new THREE.Shape();

    // Helper to offset a closed polygon inward along averaged normals (for crisp perimeter binding)
    let poly = pts.map(([x, y]) => new THREE.Vector2(x, y));

    // Subdivide smoothly using Catmull-Rom on smooth segments and sharp vertices on corners
    const sharpIndices = new Set([0, 1, 11, 28]);
    const dense = [];
    const N = poly.length;

    for (let i = 0; i < N; i++) {
      const p0 = poly[(i - 1 + N) % N];
      const p1 = poly[i];
      const p2 = poly[(i + 1) % N];
      const p3 = poly[(i + 2) % N];

      const steps = (sharpIndices.has(i) || sharpIndices.has((i + 1) % N)) ? 4 : 10;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        if (sharpIndices.has(i) && s === 0) {
          dense.push(p1.clone());
        } else if (sharpIndices.has(i) || sharpIndices.has((i + 1) % N)) {
          dense.push(new THREE.Vector2().lerpVectors(p1, p2, t));
        } else {
          // Centripetal Catmull-Rom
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
          dense.push(new THREE.Vector2(x, y));
        }
      }
    }

    if (inset !== 0) {
      const M = dense.length;
      const offsetPts = [];
      for (let i = 0; i < M; i++) {
        const prev = dense[(i - 1 + M) % M];
        const curr = dense[i];
        const next = dense[(i + 1) % M];
        const e1 = new THREE.Vector2().subVectors(curr, prev).normalize();
        const e2 = new THREE.Vector2().subVectors(next, curr).normalize();
        // Outward/inward normal for clockwise winding
        const n1 = new THREE.Vector2(-e1.y, e1.x);
        const n2 = new THREE.Vector2(-e2.y, e2.x);
        const n = new THREE.Vector2().addVectors(n1, n2);
        if (n.lengthSq() < 1e-6) n.copy(n1);
        n.normalize();
        offsetPts.push(curr.clone().addScaledVector(n, inset));
      }
      shape.moveTo(offsetPts[0].x, offsetPts[0].y);
      for (let i = 1; i < offsetPts.length; i++) {
        shape.lineTo(offsetPts[i].x, offsetPts[i].y);
      }
      shape.closePath();
      return { shape, points: offsetPts };
    }

    shape.moveTo(dense[0].x, dense[0].y);
    for (let i = 1; i < dense.length; i++) {
      shape.lineTo(dense[i].x, dense[i].y);
    }
    shape.closePath();
    return { shape, points: dense };
  }

  const { shape: bodyShape, points: bodyOutlinePts } = createIcemanBodyShape(0);

  // Main gloss-white Iceman body
  const bodyBevel = 0.0022;
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: BODY_THICK - bodyBevel * 2,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: bodyBevel,
    bevelThickness: bodyBevel,
    curveSegments: 1
  });
  // Align front face cleanly to z = 0
  bodyGeo.translate(0, 0, -(BODY_THICK - bodyBevel));
  const bodyMesh = new THREE.Mesh(bodyGeo, whiteGlossMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  guitar.add(bodyMesh);

  // Crisp 3D Gloss-Black Perimeter Binding (front & back edges)
  function createPerimeterBinding(points, zCenter, height, thickness, outwardOffset) {
    const M = points.length;
    const positions = [];
    const indices = [];

    // Compute outward normal at each perimeter point
    const normals = [];
    for (let i = 0; i < M; i++) {
      const prev = points[(i - 1 + M) % M];
      const curr = points[i];
      const next = points[(i + 1) % M];
      const e1 = new THREE.Vector2().subVectors(curr, prev).normalize();
      const e2 = new THREE.Vector2().subVectors(next, curr).normalize();
      // Since polygon is clockwise, outward normal is (-ey, ex) -> check signed area
      const n1 = new THREE.Vector2(-e1.y, e1.x);
      const n2 = new THREE.Vector2(-e2.y, e2.x);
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

    for (let i = 0; i < M; i++) {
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

  const frontBindingMesh = new THREE.Mesh(
    createPerimeterBinding(bodyOutlinePts, -0.0014, 0.0046, 0.0032, 0.0025),
    blackBindingMat
  );
  guitar.add(frontBindingMesh);

  const backBindingMesh = new THREE.Mesh(
    createPerimeterBinding(bodyOutlinePts, -BODY_THICK + 0.0014, 0.0046, 0.0032, 0.0025),
    blackBindingMat
  );
  guitar.add(backBindingMesh);

  // =========================================================================
  // 7. NECK-THRU GLOSS WHITE NECK + SCULPTED HEEL
  // =========================================================================
  function createNeckMesh() {
    const lengthSegs = 40;
    const profileSegs = 20;
    const yStart = FB_END_Y + 0.005;
    const yEnd = NUT_Y;

    const positions = [];
    const indices = [];

    for (let i = 0; i <= lengthSegs; i++) {
      const ty = i / lengthSegs;
      const y = THREE.MathUtils.lerp(yStart, yEnd, ty);
      const halfW = neckWidthAtY(y) * 0.5;

      // Wizard II thin profile (19mm at nut, 21mm at 12th fret, blending smoothly into 44mm body heel)
      let depth = THREE.MathUtils.lerp(0.021, 0.0175, ty);
      // Blend the heel into the full body depth at the upper shoulder.
      if (y < 0.155) {
        const heelT = 1 - THREE.MathUtils.smoothstep(y, 0.096, 0.155);
        depth = THREE.MathUtils.lerp(depth, BODY_THICK - 0.001, heelT);
      }

      for (let j = 0; j <= profileSegs; j++) {
        const u = j / profileSegs; // 0 = bass edge, 0.5 = back apex, 1 = treble edge
        const angle = u * Math.PI;
        const x = -Math.cos(angle) * halfW;
        // Flattened D-shape Wizard back contour
        const sinA = Math.sin(angle);
        const profile = THREE.MathUtils.lerp(0.12, 0.72, THREE.MathUtils.smoothstep(y, 0.096, 0.155));
        const z = j === profileSegs ? 0 : -Math.pow(sinA, profile) * depth;
        positions.push(x, y, z);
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
    const nutMesh = new THREE.Mesh(nutGeo, glossBlackPlasticMat);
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

  // Gloss-black headstock perimeter binding
  const headBinding = new THREE.Mesh(
    createPerimeterBinding(headPts, -0.0008, 0.0024, 0.0018, 0.0011),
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

  // Subtle Rear Headstock Serial / Model Decal
  const backDecalMat = new THREE.MeshBasicMaterial({
    map: backSerialTex,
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
  const trcMesh = new THREE.Mesh(trcGeo, glossBlackPlasticMat);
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

  function createHumbucker(yPos, poleStyle) {
    const pu = new THREE.Group();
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

    return pu;
  }

  guitar.add(createHumbucker(-0.036, 'magnets')); // Neck pickup: round magnets
  guitar.add(createHumbucker(-0.110, 'x2n')); // DiMarzio X2N bridge

  // =========================================================================
  // 12. GIBRALTAR CUSTOM FIXED BRIDGE + STRING-THROUGH FERRULES
  // =========================================================================
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, BRIDGE_Y, 0);
  guitar.add(bridgeGroup);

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

    // Back ferrule
    const bRing = new THREE.Mesh(ferruleGeo, cosmoBlackMat);
    bRing.position.set(fx, ferruleY, -BODY_THICK - 0.0004);
    guitar.add(bRing);

    const bHole = new THREE.Mesh(ferruleHoleGeo, holeMat);
    bHole.position.set(fx, ferruleY, -BODY_THICK - 0.0001);
    guitar.add(bHole);
  }

  // =========================================================================
  // 13. CONTROLS (2 BLACK DOME KNOBS, 3-WAY TOGGLE, JACK, STRAP BUTTONS, BACKPLATE)
  // =========================================================================
  function createDomeKnob(x, y) {
    const k = new THREE.Group();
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

    return k;
  }

  // Matches photo layout: Volume, Tone, and 3-way toggle sweeping down lower-right
  guitar.add(createDomeKnob(0.072, -0.112));
  guitar.add(createDomeKnob(0.092, -0.168));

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
    glossBlackPlasticMat
  );
  toggleTip.rotation.x = Math.PI / 2 + 0.16;
  toggleTip.position.set(0, -0.0024, 0.0195);
  toggleGroup.add(toggleTip);

  // Side Output Jack on lower-right rim
  const jackGroup = new THREE.Group();
  jackGroup.position.set(0.172, -0.252, -BODY_THICK * 0.5);
  jackGroup.rotation.z = -0.45;
  jackGroup.rotation.y = Math.PI / 2;
  guitar.add(jackGroup);

  const jackPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.036, 0.002),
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

  // Strap Buttons (black)
  function createStrapButton(pos, rotZ) {
    const sb = new THREE.Group();
    sb.position.set(...pos);
    sb.rotation.z = rotZ;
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
  guitar.add(createStrapButton([-0.158, 0.048, -BODY_THICK * 0.5], 0.95));
  guitar.add(createStrapButton([-0.088, -0.402, -BODY_THICK * 0.5], 2.85));

  // Back Control Cavity Plate
  const cavityShape = new THREE.Shape();
  cavityShape.moveTo( 0.042, -0.095);
  cavityShape.lineTo( 0.118, -0.105);
  cavityShape.quadraticCurveTo(0.144, -0.175, 0.138, -0.248);
  cavityShape.lineTo( 0.068, -0.258);
  cavityShape.quadraticCurveTo(0.032, -0.180, 0.042, -0.095);

  const cavityGeo = new THREE.ExtrudeGeometry(cavityShape, {
    depth: 0.0022,
    bevelEnabled: false
  });
  const cavityPlate = new THREE.Mesh(cavityGeo, glossBlackPlasticMat);
  cavityPlate.position.z = -BODY_THICK - 0.0005;
  guitar.add(cavityPlate);

  for (const [cx, cy] of [[0.048, -0.104], [0.112, -0.112], [0.130, -0.240], [0.072, -0.248]]) {
    const cs = new THREE.Mesh(screwGeo, cosmoBlackMat);
    cs.position.set(cx, cy, -BODY_THICK - 0.0006);
    guitar.add(cs);
  }

  // =========================================================================
  // 14. 6 GRADUATED METALLIC STRINGS (REVERSE HEADSTOCK ROUTING)
  // =========================================================================
  // String index 0 = Low E (leftmost/bass) -> goes to TOPMOST tuner #6 (index 5)
  // String index 5 = High e (rightmost/treble) -> goes to BOTTOMMOST tuner #1 (index 0)
  const stringRadii = [0.00068, 0.00054, 0.00043, 0.00033, 0.00025, 0.00019];
  const nutSpacing = 0.0070;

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
      guitar.add(sMesh);
    }
  }

  // Subtle initial heroic presentation angle
  guitar.rotation.y = -0.18;
  guitar.rotation.x = 0.04;

  return guitar;
}
