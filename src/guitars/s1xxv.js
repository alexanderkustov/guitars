import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mulberry32 } from '../lib/materials.js'

// Both bobbins share a single print. Build the web off centre and let the
// coils clip it at their rounded ends and along the gap between them.
export function holyDiverPrint() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#e2f529'
  ctx.fillRect(0, 0, 1024, 512)
  ctx.translate(326, 189)
  const random = mulberry32(30125)
  const spokes = Array.from({ length: 26 }, (_, i) => (i + random() * 0.45) * Math.PI / 13)
  const point = (angle, r) => [Math.cos(angle) * r, Math.sin(angle) * r * 0.88]
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#151411'
  for (const angle of spokes) {
    ctx.lineWidth = 6 + random() * 4
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(...point(angle + 0.035, 330), ...point(angle, 900))
    ctx.stroke()
  }
  for (let r = 25; r < 900; r += Math.min(48, 14 + r * 0.11)) {
    const nodes = spokes.map(a => point(a + 0.013, r + random() * 10))
    for (let i = 0; i < nodes.length; i++) {
      const [x, y] = nodes[i], [u, v] = nodes[(i + 1) % nodes.length]
      const sag = 0.44 + random() * 0.035
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo((x + u) * sag, (y + v) * sag, u, v)
      ctx.lineWidth = 6 + random() * 3
      ctx.stroke()
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness: 0.42 })
}

export function webCoil(geometry, dy, material) {
  const geo = geometry.clone()
  const { uv, position } = geo.attributes
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / 0.071, 0.5 + (position.getY(i) + dy) / 0.036)
  }
  return new T.Mesh(geo, material)
}

export function middlePickupLabel(parent, z) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  ctx.font = 'bold italic 80px Arial'
  ctx.fillStyle = '#e0dfd9'
  ctx.textAlign = 'center'
  ctx.fillText('INF', 128, 78)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const label = new T.Mesh(new T.PlaneGeometry(0.008, 0.003),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  label.position.set(0, -0.005, z)
  parent.add(label)
}

// Front-mounted barrel pointing down the long axis of a lacquered scoop.
const jackX = 0.068, jackY = -0.222
const rx = 0.013, ry = 0.031
export function jackDepth(x, y) {
  const u = (x - jackX) / rx, v = (y - jackY) / ry
  return 0.017 * (1 - T.MathUtils.smoothstep(Math.hypot(u, v), 0.52, 1)) * (1 + v * 0.52)
}

export function jackSamples() {
  const points = [new T.Vector2(jackX, jackY)]
  for (let i = 1; i <= 17; i++) {
    const r = i / 14
    const count = Math.ceil(72 * r)
    for (let j = 0; j < count; j++) {
      const a = j * 2 * Math.PI / count
      points.push(new T.Vector2(jackX + rx * r * Math.cos(a), jackY + ry * r * Math.sin(a)))
    }
  }
  return points
}

// Hardware dimensions below are in mm, relative to each mounting group.
function part(parent, geo, material, x, y, z) {
  const mesh = new T.Mesh(geo, material)
  mesh.position.set(x, y, z).multiplyScalar(0.001)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
function disc(parent, material, x, y, z, radius, height, sides = 32) {
  const geo = new T.CylinderGeometry(radius / 1000, radius / 1000, height / 1000, sides)
  return part(parent, geo.rotateX(Math.PI / 2), material, x, y, z)
}
function box(parent, material, x, y, z, w, h, d, r = 0.45) {
  return part(parent, new RoundedBoxGeometry(w/1000, h/1000, d/1000, 2, r/1000), material, x, y, z)
}

export function addSaberJack(group, arch, metal, black) {
  const socket = new T.Group()
  const y = jackY + 0.023
  socket.position.set(jackX, y, -arch(jackX, y) - jackDepth(jackX, y))
  socket.rotation.x = 1.12
  group.add(socket)
  disc(socket, metal, 0, 0, 0.55, 5.6, 2.5, 6)
  disc(socket, metal, 0, 0, 2, 4.5, 1)
  disc(socket, black, 0, 0, 2.55, 3.25, 0.18)
}

export function addZR(bridge, mounts, strings, metal, dark, black) {
  const steel = new T.MeshStandardMaterial({ color: 0xd2c5b8, metalness: 0.55, roughness: 0.33 })
  const gunmetal = new T.MeshStandardMaterial({ color: 0x8c8588, metalness: 0.63, roughness: 0.28 })
  // T-shaped recess, narrow tail and shoulders for the two bearing blocks.
  box(mounts, black, 0, -5, 0, 94, 40, 1.8, 0.8)
  box(mounts, black, 0, -35, 0, 71, 37, 1.8, 0.8)
  box(bridge, gunmetal, 0, -5, 3.3, 90, 35, 5.4, 2.4)
  box(bridge, dark, 0, -27, 3.7, 67, 44, 6, 1.2)
  for (const x of [-39, 39]) {
    disc(mounts, steel, x, 8, 6, 5.2, 4)
    disc(mounts, dark, x, 8, 8, 4.1, 2)
    disc(mounts, black, x, 8, 9.1, 2.3, 0.3, 6)
    const bearing = disc(mounts, gunmetal, x, -2, 7, 5.6, 12)
    bearing.rotation.y = Math.PI / 2
    disc(bridge, x > 0 ? dark : steel, x, -15, 7, 5.4, 3.8)
  }
  disc(bridge, steel, 39, -15, 9, 4.6, 0.7)
  disc(bridge, black, 39, -15, 9.4, 3.6, 0.35)
  for (const {xBridge, saddleTop} of strings) {
    const x = xBridge * 1000, top = saddleTop * 1000
    box(bridge, gunmetal, x, -28, 7, 10.1, 37, 4, 0.8)
    box(bridge, black, x, -30, 9, 4.5, 20, 0.4, 0.2)
    box(bridge, steel, x, -4, top - 3.2, 9.7, 23, 6.4, 1.1)
    box(bridge, dark, x, -6, top, 5.3, 12, 0.6)
    box(bridge, gunmetal, x, -2, top + 0.2, 3.2, 9, 0.7)
    for (const dx of [-3.9, 3.9]) box(bridge, steel, x + dx, -1, top, 1.2, 15, 2.8)
    disc(bridge, black, x, 5, top, 1.9, 0.45, 6)
    disc(bridge, dark, x, -40, 10, 2.6, 6)
    disc(bridge, metal, x, -40, 13, 4.45, 4, 24)
    disc(bridge, steel, x, -40, 15, 4.1, 0.65)
    const rim = new T.TorusGeometry(0.00335, 0.00016, 6, 28)
    part(bridge, rim, gunmetal, x, -40, 15.34)
  }
}
