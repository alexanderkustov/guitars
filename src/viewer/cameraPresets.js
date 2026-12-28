import { MathUtils, Vector3 } from 'three'
import { HOTSPOT_ORDER, hotspotConfig } from './hotspots.js'

// Measurements in the builders' local millimetres, before the studio pivot.
// Body: bottom, upper horn, width. Head: nut, tip, lateral centre, width with
// tuners. Pickups: neck and bridge centres, or piezoY at the saddle on nylons.
// Bridge: centre Y, width, height,
// optional lateral offset. Include the tailpiece or rear tuners in that shot.
const rg = {
  body: [-295, 174, 314], head: [493, 692, -5, 94],
  pickups: [-25, -109], bridge: [-160, 86, 52]
}
const strat = {
  body: [-342, 143, 326], head: [463, 670, 5, 114],
  pickups: [-26, -145], bridge: [-190, 90, 48]
}
const landmarks = {
  ict700: {
    body: [-438, 163, 430], head: [493, 692, 4, 106],
    pickups: [-36, -110], bridge: [-168, 90, 64]
  },
  pgm301: { ...rg, head: [493, 692, 5, 94] },
  lhm1: rg,
  rg550: { ...rg, bridge: [-172, 100, 78] },
  s1xxv: { ...rg, body: [-322, 171, 318], pickups: [-24, -108], bridge: [-173, 100, 78] },
  'yjm-white': strat,
  'yjm-red': strat,
  'charvel-1989': {
    body: [-306, 163, 316], head: [492, 685, 20, 152],
    pickups: [-44, -106], bridge: [-174, 100, 80]
  },
  'les-paul-bfg': {
    body: [-347, 108, 330], head: [484, 643, 0, 109],
    pickups: [-4, -96], bridge: [-166, 108, 68]
  },
  'richardson-cutlass-6': {
    body: [-312, 162, 326], head: [494, 654, 0, 106],
    pickups: [-28, -109], bridge: [-168, 102, 86, 3]
  },
  rg752m: { ...rg, head: [493, 692, -6, 96], bridge: [-172, 108, 78] },
  rc7x: {
    body: [-305, 176, 324], head: [490, 730, -10, 104],
    pickups: [-32, -106], bridge: [-177, 110, 82]
  },
  'kiesel-zeus': {
    body: [-258, 105, 300], head: [495, 523, 0, 54],
    pickups: [-20, -103], bridge: [-200, 108, 116]
  },
  jp7: {
    body: [-310, 171, 320], head: [494, 647, 0, 106],
    pickups: [-28, -109], bridge: [-163, 108, 56, 5]
  },
  'cordoba-stage': {
    body: [-314, 159, 358], head: [494, 663, 0, 96], piezoY: -156, bridge: [-164, 196, 42]
  },
  'godin-acs': {
    body: [-314, 168, 380], head: [490, 662, 0, 122], piezoY: -158, bridge: [-167, 188, 40]
  }
}

