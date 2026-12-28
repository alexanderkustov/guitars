import * as T from 'three'
import { createCanvasTexture, createDecalMesh, roundedRectShape } from '../lib/hardware.js'
import { TILT_BIAS, TILT_SLOPE, tiltHeelLift } from '../lib/rgBody.js'
import ibanezMark from '../lib/ibanezMark.js'
import { mulberry32 } from '../lib/materials.js'

// The rear hardware is drawn looking at the back. Local +Z faces the viewer.
function panel(parent, shape, material, depth, bevel) {
  const mesh = new T.Mesh(new T.ExtrudeGeometry(shape, {
    depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 8
  }), material)
  parent.add(mesh)
  return mesh
}

function screw(parent, x, y, z, radius, metal, recess) {
  const head = new T.Mesh(new T.CylinderGeometry(radius * 0.82, radius, 0.001, 24), metal)
  head.rotation.x = Math.PI / 2
  head.position.set(x, y, z + 0.0004)
  parent.add(head)
  const slot = new T.BoxGeometry(radius, radius * 0.22, 0.00012)
  for (const turn of [0, Math.PI / 2]) {
    const cut = new T.Mesh(slot, recess)
    cut.position.set(x, y, z + 0.00092)
    cut.rotation.z = (x + y) * 55 + turn
    parent.add(cut)
  }
}

function stampedFace() {
  // The textured inset carries only the public factory markings.
  const map = createCanvasTexture(512, 640, ctx => {
    const rand = mulberry32(550)
    ctx.fillStyle = '#646160'
    ctx.fillRect(0, 0, 512, 640)
    for (let i = 0; i < 32000; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#9c999577' : '#312f2c99'
      ctx.fillRect(rand() * 512, rand() * 640, 2, 2)
    }
    ctx.fillStyle = '#121216'
    ctx.beginPath()
    ctx.moveTo(51, 137)
    ctx.lineTo(83, 326)
    ctx.lineTo(481, 112)
    ctx.lineTo(112, 276)
    ctx.closePath()
    ctx.fill()
    ctx.save()
    ctx.translate(61, 145)
    ctx.scale(0.56, 0.59)
    ctx.fill(new Path2D(ibanezMark))
    ctx.restore()
    ctx.font = 'bold 19px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('MADE IN JAPAN', 256, 492)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.00025, metalness: 0.36, roughness: 0.47 })
}

export function addTiltPlate(group, backZ, metal, recess) {
  const plate = new T.Group()
  const y = 0.070
  const dx = TILT_BIAS * TILT_SLOPE
  const normal = new T.Vector3(dx, TILT_SLOPE, -1).normalize()
  const across = new T.Vector3(-1, 0, -dx).normalize()
  plate.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across, normal.clone().cross(across), normal))
  plate.position.set(0, y, backZ + tiltHeelLift(0, y))
  group.add(plate)
  const rim = metal.clone()
  rim.color.set(0x464345)
  rim.metalness = 0.52
  panel(plate, roundedRectShape(0.052, 0.066, 0.006), rim, 0.0019, 0.0006)

  // The cast border wraps around the four large black screw heads.
  const inset = new T.Shape()
  inset.moveTo(-0.009, 0.030)
  inset.lineTo(0.009, 0.030)
  inset.bezierCurveTo(0.013, 0.030, 0.011, 0.019, 0.022, 0.019)
  inset.lineTo(0.022, -0.019)
  inset.bezierCurveTo(0.011, -0.019, 0.013, -0.030, 0.009, -0.030)
  inset.lineTo(-0.009, -0.030)
  inset.bezierCurveTo(-0.013, -0.030, -0.011, -0.019, -0.022, -0.019)
  inset.lineTo(-0.022, 0.019)
  inset.bezierCurveTo(-0.011, 0.019, -0.013, 0.030, -0.009, 0.030)
  const face = new T.ShapeGeometry(inset)
  const { position, uv } = face.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / 0.044, 0.5 + position.getY(i) / 0.060)
  }
  const stamp = new T.Mesh(face, stampedFace())
  stamp.position.z = 0.0026
  plate.add(stamp)
  for (const x of [-0.019, 0.019]) {
    for (const y of [-0.026, 0.026]) screw(plate, x, y, 0.0025, 0.0049, metal, recess)
  }
}

