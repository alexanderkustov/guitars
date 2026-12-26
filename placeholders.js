import * as T from 'three'

// Simplified, deliberately unbranded study shapes until reference photos arrive.
// Keep the catalog IDs when replacing these with individual builders.
const shapes = {
  nylon: 'M0 0 C-30 0 -64 70 -112 27 C-165 -28 -96 -94 -115 -143 C-171 -225 -216 -355 0 -355 C194 -355 182 -250 119 -147 C90 -96 154 -65 130 -7 C114 -57 57 -75 30 0 Z',
  single: 'M0 0 C-94 0 -155 -51 -119 -132 C-81 -199 -171 -184 -164 -288 C-161 -426 157 -416 164 -288 C169 -201 79 -181 104 -137 Q140 -92 105 -51 C79 -115 24 -94 25 -47 L25 0 Z',
  double: 'M0 0 C-90 -24 -68 123 -118 87 C-166 38 -113 -65 -110 -110 C-105 -158 -166 -191 -159 -270 C-151 -405 173 -396 155 -250 C146 -171 82 -157 102 -97 Q148 -10 118 14 C88 27 96 -67 40 -46 Q24 -43 23 0 Z'
}

export function buildPlaceholder({ silhouette, color }) {
  const group = new T.Group()
  group.rotation.set(0.04, -0.18, 0)
  group.position.y = -0.055
  const paint = new T.MeshStandardMaterial({ color, roughness: 0.55 })
  const charcoal = new T.MeshStandardMaterial({ color: 0x302d31 })
  const trim = new T.MeshStandardMaterial({ color: 0xc9c2b9, metalness: 0.45 })
  function part(geometry, mat, x, y, z) {
    const mesh = new T.Mesh(geometry, mat)
    mesh.position.set(x, y, z)
    group.add(mesh)
  }
  const outline = new T.Shape()
  for (const [, cmd, coords] of shapes[silhouette].matchAll(/([MLCQ])([^MLCQZ]+)/g)) {
    const method = { M:'moveTo', L:'lineTo', C:'bezierCurveTo', Q:'quadraticCurveTo' }[cmd]
    outline[method](...coords.trim().split(/\s+/).map(n => Number(n) / 1000))
  }
  part(new T.ExtrudeGeometry(outline, {
    depth: 0.036, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 4
  }), paint, 0, 0.06, -0.041)
  part(new T.BoxGeometry(0.054, 0.406, 0.023), charcoal, 0, 0.238, 0.001)
  part(new T.BoxGeometry(0.075, 0.144, 0.018), paint, 0, 0.51, -0.006)
  part(new T.BoxGeometry(0.095, 0.018, 0.016), charcoal, 0, -0.135, 0.008)
  for (let i = 0; i < 6; i++) {
    part(new T.BoxGeometry(0.001, 0.58, 0.001), trim, (i - 2.5) * 0.008, 0.155, 0.016)
  }

  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 112
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#111114'
  ctx.beginPath()
  ctx.roundRect(0, 0, 768, 112, 56)
  ctx.fill()
  ctx.fillStyle = '#efefef'
  ctx.font = 'bold 52px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('AWAITING PHOTOS', 384, 75)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const label = new T.Sprite(new T.SpriteMaterial({ map, toneMapped: false, depthWrite: false }))
  label.position.y = -0.396
  label.scale.set(0.338, 0.049, 1)
  group.add(label)
  return group
}
