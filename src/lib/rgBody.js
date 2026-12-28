import * as T from 'three'
import { carvedBody, armPlane } from './carvedBody.js'

// The RG family shares a perimeter and diagonal arm plane, including the LHM1.
const RG_OUTLINE_MM = [
  [-26,  84],
  [ 24,  51],
  [ 28,  40],
  [ 35.5, 25.5],
  [ 46.5, 15.0],
  [ 55.0, 9.5],
  [ 66.0, 9.5],
  [ 83.0, 18.5],
  [ 92.0, 25.0],
  [100.0, 35.0],
  [109.5, 54.0],
  [113.2, 71.0],
  [112.8,  96.0], // Sharp inward-curving treble horn tip!
  [117.3,  98.5],
  [125.5,  90.0],
  [133.8,  66.5],
  [134.3,  52.5],
  [131.7,  33.5],
  [123.7,   8.0],
  [109.0, -25.5],
  [106.3, -38.0], // Sleek pinched treble waist
  [106.3, -53.5],
  [110.5, -67.5],
  [134.0, -115.5],
  [147.5, -156.5],
  [152.0, -182.0], // Full compact lower treble hip
  [152.0, -200.0],
  [146.0, -228.0],
  [136.5, -245.5],
  [124.0, -259.0],
  [114.0, -266.5],
  [ 98.0, -274.0],
  [ 80.5, -278.5],
  [ 47.5, -282.5],
  [  0.0, -283.5], // Exact RG bottom butt (-283.5mm)
  [-23.5, -283.5],
  [-57.0, -280.5],
  [-78.5, -275.5],
  [-103.0, -265.0],
  [-122.5, -250.5],
  [-139.5, -230.5],
  [-150.0, -211.5],
  [-154.0, -193.5], // Lower bass hip
  [-154.0, -171.5],
  [-149.0, -146.5],
  [-118.5,  -68.0],
  [-110.0,  -35.0], // Sleek pinched bass waist
  [-110.0,  -19.0],
  [-112.5,   -2.0],
  [-130.0,   59.0],
  [-135.0,   89.0], // Outer sweep of upper bass horn
  [-133.8,  116.0],
  [-129.5,  133.0],
  [-122.5,  147.5],
  [-108.5,  159.0], // Inward-sweeping bass horn tip!
  [ -98.0,  160.5],
  [-99.5,  128.0],
  [ -94.5,   95.0],
  [ -88.5,   81.5],
  [ -82.5,   72.0],
  [ -70.0,   60.5],
  [ -56.5,   56.5], // Deep semicircular upper cutaway U-scoop
  [ -43.5,   62.0],
  [ -34.0,   76.0]
]

export function aanjHeelLift(x, y) {
  return 0.0065 * T.MathUtils.smoothstep(y, -0.015, 0.062) *
    T.MathUtils.smoothstep(x, -0.02, 0.04) * (1 - T.MathUtils.smoothstep(x, 0.04, 0.072))
}

// The early RG has a tall, squared neck pocket, with a tight radius on the
// treble side blending into the lower cutaway. Keep both horn tips unchanged.
const TILT_OUTLINE_MM = [
  [-24, 105], [-14, 105.5], [15, 105.5], [24, 105], [26, 101],
  [26.5, 80], [27, 50], [29, 34], [33, 24], [39, 16], [48, 11],
  ...RG_OUTLINE_MM.slice(5, -2),
  [-45, 59], [-36, 66], [-30, 78], [-27, 91], [-26, 101]
]

// Ease into a single inclined plane under all four bolts. The diagonal
// start line leaves more knuckle clearance on the treble side.
export const TILT_SLOPE = 0.183
export const TILT_BIAS = 0.34
export function tiltHeelLift(x, y) {
  const plane = armPlane(y + TILT_BIAS * x - 0.006, 0.019, TILT_SLOPE)
  return plane * (1 - T.MathUtils.smoothstep(Math.abs(x), 0.027, 0.066))
}

function tiltSamples() {
  const points = []
  for (let x = -60; x <= 60; x += 4) {
    // Concentrate extra triangles along the roll into the inclined heel.
    for (let y = 1; y <= 30; y += 3) points.push(new T.Vector2(x, y - TILT_BIAS * x).multiplyScalar(0.001))
  }
  for (const x of [-37, -26, 26, 37]) {
    for (const y of [-175, -165, -61, -51]) points.push(new T.Vector2(x, y).multiplyScalar(0.001))
  }
  return points
}

export function rgBody(thickness, aanj, cap = 0) {
  return carvedBody(aanj ? RG_OUTLINE_MM : TILT_OUTLINE_MM, {
    thickness, cap, radius: cap ? 0.0016 : 0.0026, backRadius: 0.003,
    detailPoints: aanj ? [] : tiltSamples(),
    drop(x, y) {
      const d = -0.74 * x - 0.67 * y - 0.189
      return armPlane(d, 0.020, 0.185)
    },
    lift(x, y) {
      const d = -x - 0.042 - 3.9 * (y + 0.062) ** 2
      const belly = 0.016 * T.MathUtils.smoothstep(d, 0, 0.095)
      if (aanj) return belly + aanjHeelLift(x, y)
      // Recess the spring bed well inside the lip of the two-slot cover.
      const inset = Math.min(0.036 - Math.abs(x), 0.061 - Math.abs(y + 0.113))
      const scoop = armPlane(d - 0.014, 0.012, 0.235)
      return scoop + tiltHeelLift(x, y) + 0.007 * T.MathUtils.smoothstep(inset, 0, 0.009)
    }
  })
}