function springCover(back, plastic, metal, steel, recess) {
  const shape = roundedRectShape(0.083, 0.137, 0.006)
  const slots = [-0.0165, 0.0165]
  const springSteel = steel.clone()
  springSteel.color.set(0x77736b)
  springSteel.roughness = 0.4
  for (const x of slots) {
    const path = roundedRectShape(0.010, 0.063, 0.0049)
    shape.holes.push(new T.Path(path.getPoints(8).map(p => p.add(new T.Vector2(x, 0.019)))))
  }
  const cover = panel(back, shape, plastic, 0.0015, 0.00035)
  cover.position.y = -0.113
  const well = new T.Mesh(new T.BoxGeometry(0.055, 0.074, 0.0006), recess)
  well.position.set(0, -0.094, -0.0045)
  back.add(well)
  for (const x of slots) {
    const claw = new T.Mesh(new T.BoxGeometry(0.008, 0.012, 0.002), springSteel)
    claw.position.set(x, -0.073, -0.0026)
    back.add(claw)
    const core = new T.Mesh(new T.CylinderGeometry(0.0027, 0.0027, 0.047, 16), metal)
    core.position.set(x, -0.102, -0.00265)
    back.add(core)
    const coil = new T.TorusGeometry(0.0028, 0.00048, 5, 12)
    for (let i = 0; i < 39; i++) {
      const ring = new T.Mesh(coil, springSteel)
      ring.rotation.x = Math.PI / 2 + 0.06
      ring.position.set(x, -0.080 - i * 0.00114, -0.00265)
      back.add(ring)
    }
  }
  for (const x of [-0.0365, 0.0365]) {
    for (const y of [-0.050, x < 0 ? -0.122 : -0.103, -0.176]) screw(back, x, y, 0.00185, 0.0028, metal, recess)
  }
}

function autograph() {
  // A handwritten interpretation in black marker on the flat lower bout.
  const ink = createDecalMesh(0.135, 0.048, 1080, 384, ctx => {
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.strokeStyle = '#15131a'
    ctx.lineWidth = 13
    ctx.stroke(new Path2D(`
      M158 69 C132 150 90 252 68 320
      M33 160 C38 68 282 7 262 100 C250 156 143 203 95 186
      M228 182 C198 161 145 235 176 240 Q191 247 236 177
      Q198 254 244 226 Q260 218 290 169 Q244 266 309 205 L337 164
      C289 252 349 215 386 137 C439 23 402 37 372 116 Q300 277 434 195
      M653 97 C699 16 537 83 478 205 C445 282 548 283 620 171
      L539 188 L684 152 Q614 304 551 328
      M701 150 Q638 259 712 189 C768 140 795 56 774 64
      C750 72 672 256 762 189 C851 129 853 39 821 85 Q798 117 752 208
      C828 125 829 170 783 194 Q833 196 864 146
      C842 122 803 212 850 193 Q886 180 896 137 Q900 154 929 133
      Q865 247 978 139 L1012 79 Q904 241 1037 156
      M910 130 L1041 106 M716 112 L720 104
    `))
    ctx.lineWidth = 8
    ctx.stroke(new Path2D('M184 301 Q551 214 1019 220 Q802 229 686 270'))
  })
  ink.rotation.z = 0.11
  ink.position.set(0.012, -0.227, 0.00004)
  return ink
}

export function addRG550Covers(group, cover, backZ, plastic, metal, steel, recess) {
  const back = new T.Group()
  back.rotation.y = Math.PI
  back.position.z = backZ
  group.add(back)
  springCover(back, plastic, metal, steel, recess)
  back.add(autograph())

  // Small three-screw electronics plate, removable in the luthier view.
  const shape = new T.Shape()
  shape.moveTo(0.130, -0.203)
  shape.bezierCurveTo(0.130, -0.184, 0.111, -0.176, 0.099, -0.187)
  shape.lineTo(0.077, -0.212)
  shape.bezierCurveTo(0.071, -0.219, 0.074, -0.250, 0.088, -0.251)
  shape.quadraticCurveTo(0.099, -0.254, 0.106, -0.245)
  shape.lineTo(0.128, -0.220)
  shape.quadraticCurveTo(0.132, -0.216, 0.130, -0.203)
  panel(cover, shape, plastic, 0.0015, 0.00035).position.z = backZ - 0.0015
  const fasteners = new T.Group()
  fasteners.rotation.y = Math.PI
  fasteners.position.z = backZ
  cover.add(fasteners)
  for (const [x, y] of [[-0.125, -0.205], [-0.091, -0.202], [-0.087, -0.244]]) {
    screw(fasteners, x, y, 0.00185, 0.0028, metal, recess)
  }
}
