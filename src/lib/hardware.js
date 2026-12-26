import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createContactShadow } from './materials.js'

// Shared procedural hardware, contour-aligned mounts, and decal helpers.

export function roundedRectShape(w, h, r) {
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

export function createCanvasTexture(w, h, draw, { repeat = false } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, w, h)
  draw(ctx, w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 8
  return tex
}

export function createDecalMesh(w, h, texW, texH, draw, { alphaTest = 0.05, physical = false, roughness = 0.2 } = {}) {
  const map = createCanvasTexture(texW, texH, draw)
  const mat = physical
    ? new T.MeshPhysicalMaterial({ map, transparent: true, alphaTest, roughness, clearcoat: 0.75, depthWrite: false })
    : new T.MeshBasicMaterial({ map, transparent: true, alphaTest, depthWrite: false })
  return new T.Mesh(new T.PlaneGeometry(w, h), mat)
}

export function addStrapPin(parent, {
  pos,
  rotZ = 0,
  material,
  stemRTop = 0.0036,
  stemRBot = 0.0048,
  stemH = 0.0085,
  capRTop = 0.0062,
  capRBot = 0.0042,
  capH = 0.0035
}) {
  const pin = new T.Group()
  pin.position.set(...pos)
  pin.rotation.z = rotZ
  parent.add(pin)
  const stem = new T.Mesh(new T.CylinderGeometry(stemRTop, stemRBot, stemH, 16), material)
  stem.position.y = stemH * 0.47
  pin.add(stem)
  const cap = new T.Mesh(new T.CylinderGeometry(capRTop, capRBot, capH, 18), material)
  cap.position.y = stemH + capH * 0.14
  pin.add(cap)
  return pin
}

export function createScrewGeometry(radius = 0.00145, height = 0.0009, segments = 10) {
  return new T.CylinderGeometry(radius, radius, height, segments).rotateX(Math.PI / 2)
}

export function addCavityPlate(parent, {
  shape,
  w,
  h,
  r = 0.008,
  pos,
  rotZ = 0,
  depth = 0.002,
  bevel = 0.0005,
  material,
  screws = [],
  screwGeo,
  screwMat,
  screwZ = pos[2] - 0.0006
}) {
  const plateShape = shape ?? roundedRectShape(w, h, r)
  const plate = new T.Mesh(
    new T.ExtrudeGeometry(plateShape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel
    }),
    material
  )
  plate.position.set(...pos)
  plate.rotation.z = rotZ
  parent.add(plate)

  if (screws.length && screwMat) {
    const geo = screwGeo ?? createScrewGeometry()
    for (const [sx, sy] of screws) {
      const sc = new T.Mesh(geo, screwMat)
      sc.position.set(sx, sy, screwZ)
      parent.add(sc)
    }
  }
  return plate
}

export function addBatteryBox(parent, { pos, w = 0.066, h = 0.032, depth = 0.0028, radius = 0.0018, material }) {
  const box = new T.Mesh(new RoundedBoxGeometry(w, h, depth, 2, radius), material)
  box.position.set(...pos)
  parent.add(box)
  return box
}

export function addDomeKnob(parent, {
  pos,
  quat = null,
  bodyMat,
  topMat = bodyMat,
  radius = 0.0096,
  height = 0.0145,
  domeScaleZ = 0.28,
  shadowSize = 0.032,
  shadowOpacity = 0.52
}) {
  const kg = new T.Group()
  kg.position.set(...pos)
  if (quat) kg.quaternion.copy(quat)
  parent.add(kg)

  if (shadowSize > 0) {
    const ao = createContactShadow(shadowSize, shadowSize, shadowOpacity)
    ao.position.z = 0.0003
    kg.add(ao)
  }

  const cyl = new T.Mesh(new T.CylinderGeometry(radius, radius * 1.02, height, 32), bodyMat)
  cyl.rotation.x = Math.PI / 2
  cyl.position.z = height * 0.55
  cyl.castShadow = true
  kg.add(cyl)

  const dome = new T.Mesh(new T.SphereGeometry(radius, 28, 14), topMat)
  dome.scale.z = domeScaleZ
  dome.position.z = height * 1.05
  kg.add(dome)
  return kg
}

// Finds the exact body-spline rim position and outward normal near (targetX, targetY)
// for flush side-wall hardware (jacks, switches, strap pins).
export function sampleBodyRim(outlineMm, targetX, targetY, { rimRadius = 0.0028, outwardSignX = 1, samples = 400 } = {}) {
  const curve = new T.CatmullRomCurve3(
    outlineMm.map(([x, y]) => new T.Vector3(x * 0.001, y * 0.001, 0)),
    true
  )
  let bestT = 0
  let bestD = Infinity
  for (let k = 0; k < samples; k++) {
    const t = k / samples
    const p = curve.getPoint(t)
    const d = Math.hypot(p.x - targetX, p.y - targetY)
    if (d < bestD) { bestD = d; bestT = t }
  }
  const p = curve.getPoint(bestT)
  const tan = curve.getTangent(bestT)
  let nx = tan.y
  let ny = -tan.x
  if (nx * outwardSignX < 0) { nx = -nx; ny = -ny }
  const len = Math.hypot(nx, ny)
  nx /= len
  ny /= len
  return {
    x: p.x + nx * rimRadius,
    y: p.y + ny * rimRadius,
    baseX: p.x,
    baseY: p.y,
    nx,
    ny,
    rotZ: Math.atan2(nx, -ny)
  }
}