// Resolve the targets once per cached model. Slot rotation is applied later so
// that dragging a detail keeps that part, even an offset headstock, in frame.
export function cameraTargets(id, modelMatrix, pivot, height) {
  const { body, head, pickups, piezoY, bridge } = landmarks[id] ?? rg
  const { controlsBox, tunersBox } = hotspotConfig(id)
  const [bottom, top, width] = body
  const [nut, tip, headX, headWidth] = head
  const [bridgeY, bridgeWidth, bridgeHeight, bridgeX = 0] = bridge
  const [ctrlX, ctrlY, ctrlZ, ctrlW, ctrlH] = controlsBox
  const locks = id === 'kiesel-zeus'
  // Catch the studio softbox on black saddles without washing out chrome.
  const darkBridge = ['ict700', 'pgm301', 'rg550', 'rg752m', 'rc7x', 'kiesel-zeus'].includes(id)
  function detail(x, y, z, w, h, pitch, yaw, roll) {
    const focus = new Vector3(x, y, z).multiplyScalar(0.001).applyMatrix4(modelMatrix).add(pivot)
    return { focus, width: w / 1000, height: h / 1000, pitch, yaw, roll }
  }
  const headstock = locks
    ? detail(0, nut - 14, 7, 74, 104, -0.34, -0.12, -0.32)
    : detail(headX, (nut + tip) / 2, -14, headWidth, tip - nut + 18, id === 'rc7x' ? -0.075 : 0.12, 0.09, -0.22)
  const tuners = tunersBox
    ? detail(tunersBox[0], tunersBox[1], tunersBox[2], tunersBox[3], tunersBox[4], -0.42, 0.34, -0.14)
    : headstock
  const controlsYaw = ctrlX < 0 ? 0.24 : -0.18
  // The default studio pose keeps the original tilt. Square-on views undo
  // the builder's yaw and compensate for the camera just above the target.
  const full = { focus: new Vector3(), width: width / 1000, height }
  return {
    home: { ...full, pitch: 0, yaw: 0, roll: -0.21 },
    front: { ...full, pitch: -0.014, yaw: 0.18, roll: 0 },
    rear: { ...full, pitch: 0.066, yaw: 0.18 - Math.PI, roll: 0 },
    threeQuarter: { ...full, pitch: -0.32, yaw: -0.66, roll: -0.31 },
    body: detail(0, (bottom + top) / 2, -12, width, top - bottom, -0.08, -0.05, -0.13),
    exploded: detail(0, (bottom + top) / 2, 18, width + 205, top - bottom + 25, -0.16, 1.12, -0.07),
    headstock,
    tuners,
    pickups: pickups
      ? detail(0, (pickups[0] + pickups[1]) / 2, 10, 108, pickups[0] - pickups[1] + 50, -0.12, 0.32, -0.16)
      : detail(0, piezoY, 12, 88, 46, -0.32, 0.03, -0.17),
    bridge: detail(bridgeX, bridgeY, 9, bridgeWidth, bridgeHeight,
      darkBridge ? -0.37 : -0.33, darkBridge ? 0.43 : -0.08, -0.14),
    fretboard: detail(0, nut / 2, 7, 70, nut + 14, -0.18, 0.04, -0.34),
    controls: detail(ctrlX, ctrlY, ctrlZ, ctrlW, ctrlH, -0.18, controlsYaw, -0.14)
  }
}

// Resolve model-local hotspot points once per cached model, matching cameraTargets.
export function hotspotAnchors(id, modelMatrix, pivot) {
  const { anchors } = hotspotConfig(id)
  const normal = new Vector3(0, 0, 1).transformDirection(modelMatrix)
  const points = HOTSPOT_ORDER.map(key => {
    const [x, y, z] = anchors[key]
    const position = new Vector3(x, y, z).multiplyScalar(0.001).applyMatrix4(modelMatrix).add(pivot)
    return { key, position, doubleSided: key === 'tuners' }
  })
  return { normal, points }
}

// Fit the rolled subject into the same CSS framing area as the home view.
export function fitView(targets, key, rect, portrait, neighbors) {
  const pose = targets[key]
  const home = key === 'home'
  let roll = pose.roll
  if (home && neighbors) roll = 0
  else if (home && portrait) roll = -0.105
  else if (key === 'threeQuarter' && portrait) roll = -0.18
  const sin = Math.abs(Math.sin(roll))
  const cos = Math.cos(roll)
  // A three-quarter shot foreshortens the body. Only the narrow neck and
  // head extend to the opposite end of the frame.
  const width = key === 'threeQuarter' ? pose.width * 0.74 + pose.height * sin
    : pose.width * cos + pose.height * sin
  const height = key === 'threeQuarter' ? pose.height : pose.height * cos + pose.width * sin
  const padding = home ? 1.04 : 1.1
  const pixelsPerMeter = home
    ? Math.min(rect.width * 2.4, rect.height) / (pose.height * padding)
    : Math.min(rect.width / width, rect.height / height) / padding
  return { ...pose, roll, pixelsPerMeter }
}

export function interpolateView(from, to, progress, out) {
  if (progress >= 1) return to
  const t = MathUtils.smootherstep(progress, 0, 1)
  out.focus.lerpVectors(from.focus, to.focus, t)
  out.roll = MathUtils.lerp(from.roll, to.roll, t)
  out.pitch = MathUtils.lerp(from.pitch, to.pitch, t)
  // A drag can leave the instrument several turns from the canonical yaw.
  const delta = to.yaw - from.yaw
  out.yaw = from.yaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * t
  // Pull back between distant details instead of racing along a magnified neck.
  const travel = from.focus.distanceTo(to.focus)
  const scale = Math.exp(MathUtils.lerp(Math.log(from.zoom), Math.log(to.zoom), t))
  out.zoom = scale / (1 + travel * 8 * t * (1 - t))
  out.distance = MathUtils.lerp(from.distance, to.distance, t)
  return out
}
